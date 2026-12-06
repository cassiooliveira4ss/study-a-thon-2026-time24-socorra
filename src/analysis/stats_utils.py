"""
stats_utils.py — Funções Bioestatísticas, Supressão na Fonte (Regra 3) e Métricas Causais
Time 24 ("24 socorra!") — Study-a-thon Dasa 2026

Referências metodológicas:
- Fletcher, Fletcher & Fletcher. Epidemiologia Clínica (5ª ed., Artmed).
- Dancey & Reidy. Estatística sem Matemática para Psicologia (7ª ed., Penso).
- Louzada, Ferreira & Ramos. Estatística Básica com Suporte Computacional (2026).
- VanderWeele & Ding. Sensitivity Analysis in Observational Research: Introducing the E-Value. Ann Intern Med. 2017;167(4):268-274.
- Oliveira et al. Nexus: A Deterministic Linkage Framework for Constructing Longitudinal Real-World Data in Brazil's Public Health System. Pharmacoepidemiol Drug Saf. 2026;35:e70391.
"""

from __future__ import annotations

import math
from typing import Any
import numpy as np
import pandas as pd

SUPPRESSION_THRESHOLD = 10

UF_NAMES: dict[str, str] = {
    "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas",
    "BA": "Bahia", "CE": "Ceará", "DF": "Distrito Federal", "ES": "Espírito Santo",
    "GO": "Goiás", "MA": "Maranhão", "MT": "Mato Grosso", "MS": "Mato Grosso do Sul",
    "MG": "Minas Gerais", "PA": "Pará", "PB": "Paraíba", "PR": "Paraná",
    "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro", "RN": "Rio Grande do Norte",
    "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima", "SC": "Santa Catarina",
    "SP": "São Paulo", "SE": "Sergipe", "TO": "Tocantins",
}

UF_TO_REGION: dict[str, str] = {
    "AC": "Norte", "AP": "Norte", "AM": "Norte", "PA": "Norte", "RO": "Norte", "RR": "Norte", "TO": "Norte",
    "AL": "Nordeste", "BA": "Nordeste", "CE": "Nordeste", "MA": "Nordeste", "PB": "Nordeste",
    "PE": "Nordeste", "PI": "Nordeste", "RN": "Nordeste", "SE": "Nordeste",
    "DF": "Centro-Oeste", "GO": "Centro-Oeste", "MT": "Centro-Oeste", "MS": "Centro-Oeste",
    "ES": "Sudeste", "MG": "Sudeste", "RJ": "Sudeste", "SP": "Sudeste",
    "PR": "Sul", "RS": "Sul", "SC": "Sul",
}


def is_small_count(n: int | float | None) -> bool:
    """Retorna True se contagem está no intervalo proibido 1 <= n < 10."""
    if n is None or (isinstance(n, float) and math.isnan(n)):
        return False
    return 1 <= int(round(n)) < SUPPRESSION_THRESHOLD


def safe_count(n: int | float | None) -> int | None:
    """Regra 3 (Supressão na Fonte): mascara qualquer contagem 1 <= n < 10 como None."""
    if n is None or (isinstance(n, float) and math.isnan(n)):
        return None
    val = int(round(n))
    if 1 <= val < SUPPRESSION_THRESHOLD:
        return None
    return val


def safe_pct(k: int | float, n: int | float, decimals: int = 2, check_complement: bool = True) -> float | None:
    """Calcula percentual suprimindo quando n < 10 ou numerador k em 1..9 (ou complemento n-k em 1..9)."""
    if n is None or k is None:
        return None
    n_i = int(round(n))
    k_i = int(round(k))
    if n_i < SUPPRESSION_THRESHOLD:
        return None
    if 1 <= k_i < SUPPRESSION_THRESHOLD:
        return None
    if check_complement and 1 <= (n_i - k_i) < SUPPRESSION_THRESHOLD:
        return None
    return round(100.0 * k_i / n_i, decimals)


def safe_stat(series: pd.Series, func: str = "median", decimals: int = 2) -> float | None:
    """Estatística descritiva contínua com supressão se n válido < 10."""
    s = pd.to_numeric(series, errors="coerce").dropna()
    if len(s) < SUPPRESSION_THRESHOLD:
        return None
    if func == "median":
        return round(float(s.median()), decimals)
    if func == "mean":
        return round(float(s.mean()), decimals)
    if func == "sum_m":
        return round(float(s.sum()) / 1e6, decimals)
    if func == "q25":
        return round(float(s.quantile(0.25)), decimals)
    if func == "q75":
        return round(float(s.quantile(0.75)), decimals)
    raise ValueError(f"Unknown func: {func}")


def fmt_med_iqr(series: pd.Series, decimals: int = 1) -> str:
    """Formata Mediana [IIQ: Q25–Q75] com supressão se n < 10."""
    s = pd.to_numeric(series, errors="coerce").dropna()
    if len(s) < SUPPRESSION_THRESHOLD:
        return "<10"
    med = float(s.median())
    q25 = float(s.quantile(0.25))
    q75 = float(s.quantile(0.75))
    return f"{med:,.{decimals}f} [{q25:,.{decimals}f}–{q75:,.{decimals}f}]"


def fmt_n_pct(k: int, n: int, decimals: int = 1) -> str:
    """Formata 'k (p%)' com supressão estrita na fonte se n < 10 ou k em 1..9 ou (n-k) em 1..9."""
    if n < SUPPRESSION_THRESHOLD:
        return "<10"
    if 1 <= k < SUPPRESSION_THRESHOLD:
        return "<10 (sup.)"
    if 1 <= (n - k) < SUPPRESSION_THRESHOLD:
        return f"{k:,} (sup.)"
    return f"{k:,} ({100.0 * k / n:.{decimals}f}%)"


def suppress_small_cells(
    df: pd.DataFrame,
    count_cols: list[str],
    derived_cols_by_count: dict[str, list[str]] | None = None,
    mark_suppressed_col: str | None = None,
) -> pd.DataFrame:
    """
    Aplica supressão na fonte (Regra 3) a um DataFrame antes da exportação CSV/JSON.
    Qualquer contagem inteira em [1, 9] é convertida para NaN/None, assim como todas as
    colunas derivadas (taxas, percentuais, custos) mapeadas em derived_cols_by_count.
    """
    out = df.copy()
    any_suppressed = pd.Series(False, index=out.index)
    derived_cols_by_count = derived_cols_by_count or {}

    for col in count_cols:
        if col not in out.columns:
            continue
        vals = pd.to_numeric(out[col], errors="coerce")
        mask = (vals >= 1) & (vals < SUPPRESSION_THRESHOLD)
        if mask.any():
            any_suppressed = any_suppressed | mask
            out.loc[mask, col] = np.nan
            for dcol in derived_cols_by_count.get(col, []):
                if dcol in out.columns:
                    out.loc[mask, dcol] = np.nan

    if mark_suppressed_col:
        if mark_suppressed_col in out.columns:
            out[mark_suppressed_col] = out[mark_suppressed_col].astype(bool) | any_suppressed
        else:
            out[mark_suppressed_col] = any_suppressed
    return out


# Chaves explicitamente NÃO-contagem (ordinais, metas, parâmetros) na verificação de JSON
NON_COUNT_INT_KEYS = {
    "landmark_days", "suppression_threshold", "treatment_months", "decile", "year", "day",
}

COUNT_KEY_HINTS = (
    "n", "n_", "_n", "aihs", "rows", "deaths", "survivors", "events", "patients", "count",
)


def assert_no_small_counts_json(obj: Any, path: str = "$") -> None:
    """
    Asserção programática recursiva (Regra 3): falha imediatamente se encontrar qualquer
    valor de contagem inteira entre 1 e 9 no JSON final exportado ao Dashboard.
    """
    if isinstance(obj, dict):
        for k, v in obj.items():
            child_path = f"{path}.{k}"
            if isinstance(v, bool):
                continue
            if isinstance(v, int) and (1 <= v < SUPPRESSION_THRESHOLD):
                if k in NON_COUNT_INT_KEYS:
                    continue
                is_count_key = (
                    k == "n"
                    or k.startswith("n_")
                    or k.endswith("_n")
                    or any(h in k.lower() for h in ("aihs", "rows", "deaths", "survivors", "events", "patients", "count"))
                )
                if is_count_key:
                    raise AssertionError(
                        f"PRIVACY VIOLATION (Rule 3): Small count {v} found at {child_path}!"
                    )
            assert_no_small_counts_json(v, child_path)
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            assert_no_small_counts_json(item, f"{path}[{idx}]")


def fmt_p(p: float | None) -> str:
    """Formatação científica de p-valor (nunca exibir '0.000')."""
    if p is None or (isinstance(p, float) and math.isnan(p)):
        return "NA"
    if p < 0.001:
        return "<0.001"
    return f"{p:.3f}"


def calc_smd(x1: np.ndarray, x0: np.ndarray, binary: bool = False) -> float:
    """Diferença Padronizada de Médias (Standardized Mean Difference — Cohen's d / Austin 2009)."""
    a = np.asarray(x1, dtype=float)
    b = np.asarray(x0, dtype=float)
    a = a[~np.isnan(a)]
    b = b[~np.isnan(b)]
    if len(a) < 2 or len(b) < 2:
        return float("nan")
    m1, m0 = np.mean(a), np.mean(b)
    if binary:
        denom = math.sqrt((m1 * (1.0 - m1) + m0 * (1.0 - m0)) / 2.0)
    else:
        denom = math.sqrt((np.var(a, ddof=1) + np.var(b, ddof=1)) / 2.0)
    if denom == 0:
        return 0.0
    return float((m1 - m0) / denom)


def calc_weighted_smd(x: np.ndarray, treat: np.ndarray, weights: np.ndarray, binary: bool = False) -> float:
    """SMD ponderado (Austin 2009) para validação de balanceamento pós-IPTW (alvo: |SMD| < 0.10)."""
    x = np.asarray(x, dtype=float)
    t = np.asarray(treat, dtype=int)
    w = np.asarray(weights, dtype=float)
    mask = ~np.isnan(x) & ~np.isnan(w)
    x, t, w = x[mask], t[mask], w[mask]

    w1 = w[t == 1]
    x1 = x[t == 1]
    w0 = w[t == 0]
    x0 = x[t == 0]
    if w1.sum() <= 0 or w0.sum() <= 0:
        return float("nan")

    m1 = float(np.sum(w1 * x1) / np.sum(w1))
    m0 = float(np.sum(w0 * x0) / np.sum(w0))
    if binary:
        v1 = m1 * (1.0 - m1)
        v0 = m0 * (1.0 - m0)
    else:
        v1 = float(np.sum(w1 * (x1 - m1) ** 2) / np.sum(w1))
        v0 = float(np.sum(w0 * (x0 - m0) ** 2) / np.sum(w0))
    denom = math.sqrt((v1 + v0) / 2.0)
    if denom == 0:
        return 0.0
    return float((m1 - m0) / denom)


def _to_rr_for_evalue(est: float, metric: str, rare_outcome: bool) -> float:
    """Converte OR/HR para escala RR aproximada segundo VanderWeele & Ding (2017) se desfecho não raro (>15%)."""
    if est <= 0:
        return float("nan")
    m = metric.upper()
    if m == "RR" or rare_outcome:
        return est
    if m in ("OR", "AOR"):
        return math.sqrt(est)
    if m in ("HR", "AHR"):
        # Fórmula exata VanderWeele & Ding (2017) para HR com desfecho > 15%
        return (1.0 - (0.5 ** math.sqrt(est))) / (1.0 - (0.5 ** (1.0 / math.sqrt(est))))
    return est


def _evalue_from_rr(rr: float) -> float:
    if math.isnan(rr) or rr <= 0:
        return float("nan")
    rr_star = rr if rr >= 1.0 else (1.0 / rr)
    return rr_star + math.sqrt(rr_star * max(0.0, rr_star - 1.0))


def calc_evalue(
    est: float,
    ci_low: float,
    ci_high: float,
    metric: str = "aOR",
    rare_outcome: bool = False,
) -> tuple[float, float]:
    """
    Calcula E-value (ponto e limite do IC95% mais próximo de 1.0) segundo VanderWeele & Ding (2017).
    Interpretação: força mínima de associação que um confundidor não mensurado precisaria ter
    simultaneamente com exposição e desfecho para explicar totalmente a associação observada.
    """
    rr_pt = _to_rr_for_evalue(est, metric, rare_outcome)
    ev_pt = _evalue_from_rr(rr_pt)

    if est < 1.0:
        if ci_high >= 1.0:
            ev_ci = 1.0
        else:
            rr_ci = _to_rr_for_evalue(ci_high, metric, rare_outcome)
            ev_ci = _evalue_from_rr(rr_ci)
    else:
        if ci_low <= 1.0:
            ev_ci = 1.0
        else:
            rr_ci = _to_rr_for_evalue(ci_low, metric, rare_outcome)
            ev_ci = _evalue_from_rr(rr_ci)

    return round(float(ev_pt), 2), round(float(ev_ci), 2)
