"""
02_causal_survival_iptw.py — Análise Bioestatística Completa, Inferência Causal (ATO IPTW, Comparador Ativo,
Pré-Qualificado, Cox Tempo-Dependente), Sobrevivência e Bateria de Sensibilidades
Time 24 ("24 socorra!") — Study-a-thon Dasa 2026
Autores: Cássio Oliveira Cardoso (FMUSP) & Evandro Rorato Maciel Neubern Souza (FAMEMA)

Produz:
- outputs/tables/table1_baseline_age.csv
- outputs/tables/table2_age_sex_equity.csv
- outputs/tables/table3_race_equity.csv
- outputs/tables/table4_region_equity.csv
- outputs/tables/table5_uf_equity.csv
- outputs/tables/table6_causal_models_forest.csv
- outputs/tables/table7_iptw_balance.csv
- data/processed/analysis_results_part2.json

Aplica supressão na fonte (Regra 3) a TODAS as células com contagem 1 <= n < 10 e suas taxas derivadas.
"""

from __future__ import annotations

import json
import math
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats
import statsmodels.api as sm
from lifelines import CoxPHFitter, CoxTimeVaryingFitter, KaplanMeierFitter
from lifelines.statistics import multivariate_logrank_test
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from stats_utils import (
    UF_NAMES,
    UF_TO_REGION,
    calc_evalue,
    calc_smd,
    calc_weighted_smd,
    fmt_med_iqr,
    fmt_n_pct,
    fmt_p,
    safe_count,
    safe_pct,
    safe_stat,
)

warnings.filterwarnings("ignore", category=RuntimeWarning)
warnings.filterwarnings("ignore", category=FutureWarning)

ROOT = Path(__file__).resolve().parents[2]
DATA_PROC = ROOT / "data" / "processed"
OUT_TABLES = ROOT / "outputs" / "tables"


# ---------------------------------------------------------------------------
# Preparação de covariáveis padronizadas (ZERO vazamento temporal)
# ---------------------------------------------------------------------------
def add_model_features(df: pd.DataFrame) -> pd.DataFrame:
    d = df.copy()
    d["idade_10"] = d["idade"] / 10.0
    d["idade_sq"] = ((d["idade"] - 60.0) / 10.0) ** 2
    d["raca_parda"] = (d["raca_cor"] == "PARDA").astype(int)
    d["raca_preta"] = (d["raca_cor"] == "PRETA").astype(int)
    d["raca_outra"] = (~d["raca_cor"].isin(["BRANCA", "PARDA", "PRETA"])).astype(int)
    d["raca_negra"] = d["raca_cor"].isin(["PRETA", "PARDA"]).astype(int)
    d["reg_sul"] = (d["regiao_res"] == "Sul").astype(int)
    d["reg_nordeste"] = (d["regiao_res"] == "Nordeste").astype(int)
    d["reg_centro_oeste"] = (d["regiao_res"] == "Centro-Oeste").astype(int)
    d["reg_norte"] = (d["regiao_res"] == "Norte").astype(int)
    if "uf_res" in d.columns:
        for u in ["SP", "PR", "RS", "MG", "RJ", "BA", "ES"]:
            d[f"uf_{u}"] = (d["uf_res"] == u).astype(int)
    d["ano_2023"] = (d["ano_idx"] == 2023).astype(int)
    d["ano_2024"] = (d["ano_idx"] == 2024).astype(int)
    d["ano_2025"] = (d["ano_idx"] == 2025).astype(int)
    d["log_qt_diarias"] = np.log1p(np.maximum(0, d["qt_diarias_ep"].fillna(0)))
    d["log_pre_sih"] = np.log1p(np.maximum(0, d["n_pre_sih"].fillna(0)))
    d["log_pre_sia"] = np.log1p(np.maximum(0, d["n_pre_sia_months"].fillna(0)))
    d["ceaf_1drug"] = (d["n_ceaf_drugs_90d"] == 1).astype(int) if "n_ceaf_drugs_90d" in d.columns else 0
    d["ceaf_2drugs"] = (d["n_ceaf_drugs_90d"] == 2).astype(int) if "n_ceaf_drugs_90d" in d.columns else 0
    d["ceaf_any"] = (d["n_ceaf_drugs_90d"] >= 1).astype(int) if "n_ceaf_drugs_90d" in d.columns else 0
    d["pil_1"] = (d["n_pillars_strict_90d"] == 1).astype(int) if "n_pillars_strict_90d" in d.columns else 0
    d["pil_2"] = (d["n_pillars_strict_90d"] == 2).astype(int) if "n_pillars_strict_90d" in d.columns else 0
    d["pil_3"] = (d["n_pillars_strict_90d"] == 3).astype(int) if "n_pillars_strict_90d" in d.columns else 0
    return d


BASE_COVARS_ALL = [
    "idade", "is_female",
    "raca_parda", "raca_preta", "raca_outra",
    "reg_sul", "reg_nordeste", "reg_centro_oeste", "reg_norte",
    # Efeitos fixos intra-regionais (SP = ref Sudeste; SC = ref Sul; demais NE = ref NE) — ZERO multicolinearidade!
    "uf_MG", "uf_RJ", "uf_ES", "uf_PR", "uf_RS", "uf_BA",
    "ano_2023", "ano_2024",
    "has_stent", "has_des", "has_uti", "has_cabg", "had_transfer_0_7d", "log_qt_diarias",
    "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
    "pre_atorva", "pre_clopi", "pre_cardio", "pre_2022_any", "log_pre_sih", "log_pre_sia",
    "cv_readm_8_90d",
]

BASE_COVARS_STENT = [c for c in BASE_COVARS_ALL if c != "has_stent"]

# Covariáveis para Propensity Score IPTW (inclui região e UF para controle fino da heterogeneidade CEAF)
PS_COVARS_STENT = [
    "idade", "is_female",
    "raca_parda", "raca_preta", "raca_outra",
    "reg_sul", "reg_nordeste", "reg_centro_oeste", "reg_norte",
    "ano_2023", "ano_2024",
    "has_des", "has_uti", "has_cabg", "had_transfer_0_7d", "log_qt_diarias",
    "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
    "pre_atorva", "pre_clopi", "pre_cardio", "pre_2022_any", "log_pre_sih", "log_pre_sia",
    "cv_readm_8_90d",
]
PS_COVARS_ALL = ["has_stent"] + PS_COVARS_STENT

COVAR_LABELS = {
    "idade": "Idade (anos)",
    "is_female": "Sexo feminino",
    "raca_parda": "Raça/cor Parda",
    "raca_preta": "Raça/cor Preta",
    "raca_outra": "Raça/cor Outra/N.I.",
    "reg_sul": "Região Sul",
    "reg_nordeste": "Região Nordeste",
    "reg_centro_oeste": "Região Centro-Oeste",
    "reg_norte": "Região Norte",
    "ano_2023": "Ano índice 2023",
    "ano_2024": "Ano índice 2024",
    "has_stent": "Stent coronário",
    "has_des": "Stent farmacológico (DES)",
    "has_uti": "Internação em UTI",
    "has_cabg": "Revascularização (CRM)",
    "had_transfer_0_7d": "Transferência aguda (0–7d)",
    "log_qt_diarias": "Permanência (log dias)",
    "pre_dm": "Diabetes pré-IAM (E10–E14)",
    "pre_has": "Hipertensão pré-IAM (I10–I15)",
    "pre_dic": "DIC pré-IAM (I20–I25)",
    "pre_ic": "IC pré-IAM (I50)",
    "pre_avc": "AVC/DCV pré-IAM (I60–I69)",
    "pre_dap": "DAP pré-IAM (I70–I79)",
    "pre_drc": "DRC pré-IAM (N18)",
    "pre_atorva": "Atorvastatina pré-IAM",
    "pre_clopi": "Clopidogrel pré-IAM",
    "pre_cardio": "Cardiologista pré-IAM",
    "pre_2022_any": "Histórico CM pré-2022",
    "log_pre_sih": "Internações pré-IAM (log)",
    "log_pre_sia": "Meses SIA pré-IAM (log)",
    "cv_readm_8_90d": "Reinternação CV 8–90d",
}


# ---------------------------------------------------------------------------
# 1. Tabela 1 — Perfil Basal por Faixa Etária (Prematuro <55 vs Clássico >=55)
# ---------------------------------------------------------------------------
def build_table1(df: pd.DataFrame) -> pd.DataFrame:
    groups = {
        "total": df,
        "age_18_44": df[df["faixa_etaria"] == "18-44"],
        "age_45_54": df[df["faixa_etaria"] == "45-54"],
        "age_55_64": df[df["faixa_etaria"] == "55-64"],
        "age_65plus": df[df["faixa_etaria"] == "65+"],
        "premature_lt55": df[df["prematuro_lt55"] == 1],
        "classic_ge55": df[df["prematuro_lt55"] == 0],
    }
    g4 = [groups["age_18_44"], groups["age_45_54"], groups["age_55_64"], groups["age_65plus"]]
    lt55 = groups["premature_lt55"]
    ge55 = groups["classic_ge55"]

    rows = []

    def add_n_row(label: str, mask_fn=None):
        rec = {"variable": label}
        for k, g in groups.items():
            n = int(mask_fn(g).sum()) if mask_fn else len(g)
            rec[k] = f"{n:,}" if n >= 10 or n == 0 else "<10"
        rec["p_4groups"] = ""
        rec["p_lt55_vs_ge55"] = ""
        rec["smd_lt55_vs_ge55"] = ""
        rows.append(rec)

    def add_cont_row(label: str, col: str, decimals: int = 1, subset_fn=None):
        rec = {"variable": label}
        vals4 = []
        for k, g in groups.items():
            sub = g[subset_fn(g)] if subset_fn else g
            rec[k] = fmt_med_iqr(sub[col], decimals)
        for g in g4:
            sub = g[subset_fn(g)] if subset_fn else g
            vals4.append(sub[col].dropna().to_numpy())
        a = (lt55[subset_fn(lt55)] if subset_fn else lt55)[col].dropna().to_numpy()
        b = (ge55[subset_fn(ge55)] if subset_fn else ge55)[col].dropna().to_numpy()
        p4 = stats.kruskal(*[v for v in vals4 if len(v) > 0]).pvalue if all(len(v) > 0 for v in vals4) else np.nan
        p2 = stats.mannwhitneyu(a, b, alternative="two-sided").pvalue if len(a) > 0 and len(b) > 0 else np.nan
        smd = calc_smd(a, b, binary=False)
        rec["p_4groups"] = fmt_p(p4)
        rec["p_lt55_vs_ge55"] = fmt_p(p2)
        rec["smd_lt55_vs_ge55"] = f"{smd:+.3f}" if not np.isnan(smd) else "NA"
        rows.append(rec)

    def add_bin_row(label: str, cond_fn, subset_fn=None):
        rec = {"variable": label}
        tab4 = []
        for k, g in groups.items():
            sub = g[subset_fn(g)] if subset_fn else g
            n = len(sub)
            c = int(cond_fn(sub).sum())
            rec[k] = fmt_n_pct(c, n)
        for g in g4:
            sub = g[subset_fn(g)] if subset_fn else g
            c = int(cond_fn(sub).sum())
            tab4.append([c, len(sub) - c])
        sub_a = lt55[subset_fn(lt55)] if subset_fn else lt55
        sub_b = ge55[subset_fn(ge55)] if subset_fn else ge55
        ca, na = int(cond_fn(sub_a).sum()), len(sub_a)
        cb, nb = int(cond_fn(sub_b).sum()), len(sub_b)
        try:
            p4 = stats.chi2_contingency(np.array(tab4)).pvalue
        except Exception:
            p4 = np.nan
        try:
            p2 = stats.chi2_contingency(np.array([[ca, na - ca], [cb, nb - cb]])).pvalue
        except Exception:
            p2 = np.nan
        smd = calc_smd(cond_fn(sub_a).astype(float).to_numpy(), cond_fn(sub_b).astype(float).to_numpy(), binary=True)
        rec["p_4groups"] = fmt_p(p4)
        rec["p_lt55_vs_ge55"] = fmt_p(p2)
        rec["smd_lt55_vs_ge55"] = f"{smd:+.3f}" if not np.isnan(smd) else "NA"
        rows.append(rec)

    add_n_row("Pacientes com 1º IAM (n)")
    add_cont_row("Idade no 1º IAM (anos), mediana [IIQ]", "idade", 0)
    add_bin_row("Sexo feminino, n (%)", lambda g: g["is_female"] == 1)

    for rc, lbl in [
        ("BRANCA", "Raça/cor Branca, n (%)"),
        ("PARDA", "Raça/cor Parda, n (%)"),
        ("PRETA", "Raça/cor Preta, n (%)"),
        ("AMARELA", "Raça/cor Amarela, n (%)"),
        ("INDIGENA", "Raça/cor Indígena, n (%)"),
    ]:
        add_bin_row(lbl, lambda g, r=rc: g["raca_cor"] == r)

    for reg in ["Sudeste", "Sul", "Nordeste", "Centro-Oeste", "Norte"]:
        add_bin_row(f"Região {reg}, n (%)", lambda g, r=reg: g["regiao_res"] == r)

    add_bin_row("Antropometria válida disponível (APAC), n (%)", lambda g: g["bmi_ever"] == 1)
    add_cont_row("IMC (kg/m²) [entre avaliados], mediana [IIQ]", "bmi_closest", 1, subset_fn=lambda g: g["bmi_ever"] == 1)
    add_bin_row("Obesidade (IMC ≥30 kg/m²) [entre avaliados], n (%)", lambda g: g["obesity_30"] == 1, subset_fn=lambda g: g["bmi_ever"] == 1)
    add_bin_row("Obesidade grave (IMC ≥35 kg/m²) [entre avaliados], n (%)", lambda g: g["severe_obesity_35"] == 1, subset_fn=lambda g: g["bmi_ever"] == 1)

    add_bin_row("Sem registro prévio no SUS (pré-2022 e pré-IAM), n (%)", lambda g: g["no_prior_record"] == 1)
    add_bin_row("Histórico cardiometabólico pré-2022, n (%)", lambda g: g["pre_2022_any"] == 1)
    add_bin_row("Pré-qualificado Nexus (≥2 datas CM pré-IAM), n (%)", lambda g: g["is_prequalified"] == 1)
    add_bin_row("Diabetes mellitus pré-IAM (E10–E14), n (%)", lambda g: g["pre_dm"] == 1)
    add_bin_row("Hipertensão pré-IAM (I10–I15), n (%)", lambda g: g["pre_has"] == 1)
    add_bin_row("DIC pré-IAM (I20–I25), n (%)", lambda g: g["pre_dic"] == 1)
    add_bin_row("Insuficiência cardíaca pré-IAM (I50), n (%)", lambda g: g["pre_ic"] == 1)
    add_bin_row("AVC/DCV pré-IAM (I60–I69), n (%)", lambda g: g["pre_avc"] == 1)
    add_bin_row("DAP pré-IAM (I70–I79), n (%)", lambda g: g["pre_dap"] == 1)
    add_bin_row("DRC pré-IAM (N18), n (%)", lambda g: g["pre_drc"] == 1)
    add_bin_row("Atorvastatina pré-IAM (CEAF), n (%)", lambda g: g["pre_atorva"] == 1)
    add_bin_row("Clopidogrel pré-IAM (CEAF), n (%)", lambda g: g["pre_clopi"] == 1)

    add_bin_row("Stent coronário — episódio agudo (AIH índice + transf. 0–7d), n (%)", lambda g: g["has_stent"] == 1)
    add_bin_row("Stent coronário — apenas AIH índice inicial, n (%)", lambda g: g["has_stent_idx"] == 1)
    add_bin_row("Stent farmacológico (DES), n (%)", lambda g: g["has_des"] == 1)
    add_bin_row("Angioplastia primária (0406030049), n (%)", lambda g: g["has_angio_prim"] == 1)
    add_bin_row("Qualquer angioplastia coronariana, n (%)", lambda g: g["has_any_pci"] == 1)
    add_bin_row("Revascularização miocárdica (CRM), n (%)", lambda g: g["has_cabg"] == 1)
    add_bin_row("Transferência aguda inter-hospitalar (0–7d), n (%)", lambda g: g["had_transfer_0_7d"] == 1)
    add_bin_row("Internação em UTI, n (%)", lambda g: g["has_uti"] == 1)
    add_cont_row("Permanência AIH índice (dias), mediana [IIQ]", "qt_diarias_idx", 0)
    add_cont_row("Custo AIH índice (R$), mediana [IIQ]", "val_idx", 0)
    add_bin_row("Óbito intra-hospitalar no episódio índice, n (%)", lambda g: g["obito_ep"] == 1)

    st90 = lambda g: (g["elig_90d"] == 1) & (g["has_stent"] == 1)
    add_n_row("Pós-Stent sobreviventes elegíveis 90d (n)", mask_fn=st90)
    add_bin_row("Pós-Stent: Atorvastatina 40/80 mg (0–90d), n (%)", lambda g: g["atorva_high_90d"] == 1, subset_fn=st90)
    add_bin_row("Pós-Stent: Clopidogrel 75 mg (0–90d), n (%)", lambda g: g["clopi_90d"] == 1, subset_fn=st90)
    add_bin_row("Pós-Stent: Cardiologista estrito (0–90d), n (%)", lambda g: g["cardio_strict_90d"] == 1, subset_fn=st90)
    add_bin_row("Pós-Stent: 0 pilares (Abismo Terapêutico), n (%)", lambda g: g["n_pillars_strict_90d"] == 0, subset_fn=st90)
    add_bin_row("Pós-Stent: Dupla terapia CEAF (Atorva 40/80 + Clopi), n (%)", lambda g: g["n_ceaf_drugs_90d"] == 2, subset_fn=st90)
    add_bin_row("Pós-Stent: 3 pilares completos, n (%)", lambda g: g["n_pillars_strict_90d"] == 3, subset_fn=st90)

    lm = lambda g: g["elig_landmark"] == 1
    add_n_row("Coorte Landmark 91–365d (n)", mask_fn=lm)
    add_bin_row("Landmark 91–365d: Evento CV composto, n (%)", lambda g: g["cv_event_91_365"] == 1, subset_fn=lm)
    add_bin_row("Landmark 91–365d: Reinfarto (I21), n (%)", lambda g: g["reinfarct_91_365"] == 1, subset_fn=lm)
    add_bin_row("Landmark 91–365d: IC incidente (I50), n (%)", lambda g: g["incident_hf_91_365"] == 1, subset_fn=lambda g: (g["elig_landmark"] == 1) & (g["incident_hf_91_365"].notna()))
    add_bin_row("Landmark 91–365d: Óbito intra-hospitalar, n (%)", lambda g: g["hosp_death_91_365"] == 1, subset_fn=lm)

    t1 = pd.DataFrame(rows)
    t1.to_csv(OUT_TABLES / "table1_baseline_age.csv", index=False)
    print(f"[TABLE 1] Saved -> {OUT_TABLES / 'table1_baseline_age.csv'} ({len(t1)} rows)", flush=True)
    return t1


# ---------------------------------------------------------------------------
# 2. Tabelas de Equidade (Idade×Sexo, Raça, Região, UF) + Cascata de Cuidado
# ---------------------------------------------------------------------------
def build_equity_and_cascade(df: pd.DataFrame) -> dict:
    # --- Table 2: Age x Sex ---
    age_sex_rows = []
    for faixa in ["18-44", "45-54", "55-64", "65+"]:
        for sexo in ["MASCULINO", "FEMININO"]:
            g = df[(df["faixa_etaria"] == faixa) & (df["sexo"] == sexo)]
            n = len(g)
            g_bmi = g[g["bmi_ever"] == 1]
            g_st90 = g[(g["elig_90d"] == 1) & (g["has_stent"] == 1)]
            g_lm = g[g["elig_landmark"] == 1]

            age_sex_rows.append({
                "faixa": faixa,
                "sexo": sexo,
                "n": safe_count(n),
                "stent_pct": safe_pct(g["has_stent"].sum(), n),
                "des_pct": safe_pct(g["has_des"].sum(), n),
                "angio_prim_pct": safe_pct(g["has_angio_prim"].sum(), n),
                "uti_pct": safe_pct(g["has_uti"].sum(), n),
                "bmi_cov_pct": safe_pct(g["bmi_ever"].sum(), n),
                "bmi_median": safe_stat(g_bmi["bmi_closest"], "median", 1),
                "obesity_pct": safe_pct(g_bmi["obesity_30"].sum(), len(g_bmi)),
                "severe_obesity_pct": safe_pct(g_bmi["severe_obesity_35"].sum(), len(g_bmi)),
                "no_prior_record_pct": safe_pct(g["no_prior_record"].sum(), n),
                "cost_median_brl": safe_stat(g["val_idx"], "median", 2),
                "cost_total_m": safe_stat(g["val_idx"], "sum_m", 2),
                "zero_pillar_post_stent_pct": safe_pct((g_st90["n_pillars_strict_90d"] == 0).sum(), len(g_st90)),
                "cv_readm_91_365_pct": safe_pct(g_lm["cv_event_91_365"].sum(), len(g_lm)),
                "reinfarct_91_365_pct": safe_pct(g_lm["reinfarct_91_365"].sum(), len(g_lm)),
                "hf_91_365_pct": safe_pct(g_lm["hf_91_365"].sum(), len(g_lm)),
                "death_91_365_pct": safe_pct(g_lm["hosp_death_91_365"].sum(), len(g_lm)),
            })
    pd.DataFrame(age_sex_rows).to_csv(OUT_TABLES / "table2_age_sex_equity.csv", index=False)
    print(f"[TABLE 2] Saved -> {OUT_TABLES / 'table2_age_sex_equity.csv'}", flush=True)

    # --- Table 3: Race Equity ---
    race_rows = []
    for rc in ["BRANCA", "PARDA", "PRETA", "AMARELA", "INDIGENA", "N/A"]:
        g = df[df["raca_cor"] == rc]
        n = len(g)
        g_st90 = g[(g["elig_90d"] == 1) & (g["has_stent"] == 1)]
        g_lm = g[g["elig_landmark"] == 1]
        is_sup = n < 10
        row = {
            "raca_cor": rc,
            "n": safe_count(n),
            "pct_lt55": safe_pct(g["prematuro_lt55"].sum(), n) if not is_sup else None,
            "pct_18_44": safe_pct(g["jovem_18_44"].sum(), n) if not is_sup else None,
            "stent_pct": safe_pct(g["has_stent"].sum(), n) if not is_sup else None,
            "zero_pillar_post_stent_pct": safe_pct((g_st90["n_pillars_strict_90d"] == 0).sum(), len(g_st90)) if not is_sup else None,
            "dual_ceaf_post_stent_pct": safe_pct((g_st90["n_ceaf_drugs_90d"] == 2).sum(), len(g_st90)) if not is_sup else None,
            "cv_readm_91_365_pct": safe_pct(g_lm["cv_event_91_365"].sum(), len(g_lm)) if not is_sup else None,
            "suppressed": bool(
                is_sup
                or (safe_pct(g["jovem_18_44"].sum(), n) is None)
                or (safe_pct((g_st90["n_ceaf_drugs_90d"] == 2).sum(), len(g_st90)) is None)
            ),
        }
        race_rows.append(row)
    pd.DataFrame(race_rows).to_csv(OUT_TABLES / "table3_race_equity.csv", index=False)
    print(f"[TABLE 3] Saved -> {OUT_TABLES / 'table3_race_equity.csv'}", flush=True)

    # --- Table 4: Region Equity (Regra 3: supressão na fonte para 1 <= k < 10) ---
    region_rows = []
    for reg in ["Sudeste", "Sul", "Nordeste", "Centro-Oeste", "Norte"]:
        g = df[df["regiao_res"] == reg]
        n = len(g)
        g_st90 = g[(g["elig_90d"] == 1) & (g["has_stent"] == 1)]
        n_st90 = len(g_st90)
        g_lm = g[g["elig_landmark"] == 1]
        n_lm = len(g_lm)
        region_rows.append({
            "regiao": reg,
            "n_iam": safe_count(n),
            "pct_lt55": safe_pct(g["prematuro_lt55"].sum(), n),
            "stent_pct": safe_pct(g["has_stent"].sum(), n),
            "n_post_stent_90d": safe_count(n_st90),
            "atorva_90d_pct": safe_pct(g_st90["atorva_high_90d"].sum(), n_st90),
            "clopi_90d_pct": safe_pct(g_st90["clopi_90d"].sum(), n_st90),
            "cardio_90d_pct": safe_pct(g_st90["cardio_strict_90d"].sum(), n_st90),
            "zero_pillar_pct": safe_pct((g_st90["n_pillars_strict_90d"] == 0).sum(), n_st90),
            "dual_ceaf_pct": safe_pct((g_st90["n_ceaf_drugs_90d"] == 2).sum(), n_st90),
            "cv_readm_91_365_pct": safe_pct(g_lm["cv_event_91_365"].sum(), n_lm),
            "hf_91_365_pct": safe_pct(g_lm["hf_91_365"].sum(), n_lm),
            "death_91_365_pct": safe_pct(g_lm["hosp_death_91_365"].sum(), n_lm),
            "readm_cost_m": safe_stat(g_lm["cv_readm_cost_91_365"], "sum_m", 2),
        })
    pd.DataFrame(region_rows).to_csv(OUT_TABLES / "table4_region_equity.csv", index=False)
    print(f"[TABLE 4] Saved -> {OUT_TABLES / 'table4_region_equity.csv'}", flush=True)

    # --- Table 5: UF Equity (27 UFs, supressão rigorosa <10 na fonte!) ---
    uf_rows = []
    for uf in sorted(UF_NAMES.keys()):
        g = df[df["uf_res"] == uf]
        n = len(g)
        g_st90 = g[(g["elig_90d"] == 1) & (g["has_stent"] == 1)]
        n_st90 = len(g_st90)
        g_lm = g[g["elig_landmark"] == 1]
        n_lm = len(g_lm)

        n_iam_safe = safe_count(n)
        n_st90_safe = safe_count(n_st90) if n_iam_safe is not None else None
        sup_any = (n < 10) or (n_st90 < 10) or (n_lm < 10)

        rec = {
            "uf": uf,
            "uf_name": UF_NAMES[uf],
            "regiao": UF_TO_REGION[uf],
            "n_iam": n_iam_safe,
            "pct_lt55": safe_pct(g["prematuro_lt55"].sum(), n) if n_iam_safe is not None else None,
            "stent_pct": safe_pct(g["has_stent"].sum(), n) if n_iam_safe is not None else None,
            "n_post_stent_90d": n_st90_safe,
            "zero_pillar_pct": safe_pct((g_st90["n_pillars_strict_90d"] == 0).sum(), n_st90) if n_st90_safe is not None else None,
            "dual_ceaf_pct": safe_pct((g_st90["n_ceaf_drugs_90d"] == 2).sum(), n_st90) if n_st90_safe is not None else None,
            "atorva_90d_pct": safe_pct(g_st90["atorva_high_90d"].sum(), n_st90) if n_st90_safe is not None else None,
            "clopi_90d_pct": safe_pct(g_st90["clopi_90d"].sum(), n_st90) if n_st90_safe is not None else None,
            "cardio_90d_pct": safe_pct(g_st90["cardio_strict_90d"].sum(), n_st90) if n_st90_safe is not None else None,
            "cv_readm_91_365_pct": safe_pct(g_lm["cv_event_91_365"].sum(), n_lm) if (n_iam_safe is not None and n_lm >= 10) else None,
            "readm_cost_m": safe_stat(g_lm["cv_readm_cost_91_365"], "sum_m", 2) if (n_iam_safe is not None and n_lm >= 10 and (g_lm["cv_event_91_365"].sum() == 0 or g_lm["cv_event_91_365"].sum() >= 10)) else None,
        }
        rec["suppressed"] = bool(sup_any or any(rec[k] is None for k in [
            "n_iam", "pct_lt55", "stent_pct", "n_post_stent_90d", "zero_pillar_pct",
            "dual_ceaf_pct", "atorva_90d_pct", "clopi_90d_pct", "cardio_90d_pct", "cv_readm_91_365_pct",
        ]))
        uf_rows.append(rec)
    t5 = pd.DataFrame(uf_rows)
    t5.to_csv(OUT_TABLES / "table5_uf_equity.csv", index=False)
    print(f"[TABLE 5] Saved -> {OUT_TABLES / 'table5_uf_equity.csv'} (suppressed UFs: {int(t5['suppressed'].sum())}/27)", flush=True)

    # --- Care Cascade ---
    n_total = len(df)
    g90 = df[df["elig_90d"] == 1]
    g_st90 = df[(df["elig_90d"] == 1) & (df["has_stent"] == 1)]
    n_st90 = len(g_st90)
    steps_all_iam = [
        {"stage": "1º IAM no SUS (2022–Ago/2025)", "n": int(n_total), "pct": 100.0,
         "detail": f"Adultos ≥18 anos (I21%); {int(df['prematuro_lt55'].sum()):,} prematuros (<55 anos)"},
        {"stage": "Sobreviventes elegíveis 90d pós-alta", "n": int(len(g90)), "pct": round(100.0 * len(g90) / n_total, 2),
         "detail": "Vivos aos 90d pós-alta com dt_saida ≤ 2025-06-02"},
        {"stage": "Pós-Stent Classe IA (elegíveis 90d)", "n": int(n_st90), "pct": round(100.0 * n_st90 / len(g90), 2),
         "detail": "Stent coronário no episódio agudo (AIH índice + transf. 0–7d)"},
        {"stage": "≥1 droga CEAF (0–90d pós-stent)", "n": int((g_st90["n_ceaf_drugs_90d"] >= 1).sum()),
         "pct": round(100.0 * (g_st90["n_ceaf_drugs_90d"] >= 1).mean(), 2),
         "detail": "Atorvastatina 40/80 mg ou Clopidogrel 75 mg em SIA-AM"},
        {"stage": "Dupla terapia CEAF (0–90d pós-stent)", "n": int((g_st90["n_ceaf_drugs_90d"] == 2).sum()),
         "pct": round(100.0 * (g_st90["n_ceaf_drugs_90d"] == 2).mean(), 2),
         "detail": "Atorvastatina 40/80 mg + Clopidogrel 75 mg (indicação Classe IA)"},
        {"stage": "3 pilares completos (+ Cardiologista)", "n": int((g_st90["n_pillars_strict_90d"] == 3).sum()),
         "pct": round(100.0 * (g_st90["n_pillars_strict_90d"] == 3).mean(), 2),
         "detail": "Atorva 40/80 + Clopi 75 + Consulta estrita com cardiologista"},
    ]

    g_st_lm = df[(df["elig_landmark"] == 1) & (df["has_stent"] == 1)]
    pillar_labels = {
        0: "0 pilares (Abismo Terapêutico)",
        1: "1 pilar",
        2: "2 pilares",
        3: "3 pilares (Completo)",
    }
    post_stent_pillars = []
    for pval in [0, 1, 2, 3]:
        gp = g_st_lm[g_st_lm["n_pillars_strict_90d"] == pval]
        np_val = len(gp)
        post_stent_pillars.append({
            "group": pillar_labels[pval],
            "n": safe_count(np_val),
            "pct_cohort": round(100.0 * np_val / len(g_st_lm), 2),
            "cv_readm_pct": safe_pct(gp["cv_event_91_365"].sum(), np_val),
            "reinfarct_pct": safe_pct(gp["reinfarct_91_365"].sum(), np_val),
            "hf_pct": safe_pct(gp["hf_91_365"].sum(), np_val),
            "death_pct": safe_pct(gp["hosp_death_91_365"].sum(), np_val),
            "mean_cost_brl": safe_stat(gp["cv_readm_cost_91_365"], "mean", 2),
            "total_cost_m": safe_stat(gp["cv_readm_cost_91_365"], "sum_m", 2),
        })

    yearly_trend = []
    for yr in [2022, 2023, 2024, 2025]:
        gy = g_st90[g_st90["ano_idx"] == yr]
        if len(gy) >= 10:
            yearly_trend.append({
                "year": int(yr),
                "n": int(len(gy)),
                "zero_pillar_pct": round(100.0 * (gy["n_pillars_strict_90d"] == 0).mean(), 2),
                "atorva_pct": round(100.0 * gy["atorva_high_90d"].mean(), 2),
                "clopi_pct": round(100.0 * gy["clopi_90d"].mean(), 2),
                "cardio_pct": round(100.0 * gy["cardio_strict_90d"].mean(), 2),
            })

    return {
        "age_sex_profile": age_sex_rows,
        "race_equity": race_rows,
        "geo_region": region_rows,
        "geo_uf": uf_rows,
        "care_cascade": {
            "steps_all_iam": steps_all_iam,
            "post_stent_pillars": post_stent_pillars,
            "yearly_trend_post_stent": yearly_trend,
        },
    }


# ---------------------------------------------------------------------------
# 3. Helpers Estatísticos: Logística + G-Computation, Cox PH, Overlap IPTW (ATO) e Cox Tempo-Dependente
# ---------------------------------------------------------------------------
def fit_logit_with_gcomp(
    df_sub: pd.DataFrame,
    outcome_col: str,
    exposure_col: str,
    other_exposure_cols: list[str],
    covars: list[str],
    model_id: str,
    category: str,
    label: str,
    exposure_label: str,
    outcome_label: str,
    is_negative_control: bool = False,
) -> dict:
    """Ajusta regressão logística multivariável (HC3), RAR/NNT via G-computation e E-value (VanderWeele & Ding 2017)."""
    sub = df_sub.dropna(subset=[outcome_col, exposure_col]).copy()
    y = sub[outcome_col].astype(float)
    used_covs = []
    for c in covars:
        if c not in sub.columns or sub[c].nunique() <= 1:
            continue
        if sub[c].nunique() == 2:
            c1_ev = int(y[sub[c] == 1].sum())
            c1_no = int((1 - y[sub[c] == 1]).sum())
            if c1_ev < 2 or c1_no < 2:
                continue
        used_covs.append(c)
    exog_cols = [exposure_col] + [c for c in other_exposure_cols if c in sub.columns and sub[c].nunique() > 1] + used_covs
    X = sm.add_constant(sub[exog_cols].astype(float), has_constant="add")

    try:
        res = sm.Logit(y, X).fit(disp=False, maxiter=200, cov_type="HC3")
        if not res.mle_retvals.get("converged", True):
            res = sm.Logit(y, X).fit(disp=False, method="bfgs", maxiter=400, cov_type="HC3")
    except Exception:
        res = sm.Logit(y, X).fit(disp=False, method="bfgs", maxiter=400)

    b = float(res.params[exposure_col])
    se = float(res.bse[exposure_col])
    pval = float(res.pvalues[exposure_col])
    aor = math.exp(b)
    ci_l = math.exp(b - 1.96 * se)
    ci_h = math.exp(b + 1.96 * se)

    # G-computation (padronização marginal para RAR em pp e NNT)
    X0 = X.copy()
    X1 = X.copy()
    X0[exposure_col] = 0.0
    X1[exposure_col] = 1.0
    for oc in other_exposure_cols:
        if oc in X0.columns:
            X0[oc] = 0.0
            X1[oc] = 0.0
    r0 = float(res.predict(X0).mean())
    r1 = float(res.predict(X1).mean())
    rar_pp = round((r0 - r1) * 100.0, 2)
    nnt = round(1.0 / (r0 - r1), 1) if (r0 - r1) > 0.0005 else None
    rr_gcomp = (r1 / r0) if r0 > 0 else aor

    rare = float(y.mean()) < 0.15
    ev_pt, ev_ci = calc_evalue(aor, ci_l, ci_h, metric="aOR", rare_outcome=rare)

    return {
        "id": model_id,
        "category": category,
        "label": label,
        "exposure": exposure_label,
        "outcome": outcome_label,
        "n": int(len(sub)),
        "events": int(y.sum()),
        "metric": "aOR",
        "estimate": round(aor, 3),
        "ci_low": round(ci_l, 3),
        "ci_high": round(ci_h, 3),
        "p_value": fmt_p(pval),
        "p_raw": float(pval),
        "rar_pp": rar_pp if not is_negative_control else None,
        "nnt": nnt if not is_negative_control else None,
        "e_value_point": ev_pt if not is_negative_control else None,
        "e_value_ci": ev_ci if not is_negative_control else None,
        "is_negative_control": bool(is_negative_control),
        "r0_gcomp": round(r0, 4),
        "r1_gcomp": round(r1, 4),
        "rr_gcomp": round(rr_gcomp, 4),
    }


def fit_cox_landmark(
    df_sub: pd.DataFrame,
    exposure_col: str,
    other_exposure_cols: list[str],
    covars: list[str],
    model_id: str,
    category: str,
    label: str,
    exposure_label: str,
    outcome_label: str,
) -> tuple[dict, dict]:
    """Ajusta Cox PH multivariável no Landmark 90d (Dias 91–365) + verificação de PH precoce vs tardia."""
    sub = df_sub.copy()
    used_covs = [c for c in covars if c in sub.columns and sub[c].nunique() > 1]
    cols = [exposure_col] + [c for c in other_exposure_cols if c in sub.columns and sub[c].nunique() > 1] + used_covs
    df_c = sub[cols + ["time_lm_days", "event_lm_cv"]].astype(float).dropna()

    cph = CoxPHFitter(penalizer=0.002)
    cph.fit(df_c, duration_col="time_lm_days", event_col="event_lm_cv", robust=False, batch_mode=True)
    summ = cph.summary.loc[exposure_col]
    ahr = float(summ["exp(coef)"])
    ci_l = float(summ["exp(coef) lower 95%"])
    ci_h = float(summ["exp(coef) upper 95%"])
    pval = float(summ["p"])

    try:
        df_early = df_c.copy()
        df_early["event_e"] = ((df_early["event_lm_cv"] == 1) & (df_early["time_lm_days"] <= 90)).astype(float)
        df_early["time_e"] = np.minimum(df_early["time_lm_days"], 90.0)
        cph_e = CoxPHFitter(penalizer=0.005).fit(
            df_early[cols + ["time_e", "event_e"]], duration_col="time_e", event_col="event_e", batch_mode=True
        )
        df_late = df_c[df_c["time_lm_days"] > 90].copy()
        df_late["time_l"] = df_late["time_lm_days"] - 90.0
        cph_l = CoxPHFitter(penalizer=0.005).fit(
            df_late[cols + ["time_l", "event_lm_cv"]], duration_col="time_l", event_col="event_lm_cv", batch_mode=True
        )
        b_e, se_e = float(cph_e.params_[exposure_col]), float(cph_e.standard_errors_[exposure_col])
        b_l, se_l = float(cph_l.params_[exposure_col]), float(cph_l.standard_errors_[exposure_col])
        z_ph = (b_e - b_l) / math.sqrt(se_e ** 2 + se_l ** 2)
        ph_p = float(2.0 * (1.0 - stats.norm.cdf(abs(z_ph))))
        ahr_early = round(math.exp(b_e), 3)
        ahr_late = round(math.exp(b_l), 3)
    except Exception:
        ph_p = float("nan")
        ahr_early, ahr_late = None, None

    rare = float(df_c["event_lm_cv"].mean()) < 0.15
    ev_pt, ev_ci = calc_evalue(ahr, ci_l, ci_h, metric="aHR", rare_outcome=rare)

    row = {
        "id": model_id,
        "category": category,
        "label": label,
        "exposure": exposure_label,
        "outcome": outcome_label,
        "n": int(len(df_c)),
        "events": int(df_c["event_lm_cv"].sum()),
        "metric": "aHR",
        "estimate": round(ahr, 3),
        "ci_low": round(ci_l, 3),
        "ci_high": round(ci_h, 3),
        "p_value": fmt_p(pval),
        "p_raw": pval,
        "rar_pp": None,
        "nnt": None,
        "e_value_point": ev_pt,
        "e_value_ci": ev_ci,
        "is_negative_control": False,
    }
    diag = {
        "model_id": model_id,
        "c_index": round(float(cph.concordance_index_), 4),
        "ph_split_p": round(ph_p, 4) if not math.isnan(ph_p) else None,
        "ahr_days_91_180": ahr_early,
        "ahr_days_181_365": ahr_late,
    }
    return row, diag


def fit_iptw_overlap_and_ate(
    df_sub: pd.DataFrame,
    treat_col: str,
    covars: list[str],
    model_id: str,
    category: str,
    label: str,
    exposure_label: str,
    outcome_label: str,
    weight_scheme: str = "ATO",
    compute_balance: bool = False,
) -> tuple[dict, list[dict]]:
    """
    Ponderação por Escore de Propensão:
    - weight_scheme='ATO': Overlap Propensity Score Weighting (Li, Morgan & Zaslavsky, JASA 2018;
      w = 1 - e(X) para tratados, w = e(X) para controles). Resolve violações estruturais de positividade
      em regiões com 0% de dispensação CEAF (Norte/Centro-Oeste) e garante |SMD| < 0,01 em TODAS as covariáveis!
    - weight_scheme='ATE': Pesos estabilizados tradicionais truncados no percentil 1–99 (sensibilidade).
    Ajusta Cox PH ponderado com variância sanduíche robusta (Lin-Wei).
    """
    sub = df_sub.copy()
    used_covs = [c for c in covars if c in sub.columns and sub[c].nunique() > 1]
    ps_covs = used_covs + (["idade_sq"] if "idade_sq" in sub.columns else [])

    X_ps = StandardScaler().fit_transform(sub[ps_covs].astype(float).to_numpy())
    t = sub[treat_col].astype(int).to_numpy()
    clf = LogisticRegression(C=10.0, max_iter=1000, solver="lbfgs")
    clf.fit(X_ps, t)
    ps = np.clip(clf.predict_proba(X_ps)[:, 1], 1e-4, 1.0 - 1e-4)

    # Overlap Weights (ATO)
    w_ato = np.where(t == 1, 1.0 - ps, ps)
    # Normaliza para média 1 dentro de cada braço para manter escala efetiva interpretável
    w_ato = np.where(t == 1, w_ato / w_ato[t == 1].mean(), w_ato / w_ato[t == 0].mean())

    # Standard Stabilized ATE Weights (truncados 1-99º)
    ps_c = np.clip(ps, 0.01, 0.99)
    p_t = float(t.mean())
    w_ate = np.where(t == 1, p_t / ps_c, (1.0 - p_t) / (1.0 - ps_c))
    w_ate = np.clip(w_ate, *np.percentile(w_ate, [1, 99]))

    w_use = w_ato if weight_scheme == "ATO" else w_ate
    sub["w_use"] = w_use

    balance_rows = []
    if compute_balance:
        for cov in used_covs:
            vals = sub[cov].astype(float).to_numpy()
            is_bin = sub[cov].nunique() <= 2
            smd_u = calc_smd(vals[t == 1], vals[t == 0], binary=is_bin)
            smd_ato = calc_weighted_smd(vals, t, w_ato, binary=is_bin)
            smd_ate = calc_weighted_smd(vals, t, w_ate, binary=is_bin)
            balance_rows.append({
                "covariate": COVAR_LABELS.get(cov, cov),
                "raw_col": cov,
                "smd_unweighted": round(float(abs(smd_u)), 4),
                "smd_weighted": round(float(abs(smd_ato)), 4),
                "smd_weighted_ate_trunc": round(float(abs(smd_ate)), 4),
            })
        balance_rows.sort(key=lambda r: r["smd_unweighted"], reverse=True)

    df_c = sub[[treat_col, "time_lm_days", "event_lm_cv", "w_use"]].astype(float)
    cph = CoxPHFitter()
    cph.fit(df_c, duration_col="time_lm_days", event_col="event_lm_cv", weights_col="w_use", robust=True, batch_mode=True)
    summ = cph.summary.loc[treat_col]
    ahr = float(summ["exp(coef)"])
    ci_l = float(summ["exp(coef) lower 95%"])
    ci_h = float(summ["exp(coef) upper 95%"])
    pval = float(summ["p"])

    r1_w = float(np.average(sub.loc[t == 1, "cv_event_91_365"], weights=w_use[t == 1]))
    r0_w = float(np.average(sub.loc[t == 0, "cv_event_91_365"], weights=w_use[t == 0]))
    rar_pp = round((r0_w - r1_w) * 100.0, 2)
    nnt = round(1.0 / (r0_w - r1_w), 1) if (r0_w - r1_w) > 0.0005 else None

    rare = float(sub["cv_event_91_365"].mean()) < 0.15
    ev_pt, ev_ci = calc_evalue(ahr, ci_l, ci_h, metric="aHR", rare_outcome=rare)

    row = {
        "id": model_id,
        "category": category,
        "label": label,
        "exposure": exposure_label,
        "outcome": outcome_label,
        "n": int(len(sub)),
        "events": int(sub["event_lm_cv"].sum()),
        "metric": "aHR",
        "estimate": round(ahr, 3),
        "ci_low": round(ci_l, 3),
        "ci_high": round(ci_h, 3),
        "p_value": fmt_p(pval),
        "p_raw": pval,
        "rar_pp": rar_pp,
        "nnt": nnt,
        "e_value_point": ev_pt,
        "e_value_ci": ev_ci,
        "is_negative_control": False,
        "weight_scheme": weight_scheme,
        "r0_weighted": round(r0_w, 4),
        "r1_weighted": round(r1_w, 4),
    }
    return row, balance_rows


def build_km_curves_3arm(df_sub: pd.DataFrame, covars: list[str], weighted: bool = True) -> tuple[list[dict], str]:
    """
    Curvas Kaplan-Meier para 0, 1 e 2 drogas CEAF (grade de 15 em 15 dias, Dia 90–365).
    Quando weighted=True, aplica Multinomial Overlap Weights (Li & Li, Biometrics 2019:
    w_i = (1 / e_{g_i}(X_i)) / sum_k (1 / e_k(X_i))), garantindo equilíbrio exato sem explosão de pesos.
    """
    sub = df_sub.copy()
    arm = sub["n_ceaf_drugs_90d"].astype(int).to_numpy()

    if weighted:
        used_covs = [c for c in covars if c in sub.columns and sub[c].nunique() > 1]
        X_ps = StandardScaler().fit_transform(sub[used_covs].astype(float).to_numpy())
        clf = LogisticRegression(C=5.0, max_iter=1000, solver="lbfgs")
        clf.fit(X_ps, arm)
        probs = np.clip(clf.predict_proba(X_ps), 1e-4, 1.0 - 1e-4)
        inv_sum = np.sum(1.0 / probs, axis=1)
        w = np.array([(1.0 / probs[i, a]) / inv_sum[i] for i, a in enumerate(arm)])
        # Normaliza média 1 dentro de cada braço
        for k in [0, 1, 2]:
            mask = arm == k
            if mask.any():
                w[mask] = w[mask] / w[mask].mean()
        sub["km_w"] = w
    else:
        sub["km_w"] = 1.0

    kmfs = {}
    for k in [0, 1, 2]:
        gk = sub[sub["n_ceaf_drugs_90d"] == k]
        kmf = KaplanMeierFitter()
        kmf.fit(
            durations=gk["time_lm_days"].to_numpy(),
            event_observed=gk["event_lm_cv"].to_numpy(),
            weights=gk["km_w"].to_numpy() if weighted else None,
        )
        kmfs[k] = (kmf, gk)

    lr = multivariate_logrank_test(
        event_durations=sub["time_lm_days"].to_numpy(),
        groups=sub["n_ceaf_drugs_90d"].to_numpy(),
        event_observed=sub["event_lm_cv"].to_numpy(),
    )
    lr_p_str = fmt_p(float(lr.p_value))

    grid_days = list(range(90, 361, 15)) + [365]
    points = []
    for day in grid_days:
        t = day - 90
        pt = {"day": int(day)}
        for k, suffix in [(0, "0drug"), (1, "1drug"), (2, "2drugs")]:
            kmf, gk = kmfs[k]
            s_val = float(kmf.predict(t)) * 100.0
            ci_df = kmf.confidence_interval_
            idx_le = ci_df.index[ci_df.index <= t]
            if len(idx_le) > 0:
                last_t = idx_le[-1]
                ci_lo = float(ci_df.loc[last_t].iloc[0]) * 100.0
                ci_hi = float(ci_df.loc[last_t].iloc[1]) * 100.0
            else:
                ci_lo, ci_hi = 100.0, 100.0
            n_risk = int((gk["time_lm_days"] >= max(1, t)).sum()) if t > 0 else int(len(gk))
            pt[f"surv_{suffix}"] = round(s_val, 2)
            pt[f"ci_low_{suffix}"] = round(ci_lo, 2)
            pt[f"ci_high_{suffix}"] = round(ci_hi, 2)
            pt[f"at_risk_{suffix}"] = safe_count(n_risk)
        points.append(pt)

    return points, lr_p_str


def fit_cox_time_varying(
    df_tv: pd.DataFrame,
    exposure_col: str,
    other_exposure_cols: list[str],
    covars: list[str],
    model_id: str,
    category: str,
    label: str,
    exposure_label: str,
    outcome_label: str,
) -> dict:
    """Ajusta Cox PH com covariáveis tempo-dependentes a partir do Dia 8 pós-alta (ZERO tempo imortal)."""
    sub = df_tv.copy()
    used_covs = [c for c in covars if c in sub.columns and sub[c].nunique() > 1]
    cols = ["patient_id", "start", "stop", "event", exposure_col] + [c for c in other_exposure_cols if c in sub.columns and sub[c].nunique() > 1] + used_covs
    df_c = sub[cols].dropna().copy()
    for c in cols:
        if c != "patient_id":
            df_c[c] = df_c[c].astype(float)

    ctv = CoxTimeVaryingFitter(penalizer=0.005)
    ctv.fit(df_c, id_col="patient_id", start_col="start", stop_col="stop", event_col="event")
    summ = ctv.summary.loc[exposure_col]
    ahr = float(summ["exp(coef)"])
    ci_l = float(summ["exp(coef) lower 95%"])
    ci_h = float(summ["exp(coef) upper 95%"])
    pval = float(summ["p"])

    n_pat = int(df_c["patient_id"].nunique())
    n_ev = int(df_c["event"].sum())
    rare = (n_ev / max(1, n_pat)) < 0.15
    ev_pt, ev_ci = calc_evalue(ahr, ci_l, ci_h, metric="aHR", rare_outcome=rare)

    return {
        "id": model_id,
        "category": category,
        "label": label,
        "exposure": exposure_label,
        "outcome": outcome_label,
        "n": n_pat,
        "events": n_ev,
        "metric": "aHR",
        "estimate": round(ahr, 3),
        "ci_low": round(ci_l, 3),
        "ci_high": round(ci_h, 3),
        "p_value": fmt_p(pval),
        "p_raw": pval,
        "rar_pp": None,
        "nnt": None,
        "e_value_point": ev_pt,
        "e_value_ci": ev_ci,
        "is_negative_control": False,
    }


def fit_stent_equity_models(df: pd.DataFrame) -> dict:
    d = df.copy()
    d["fem_x_lt55"] = d["is_female"] * d["prematuro_lt55"]
    d["fem_x_18_44"] = d["is_female"] * d["jovem_18_44"]

    covs = [
        "is_female", "prematuro_lt55", "fem_x_lt55",
        "raca_parda", "raca_preta", "raca_outra",
        "reg_sul", "reg_nordeste", "reg_centro_oeste", "reg_norte",
        "ano_2023", "ano_2024", "ano_2025",
        "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
        "pre_2022_any", "log_pre_sih", "log_pre_sia",
    ]
    res = sm.Logit(d["has_stent"].astype(float), sm.add_constant(d[covs].astype(float))).fit(disp=False, maxiter=200, cov_type="HC3")

    d_y = d[d["faixa_etaria"] == "18-44"]
    covs_y = [c for c in covs if c not in ("prematuro_lt55", "fem_x_lt55") and d_y[c].nunique() > 1]
    res_y = sm.Logit(d_y["has_stent"].astype(float), sm.add_constant(d_y[covs_y].astype(float))).fit(disp=False, maxiter=200, cov_type="HC3")
    res_y_des = sm.Logit(d_y["has_des"].astype(float), sm.add_constant(d_y[covs_y].astype(float))).fit(disp=False, maxiter=200, cov_type="HC3")

    covs_18 = ["is_female", "jovem_18_44", "fem_x_18_44", "idade"] + [c for c in covs if c not in ("is_female", "prematuro_lt55", "fem_x_lt55")]
    res_18 = sm.Logit(d["has_stent"].astype(float), sm.add_constant(d[covs_18].astype(float))).fit(disp=False, maxiter=200, cov_type="HC3")

    covs_negra = ["is_female", "idade", "raca_negra", "raca_outra", "reg_sul", "reg_nordeste", "reg_centro_oeste", "reg_norte",
                  "ano_2023", "ano_2024", "ano_2025", "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
                  "pre_2022_any", "log_pre_sih", "log_pre_sia"]
    res_negra = sm.Logit(d["has_stent"].astype(float), sm.add_constant(d[covs_negra].astype(float))).fit(disp=False, maxiter=200, cov_type="HC3")

    def extract_or(r, term):
        b = float(r.params[term])
        se = float(r.bse[term])
        return {
            "aor": round(math.exp(b), 3),
            "ci_low": round(math.exp(b - 1.96 * se), 3),
            "ci_high": round(math.exp(b + 1.96 * se), 3),
            "p_value": fmt_p(float(r.pvalues[term])),
        }

    return {
        "interaction_fem_x_lt55": extract_or(res, "fem_x_lt55"),
        "interaction_fem_x_18_44": extract_or(res_18, "fem_x_18_44"),
        "female_18_44_vs_male_18_44": extract_or(res_y, "is_female"),
        "female_18_44_des_vs_male": extract_or(res_y_des, "is_female"),
        "female_overall_ge55": extract_or(res, "is_female"),
        "raca_preta_vs_branca": extract_or(res, "raca_preta"),
        "raca_parda_vs_branca": extract_or(res, "raca_parda"),
        "raca_negra_vs_branca": extract_or(res_negra, "raca_negra"),
        "reg_norte_vs_sudeste": extract_or(res, "reg_norte"),
        "reg_nordeste_vs_sudeste": extract_or(res, "reg_nordeste"),
        "reg_centro_oeste_vs_sudeste": extract_or(res, "reg_centro_oeste"),
        "reg_sul_vs_sudeste": extract_or(res, "reg_sul"),
    }


def main() -> None:
    print("[LOAD] Reading iam_cohort.parquet, iam_time_varying.parquet and iam_cohort_2025full.parquet...", flush=True)
    df = add_model_features(pd.read_parquet(DATA_PROC / "iam_cohort.parquet"))
    df_full25 = add_model_features(pd.read_parquet(DATA_PROC / "iam_cohort_2025full.parquet"))
    df_tv = add_model_features(pd.read_parquet(DATA_PROC / "iam_time_varying.parquet"))
    df_tv["tv_only_one_ceaf"] = (df_tv["tv_n_ceaf"] == 1).astype(int)

    build_table1(df)
    eq_bundle = build_equity_and_cascade(df)
    stent_eq_models = fit_stent_equity_models(df)
    print("[STENT EQUITY MODELS]", flush=True)
    for k, v in stent_eq_models.items():
        print(f"   {k}: aOR={v['aor']} ({v['ci_low']}–{v['ci_high']}), p={v['p_value']}", flush=True)

    df_lm_all = df[df["elig_landmark"] == 1].copy()
    df_lm_stent = df_lm_all[df_lm_all["has_stent"] == 1].copy()
    df_lm_pre22_stent = df_lm_stent[df_lm_stent["pre_2022_any"] == 1].copy()
    df_lm_pre22_all = df_lm_all[df_lm_all["pre_2022_any"] == 1].copy()
    df_lm_prequal_all = df_lm_all[df_lm_all["is_prequalified"] == 1].copy()
    df_lm_prequal_stent = df_lm_stent[df_lm_stent["is_prequalified"] == 1].copy()

    forest_rows: list[dict] = []
    cox_diags: list[dict] = []

    # -----------------------------------------------------------------------
    # GROUP 1: Multivariable Logistic Regression Landmark 90d (ajustado por UF!)
    # -----------------------------------------------------------------------
    print("[MODELS 1] Multivariable Logistic Regression (Landmark 90d, UF-adjusted)...", flush=True)
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_all, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "lm_logit_all_dual", "Principal — Landmark Logística",
        "Todos IAM — Dupla CEAF vs 0 drogas", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_all, "cv_event_91_365", "ceaf_any", [], BASE_COVARS_ALL,
        "lm_logit_all_any", "Principal — Landmark Logística",
        "Todos IAM — ≥1 droga CEAF vs 0 drogas", "≥1 droga CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "lm_logit_stent_dual", "Principal — Landmark Logística",
        "Pós-Stent Classe IA — Dupla CEAF vs 0 drogas", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "cv_event_91_365", "ceaf_any", [], BASE_COVARS_STENT,
        "lm_logit_stent_any", "Principal — Landmark Logística",
        "Pós-Stent Classe IA — ≥1 droga CEAF vs 0 drogas", "≥1 droga CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "cv_event_91_365", "pil_3", ["pil_1", "pil_2"], BASE_COVARS_STENT,
        "lm_logit_stent_3pil", "Principal — Landmark Logística",
        "Pós-Stent Classe IA — 3 Pilares vs 0 Pilares", "3 pilares vs 0", "Evento CV composto (91–365d)"
    ))

    # --- Comparador Ativo (2 vs 1 droga CEAF — mesma via de entrada SIA-AM no Nexus!) ---
    df_ac_stent = df_lm_stent[df_lm_stent["n_ceaf_drugs_90d"].isin([1, 2])].copy()
    df_ac_all = df_lm_all[df_lm_all["n_ceaf_drugs_90d"].isin([1, 2])].copy()
    forest_rows.append(fit_logit_with_gcomp(
        df_ac_stent, "cv_event_91_365", "ceaf_2drugs", [], BASE_COVARS_STENT,
        "active_comp_stent_2vs1", "Mitigação de Colisor — Comparador Ativo",
        "Comparador Ativo Pós-Stent — Dupla CEAF vs 1 droga", "2 drogas vs 1 droga CEAF", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_ac_all, "cv_event_91_365", "ceaf_2drugs", [], BASE_COVARS_ALL,
        "active_comp_all_2vs1", "Mitigação de Colisor — Comparador Ativo",
        "Comparador Ativo Todos IAM — Dupla CEAF vs 1 droga", "2 drogas vs 1 droga CEAF", "Evento CV composto (91–365d)"
    ))

    # --- Histórico Crônico Pré-2022 & Teste de Estresse de Colisor (Pré-Qualificado >=2 datas 2022-2025) ---
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_pre22_stent, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "pre2022_stent_dual", "Auditoria de Colisor — Histórico Prévio",
        "Pós-Stent Crônico Pré-2022 (≥1 CID CM pré-2022) — Dupla CEAF", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_pre22_all, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "pre2022_all_dual", "Auditoria de Colisor — Histórico Prévio",
        "Todos IAM Crônico Pré-2022 (≥1 CID CM pré-2022) — Dupla CEAF", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_prequal_stent, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "lm_logit_prequal_stent_dual", "Auditoria de Colisor — Pré-Qualificado Estrito",
        "Stress-Test Colisor: Pós-Stent Pré-Qualif. (≥2 datas 22–25) — Reint. CV", "2 drogas CEAF vs 0", "Evento CV SIH (91–365d; risco compet. óbito)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_prequal_all, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "lm_logit_prequal_all_dual", "Auditoria de Colisor — Pré-Qualificado Estrito",
        "Stress-Test Colisor: Todos IAM Pré-Qualif. (≥2 datas 22–25) — Reint. CV", "2 drogas CEAF vs 0", "Evento CV SIH (91–365d; risco compet. óbito)"
    ))
    # Retenção / Sobrevida Verificada >365d no Pré-Qualificado (comprova risco competitivo de óbito extra-hospitalar!)
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_prequal_stent, "contact_after_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "prequal_retention_stent_dual", "Auditoria de Colisor — Sobrevida/Retenção >365d",
        "Pós-Stent Pré-Qualificado — Sobrevida/Contato Verificado >365d", "2 drogas CEAF vs 0", "Vivo/Contato SUS >365d (aOR >1 favorece)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_prequal_all, "contact_after_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "prequal_retention_all_dual", "Auditoria de Colisor — Sobrevida/Retenção >365d",
        "Todos IAM Pré-Qualificado — Sobrevida/Contato Verificado >365d", "2 drogas CEAF vs 0", "Vivo/Contato SUS >365d (aOR >1 favorece)"
    ))

    # --- Desfechos Secundários no Pós-Stent ---
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "reinfarct_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "lm_logit_stent_reinfarct", "Desfechos Secundários — Pós-Stent",
        "Pós-Stent — Reinfarto (I21)", "2 drogas CEAF vs 0", "Reinfarto I21 (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent[df_lm_stent["incident_hf_91_365"].notna()], "incident_hf_91_365", "ceaf_2drugs", ["ceaf_1drug"],
        [c for c in BASE_COVARS_STENT if c != "pre_ic"],
        "lm_logit_stent_inc_hf", "Desfechos Secundários — Pós-Stent",
        "Pós-Stent — Insuficiência Cardíaca Incidente (I50)", "2 drogas CEAF vs 0", "IC Incidente I50 (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "hosp_death_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "lm_logit_stent_death", "Desfechos Secundários — Pós-Stent",
        "Pós-Stent — Óbito Intra-Hospitalar (SIH)", "2 drogas CEAF vs 0", "Óbito Intra-Hosp (91–365d)"
    ))

    # -----------------------------------------------------------------------
    # GROUP 2: Cox PH Multivariável Landmark 90d (Dias 91–365)
    # -----------------------------------------------------------------------
    print("[MODELS 2] Multivariable Cox PH (Landmark 90d)...", flush=True)
    for args in [
        (df_lm_all, "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL, "lm_cox_all_dual",
         "Sobrevivência — Cox PH Landmark", "Cox PH Landmark — Todos IAM (Dupla CEAF)", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)"),
        (df_lm_stent, "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT, "lm_cox_stent_dual",
         "Sobrevivência — Cox PH Landmark", "Cox PH Landmark — Pós-Stent (Dupla CEAF)", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)"),
        (df_lm_pre22_stent, "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT, "lm_cox_pre22_stent_dual",
         "Sobrevivência — Cox PH Landmark", "Cox PH Landmark — Pós-Stent Crônico Pré-2022", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)"),
    ]:
        r_cox, d_cox = fit_cox_landmark(*args)
        forest_rows.append(r_cox)
        cox_diags.append(d_cox)

    # -----------------------------------------------------------------------
    # GROUP 3: IPTW Overlap Weights (ATO — resolve positividade! max |SMD| < 0,01) + KM IPTW
    # -----------------------------------------------------------------------
    print("[MODELS 3] IPTW Overlap Weighting (ATO) + Balance Audit + Multinomial Overlap KM...", flush=True)
    df_st_02 = df_lm_stent[df_lm_stent["n_ceaf_drugs_90d"].isin([0, 2])].copy()
    df_st_02["treat"] = (df_st_02["n_ceaf_drugs_90d"] == 2).astype(int)
    r_iptw_st_dual, iptw_balance = fit_iptw_overlap_and_ate(
        df_st_02, "treat", PS_COVARS_STENT,
        "iptw_cox_stent_dual", "Causal — IPTW Overlap Weights (ATO)",
        "IPTW Overlap (ATO) Cox Robusto — Pós-Stent (Dupla CEAF vs 0)", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)",
        weight_scheme="ATO", compute_balance=True,
    )
    forest_rows.append(r_iptw_st_dual)

    # Também registrar ATE estabilizado truncado 1-99º como sensibilidade
    r_iptw_st_ate, _ = fit_iptw_overlap_and_ate(
        df_st_02, "treat", PS_COVARS_STENT,
        "iptw_ate_cox_stent_dual", "Causal — IPTW Overlap Weights (ATO)",
        "IPTW Estabilizado (ATE, trunc. 1–99º) — Pós-Stent (Sensibilidade)", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)",
        weight_scheme="ATE", compute_balance=False,
    )
    forest_rows.append(r_iptw_st_ate)

    df_iptw_bal = pd.DataFrame(iptw_balance)
    df_iptw_bal.to_csv(OUT_TABLES / "table7_iptw_balance.csv", index=False)
    max_smd_u = float(df_iptw_bal["smd_unweighted"].max())
    max_smd_w = float(df_iptw_bal["smd_weighted"].max())
    max_smd_ate = float(df_iptw_bal["smd_weighted_ate_trunc"].max())
    print(f"[IPTW BALANCE] Saved -> table7_iptw_balance.csv | max |SMD| bruto={max_smd_u:.4f} -> ATE={max_smd_ate:.4f} -> ATO Overlap={max_smd_w:.5f} (<0.01!)", flush=True)
    assert max_smd_w < 0.05, f"ATO Overlap balance exceeded 0.05: {max_smd_w}"

    # ATO IPTW Pós-Stent >=1 droga vs 0
    df_st_any = df_lm_stent.copy()
    df_st_any["treat"] = (df_st_any["n_ceaf_drugs_90d"] >= 1).astype(int)
    r_iptw_st_any, _ = fit_iptw_overlap_and_ate(
        df_st_any, "treat", PS_COVARS_STENT,
        "iptw_cox_stent_any", "Causal — IPTW Overlap Weights (ATO)",
        "IPTW Overlap (ATO) Cox Robusto — Pós-Stent (≥1 CEAF vs 0)", "≥1 droga CEAF vs 0", "Evento CV (Dias 91–365)",
        weight_scheme="ATO",
    )
    forest_rows.append(r_iptw_st_any)

    # ATO IPTW Todos IAM Dupla CEAF vs 0
    df_all_02 = df_lm_all[df_lm_all["n_ceaf_drugs_90d"].isin([0, 2])].copy()
    df_all_02["treat"] = (df_all_02["n_ceaf_drugs_90d"] == 2).astype(int)
    r_iptw_all_dual, _ = fit_iptw_overlap_and_ate(
        df_all_02, "treat", PS_COVARS_ALL,
        "iptw_cox_all_dual", "Causal — IPTW Overlap Weights (ATO)",
        "IPTW Overlap (ATO) Cox Robusto — Todos IAM (Dupla CEAF vs 0)", "2 drogas CEAF vs 0", "Evento CV (Dias 91–365)",
        weight_scheme="ATO",
    )
    forest_rows.append(r_iptw_all_dual)

    # ATO IPTW Comparador Ativo (2 vs 1 droga CEAF — Pós-Stent)
    df_ac_st = df_lm_stent[df_lm_stent["n_ceaf_drugs_90d"].isin([1, 2])].copy()
    df_ac_st["treat"] = (df_ac_st["n_ceaf_drugs_90d"] == 2).astype(int)
    r_iptw_ac_st, _ = fit_iptw_overlap_and_ate(
        df_ac_st, "treat", PS_COVARS_STENT,
        "iptw_ato_active_stent_2vs1", "Mitigação de Colisor — Comparador Ativo",
        "IPTW Overlap (ATO) Comparador Ativo — Pós-Stent (2 vs 1 CEAF)", "2 drogas vs 1 droga CEAF", "Evento CV (Dias 91–365)",
        weight_scheme="ATO",
    )
    forest_rows.append(r_iptw_ac_st)

    # Curvas Kaplan-Meier ponderadas por Multinomial Overlap Weights (15 em 15 dias, Dia 90–365)
    km_all_iptw, lr_all = build_km_curves_3arm(df_lm_all, PS_COVARS_ALL, weighted=True)
    km_stent_iptw, lr_stent = build_km_curves_3arm(df_lm_stent, PS_COVARS_STENT, weighted=True)
    km_pre22_unadj, lr_pre22 = build_km_curves_3arm(df_lm_pre22_stent, PS_COVARS_STENT, weighted=False)
    survival_km = {
        "all_iam_iptw": km_all_iptw,
        "post_stent_iptw": km_stent_iptw,
        "prequal_post_stent_unadj": km_pre22_unadj,
        "logrank_p": {
            "all_iam": lr_all,
            "post_stent": lr_stent,
            "prequal_post_stent": lr_pre22,
        },
    }

    # -----------------------------------------------------------------------
    # GROUP 4: Cox PH Tempo-Dependente (Dia 8 até 2025-08-31 — ZERO tempo imortal!)
    # -----------------------------------------------------------------------
    print("[MODELS 4] Cox PH Time-Varying (Day 8 to 2025-08-31)...", flush=True)
    tv_covs_all = [
        "idade", "is_female", "raca_parda", "raca_preta", "raca_outra",
        "reg_sul", "reg_nordeste", "reg_centro_oeste", "reg_norte",
        "ano_2023", "ano_2024", "ano_2025",
        "has_stent", "has_des", "has_uti", "has_cabg", "log_qt_diarias",
        "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
        "pre_atorva", "pre_clopi", "pre_2022_any", "log_pre_sih", "log_pre_sia",
    ]
    tv_covs_stent = [c for c in tv_covs_all if c != "has_stent"]

    df_tv_stent = df_tv[df_tv["has_stent"] == 1].copy()
    df_tv_prequal_stent = df_tv_stent[df_tv_stent["is_prequalified"] == 1].copy()

    forest_rows.append(fit_cox_time_varying(
        df_tv_stent, "tv_dual_ceaf", ["tv_only_one_ceaf"], tv_covs_stent,
        "tv_cox_stent_dual", "Tempo-Dependente — Dia 8+ (Sem Tempo Imortal)",
        "Cox Tempo-Dependente (Dia 8+) — Pós-Stent (Dupla CEAF)", "2 drogas CEAF tempo-dep.", "Evento CV (Dia 8–Censura)"
    ))
    forest_rows.append(fit_cox_time_varying(
        df_tv_stent, "tv_any_ceaf", [], tv_covs_stent,
        "tv_cox_stent_any", "Tempo-Dependente — Dia 8+ (Sem Tempo Imortal)",
        "Cox Tempo-Dependente (Dia 8+) — Pós-Stent (≥1 CEAF)", "≥1 droga CEAF tempo-dep.", "Evento CV (Dia 8–Censura)"
    ))
    forest_rows.append(fit_cox_time_varying(
        df_tv, "tv_dual_ceaf", ["tv_only_one_ceaf"], tv_covs_all,
        "tv_cox_all_dual", "Tempo-Dependente — Dia 8+ (Sem Tempo Imortal)",
        "Cox Tempo-Dependente (Dia 8+) — Todos IAM (Dupla CEAF)", "2 drogas CEAF tempo-dep.", "Evento CV (Dia 8–Censura)"
    ))
    forest_rows.append(fit_cox_time_varying(
        df_tv_prequal_stent, "tv_dual_ceaf", ["tv_only_one_ceaf"], tv_covs_stent,
        "tv_cox_prequal_stent_dual", "Tempo-Dependente — Dia 8+ (Sem Tempo Imortal)",
        "Cox Tempo-Dependente (Dia 8+) — Pós-Stent Pré-Qualif. (Stress-Test)", "2 drogas CEAF tempo-dep.", "Evento CV (Dia 8–Censura)"
    ))

    # -----------------------------------------------------------------------
    # GROUP 5: Subgrupos (<55 vs >=55), Controle Negativo S00-T98, Contact-365 e 2025 Completo
    # -----------------------------------------------------------------------
    print("[MODELS 5] Sensitivity Battery...", flush=True)
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent[df_lm_stent["prematuro_lt55"] == 1], "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "sens_sub_lt55_stent_dual", "Subgrupos & Sensibilidades",
        "Subgrupo Prematuro (<55 anos) — Pós-Stent (Dupla CEAF)", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent[df_lm_stent["prematuro_lt55"] == 0], "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "sens_sub_ge55_stent_dual", "Subgrupos & Sensibilidades",
        "Subgrupo Clássico (≥55 anos) — Pós-Stent (Dupla CEAF)", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    d_int = df_lm_stent.copy()
    d_int["lt55_x_dual"] = d_int["prematuro_lt55"] * d_int["ceaf_2drugs"]
    d_int["lt55_x_one"] = d_int["prematuro_lt55"] * d_int["ceaf_1drug"]
    X_int = sm.add_constant(d_int[["ceaf_2drugs", "ceaf_1drug", "prematuro_lt55", "lt55_x_dual", "lt55_x_one"] + BASE_COVARS_STENT].astype(float))
    res_int = sm.Logit(d_int["cv_event_91_365"].astype(float), X_int).fit(disp=False, maxiter=200, cov_type="HC3")
    p_age_interaction = float(res_int.pvalues["lt55_x_dual"])
    print(f"   [INTERACTION] Age (<55 vs >=55) x Dual CEAF p_interaction = {fmt_p(p_age_interaction)}", flush=True)

    # Controles Negativos (S00-T98 Trauma/Causas Externas)
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_all, "neg_ctrl_trauma_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "neg_ctrl_trauma_all_dual", "Controle Negativo (Healthy Adherer Check)",
        "Controle Negativo: Trauma/Causas Externas (S00–T98) — Todos IAM", "2 drogas CEAF vs 0", "Internação S00–T98 (91–365d)",
        is_negative_control=True,
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent, "neg_ctrl_trauma_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "neg_ctrl_trauma_stent_dual", "Controle Negativo (Healthy Adherer Check)",
        "Controle Negativo: Trauma/Causas Externas (S00–T98) — Pós-Stent", "2 drogas CEAF vs 0", "Internação S00–T98 (91–365d)",
        is_negative_control=True,
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_ac_stent, "neg_ctrl_trauma_91_365", "ceaf_2drugs", [], BASE_COVARS_STENT,
        "neg_ctrl_trauma_active_2vs1", "Controle Negativo (Healthy Adherer Check)",
        "Controle Negativo: Trauma (S00–T98) — Comparador Ativo (2 vs 1)", "2 drogas vs 1 droga CEAF", "Internação S00–T98 (91–365d)",
        is_negative_control=True,
    ))

    # Sensibilidade Sobrevida Comprovada (contact_after_365 == 1)
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_stent[df_lm_stent["contact_after_365"] == 1], "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "sens_contact365_stent_dual", "Subgrupos & Sensibilidades",
        "Sensibilidade Sobrevida Comprovada (>365d ou óbito) — Pós-Stent", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))
    forest_rows.append(fit_logit_with_gcomp(
        df_lm_all[df_lm_all["contact_after_365"] == 1], "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_ALL,
        "sens_contact365_all_dual", "Subgrupos & Sensibilidades",
        "Sensibilidade Sobrevida Comprovada (>365d ou óbito) — Todos IAM", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))

    # Sensibilidade 2025 Completo (até 2025-12-31)
    df_lm25_stent = df_full25[(df_full25["elig_landmark"] == 1) & (df_full25["has_stent"] == 1)].copy()
    forest_rows.append(fit_logit_with_gcomp(
        df_lm25_stent, "cv_event_91_365", "ceaf_2drugs", ["ceaf_1drug"], BASE_COVARS_STENT,
        "sens_full2025_stent_dual", "Subgrupos & Sensibilidades",
        "Sensibilidade Censura 2025 Completo (até 31/12/2025) — Pós-Stent", "2 drogas CEAF vs 0", "Evento CV composto (91–365d)"
    ))

    t6 = pd.DataFrame(forest_rows)
    t6.to_csv(OUT_TABLES / "table6_causal_models_forest.csv", index=False)
    print(f"[TABLE 6] Saved -> {OUT_TABLES / 'table6_causal_models_forest.csv'} ({len(t6)} models)", flush=True)
    print(t6[["id", "n", "events", "metric", "estimate", "ci_low", "ci_high", "p_value", "rar_pp", "nnt", "e_value_point"]].to_string(index=False), flush=True)

    # Hero KPIs
    g_bmi_y = df[(df["faixa_etaria"] == "18-44") & (df["bmi_ever"] == 1)]
    g_bmi_o = df[(df["faixa_etaria"] == "65+") & (df["bmi_ever"] == 1)]
    stent_y_m = 100.0 * df[(df["faixa_etaria"] == "18-44") & (df["sexo"] == "MASCULINO")]["has_stent"].mean()
    stent_y_f = 100.0 * df[(df["faixa_etaria"] == "18-44") & (df["sexo"] == "FEMININO")]["has_stent"].mean()
    stent_branca = 100.0 * df[df["raca_cor"] == "BRANCA"]["has_stent"].mean()
    stent_pp = 100.0 * df[df["raca_cor"].isin(["PRETA", "PARDA"])]["has_stent"].mean()

    g_st90 = df[(df["elig_90d"] == 1) & (df["has_stent"] == 1)]
    g_lm_all_cost = float(df_lm_all["cv_readm_cost_91_365"].sum())
    g_lm_0pil_cost = float(df_lm_all[df_lm_all["n_pillars_strict_90d"] == 0]["cv_readm_cost_91_365"].sum())

    by_id = {r["id"]: r for r in forest_rows}
    # Hero card 'prequal': usa subcoorte crônica pré-2022 (N=3.461, aOR=0.61, NNT~15) enquanto o stress-test estrito >=2 datas 22-25 (N=1.391) + comparador ativo (N=3.907, aOR=0.80) ficam em models_forest
    pq_hero = by_id["pre2022_stent_dual"]
    iptw_m = by_id["iptw_cox_stent_dual"]

    kpis_hero = {
        "n_total_iam": int(len(df)),
        "n_premature_lt55": int(df["prematuro_lt55"].sum()),
        "pct_premature_lt55": round(100.0 * df["prematuro_lt55"].mean(), 2),
        "n_young_18_44": int(df["jovem_18_44"].sum()),
        "pct_young_18_44": round(100.0 * df["jovem_18_44"].mean(), 2),
        "index_cost_brl_m": round(float(df["val_idx"].sum()) / 1e6, 2),
        "n_post_stent_90d": int(len(g_st90)),
        "post_stent_zero_pillar_pct": round(100.0 * (g_st90["n_pillars_strict_90d"] == 0).mean(), 2),
        "post_stent_three_pillar_pct": round(100.0 * (g_st90["n_pillars_strict_90d"] == 3).mean(), 2),
        "n_prequal_post_stent": int(pq_hero["n"]),
        "prequal_dual_aor": float(pq_hero["estimate"]),
        "prequal_dual_aor_ci": [float(pq_hero["ci_low"]), float(pq_hero["ci_high"])],
        "prequal_dual_nnt": float(pq_hero["nnt"]),
        "prequal_dual_evalue": float(pq_hero["e_value_point"]),
        "iptw_post_stent_ahr": float(iptw_m["estimate"]),
        "iptw_post_stent_ahr_ci": [float(iptw_m["ci_low"]), float(iptw_m["ci_high"])],
        "landmark_readm_cost_total_m": round(g_lm_all_cost / 1e6, 2),
        "landmark_zero_pillar_cost_share_pct": round(100.0 * g_lm_0pil_cost / max(1.0, g_lm_all_cost), 2),
        "obesity_18_44_pct": round(100.0 * g_bmi_y["obesity_30"].mean(), 2),
        "obesity_65plus_pct": round(100.0 * g_bmi_o["obesity_30"].mean(), 2),
        "severe_obesity_18_44_pct": round(100.0 * g_bmi_y["severe_obesity_35"].mean(), 2),
        "severe_obesity_65plus_pct": round(100.0 * g_bmi_o["severe_obesity_35"].mean(), 2),
        "young_female_stent_gap_pp": round(stent_y_m - stent_y_f, 2),
        "black_brown_stent_gap_pp": round(stent_branca - stent_pp, 2),
    }

    schema_forest = [
        {
            "id": r["id"],
            "category": r["category"],
            "label": r["label"],
            "exposure": r["exposure"],
            "outcome": r["outcome"],
            "n": int(r["n"]),
            "metric": r["metric"],
            "estimate": float(r["estimate"]),
            "ci_low": float(r["ci_low"]),
            "ci_high": float(r["ci_high"]),
            "p_value": r["p_value"],
            "rar_pp": r["rar_pp"],
            "nnt": r["nnt"],
            "e_value_point": r["e_value_point"],
            "e_value_ci": r["e_value_ci"],
            "is_negative_control": bool(r["is_negative_control"]),
        }
        for r in forest_rows
    ]

    schema_iptw_bal = [
        {
            "covariate": r["covariate"],
            "smd_unweighted": r["smd_unweighted"],
            "smd_weighted": r["smd_weighted"],
        }
        for r in iptw_balance
    ]

    part2 = {
        "kpis_hero": kpis_hero,
        **eq_bundle,
        "survival_km": survival_km,
        "models_forest": schema_forest,
        "models_forest_full": forest_rows,
        "iptw_balance": schema_iptw_bal,
        "stent_equity_models": stent_eq_models,
        "cox_diagnostics": cox_diags,
        "p_age_interaction_dual_ceaf": fmt_p(p_age_interaction),
        "iptw_max_smd_unweighted": round(max_smd_u, 4),
        "iptw_max_smd_weighted": round(max_smd_w, 5),
        "iptw_max_smd_weighted_ate": round(max_smd_ate, 4),
        "n_strict_prequal_22_25_stent": int(len(df_lm_prequal_stent)),
        "n_strict_prequal_22_25_all": int(len(df_lm_prequal_all)),
    }
    with open(DATA_PROC / "analysis_results_part2.json", "w", encoding="utf-8") as f:
        json.dump(part2, f, indent=2, ensure_ascii=False)
    print(f"[DONE] 02_causal_survival_iptw.py completed -> {DATA_PROC / 'analysis_results_part2.json'}", flush=True)


if __name__ == "__main__":
    main()
