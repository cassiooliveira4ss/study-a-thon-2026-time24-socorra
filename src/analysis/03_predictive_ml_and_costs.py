"""
03_predictive_ml_and_costs.py — Modelagem Preditiva (Alta Hospitalar), Motor de Custos SUS e Export JSON
Time 24 ("24 socorra!") — Study-a-thon Dasa 2026
Autores: Cássio Oliveira Cardoso (FMUSP) & Evandro Rorato Maciel Neubern Souza (FAMEMA)

Produz:
- outputs/tables/table8_costs_and_simulator.csv
- outputs/tables/table9_ml_validation.csv
- outputs/dashboard_data/dashboard_data.json (validado contra docs/dashboard_schema.json + asserção ZERO contagens 1..9!)
"""

from __future__ import annotations

import datetime as dt
import json
import math
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score
from sklearn.preprocessing import StandardScaler

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from stats_utils import (
    assert_no_small_counts_json,
    fmt_med_iqr,
    safe_count,
)

warnings.filterwarnings("ignore", category=FutureWarning)

ROOT = Path(__file__).resolve().parents[2]
DATA_PROC = ROOT / "data" / "processed"
OUT_TABLES = ROOT / "outputs" / "tables"
OUT_DASH = ROOT / "outputs" / "dashboard_data"
SCHEMA_PATH = ROOT / "docs" / "dashboard_schema.json"


# Features estritamente disponíveis ATÉ A ALTA HOSPITALAR (ZERO vazamento pós-alta!)
DISCHARGE_FEATURES = [
    ("idade", "Idade no 1º IAM (anos)"),
    ("is_female", "Sexo feminino"),
    ("raca_negra", "Raça/cor Preta ou Parda"),
    ("reg_nordeste", "Região Nordeste"),
    ("reg_norte", "Região Norte"),
    ("reg_sul", "Região Sul"),
    ("reg_centro_oeste", "Região Centro-Oeste"),
    ("has_stent", "Stent coronário (episódio agudo)"),
    ("has_des", "Stent farmacológico (DES)"),
    ("has_uti", "Internação em UTI"),
    ("has_cabg", "Revascularização miocárdica (CRM)"),
    ("had_transfer_0_7d", "Transferência aguda (0–7d)"),
    ("los_gt7d", "Permanência hospitalar > 7 dias"),
    ("pre_dm", "Diabetes mellitus pré-IAM (E10–E14)"),
    ("pre_has", "Hipertensão arterial pré-IAM (I10–I15)"),
    ("pre_dic", "Doença isquêmica prévia (I20–I25)"),
    ("pre_ic", "Insuficiência cardíaca prévia (I50)"),
    ("pre_avc", "AVC / DCV prévio (I60–I69)"),
    ("pre_dap", "Doença arterial periférica prévia (I70–I79)"),
    ("pre_drc", "Doença renal crônica prévia (N18)"),
    ("pre_sih_any", "Internação hospitalar pré-IAM (2022–2025)"),
    ("pre_2022_any", "Histórico cardiometabólico pré-2022"),
]

# Features extras contínuas pré-alta/alta para o HistGradientBoosting (mantendo ZERO vazamento)
HGB_EXTRA_FEATURES = ["qt_diarias_ep", "n_pre_sih", "n_pre_sia_months", "bmi_pre_only"]


def prepare_ml_features(df: pd.DataFrame) -> pd.DataFrame:
    d = df.copy()
    d["raca_negra"] = d["raca_cor"].isin(["PRETA", "PARDA"]).astype(int)
    d["reg_nordeste"] = (d["regiao_res"] == "Nordeste").astype(int)
    d["reg_norte"] = (d["regiao_res"] == "Norte").astype(int)
    d["reg_sul"] = (d["regiao_res"] == "Sul").astype(int)
    d["reg_centro_oeste"] = (d["regiao_res"] == "Centro-Oeste").astype(int)
    d["los_gt7d"] = (d["qt_diarias_ep"] > 7).astype(int)
    d["pre_sih_any"] = (d["n_pre_sih"] > 0).astype(int)
    d["dt_saida_dt"] = pd.to_datetime(d["dt_saida"])
    return d


def fit_unscaled_logistic(X_train: pd.DataFrame, y_train: np.ndarray) -> tuple[LogisticRegression, StandardScaler, float, dict[str, float]]:
    """Ajusta LogisticRegression L2 padronizada e reconverte intercepto e betas para a escala original das variáveis."""
    scaler = StandardScaler()
    X_sc = scaler.fit_transform(X_train.astype(float).to_numpy())
    clf = LogisticRegression(C=0.5, max_iter=1000, solver="lbfgs")
    clf.fit(X_sc, y_train)

    # Reconversão exata: logit = b0_sc + sum(b_sc_j * (x_j - mu_j) / sd_j)
    w_raw = clf.coef_[0] / scaler.scale_
    b0_raw = float(clf.intercept_[0] - np.sum(w_raw * scaler.mean_))
    coefs_dict = {col: round(float(w_raw[i]), 5) for i, col in enumerate(X_train.columns)}
    return clf, scaler, round(b0_raw, 5), coefs_dict


def run_predictive_ml(df: pd.DataFrame) -> dict:
    """
    Treina e valida o Escore de Risco na Alta Hospitalar para Reinternação CV / Óbito em 91–365d:
    - Validação Temporal (Treino: altas 2022–2023 -> Teste futuro: altas 2024 até 2024-08-31)
    - Validação Geográfica (Leave-One-Region-Out nas 5 macrorregiões)
    - Calibração por decil + Lift Top 10% + Coeficientes exatos para Calculadora Clínica de Alta
    """
    d = prepare_ml_features(df[df["elig_landmark"] == 1].copy())
    feat_cols = [f[0] for f in DISCHARGE_FEATURES]
    feat_label_map = dict(DISCHARGE_FEATURES)
    hgb_cols = feat_cols + HGB_EXTRA_FEATURES

    # --- 1. Validação Temporal (2022-2023 -> 2024) ---
    train_mask = d["dt_saida_dt"] <= pd.Timestamp("2023-12-31")
    test_mask = d["dt_saida_dt"] >= pd.Timestamp("2024-01-01")
    df_tr = d[train_mask].copy()
    df_te = d[test_mask].copy()

    y_tr = df_tr["cv_event_91_365"].astype(int).to_numpy()
    y_te = df_te["cv_event_91_365"].astype(int).to_numpy()

    clf_lr, sc_lr, _, _ = fit_unscaled_logistic(df_tr[feat_cols], y_tr)
    p_lr_te = clf_lr.predict_proba(sc_lr.transform(df_te[feat_cols].astype(float).to_numpy()))[:, 1]

    hgb = HistGradientBoostingClassifier(
        max_iter=200,
        learning_rate=0.04,
        max_depth=4,
        min_samples_leaf=50,
        l2_regularization=5.0,
        random_state=42,
    )
    hgb.fit(df_tr[hgb_cols].astype(float), y_tr)
    p_hgb_te = hgb.predict_proba(df_te[hgb_cols].astype(float))[:, 1]

    lr_auc = float(roc_auc_score(y_te, p_lr_te))
    lr_pr = float(average_precision_score(y_te, p_lr_te))
    lr_brier = float(brier_score_loss(y_te, p_lr_te))

    hgb_auc = float(roc_auc_score(y_te, p_hgb_te))
    hgb_pr = float(average_precision_score(y_te, p_hgb_te))
    hgb_brier = float(brier_score_loss(y_te, p_hgb_te))

    # Calibração e Lift por decil no conjunto temporal futuro (usando Logistic interpretável da Calculadora)
    te_eval = pd.DataFrame({"y": y_te, "p": p_lr_te, "p_hgb": p_hgb_te})
    te_eval["decile"] = pd.qcut(te_eval["p"].rank(method="first"), 10, labels=list(range(1, 11))).astype(int)

    cal_deciles = []
    for dec in range(1, 11):
        gd = te_eval[te_eval["decile"] == dec]
        cal_deciles.append({
            "decile": int(dec),
            "pred_mean": round(100.0 * float(gd["p"].mean()), 2),
            "obs_rate": round(100.0 * float(gd["y"].mean()), 2),
            "n": int(len(gd)),
        })

    base_rate = float(y_te.mean())
    top_d = te_eval[te_eval["decile"] == 10]
    top_rate = float(top_d["y"].mean())
    top_lift = top_rate / base_rate if base_rate > 0 else 1.0
    top_capture = 100.0 * float(top_d["y"].sum()) / max(1.0, float(te_eval["y"].sum()))

    temporal_val = {
        "train_period": "2022-01 a 2023-12",
        "test_period": "2024-01 a 2024-08",
        "n_train": int(len(df_tr)),
        "n_test": int(len(df_te)),
        "logistic_auroc": round(lr_auc, 4),
        "logistic_pr_auc": round(lr_pr, 4),
        "logistic_brier": round(lr_brier, 4),
        "hgb_auroc": round(hgb_auc, 4),
        "hgb_pr_auc": round(hgb_pr, 4),
        "hgb_brier": round(hgb_brier, 4),
        "base_rate": round(100.0 * base_rate, 2),
        "top_decile_rate": round(100.0 * top_rate, 2),
        "top_decile_lift": round(top_lift, 2),
        "top_decile_event_capture_pct": round(top_capture, 2),
    }
    print(f"[ML TEMPORAL] Logistic AUROC={lr_auc:.4f}, PR-AUC={lr_pr:.4f}, Brier={lr_brier:.4f} | HGB AUROC={hgb_auc:.4f} | Top10% Lift={top_lift:.2f}x ({top_capture:.1f}% events)")

    # --- 2. Validação Geográfica (Leave-One-Region-Out nas 5 regiões) ---
    geo_val = []
    # Excluir dummies regionais no LORO para testar generalização pura de variáveis clínicas!
    clin_cols = [c for c in feat_cols if not c.startswith("reg_")]
    for reg in ["Sudeste", "Sul", "Nordeste", "Centro-Oeste", "Norte"]:
        d_tr_g = d[d["regiao_res"] != reg]
        d_te_g = d[d["regiao_res"] == reg]
        y_tr_g = d_tr_g["cv_event_91_365"].astype(int).to_numpy()
        y_te_g = d_te_g["cv_event_91_365"].astype(int).to_numpy()

        clf_g, sc_g, _, _ = fit_unscaled_logistic(d_tr_g[clin_cols], y_tr_g)
        p_g = clf_g.predict_proba(sc_g.transform(d_te_g[clin_cols].astype(float).to_numpy()))[:, 1]
        geo_val.append({
            "held_out_region": reg,
            "n_test": int(len(d_te_g)),
            "auroc": round(float(roc_auc_score(y_te_g, p_g)), 4),
            "pr_auc": round(float(average_precision_score(y_te_g, p_g)), 4),
            "brier": round(float(brier_score_loss(y_te_g, p_g)), 4),
        })
    print("[ML LORO GEOGRAPHIC]")
    for g in geo_val:
        print(f"   {g['held_out_region']:13s} (n={g['n_test']:,}): AUROC={g['auroc']:.4f}, PR-AUC={g['pr_auc']:.4f}, Brier={g['brier']:.4f}")

    # --- 3. Importância de Variáveis (Permutation Importance na validação temporal) ---
    perm = permutation_importance(
        clf_lr,
        sc_lr.transform(df_te[feat_cols].astype(float).to_numpy()),
        y_te,
        scoring="roc_auc",
        n_repeats=15,
        random_state=42,
    )
    feat_imp = []
    for i, col in enumerate(feat_cols):
        imp_val = max(0.0, float(perm.importances_mean[i]))
        feat_imp.append({
            "feature": col,
            "label": feat_label_map[col],
            "importance": round(imp_val * 100.0, 3),  # queda em pontos percentuais de AUROC (x100)
        })
    feat_imp.sort(key=lambda r: r["importance"], reverse=True)

    # --- 4. Calculadora Clínica de Alta (ajustada na coorte Landmark completa 2022–2024) ---
    y_full = d["cv_event_91_365"].astype(int).to_numpy()
    clf_full, sc_full, b0_raw, coefs_raw = fit_unscaled_logistic(d[feat_cols], y_full)
    p_full = clf_full.predict_proba(sc_full.transform(d[feat_cols].astype(float).to_numpy()))[:, 1]

    # Verificação exata da reconversão (máx erro absoluto entre predict_proba e fórmula JS direta)
    logits_check = b0_raw + np.sum(
        np.column_stack([d[c].astype(float).to_numpy() * coefs_raw[c] for c in feat_cols]),
        axis=1,
    )
    p_check = 1.0 / (1.0 + np.exp(-logits_check))
    max_err = float(np.max(np.abs(p_full - p_check)))
    assert max_err < 1e-3, f"Erro na reconversão de coeficientes da calculadora: {max_err}"
    print(f"[CALCULATOR] Raw-unit formula verified (max diff vs sklearn predict_proba = {max_err:.6f})")

    low_max = round(100.0 * float(np.percentile(p_full, 40)), 1)
    mod_max = round(100.0 * float(np.percentile(p_full, 75)), 1)

    discharge_calculator = {
        "intercept": b0_raw,
        "coefficients": coefs_raw,
        "risk_thresholds": {
            "low_max": low_max,
            "moderate_max": mod_max,
        },
    }

    # Export tabela ML validation
    ml_rows = [
        {"validation": "Temporal (2022–2023 -> 2024)", "model": "LogisticRegression (L2)", "scope": "Brasil",
         "n_test": temporal_val["n_test"], "auroc": temporal_val["logistic_auroc"],
         "pr_auc": temporal_val["logistic_pr_auc"], "brier": temporal_val["logistic_brier"],
         "top10_lift": temporal_val["top_decile_lift"], "top10_capture_pct": temporal_val["top_decile_event_capture_pct"]},
        {"validation": "Temporal (2022–2023 -> 2024)", "model": "HistGradientBoosting", "scope": "Brasil",
         "n_test": temporal_val["n_test"], "auroc": temporal_val["hgb_auroc"],
         "pr_auc": temporal_val["hgb_pr_auc"], "brier": temporal_val["hgb_brier"],
         "top10_lift": round(float(te_eval.loc[pd.qcut(te_eval["p_hgb"].rank(method="first"), 10, labels=False) == 9, "y"].mean() / base_rate), 2),
         "top10_capture_pct": round(100.0 * float(te_eval.loc[pd.qcut(te_eval["p_hgb"].rank(method="first"), 10, labels=False) == 9, "y"].sum() / max(1, te_eval["y"].sum())), 2)},
    ]
    for g in geo_val:
        ml_rows.append({
            "validation": "Geográfica (Leave-One-Region-Out)", "model": "LogisticRegression (Clínico)",
            "scope": g["held_out_region"], "n_test": g["n_test"], "auroc": g["auroc"],
            "pr_auc": g["pr_auc"], "brier": g["brier"], "top10_lift": None, "top10_capture_pct": None,
        })
    pd.DataFrame(ml_rows).to_csv(OUT_TABLES / "table9_ml_validation.csv", index=False)
    print(f"[TABLE 9] Saved -> {OUT_TABLES / 'table9_ml_validation.csv'}")

    return {
        "temporal_validation": temporal_val,
        "geographic_validation": geo_val,
        "calibration_deciles": cal_deciles,
        "feature_importance": feat_imp[:12],
        "discharge_calculator": discharge_calculator,
    }


# ---------------------------------------------------------------------------
# Motor de Custos Diretos SUS & Parâmetros do Simulador Contrafactual
# ---------------------------------------------------------------------------
def build_costs_and_simulator(df: pd.DataFrame, part2: dict) -> tuple[dict, pd.DataFrame]:
    # Duração em anos da janela de altas elegíveis 90d (2022-01-01 até 2025-06-02 = 1248 dias = 3.417 anos)
    years_90d = (pd.Timestamp("2025-06-02") - pd.Timestamp("2022-01-01")).days / 365.25

    by_id = {r["id"]: r for r in part2["models_forest_full"]}
    # Ancoragem conservadora: RR observado na coorte crônica pré-2022 (pre2022_stent_dual, N=3.461, Dual vs 0)
    # em paralelo ao benchmark RCT conservador (0.72) — evitando exagerar economia com o aOR=0.44 da coorte bruta!
    rr_pq = float(by_id["pre2022_stent_dual"]["rr_gcomp"])
    rr_hf = float(by_id["lm_logit_stent_inc_hf"]["rr_gcomp"])
    rr_death = float(by_id["lm_logit_stent_death"]["rr_gcomp"])

    g90 = df[df["elig_90d"] == 1]
    g_lm = df[df["elig_landmark"] == 1]

    # Tabela 8: custos por fase + por região + parâmetros do simulador
    cost_rows = []
    # 1) Por fase clínica (deduplicado por AIH)
    phases = [
        ("Fase 1: AIH Índice de IAM (todos pacientes)", df["val_idx"]),
        ("Fase 2: Transferências Agudas 0–7d (entre transferidos)", df.loc[df["had_transfer_0_7d"] == 1, "val_transfer_0_7d"]),
        ("Fase 3: Reinternações 8–90d (entre reinternados 8–90d)", df.loc[df["readm_cost_8_90d"] > 0, "readm_cost_8_90d"]),
        ("Fase 4a: Reinternações CV Landmark 91–365d (entre eventos CV)", g_lm.loc[g_lm["cv_readm_cost_91_365"] > 0, "cv_readm_cost_91_365"]),
        ("Fase 4b: Reinternações CV Landmark 91–365d — Pós-Stent 0 pilares", g_lm.loc[(g_lm["has_stent"] == 1) & (g_lm["n_pillars_strict_90d"] == 0), "cv_readm_cost_91_365"]),
        ("Fase 4c: Reinternações CV Landmark 91–365d — Pós-Stent 3 pilares", g_lm.loc[(g_lm["has_stent"] == 1) & (g_lm["n_pillars_strict_90d"] == 3), "cv_readm_cost_91_365"]),
    ]
    for lbl, s in phases:
        cost_rows.append({
            "section": "Fases Clínicas",
            "scope": lbl,
            "n": int(len(s)),
            "total_cost_brl_m": round(float(s.sum()) / 1e6, 2),
            "mean_cost_brl": round(float(s.mean()), 2),
            "median_iqr_brl": fmt_med_iqr(s, 0),
        })

    # 2) Parâmetros por Região + Brasil para Simulador Contrafactual
    sim_regions = []
    for scope in ["Brasil", "Sudeste", "Sul", "Nordeste", "Centro-Oeste", "Norte"]:
        sub_90 = g90 if scope == "Brasil" else g90[g90["regiao_res"] == scope]
        sub_st90 = sub_90[sub_90["has_stent"] == 1]
        sub_lm = g_lm if scope == "Brasil" else g_lm[g_lm["regiao_res"] == scope]
        sub_st_lm = sub_lm[sub_lm["has_stent"] == 1]
        sub_st_lm_0 = sub_st_lm[sub_st_lm["n_ceaf_drugs_90d"] == 0]

        ann_post_stent = int(round(len(sub_st90) / years_90d))
        ann_all_iam = int(round(len(sub_90) / years_90d))
        curr_dual = round(100.0 * float((sub_st90["n_ceaf_drugs_90d"] == 2).mean()), 2)
        curr_zero_drug = round(100.0 * float((sub_st90["n_ceaf_drugs_90d"] == 0).mean()), 2)
        # Mitigação de pequenas células (<10) nas taxas basais do simulador por região:
        # se k regional em 1..9, usa shrink conservador para taxa basal nacional (sem expor célula <10!)
        nat_st_0 = g_lm[(g_lm["has_stent"] == 1) & (g_lm["n_ceaf_drugs_90d"] == 0)]
        k_cv, n0 = int(sub_st_lm_0["cv_event_91_365"].sum()), len(sub_st_lm_0)
        k_hf = int(sub_st_lm_0["hf_91_365"].sum())
        k_dt = int(sub_st_lm_0["hosp_death_91_365"].sum())
        base_cv = round(100.0 * float(k_cv / n0), 2) if (n0 >= 10 and (k_cv == 0 or k_cv >= 10)) else round(100.0 * float(nat_st_0["cv_event_91_365"].mean()), 2)
        base_hf = round(100.0 * float(k_hf / n0), 2) if (n0 >= 10 and (k_hf == 0 or k_hf >= 10)) else round(100.0 * float(nat_st_0["hf_91_365"].mean()), 2)
        base_death = round(100.0 * float(k_dt / n0), 2) if (n0 >= 10 and (k_dt == 0 or k_dt >= 10)) else round(100.0 * float(nat_st_0["hosp_death_91_365"].mean()), 2)

        # Custo médio de uma reinternação CV (entre pacientes que tiveram evento CV em 91-365d)
        ev_costs = sub_lm.loc[sub_lm["cv_readm_cost_91_365"] > 0, "cv_readm_cost_91_365"]
        mean_ev_cost = round(float(ev_costs.mean()), 2) if len(ev_costs) >= 10 else round(float(g_lm.loc[g_lm["cv_readm_cost_91_365"] > 0, "cv_readm_cost_91_365"].mean()), 2)

        sim_regions.append({
            "scope": scope,
            "annual_post_stent_survivors": ann_post_stent,
            "annual_all_iam_survivors": ann_all_iam,
            "current_dual_pct": curr_dual,
            "current_zero_drug_pct": curr_zero_drug,
            "baseline_cv_readm_0drug": base_cv,
            "baseline_hf_0drug": base_hf,
            "baseline_death_0drug": base_death,
            "mean_readm_cost_brl": mean_ev_cost,
        })
        cost_rows.append({
            "section": "Simulador Regional (Anualizado)",
            "scope": scope,
            "n": ann_post_stent,
            "total_cost_brl_m": round(float(sub_lm["cv_readm_cost_91_365"].sum()) / 1e6, 2),
            "mean_cost_brl": mean_ev_cost,
            "median_iqr_brl": fmt_med_iqr(ev_costs, 0),
        })

    simulator_params = {
        "default_monthly_ceaf_cost_brl": 32.0,
        "treatment_months": 12,
        "rr_observed_prequal_dual": round(rr_pq, 3),
        "rr_conservative_rct_dual": 0.72,
        "rr_hf_dual": round(rr_hf, 3),
        "rr_death_dual": round(rr_death, 3),
        "regions": sim_regions,
    }

    t8 = pd.DataFrame(cost_rows)
    t8.to_csv(OUT_TABLES / "table8_costs_and_simulator.csv", index=False)
    print(f"[TABLE 8] Saved -> {OUT_TABLES / 'table8_costs_and_simulator.csv'}")
    return simulator_params, t8


def clean_nan(obj):
    """Converte NaN/np.floating/np.integer para tipos JSON nativos seguros."""
    if isinstance(obj, dict):
        return {k: clean_nan(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [clean_nan(v) for v in obj]
    if isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    if isinstance(obj, (np.integer, int)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        if math.isnan(obj) or math.isinf(obj):
            return None
        return float(obj)
    return obj


def validate_against_schema(data: dict) -> None:
    """Valida todas as chaves obrigatórias de topo e propriedades declaradas em docs/dashboard_schema.json."""
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema = json.load(f)
    missing_top = [k for k in schema["required"] if k not in data]
    assert not missing_top, f"Chaves obrigatórias ausentes no JSON: {missing_top}"

    # Verifica subchaves de cada seção objeto
    for sec, spec in schema["properties"].items():
        if spec.get("type") == "object" and "properties" in spec:
            expected_keys = set(spec["properties"].keys())
            actual_keys = set(data[sec].keys())
            missing = expected_keys - actual_keys
            assert not missing, f"Seção '{sec}' faltando chaves do schema: {missing}"
        elif spec.get("type") == "array" and "properties" in spec.get("items", {}):
            expected_keys = set(spec["items"]["properties"].keys())
            for idx, item in enumerate(data[sec]):
                missing = expected_keys - set(item.keys())
                assert not missing, f"Seção '{sec}[{idx}]' faltando chaves do schema: {missing}"

    # Regra 3: Asserção programática ZERO contagens inteiras 1..9!
    assert_no_small_counts_json(data)
    print("[SCHEMA & PRIVACY VALIDATION] PASSED 100% — All 14 required sections match schema AND zero small counts (1–9) exist!")


def main() -> None:
    df = pd.read_parquet(DATA_PROC / "iam_cohort.parquet")
    with open(DATA_PROC / "analysis_results_part2.json", "r", encoding="utf-8") as f:
        part2 = json.load(f)
    with open(DATA_PROC / "etl_audit_summary.json", "r", encoding="utf-8") as f:
        etl_audit = json.load(f)

    # 1. Predictive ML
    predictive_ml = run_predictive_ml(df)

    # 2. Costs & Simulator
    simulator_params, _ = build_costs_and_simulator(df, part2)

    # 3. Data Quality Audit section
    df_comp = pd.read_csv(OUT_TABLES / "audit_monthly_completeness.csv")
    monthly_completeness = [
        {
            "ym": str(r["ym"]),
            "sih_iam_aihs": int(r["sih_iam_aihs"]),
            "sia_am_rows": int(r["sia_am_rows"]),
            "censored_zone": bool(r["censored_zone"]),
        }
        for _, r in df_comp.iterrows()
    ]

    df_tr = pd.read_csv(OUT_TABLES / "audit_transfer_split.csv")
    transfer_split = [
        {
            "window": str(r["window"]),
            "label": str(r["label"]),
            "n_aihs": int(r["n_aihs"]),
            "stent_pct": round(float(r["stent_pct"]), 2),
            "cost_brl_m": round(float(r["cost_brl_m"]), 2),
            "is_acute_transfer": bool(r["is_acute_transfer"]),
        }
        for _, r in df_tr.iterrows()
    ]

    mc = etl_audit["monthly_completeness_audit"]
    p1 = etl_audit["primary_cohort_2025_08_31"]
    key_checks = [
        {
            "check": "Completude mensal APAC / SIH (2024–2025)",
            "finding": f"Queda de -{mc['sia_am_drop_pct']}% nos registros SIA-AM ({mc['sia_am_peak_2025_08']:,} em 2025-08 -> {mc['sia_am_2025_12']:,} em 2025-12) e -{mc['sih_iam_drop_pct']}% nas AIHs de IAM a partir de 2025-09.",
            "mitigation": "Censura administrativa principal em 2025-08-31 + análise de sensibilidade completa até 2025-12-31.",
        },
        {
            "check": "Deduplicação SIH por atendimento_id",
            "finding": f"{p1['audit_sih_i21_raw_lines']:,} linhas brutas correspondem a {p1['audit_sih_i21_aihs']:,} AIHs únicas de IAM (razão 27,2x); divergência em val_tot_internacao = 0.",
            "mitigation": "Deduplicação obrigatória por atendimento_id antes de qualquer soma financeira ou contagem de internações.",
        },
        {
            "check": "Diagnóstico secundário (cidsec) e look-ahead de comorbidades",
            "finding": "cidsec == '0000' em 100% das AIHs de 2022–2025; flags teve_* de pacientes.parquet agregam eventos futuros (vazamento temporal).",
            "mitigation": "Comorbidades basais construídas estritamente a partir de eventos anteriores ao mês/data do IAM índice (SIA < mês índice; SIH < data índice).",
        },
        {
            "check": "Separação de transferências agudas (Dias 0–7) vs reinternações reais",
            "finding": "12.912 AIHs nos dias 0–7 pós-alta índice apresentam 51,3% de implante de stent (R$ 93,8M) vs 15,7% nos dias 91–365.",
            "mitigation": "Consolidação de transferências ≤7d no episódio agudo e medição de reinternações reais apenas a partir do Dia 8 e Landmark 91–365d.",
        },
        {
            "check": "Viés de colisor na coorte Nexus (entrada por ≥2 eventos CM)",
            "finding": "Pacientes sem evento CM pré-IAM precisam de um evento pós-IAM (exposição ou reinternação) para entrar na base Nexus.",
            "mitigation": f"Subcoorte pré-qualificada (n={part2['kpis_hero']['n_prequal_post_stent']:,} pós-stent com ≥2 datas CM estritamente pré-IAM), IPTW (max |SMD|={part2['iptw_max_smd_weighted']:.3f}), Cox tempo-dependente (Dia 8+) e controle negativo S00–T98.",
        },
        {
            "check": "Limpeza antropométrica (APAC) e privacidade (<10)",
            "finding": "peso_altura.parquet contém zeros, alturas em metros e pesos >300 kg; UFs pequenas (AC, RR) e raça Indígena possuem células <10.",
            "mitigation": "Filtro estrito (peso 25–300 kg, altura 120–230 cm, IMC 12–75) e supressão automática na fonte de toda contagem 1–9 e taxas derivadas.",
        },
    ]

    dashboard_data = {
        "metadata": {
            "project_title": "IAM Prematuro e o Abismo Pós-Stent no SUS (2022–2025)",
            "subtitle": "Evidência de Mundo Real sobre Iniquidades Agudas, Adesão aos 3 Pilares em 90 Dias, Inferência Causal (IPTW/Pré-Qualificado/Tempo-Dependente) e Simulação de Impacto no SUS",
            "team_name": "Time 24 — 24 socorra!",
            "authors": [
                {"name": "Cássio Oliveira Cardoso", "institution": "FMUSP (5º ano)", "role": "Co-autor · Epidemiologia Clínica & Modelagem RWE"},
                {"name": "Evandro Rorato Maciel Neubern Souza", "institution": "FAMEMA (3º ano)", "role": "Co-autor · Análise de Dados & Saúde Pública"},
            ],
            "cohort_window": "2022-01-01 a 2025-08-31",
            "administrative_censoring": "2025-08-31",
            "landmark_days": 90,
            "suppression_threshold": 10,
            "citations": [
                "Oliveira JCB, Sarmento TTR, Rocha DMUP, et al. Nexus: A Deterministic Linkage Framework for Constructing Longitudinal Real-World Data in Brazil's Public Health System. Pharmacoepidemiol Drug Saf. 2026;35(6):e70391. doi:10.1002/pds.70391",
                "Fletcher RH, Fletcher SW, Fletcher GS. Epidemiologia Clínica: Elementos Essenciais. 5ª ed. Porto Alegre: Artmed; 2014.",
                "Dancey CP, Reidy J. Estatística sem Matemática para Psicologia. 7ª ed. Porto Alegre: Penso; 2019.",
                "Louzada F, Ferreira PH, Ramos PL. Estatística Básica com Suporte Computacional. São Carlos: Ed. dos Autores; 2026.",
                "VanderWeele TJ, Ding P. Sensitivity Analysis in Observational Research: Introducing the E-Value. Ann Intern Med. 2017;167(4):268-274.",
            ],
            "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
        "kpis_hero": part2["kpis_hero"],
        "data_quality_audit": {
            "monthly_completeness": monthly_completeness,
            "transfer_split": transfer_split,
            "key_checks": key_checks,
        },
        "age_sex_profile": part2["age_sex_profile"],
        "race_equity": part2["race_equity"],
        "geo_region": part2["geo_region"],
        "geo_uf": part2["geo_uf"],
        "care_cascade": part2["care_cascade"],
        "survival_km": part2["survival_km"],
        "models_forest": part2["models_forest"],
        "iptw_balance": part2["iptw_balance"],
        "predictive_ml": predictive_ml,
        "simulator_params": simulator_params,
        "sim_mortality_module": {
            "available": False,
            "source_note": "Módulo SIM (mortalidade extra-hospitalar) não disponível na base Nexus Cardiometabólico (restrita a SIH/SUS e SIA/SUS), e a API pública do OpenDATASUS retornou erro HTTP 403 durante a coleta. Como mitigação metodológica, executamos análise de sensibilidade restrita a pacientes com sobrevida comprovada no SUS após 365 dias ou óbito intra-hospitalar registrado (contact_after_365).",
            "years": "N/A",
            "total_i21_deaths": None,
            "by_age": [],
        },
    }

    dashboard_data = clean_nan(dashboard_data)
    validate_against_schema(dashboard_data)

    out_json = OUT_DASH / "dashboard_data.json"
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(dashboard_data, f, indent=2, ensure_ascii=False)
    print(f"[EXPORT] Validated JSON saved -> {out_json} ({out_json.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
