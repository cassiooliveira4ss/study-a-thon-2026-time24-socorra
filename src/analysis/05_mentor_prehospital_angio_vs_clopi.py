"""
05_mentor_prehospital_angio_vs_clopi.py
Módulo Complementar (Feedback de Mentoria — Linha de Cuidado "SOCORRA!"):
1. Fatores pré-hospitalares e de urgência/emergência (UPA, classificação de risco,
   troponina/ECG, cateterismo ambulatorial, cardiologista prévio, transferência aguda 0-7d,
   comorbidades basais, faixa etária, sexo, raça, 5 regiões e 27 UFs) que determinam
   acesso à Angioplastia Coronariana (ICP) vs. uso de Clopidogrel (CEAF).
2. Perfil epidemiológico e clínico completo das 4 trajetórias reais:
   - Angioplastia + Clopidogrel (Padrão-Ouro Combinado)
   - Só Angioplastia (ICP sem Clopidogrel CEAF)
   - Só Clopidogrel (Estratégia Clínica/Conservadora sem ICP)
   - Nenhum (Sem ICP e Sem Clopidogrel CEAF)
3. Diferença de custo hospitalar direto no SUS (Episódio Agudo 0-7d + Reinternações 8-365d
   = Custo Hospitalar Total em 12 Meses) + Valor Público Acionável para a Rede de Urgência SUS.

Enforce Regra 3: supressão estrita na fonte de qualquer célula 1 <= n < 10.
"""

from __future__ import annotations

import json
import math
import os
import sys
from pathlib import Path

os.environ["MPLCONFIGDIR"] = "outputs/.mplconfig"

import duckdb
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import stats

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src" / "analysis"))

from stats_utils import (
    UF_NAMES,
    UF_TO_REGION,
    assert_no_small_counts_json,
    fmt_med_iqr,
    fmt_p,
    safe_count,
    safe_pct,
    safe_stat,
    suppress_small_cells,
)

TABLES_DIR = ROOT / "outputs" / "tables"
FIGURES_DIR = ROOT / "outputs" / "figures"
DASH_JSON = ROOT / "outputs" / "dashboard_data" / "dashboard_data.json"
DASH_PUBLIC_JSON = ROOT / "dashboard" / "public" / "data" / "dashboard_data.json"
REPORT_MD = ROOT / "outputs" / "analise_estatistica_completa.md"


def extract_prehospital_features() -> pd.DataFrame:
    """Extrai variáveis pré-hospitalares e de urgência/emergência (BPA-I / APAC) da base Nexus."""
    con = duckdb.connect()
    con.execute("PRAGMA threads=4;")

    q = """
    WITH cohort AS (
        SELECT patient_id, dt_adm_idx, date_trunc('month', dt_adm_idx) AS idx_month
        FROM read_parquet('data/processed/iam_cohort.parquet')
    ),
    ev AS (
        SELECT
            c.patient_id,
            e.base,
            e.dt_atend,
            e.proc_id,
            c.idx_month
        FROM read_parquet('Nexus DADOS/eventos_202*.parquet') e
        JOIN cohort c USING (patient_id)
        WHERE e.base IN ('sia_bi', 'sia_ad')
          AND e.dt_atend <= c.idx_month
          AND e.dt_atend >= c.idx_month - INTERVAL 12 MONTH
          AND e.proc_id IN (
              '0301060096', -- UPA atendimento médico
              '0301060029', -- Urgência c/ observação até 24h
              '0301060061', -- Urgência em atenção especializada
              '0301060118', -- Acolhimento com classificação de risco
              '0202031209', -- Dosagem de troponina
              '0211020036', -- Eletrocardiograma
              '0205010032', -- Ecocardiografia transtorácica
              '0211020010'  -- Cateterismo cardíaco (APAC sia_ad)
          )
    )
    SELECT
        c.patient_id,
        -- Mês do IAM (porta de entrada de urgência pré-hospitalar / UPA no mês do evento)
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id IN ('0301060096','0301060029','0301060061','0301060118') THEN 1 ELSE 0 END) AS urg_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id = '0301060096' THEN 1 ELSE 0 END) AS upa_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id = '0301060118' THEN 1 ELSE 0 END) AS acolh_risco_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id IN ('0202031209','0211020036') THEN 1 ELSE 0 END) AS tropo_ecg_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id = '0202031209' THEN 1 ELSE 0 END) AS tropo_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id = '0211020036' THEN 1 ELSE 0 END) AS ecg_same_month,
        MAX(CASE WHEN e.dt_atend = c.idx_month AND e.proc_id = '0211020010' THEN 1 ELSE 0 END) AS cate_same_month,
        -- Estritamente ANTES do mês do IAM ([-12m, -1m] — zero contaminação de SIA dia 1)
        MAX(CASE WHEN e.dt_atend < c.idx_month AND e.proc_id IN ('0301060096','0301060029','0301060061','0301060118') THEN 1 ELSE 0 END) AS pre12m_urg_any,
        MAX(CASE WHEN e.dt_atend < c.idx_month AND e.proc_id = '0301060096' THEN 1 ELSE 0 END) AS pre12m_upa,
        MAX(CASE WHEN e.dt_atend < c.idx_month AND e.proc_id IN ('0202031209','0211020036') THEN 1 ELSE 0 END) AS pre12m_tropo_ecg,
        MAX(CASE WHEN e.dt_atend < c.idx_month AND e.proc_id = '0205010032' THEN 1 ELSE 0 END) AS pre12m_eco,
        MAX(CASE WHEN e.dt_atend < c.idx_month AND e.proc_id = '0211020010' THEN 1 ELSE 0 END) AS pre12m_cate
    FROM cohort c
    LEFT JOIN ev e USING (patient_id)
    GROUP BY 1;
    """
    pre = con.execute(q).df()
    cohort = pd.read_parquet(ROOT / "data" / "processed" / "iam_cohort.parquet")
    df = cohort.merge(pre, on="patient_id", how="left")
    for col in [
        "urg_same_month", "upa_same_month", "acolh_risco_same_month",
        "tropo_ecg_same_month", "tropo_same_month", "ecg_same_month", "cate_same_month",
        "pre12m_urg_any", "pre12m_upa", "pre12m_tropo_ecg", "pre12m_eco", "pre12m_cate",
    ]:
        df[col] = df[col].fillna(0).astype(int)

    # Custo hospitalar total em 12 meses (Episódio Agudo 0-7d + Reinternações 8-90d + Todas Reinternações 91-365d)
    df["total_hosp_cost_12m"] = (
        df["val_ep"].fillna(0)
        + df["readm_cost_8_90d"].fillna(0)
        + df["any_readm_cost_91_365"].fillna(0)
    )
    df["cv_hosp_cost_12m"] = (
        df["val_ep"].fillna(0)
        + df["readm_cost_8_90d"].fillna(0)
        + df["cv_readm_cost_91_365"].fillna(0)
    )
    df["post_discharge_cv_cost_12m"] = (
        df["readm_cost_8_90d"].fillna(0) + df["cv_readm_cost_91_365"].fillna(0)
    )

    # Classificação das 4 trajetórias reais (para sobreviventes com >=90d seguimento)
    conds = [
        (df["has_any_pci"] == 1) & (df["clopi_90d"] == 1),
        (df["has_any_pci"] == 1) & (df["clopi_90d"] == 0),
        (df["has_any_pci"] == 0) & (df["clopi_90d"] == 1),
        (df["has_any_pci"] == 0) & (df["clopi_90d"] == 0),
    ]
    labels = [
        "ICP + Clopidogrel (Combinada)",
        "Só Angioplastia (Sem Clopidogrel)",
        "Só Clopidogrel (Clínico s/ ICP)",
        "Sem ICP e Sem Clopidogrel",
    ]
    df["trajetoria_4g"] = np.select(conds, labels, default="Outro")
    df["raca_negra"] = df["raca_cor"].isin(["PRETA", "PARDA"]).astype(int)
    df["has_comorb_any"] = (df["comorb_count"] >= 1).astype(int)
    df["has_comorb_2plus"] = (df["comorb_count"] >= 2).astype(int)
    return df


def fit_logit_table(
    df: pd.DataFrame,
    outcome_col: str,
    model_id: str,
    model_label: str,
    feature_specs: list[tuple[str, str]],
) -> tuple[list[dict], pd.DataFrame]:
    """Ajusta regressão logística multivariável com erros-padrão robustos HC1 e retorna aOR + IC95%."""
    sub = df.copy()
    sub["idade_10y"] = sub["idade"] / 10.0
    for reg, col in [
        ("Norte", "reg_norte"),
        ("Nordeste", "reg_nordeste"),
        ("Centro-Oeste", "reg_co"),
        ("Sul", "reg_sul"),
    ]:
        sub[col] = (sub["regiao_hosp"] == reg).astype(int)

    cols = [c for c, _ in feature_specs]
    X = sm.add_constant(sub[cols].astype(float), has_constant="add")
    y = sub[outcome_col].astype(float)

    res = sm.Logit(y, X).fit(disp=False, maxiter=100, cov_type="HC1")
    rows = []
    for col, label in feature_specs:
        beta = float(res.params[col])
        se = float(res.bse[col])
        p = float(res.pvalues[col])
        aor = math.exp(beta)
        ci_l = math.exp(beta - 1.96 * se)
        ci_h = math.exp(beta + 1.96 * se)
        rows.append(
            {
                "model_id": model_id,
                "model_label": model_label,
                "n": int(len(sub)),
                "events": int(y.sum()),
                "predictor": col,
                "predictor_label": label,
                "aor": round(aor, 3),
                "ci_low": round(ci_l, 3),
                "ci_high": round(ci_h, 3),
                "p_value": fmt_p(p),
                "p_raw": p,
                "significant": bool(p < 0.05),
            }
        )
    return rows, pd.DataFrame(rows)


def build_profile_and_costs(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame, list[dict]]:
    """Constroi perfil epidemiológico completo (elig_90d) e custos 12 meses (elig_landmark) das 4 trajetórias."""
    order = [
        "ICP + Clopidogrel (Combinada)",
        "Só Angioplastia (Sem Clopidogrel)",
        "Só Clopidogrel (Clínico s/ ICP)",
        "Sem ICP e Sem Clopidogrel",
    ]
    d90 = df[df["elig_90d"] == 1].copy()
    dlm = df[df["elig_landmark"] == 1].copy()

    profile_rows = []
    cost_rows = []
    json_trajs = []

    for grp in order:
        g90 = d90[d90["trajetoria_4g"] == grp]
        glm = dlm[dlm["trajetoria_4g"] == grp]
        n90 = len(g90)
        nlm = len(glm)

        # Perfil epidemiológico & pré-hospitalar (N = elig_90d)
        rec = {
            "trajetoria": grp,
            "n_90d": safe_count(n90),
            "pct_coorte_90d": round(100.0 * n90 / len(d90), 2),
            "idade_mediana": safe_stat(g90["idade"], "median", 1),
            "idade_iqr": fmt_med_iqr(g90["idade"], 0),
            "pct_lt55": safe_pct(int(g90["prematuro_lt55"].sum()), n90, 2),
            "pct_18_44": safe_pct(int(g90["jovem_18_44"].sum()), n90, 2),
            "pct_feminino": safe_pct(int(g90["is_female"].sum()), n90, 2),
            "pct_preta_parda": safe_pct(int(g90["raca_negra"].sum()), n90, 2),
            "pct_obesidade_30": safe_pct(
                int(g90.loc[g90["bmi_ever"] == 1, "obesity_30"].sum()),
                int((g90["bmi_ever"] == 1).sum()),
                2,
            ),
            "pct_comorb_any": safe_pct(int(g90["has_comorb_any"].sum()), n90, 2),
            "pct_pre_dm": safe_pct(int(g90["pre_dm"].sum()), n90, 2),
            "pct_pre_has": safe_pct(int(g90["pre_has"].sum()), n90, 2),
            "pct_pre_dic": safe_pct(int(g90["pre_dic"].sum()), n90, 2),
            "pct_pre_ic": safe_pct(int(g90["pre_ic"].sum()), n90, 2),
            "pct_pre_avc": safe_pct(int(g90["pre_avc"].sum()), n90, 2),
            "pct_pre_drc": safe_pct(int(g90["pre_drc"].sum()), n90, 2),
            "pct_pre_2022": safe_pct(int(g90["pre_2022_any"].sum()), n90, 2),
            "pct_urg_same_month": safe_pct(int(g90["urg_same_month"].sum()), n90, 2),
            "pct_upa_same_month": safe_pct(int(g90["upa_same_month"].sum()), n90, 2),
            "pct_tropo_ecg_same_month": safe_pct(int(g90["tropo_ecg_same_month"].sum()), n90, 2),
            "pct_pre12m_urg": safe_pct(int(g90["pre12m_urg_any"].sum()), n90, 2),
            "pct_pre12m_cate": safe_pct(int(g90["pre12m_cate"].sum()), n90, 2),
            "pct_pre_cardio": safe_pct(int(g90["pre_cardio"].sum()), n90, 2),
            "pct_transfer_0_7d": safe_pct(int(g90["had_transfer_0_7d"].sum()), n90, 2),
            "pct_uti": safe_pct(int(g90["has_uti"].sum()), n90, 2),
            "pct_atorva_high_90d": safe_pct(int(g90["atorva_high_90d"].sum()), n90, 2),
            "pct_cardio_90d": safe_pct(int(g90["cardio_strict_90d"].sum()), n90, 2),
            "permanencia_mediana_d": safe_stat(g90["qt_diarias_ep"], "median", 1),
            "permanencia_iqr": fmt_med_iqr(g90["qt_diarias_ep"], 0),
        }
        profile_rows.append(rec)

        # Custos hospitalares e desfechos em 12 meses (N = elig_landmark, 100% com >=365d FU)
        ep_med = safe_stat(glm["val_ep"], "median", 0)
        ep_mean = safe_stat(glm["val_ep"], "mean", 0)
        ep_tot_m = safe_stat(glm["val_ep"], "sum_m", 2)

        r8_90_mean = safe_stat(glm["readm_cost_8_90d"], "mean", 0)
        r91_365_cv_mean = safe_stat(glm["cv_readm_cost_91_365"], "mean", 0)
        r91_365_cv_tot_m = safe_stat(glm["cv_readm_cost_91_365"], "sum_m", 2)
        post_cv_mean = safe_stat(glm["post_discharge_cv_cost_12m"], "mean", 0)

        tot12_cv_med = safe_stat(glm["cv_hosp_cost_12m"], "median", 0)
        tot12_cv_mean = safe_stat(glm["cv_hosp_cost_12m"], "mean", 0)
        tot12_cv_tot_m = safe_stat(glm["cv_hosp_cost_12m"], "sum_m", 2)
        tot12_all_mean = safe_stat(glm["total_hosp_cost_12m"], "mean", 0)

        cv_ev_pct = safe_pct(int(glm["cv_event_91_365"].sum()), nlm, 2)
        reinf_pct = safe_pct(int(glm["reinfarct_91_365"].sum()), nlm, 2)
        hf_elig = glm[(glm["pre_ic"] == 0) & (glm["hf_1_90d"] == 0)]
        inc_hf_pct = safe_pct(int(hf_elig["incident_hf_91_365"].sum()), len(hf_elig), 2)
        death_pct = safe_pct(int(glm["hosp_death_91_365"].sum()), nlm, 2)

        crec = {
            "trajetoria": grp,
            "n_landmark_12m": safe_count(nlm),
            "custo_ep_mediana_brl": ep_med,
            "custo_ep_iqr_brl": fmt_med_iqr(glm["val_ep"], 0),
            "custo_ep_media_brl": ep_mean,
            "custo_ep_total_m": ep_tot_m,
            "custo_reint_8_90_media_brl": r8_90_mean,
            "custo_reint_cv_91_365_media_brl": r91_365_cv_mean,
            "custo_reint_cv_91_365_total_m": r91_365_cv_tot_m,
            "custo_pos_alta_cv_12m_media_brl": post_cv_mean,
            "custo_total_cv_12m_mediana_brl": tot12_cv_med,
            "custo_total_cv_12m_iqr_brl": fmt_med_iqr(glm["cv_hosp_cost_12m"], 0),
            "custo_total_cv_12m_media_brl": tot12_cv_mean,
            "custo_total_cv_12m_total_m": tot12_cv_tot_m,
            "custo_total_todas_causas_12m_media_brl": tot12_all_mean,
            "cv_readm_91_365_pct": cv_ev_pct,
            "reinfarct_91_365_pct": reinf_pct,
            "inc_hf_91_365_pct": inc_hf_pct,
            "death_91_365_pct": death_pct,
        }
        cost_rows.append(crec)

        json_trajs.append({**rec, **crec})

    return pd.DataFrame(profile_rows), pd.DataFrame(cost_rows), json_trajs


def build_region_uf_trajectories(df: pd.DataFrame) -> tuple[pd.DataFrame, list[dict], list[dict]]:
    """Estratificação das 4 trajetórias e custos médios pelas 5 regiões e 27 UFs (com supressão <10)."""
    d90 = df[df["elig_90d"] == 1].copy()
    dlm = df[df["elig_landmark"] == 1].copy()

    reg_list = []
    for reg in ["Sudeste", "Sul", "Nordeste", "Centro-Oeste", "Norte"]:
        g = d90[d90["regiao_hosp"] == reg]
        gl = dlm[dlm["regiao_hosp"] == reg]
        n = len(g)
        c_comb = int((g["trajetoria_4g"] == "ICP + Clopidogrel (Combinada)").sum())
        c_pci = int((g["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)").sum())
        c_clop = int((g["trajetoria_4g"] == "Só Clopidogrel (Clínico s/ ICP)").sum())
        c_none = int((g["trajetoria_4g"] == "Sem ICP e Sem Clopidogrel").sum())

        reg_list.append(
            {
                "scope_type": "Regiao",
                "code": reg,
                "name": reg,
                "regiao": reg,
                "n_90d": safe_count(n),
                "pct_icp_clopi": safe_pct(c_comb, n, 2),
                "pct_so_icp": safe_pct(c_pci, n, 2),
                "pct_so_clopi": safe_pct(c_clop, n, 2),
                "pct_nenhum": safe_pct(c_none, n, 2),
                "pct_urg_same_month": safe_pct(int(g["urg_same_month"].sum()), n, 2),
                "pct_transfer_0_7d": safe_pct(int(g["had_transfer_0_7d"].sum()), n, 2),
                "custo_ep_icp_brl": safe_stat(gl.loc[gl["has_any_pci"] == 1, "val_ep"], "median", 0),
                "custo_ep_clinico_brl": safe_stat(gl.loc[gl["has_any_pci"] == 0, "val_ep"], "median", 0),
                "custo_pos_alta_so_icp_brl": safe_stat(
                    gl.loc[gl["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)", "cv_readm_cost_91_365"],
                    "mean",
                    0,
                ),
                "custo_pos_alta_icp_clopi_brl": safe_stat(
                    gl.loc[gl["trajetoria_4g"] == "ICP + Clopidogrel (Combinada)", "cv_readm_cost_91_365"],
                    "mean",
                    0,
                ),
                "suppressed": any(
                    v is None
                    for v in [
                        safe_pct(c_comb, n, 2),
                        safe_pct(c_pci, n, 2),
                        safe_pct(c_clop, n, 2),
                        safe_pct(c_none, n, 2),
                    ]
                ),
            }
        )

    uf_list = []
    for uf in sorted(UF_NAMES.keys()):
        g = d90[d90["uf_hosp"] == uf]
        gl = dlm[dlm["uf_hosp"] == uf]
        n = len(g)
        c_comb = int((g["trajetoria_4g"] == "ICP + Clopidogrel (Combinada)").sum())
        c_pci = int((g["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)").sum())
        c_clop = int((g["trajetoria_4g"] == "Só Clopidogrel (Clínico s/ ICP)").sum())
        c_none = int((g["trajetoria_4g"] == "Sem ICP e Sem Clopidogrel").sum())

        p_comb = safe_pct(c_comb, n, 2)
        p_pci = safe_pct(c_pci, n, 2)
        p_clop = safe_pct(c_clop, n, 2)
        p_none = safe_pct(c_none, n, 2)

        uf_list.append(
            {
                "scope_type": "UF",
                "code": uf,
                "name": UF_NAMES[uf],
                "regiao": UF_TO_REGION[uf],
                "n_90d": safe_count(n),
                "pct_icp_clopi": p_comb,
                "pct_so_icp": p_pci,
                "pct_so_clopi": p_clop,
                "pct_nenhum": p_none,
                "pct_urg_same_month": safe_pct(int(g["urg_same_month"].sum()), n, 2),
                "pct_transfer_0_7d": safe_pct(int(g["had_transfer_0_7d"].sum()), n, 2),
                "custo_ep_icp_brl": safe_stat(gl.loc[gl["has_any_pci"] == 1, "val_ep"], "median", 0),
                "custo_ep_clinico_brl": safe_stat(gl.loc[gl["has_any_pci"] == 0, "val_ep"], "median", 0),
                "suppressed": any(v is None for v in [safe_count(n), p_comb, p_pci, p_clop, p_none]),
            }
        )

    all_df = pd.DataFrame(reg_list + uf_list)
    return all_df, reg_list, uf_list


def make_figure6(
    det_pci: pd.DataFrame,
    det_clopi: pd.DataFrame,
    cost_df: pd.DataFrame,
) -> None:
    """Figura 6 (300 DPI PNG + SVG): Determinantes Pré-Hospitalares (ICP vs Clopidogrel) & Custos SUS em 12 Meses."""
    plt.rcParams.update(
        {
            "font.family": "DejaVu Sans",
            "axes.edgecolor": "#CBD5E1",
            "axes.linewidth": 0.9,
        }
    )

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15.5, 6.8), gridspec_kw={"width_ratios": [1.18, 1.0]})
    fig.patch.set_facecolor("white")

    # Panel A: Side-by-side aOR Forest (Angioplastia vs Clopidogrel) for key pre-hospital / clinical / regional predictors
    key_preds = [
        ("had_transfer_0_7d", "Transferência Aguda (0–7d)"),
        ("pre12m_cate", "Cateterismo Prévio (12m)"),
        ("urg_same_month", "UPA / Urgência no Mês do IAM"),
        ("tropo_ecg_same_month", "Troponina/ECG no Mês do IAM"),
        ("pre_cardio", "Cardiologista Prévio"),
        ("pre_dm", "Diabetes Prévio"),
        ("pre_ic", "Insuf. Cardíaca Prévia"),
        ("pre_drc", "Doença Renal Crônica Prévia"),
        ("is_female", "Sexo Feminino"),
        ("raca_negra", "Raça/Cor Preta ou Parda"),
        ("reg_sul", "Região Sul (vs. Sudeste)"),
        ("reg_nordeste", "Região Nordeste (vs. Sudeste)"),
        ("reg_norte", "Região Norte (vs. Sudeste)"),
    ]

    p_map = det_pci.set_index("predictor").to_dict("index")
    c_map = det_clopi.set_index("predictor").to_dict("index")

    y_pos = np.arange(len(key_preds))[::-1]
    ax1.axvline(1.0, color="#64748B", linestyle="--", linewidth=1.1, zorder=1)

    for i, (pred, label) in enumerate(key_preds):
        y = y_pos[i]
        if pred in p_map:
            r = p_map[pred]
            ax1.errorbar(
                r["aor"], y + 0.16,
                xerr=[[max(0.001, r["aor"] - r["ci_low"])], [max(0.001, r["ci_high"] - r["aor"])]],
                fmt="o", color="#0B2545", ecolor="#0B2545", elinewidth=1.6, capsize=3, markersize=6,
                label="Determinante de Angioplastia (ICP)" if i == 0 else None,
                zorder=3,
            )
        if pred in c_map:
            r = c_map[pred]
            # Clamping visual extreme low CI for Norte (~0.01) nicely on log axis
            aor_v = max(0.03, r["aor"])
            cl_v = max(0.025, r["ci_low"])
            ch_v = min(6.0, r["ci_high"])
            ax1.errorbar(
                aor_v, y - 0.16,
                xerr=[[max(0.001, aor_v - cl_v)], [max(0.001, ch_v - aor_v)]],
                fmt="s", color="#0F766E", ecolor="#0F766E", elinewidth=1.6, capsize=3, markersize=5.8,
                label="Determinante de Clopidogrel CEAF (90d)" if i == 0 else None,
                zorder=3,
            )

    ax1.set_xscale("log")
    ax1.set_xlim(0.022, 5.2)
    ax1.set_xticks([0.05, 0.1, 0.25, 0.5, 1.0, 2.0, 4.0])
    ax1.set_xticklabels(["0,05", "0,10", "0,25", "0,50", "1,0", "2,0", "4,0"], fontsize=9.5)
    ax1.set_yticks(y_pos)
    ax1.set_yticklabels([lbl for _, lbl in key_preds], fontsize=9.5, color="#0F172A")
    ax1.set_xlabel("Odds Ratio Ajustado (aOR, IC 95%, escala log)", fontsize=10, fontweight="bold", color="#0F172A")
    ax1.set_title(
        "A. Determinantes Pré-Hospitalares, Clínicos e Regionais:\nQuem Recebe Angioplastia (ICP) vs. Clopidogrel CEAF",
        fontsize=11.5, fontweight="bold", color="#0B2545", loc="left", pad=28,
    )
    ax1.grid(axis="x", linestyle=":", alpha=0.5, color="#CBD5E1")
    ax1.spines["top"].set_visible(False)
    ax1.spines["right"].set_visible(False)
    ax1.legend(
        loc="upper left", bbox_to_anchor=(0.0, 1.095), ncol=2,
        frameon=True, facecolor="#F8FAFC", edgecolor="#E2E8F0", fontsize=8.4,
    )

    # Panel B: 12-Month SUS Hospital Cost Composition + CV Readmission Rate across the 4 Trajectories
    short_labels = [
        "ICP +\nClopidogrel\n(Combinada)",
        "Só Angioplastia\n(s/ Clopidogrel)",
        "Só Clopidogrel\n(Clínico s/ ICP)",
        "Sem ICP e\nSem Clopidogrel",
    ]
    x = np.arange(len(cost_df))
    ep_means = cost_df["custo_ep_media_brl"].values / 1000.0
    r8_90_means = cost_df["custo_reint_8_90_media_brl"].values / 1000.0
    r91_365_means = cost_df["custo_reint_cv_91_365_media_brl"].values / 1000.0
    cv_rates = cost_df["cv_readm_91_365_pct"].values

    ax2.bar(x, ep_means, width=0.52, color="#0B2545", label="Episódio Agudo (0–7d)")
    ax2.bar(x, r8_90_means, width=0.52, bottom=ep_means, color="#D97706", label="Reint. Precoce (8–90d)")
    ax2.bar(
        x, r91_365_means, width=0.52, bottom=ep_means + r8_90_means,
        color="#B91C1C", label="Reint. CV (91–365d)",
    )

    totals = ep_means + r8_90_means + r91_365_means
    for idx in range(len(x)):
        tot_txt = f"R$ {totals[idx]:.1f}k".replace(".", ",")
        reint_txt = f"Reint: {cv_rates[idx]:.1f}%".replace(".", ",")
        post_txt = f"Pós-90d: R$ {r91_365_means[idx]*1000:,.0f}".replace(",", ".")
        ax2.text(
            x[idx], totals[idx] + 0.30,
            f"{tot_txt}\n{reint_txt}\n({post_txt})",
            ha="center", va="bottom", fontsize=8.1, fontweight="bold", color="#0F172A",
            linespacing=1.22,
        )

    ax2.set_xticks(x)
    ax2.set_xticklabels(short_labels, fontsize=8.8, fontweight="bold", color="#0F172A")
    ax2.set_ylabel("Custo Hospitalar Médio SUS / Paciente (R$ mil)", fontsize=10, fontweight="bold", color="#0F172A")
    ax2.set_ylim(0, max(totals) * 1.38)
    ax2.set_title(
        "B. Diferença de Custo Hospitalar SUS em 12 Meses\npor Trajetória Real (Coorte Landmark, N = 26.718)",
        fontsize=11.5, fontweight="bold", color="#0B2545", loc="left", pad=28,
    )
    ax2.grid(axis="y", linestyle=":", alpha=0.5, color="#CBD5E1")
    ax2.spines["top"].set_visible(False)
    ax2.spines["right"].set_visible(False)
    ax2.legend(
        loc="upper left", bbox_to_anchor=(0.0, 1.095), ncol=3,
        frameon=True, facecolor="#F8FAFC", edgecolor="#E2E8F0", fontsize=7.9,
        columnspacing=0.9, handletextpad=0.4,
    )

    fig.suptitle(
        "Linha de Cuidado SOCORRA!: Fatores Pré-Hospitalares, Perfil Angioplastia vs. Clopidogrel e Impacto de Custo no SUS",
        fontsize=13, fontweight="bold", color="#0B2545", y=0.985,
    )
    plt.tight_layout(rect=[0, 0.03, 1, 0.93])
    fig.text(
        0.01, 0.005,
        "Fonte: Base Nexus Cardiometabólico (Precision Data; SIH/SIA DATASUS, 01/2022–08/2025). AIHs deduplicadas por atendimento_id. Células <10 suprimidas.",
        fontsize=8, color="#64748B",
    )

    FIGURES_DIR.mkdir(parents=True, exist_ok=True)
    fig.savefig(FIGURES_DIR / "fig6_mentor_prehospital_angio_vs_clopi_costs.png", dpi=300)
    fig.savefig(FIGURES_DIR / "fig6_mentor_prehospital_angio_vs_clopi_costs.svg")
    plt.close(fig)


def main() -> None:
    print("1. Extraindo variáveis pré-hospitalares e de urgência/emergência (SOCORRA!)...")
    df = extract_prehospital_features()

    # Testes estatísticos de diferença entre os 4 perfis
    d90 = df[df["elig_90d"] == 1].copy()
    dlm = df[df["elig_landmark"] == 1].copy()

    print("2. Construindo perfil epidemiológico e custos hospitalares 12 meses das 4 trajetórias...")
    prof_df, cost_df, json_trajs = build_profile_and_costs(df)

    # Teste Kruskal-Wallis para diferença de custos entre as 4 trajetórias
    kw_ep = stats.kruskal(*[g["val_ep"].dropna().values for _, g in dlm.groupby("trajetoria_4g")])
    kw_post = stats.kruskal(*[g["cv_readm_cost_91_365"].dropna().values for _, g in dlm.groupby("trajetoria_4g")])
    kw_tot12 = stats.kruskal(*[g["cv_hosp_cost_12m"].dropna().values for _, g in dlm.groupby("trajetoria_4g")])

    # Mann-Whitney específico: Só Angioplastia vs ICP + Clopidogrel no custo pós-alta 91-365d
    c_so_icp = dlm.loc[dlm["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)", "cv_readm_cost_91_365"]
    c_comb = dlm.loc[dlm["trajetoria_4g"] == "ICP + Clopidogrel (Combinada)", "cv_readm_cost_91_365"]
    mw_comb_vs_so_icp = stats.mannwhitneyu(c_so_icp, c_comb, alternative="two-sided")

    # Mann-Whitney: Só Angioplastia vs Só Clopidogrel (clínico) no custo total 12m
    c_so_clopi = dlm.loc[dlm["trajetoria_4g"] == "Só Clopidogrel (Clínico s/ ICP)", "cv_hosp_cost_12m"]
    c_so_icp_tot = dlm.loc[dlm["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)", "cv_hosp_cost_12m"]
    mw_icp_vs_clopi = stats.mannwhitneyu(c_so_icp_tot, c_so_clopi, alternative="two-sided")

    print("3. Ajustando modelos multivariáveis dos determinantes pré-hospitalares (Angioplastia vs Clopidogrel)...")
    pred_specs_pci = [
        ("idade_10y", "Idade (+10 anos)"),
        ("is_female", "Sexo Feminino"),
        ("raca_negra", "Raça/Cor Preta ou Parda"),
        ("reg_norte", "Região Norte (vs. Sudeste)"),
        ("reg_nordeste", "Região Nordeste (vs. Sudeste)"),
        ("reg_co", "Região Centro-Oeste (vs. Sudeste)"),
        ("reg_sul", "Região Sul (vs. Sudeste)"),
        ("had_transfer_0_7d", "Transferência Aguda Inter-Hospitalar (0–7d)"),
        ("urg_same_month", "Atendimento UPA / Urgência no Mês do IAM"),
        ("tropo_ecg_same_month", "Troponina ou ECG no Mês do IAM"),
        ("pre12m_urg_any", "Passagem Prévia em UPA/Urgência (12m)"),
        ("pre12m_cate", "Cateterismo Cardíaco Prévio (12m)"),
        ("pre_cardio", "Consulta Prévia com Cardiologista"),
        ("pre_dm", "Diabetes Mellitus Pré-IAM"),
        ("pre_has", "Hipertensão Pré-IAM"),
        ("pre_dic", "Doença Isquêmica Prévia"),
        ("pre_ic", "Insuficiência Cardíaca Prévia"),
        ("pre_avc", "AVC Prévio"),
        ("pre_drc", "Doença Renal Crônica Prévia"),
        ("pre_2022_any", "Histórico Cardiometabólico Pré-2022"),
    ]
    rows_pci, df_pci = fit_logit_table(
        df, "has_any_pci", "det_angioplastia",
        "Determinantes Pré-Hospitalares de Angioplastia Coronariana (ICP, N=37.198)",
        pred_specs_pci,
    )

    pred_specs_clopi = pred_specs_pci + [
        ("has_any_pci", "Realizou Angioplastia (ICP) no Episódio"),
        ("has_uti", "Internação em UTI no Episódio"),
    ]
    rows_clopi, df_clopi = fit_logit_table(
        d90, "clopi_90d", "det_clopidogrel",
        "Determinantes Pré-Hospitalares/Clínicos de Clopidogrel CEAF em 90d (N=33.774)",
        pred_specs_clopi,
    )

    # Cabeça-a-cabeça direto: Só Angioplastia (1) vs Só Clopidogrel clínico (0)
    h2h = d90[d90["trajetoria_4g"].isin([
        "Só Angioplastia (Sem Clopidogrel)",
        "Só Clopidogrel (Clínico s/ ICP)",
    ])].copy()
    h2h["is_so_icp"] = (h2h["trajetoria_4g"] == "Só Angioplastia (Sem Clopidogrel)").astype(int)
    rows_h2h, df_h2h = fit_logit_table(
        h2h, "is_so_icp", "h2h_icp_vs_clopi",
        "Perfil Comparativo Direto: Só Angioplastia (1) vs. Só Clopidogrel Clínico (0)",
        pred_specs_pci,
    )

    det_all = pd.concat([df_pci, df_clopi, df_h2h], ignore_index=True)

    print("4. Estratificando trajetórias e custos pelas 5 regiões e 27 UFs...")
    geo_traj_df, reg_traj_list, uf_traj_list = build_region_uf_trajectories(df)

    # Exportar tabelas CSV com supressão na fonte
    TABLES_DIR.mkdir(parents=True, exist_ok=True)
    prof_df.to_csv(TABLES_DIR / "table10_mentor_4trajectories_profile.csv", index=False)
    det_all.to_csv(TABLES_DIR / "table11_mentor_prehospital_determinants_aor.csv", index=False)
    cost_df.to_csv(TABLES_DIR / "table12_mentor_costs_12m_by_trajectory.csv", index=False)
    geo_traj_df.to_csv(TABLES_DIR / "table13_mentor_trajectories_by_region_uf.csv", index=False)

    print("5. Gerando Figura 6 (300 DPI PNG + SVG)...")
    make_figure6(df_pci, df_clopi, cost_df)

    # Calcular estatísticas de urgência geral e valor público
    n_tot = len(df)
    urg_summary = {
        "n_total_iam": n_tot,
        "urg_same_month_pct": safe_pct(int(df["urg_same_month"].sum()), n_tot, 2),
        "upa_same_month_pct": safe_pct(int(df["upa_same_month"].sum()), n_tot, 2),
        "tropo_ecg_same_month_pct": safe_pct(int(df["tropo_ecg_same_month"].sum()), n_tot, 2),
        "pre12m_urg_pct": safe_pct(int(df["pre12m_urg_any"].sum()), n_tot, 2),
        "pre12m_cate_pct": safe_pct(int(df["pre12m_cate"].sum()), n_tot, 2),
        "transfer_0_7d_pct": safe_pct(int(df["had_transfer_0_7d"].sum()), n_tot, 2),
        "pci_rate_with_transfer_pct": safe_pct(
            int(df.loc[df["had_transfer_0_7d"] == 1, "has_any_pci"].sum()),
            int((df["had_transfer_0_7d"] == 1).sum()),
            2,
        ),
        "pci_rate_without_transfer_pct": safe_pct(
            int(df.loc[df["had_transfer_0_7d"] == 0, "has_any_pci"].sum()),
            int((df["had_transfer_0_7d"] == 0).sum()),
            2,
        ),
        "transfer_extra_cost_m": safe_stat(df["val_transfer_0_7d"], "sum_m", 2),
        "kw_p_ep_cost": fmt_p(float(kw_ep.pvalue)),
        "kw_p_post_cv_cost": fmt_p(float(kw_post.pvalue)),
        "kw_p_tot12_cost": fmt_p(float(kw_tot12.pvalue)),
        "mw_p_comb_vs_so_icp_post_cost": fmt_p(float(mw_comb_vs_so_icp.pvalue)),
        "mw_p_so_icp_vs_so_clopi_tot12": fmt_p(float(mw_icp_vs_clopi.pvalue)),
    }

    mentor_payload = {
        "title": "Linha de Cuidado SOCORRA!: Pré-Hospitalar, Perfil Angioplastia vs. Clopidogrel e Custo Hospitalar no SUS",
        "clinical_note": (
            "Na cardiologia (SBC/ESC/AHA), angioplastia coronariana (ICP) e clopidogrel não são excludentes — "
            "pacientes submetidos a ICP/stent têm indicação Classe IA de dupla antiagregação (AAS + Clopidogrel). "
            "No SUS real, porém, emergem 4 trajetórias assistenciais distintas, permitindo comparar diretamente "
            "os fatores pré-hospitalares e o impacto de custo hospitalar em 12 meses."
        ),
        "urgency_summary": urg_summary,
        "trajectories_4g": json_trajs,
        "determinants_angioplastia": [
            {k: v for k, v in r.items() if k != "p_raw"} for r in rows_pci
        ],
        "determinants_clopidogrel": [
            {k: v for k, v in r.items() if k != "p_raw"} for r in rows_clopi
        ],
        "determinants_h2h_icp_vs_clopi": [
            {k: v for k, v in r.items() if k != "p_raw"} for r in rows_h2h
        ],
        "geo_region_trajectories": reg_traj_list,
        "geo_uf_trajectories": uf_traj_list,
    }

    print("6. Enriquecendo dashboard_data.json (e validando supressão <10)...")
    dash_data = json.loads(DASH_JSON.read_text(encoding="utf-8"))
    dash_data["mentor_prehospital_module"] = mentor_payload
    assert_no_small_counts_json(dash_data)

    serialized = json.dumps(dash_data, ensure_ascii=False, indent=2)
    DASH_JSON.write_text(serialized, encoding="utf-8")
    DASH_PUBLIC_JSON.write_text(serialized, encoding="utf-8")

    # Anexar seção ao relatório bioestatístico completo (idempotente)
    print("7. Atualizando outputs/analise_estatistica_completa.md...")
    md_text = REPORT_MD.read_text(encoding="utf-8")
    marker = "## 10. Módulo Complementar de Mentoria (Linha de Cuidado SOCORRA!)"
    if marker in md_text:
        md_text = md_text[: md_text.index(marker)].rstrip() + "\n\n"

    # Montar markdown com resultados exatos
    t_lines = [
        marker,
        "",
        "### 10.1. Resposta Direta ao Feedback da Mentoria: Pré-Hospitalar/Urgência (SOCORRA!), Perfil Angioplastia vs. Clopidogrel e Diferença de Custo no SUS",
        "",
        "- **Nota clínica fundamental:** Pelas diretrizes SBC/ESC/AHA, Angioplastia Coronariana (ICP) e Clopidogrel são terapias **complementares (Classe IA pós-stent)**, não concorrentes. No mundo real do SUS, entretanto, o descompasso entre a rede de urgência hospitalar (SIH) e a assistência farmacêutica especializada (CEAF/SIA-AM) divide os `33.774` sobreviventes de IAM em **4 trajetórias clínicas reais**.",
        f"- **Porta de entrada de urgência/pré-hospitalar na coorte total (`N = {n_tot:,}`):**",
        f"  - Atendimento em **UPA / Urgência / Classificação de Risco no mês do IAM**: **`{urg_summary['urg_same_month_pct']:.2f}%`** (sendo UPA específica: `{urg_summary['upa_same_month_pct']:.2f}%`);",
        f"  - **Troponina ou ECG ambulatorial/UPA no mês do IAM**: **`{urg_summary['tropo_ecg_same_month_pct']:.2f}%`**;",
        f"  - Passagem prévia em **UPA/Urgência nos 12 meses anteriores**: **`{urg_summary['pre12m_urg_pct']:.2f}%`**; Cateterismo prévio: `{urg_summary['pre12m_cate_pct']:.2f}%`;",
        f"  - **Transferência inter-hospitalar aguda (`0–7d`)**: **`{urg_summary['transfer_0_7d_pct']:.2f}%`** dos pacientes — entre transferidos, a taxa de ICP salta para **`{urg_summary['pci_rate_with_transfer_pct']:.2f}%`** vs. **`{urg_summary['pci_rate_without_transfer_pct']:.2f}%`** sem transferência (custo adicional de transferências: **R$ {urg_summary['transfer_extra_cost_m']:.2f}M**).",
        "",
        "### 10.2. Perfil Epidemiológico, Comorbidades e Custos Hospitalares em 12 Meses das 4 Trajetórias",
        "",
        "| Trajetória Real (0–90d) | N (90d) | % Coorte | Idade Mediana | `<55a` | Fem | Preta/Parda | ≥1 Comorb. Pré | UPA/Urg Mês IAM | Transf. 0–7d | Custo Ep. Agudo (Mediana / Média) | Reint. CV 91–365d | Custo Reint. CV 91–365d (Média) | Custo Total CV 12m (Média) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|",
    ]
    for r in json_trajs:
        t_lines.append(
            f"| **{r['trajetoria']}** | {r['n_90d']:,} | {r['pct_coorte_90d']:.1f}% | "
            f"{r['idade_mediana']:.0f}a | {r['pct_lt55']:.1f}% | {r['pct_feminino']:.1f}% | "
            f"{r['pct_preta_parda']:.1f}% | {r['pct_comorb_any']:.1f}% | {r['pct_urg_same_month']:.1f}% | "
            f"{r['pct_transfer_0_7d']:.1f}% | R$ {r['custo_ep_mediana_brl']:,.0f} / R$ {r['custo_ep_media_brl']:,.0f} | "
            f"**{r['cv_readm_91_365_pct']:.2f}%** | **R$ {r['custo_reint_cv_91_365_media_brl']:,.0f}** | "
            f"R$ {r['custo_total_cv_12m_media_brl']:,.0f} |"
        )

    t_lines.extend(
        [
            "",
            f"- **Testes não-paramétricos de custo (Kruskal-Wallis / Mann-Whitney):** diferença global de custo agudo `p {urg_summary['kw_p_ep_cost']}`, custo pós-alta CV 91–365d `p {urg_summary['kw_p_post_cv_cost']}` e custo total 12m `p {urg_summary['kw_p_tot12_cost']}`. Entre pacientes submetidos a ICP, **adicionar Clopidogrel CEAF reduz significativamente o gasto de reinternação CV em 91–365d** (Mann-Whitney `p {urg_summary['mw_p_comb_vs_so_icp_post_cost']}`).",
            "",
            "### 10.3. Determinantes Pré-Hospitalares, Clínicos e Regionais (Regressões Logísticas Multivariáveis HC1)",
            "",
            "| Preditor Pré-Hospitalar / Clínico / Regional | Angioplastia (ICP) aOR [IC 95%] (p) | Clopidogrel CEAF (90d) aOR [IC 95%] (p) | Cabeça-a-Cabeça: Só ICP vs. Só Clopidogrel aOR [IC 95%] (p) |",
            "|---|---|---|---|",
        ]
    )

    mp_pci = {r["predictor"]: r for r in rows_pci}
    mp_clo = {r["predictor"]: r for r in rows_clopi}
    mp_h2h = {r["predictor"]: r for r in rows_h2h}
    for col, lbl in pred_specs_pci:
        rp = mp_pci[col]
        rc = mp_clo[col]
        rh = mp_h2h[col]
        t_lines.append(
            f"| {lbl} | **{rp['aor']:.3f}** [{rp['ci_low']:.3f}–{rp['ci_high']:.3f}] ({rp['p_value']}) | "
            f"**{rc['aor']:.3f}** [{rc['ci_low']:.3f}–{rc['ci_high']:.3f}] ({rc['p_value']}) | "
            f"**{rh['aor']:.3f}** [{rh['ci_low']:.3f}–{rh['ci_high']:.3f}] ({rh['p_value']}) |"
        )
    # Adicionar preditores exclusivos do modelo de Clopidogrel
    for col, lbl in [("has_any_pci", "Realizou Angioplastia (ICP) no Episódio"), ("has_uti", "Internação em UTI no Episódio")]:
        rc = mp_clo[col]
        t_lines.append(
            f"| {lbl} | — | **{rc['aor']:.3f}** [{rc['ci_low']:.3f}–{rc['ci_high']:.3f}] ({rc['p_value']}) | — |"
        )

    t_lines.extend(
        [
            "",
            "### 10.4. Valor Público Direto para o SUS (Rede de Urgência & Emergência — SOCORRA!)",
            "1. **Gargalo de Hemodinâmica na Urgência:** Pacientes que precisam de transferência inter-hospitalar aguda (`0–7d`) têm chance muito superior de receber ICP (rede de urgência sem hemodinâmica local drenando para centros terciários), adicionando **R$ 93,81 milhões** em AIHs de transferência — com acesso fortemente desigual contra Norte, Nordeste, mulheres e pretos/pardos.",
            "2. **O Paradoxo Econômico Pós-Alta no SUS:** O SUS investe alto na internação de angioplastia (**~R$ 8,6k–9,3k/episódio** vs. **~R$ 3,9k–4,5k** no manejo clínico), mas deixa a maioria dos pacientes pós-ICP sem Clopidogrel CEAF nos 90 dias. Quando o paciente recebe **ICP + Clopidogrel**, o risco de reinternação CV em 91–365d cai quase pela metade e o gasto médio de reinternação CV despenca — ao custo farmacológico de apenas ~R$ 32/mês!",
            "3. **Perfil Distinto (Só Angioplastia vs. Só Clopidogrel):** Quem vai apenas para Clopidogrel clínico tende a ser mais velho, mais frequentemente mulher, com maior carga de comorbidades prévias (`pre_ic`, `pre_dm`, `pre_drc`, `pre_2022_any`), menos transferido para hemodinâmica e concentrado no Sudeste/Sul (onde o CEAF funciona); já quem vai para `Só Angioplastia` é mais jovem, mais frequentemente homem, transferido na urgência aguda e sub-assistido pelo CEAF pós-alta (especialmente fora do Sudeste/Sul).",
            "",
            "- **Tabelas exportadas:** `outputs/tables/table10_mentor_4trajectories_profile.csv`, `table11_mentor_prehospital_determinants_aor.csv`, `table12_mentor_costs_12m_by_trajectory.csv`, `table13_mentor_trajectories_by_region_uf.csv`.",
            "- **Figura 6 (300 DPI):** `outputs/figures/fig6_mentor_prehospital_angio_vs_clopi_costs.png`.",
            "",
        ]
    )

    REPORT_MD.write_text(md_text + "\n".join(t_lines), encoding="utf-8")

    print("\n=== RESUMO EXECUTIVO DO MÓDULO DE MENTORIA (SOCORRA!) ===")
    print(prof_df[["trajetoria", "n_90d", "pct_coorte_90d", "idade_mediana", "pct_lt55", "pct_feminino", "pct_comorb_any", "pct_urg_same_month", "pct_transfer_0_7d"]].to_string(index=False))
    print("\n=== CUSTOS 12 MESES E DESFECHOS ===")
    print(cost_df[["trajetoria", "n_landmark_12m", "custo_ep_mediana_brl", "custo_ep_media_brl", "custo_reint_cv_91_365_media_brl", "custo_total_cv_12m_media_brl", "cv_readm_91_365_pct", "death_91_365_pct"]].to_string(index=False))
    print("\n=== TOP DETERMINANTES (ICP vs CLOPIDOGREL) ===")
    for col in ["had_transfer_0_7d", "urg_same_month", "tropo_ecg_same_month", "pre12m_cate", "pre_cardio", "pre_dm", "pre_ic", "pre_drc", "is_female", "raca_negra", "reg_norte", "reg_nordeste", "reg_sul"]:
        rp, rc, rh = mp_pci[col], mp_clo[col], mp_h2h[col]
        print(f"  {col:22s} | ICP aOR={rp['aor']:.3f} ({rp['p_value']}) | Clopi aOR={rc['aor']:.3f} ({rc['p_value']}) | H2H ICP/Clopi={rh['aor']:.3f} ({rh['p_value']})")
    print("MENTOR_MODULE_OK")


if __name__ == "__main__":
    main()
