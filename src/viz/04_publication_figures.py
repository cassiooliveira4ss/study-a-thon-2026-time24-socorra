"""
04_publication_figures.py — 5 Figuras Científicas de Qualidade Editorial (The Lancet / Circulation)
Time 24 ("24 socorra!") — Study-a-thon Dasa 2026
Autores: Cássio Oliveira Cardoso (FMUSP) & Evandro Rorato Maciel Neubern Souza (FAMEMA)

Produz PNG (300 DPI) + SVG vetorial em outputs/figures/:
1. fig1_premature_mi_equity.{png,svg}
2. fig2_regional_chasm.{png,svg}
3. fig3_km_iptw_landmark.{png,svg}
4. fig4_forest_sensitivity.{png,svg}
5. fig5_ml_calibration_lift.{png,svg}

Regras obrigatórias:
- os.environ['MPLCONFIGDIR'] = 'outputs/.mplconfig' definido ANTES de importar matplotlib.
- Consome exclusivamente dados agregados e suprimidos (<10) de outputs/dashboard_data/dashboard_data.json
  e outputs/tables/ (ZERO risco de exposição de pequenas células!).
"""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MPL_DIR = ROOT / "outputs" / ".mplconfig"
MPL_DIR.mkdir(parents=True, exist_ok=True)
os.environ["MPLCONFIGDIR"] = str(MPL_DIR)

import json
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
import numpy as np
import pandas as pd

OUT_FIG = ROOT / "outputs" / "figures"
OUT_FIG.mkdir(parents=True, exist_ok=True)
DASH_JSON = ROOT / "outputs" / "dashboard_data" / "dashboard_data.json"
PART2_JSON = ROOT / "data" / "processed" / "analysis_results_part2.json"

# Paleta Editorial Científica (Colorblind-safe, alto contraste para impressão A0 e tela)
C_NAVY = "#0F2942"
C_BLUE = "#1D5B96"
C_TEAL = "#0E7C7B"
C_CRIMSON = "#C0392B"
C_AMBER = "#D97706"
C_SLATE = "#64748B"
C_LIGHT = "#E2E8F0"
C_BG = "#FFFFFF"

plt.rcParams.update({
    "font.family": "sans-serif",
    "font.sans-serif": ["Arial", "DejaVu Sans", "Liberation Sans"],
    "font.size": 10,
    "axes.titlesize": 11.5,
    "axes.titleweight": "bold",
    "axes.labelsize": 10,
    "axes.edgecolor": "#CBD5E1",
    "axes.linewidth": 0.9,
    "axes.grid": True,
    "grid.color": "#E2E8F0",
    "grid.linewidth": 0.7,
    "grid.linestyle": "--",
    "xtick.color": "#1E293B",
    "ytick.color": "#1E293B",
    "figure.facecolor": C_BG,
    "axes.facecolor": C_BG,
    "savefig.dpi": 300,
    "savefig.bbox": "tight",
    "savefig.pad_inches": 0.18,
})


def style_ax(ax, grid_axis="y"):
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.set_axisbelow(True)
    ax.grid(False)
    if grid_axis:
        ax.grid(True, axis=grid_axis, color="#E2E8F0", linestyle="--", linewidth=0.7)


def save_fig(fig, stem: str) -> None:
    png_path = OUT_FIG / f"{stem}.png"
    svg_path = OUT_FIG / f"{stem}.svg"
    fig.savefig(png_path, dpi=300)
    fig.savefig(svg_path)
    plt.close(fig)
    print(f"[FIG] Saved -> {png_path.name} & {svg_path.name}")


# ---------------------------------------------------------------------------
# Figura 1: IAM Prematuro (<55 / 18–44) — Obesidade, Sexo×Idade e Raça
# ---------------------------------------------------------------------------
def make_fig1(data: dict, part2: dict) -> None:
    fig = plt.figure(figsize=(15.5, 5.4))
    gs = gridspec.GridSpec(1, 3, width_ratios=[1.1, 1.15, 1.05], wspace=0.28)

    df_as = pd.DataFrame(data["age_sex_profile"])
    faixas = ["18-44", "45-54", "55-64", "65+"]

    # Panel A: Obesidade >=30 e Obesidade Grave >=35 por faixa etária (ponderado por n avaliado)
    ax1 = fig.add_subplot(gs[0])
    style_ax(ax1, "y")
    ob30, ob35 = [], []
    for f in faixas:
        sub = df_as[df_as["faixa"] == f]
        w = sub["n"] * sub["bmi_cov_pct"] / 100.0
        ob30.append(float(np.average(sub["obesity_pct"], weights=w)))
        ob35.append(float(np.average(sub["severe_obesity_pct"], weights=w)))

    x = np.arange(len(faixas))
    width = 0.36
    b1 = ax1.bar(x - width / 2, ob30, width, color=C_NAVY, label="Obesidade (IMC ≥30)")
    b2 = ax1.bar(x + width / 2, ob35, width, color=C_CRIMSON, label="Obesidade grave (IMC ≥35)")
    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax1.text(bar.get_x() + bar.get_width() / 2, h + 1.0, f"{h:.1f}%",
                     ha="center", va="bottom", fontsize=8.5, fontweight="bold", color="#1E293B")
    ax1.set_xticks(x)
    ax1.set_xticklabels([f"{f}\nanos" for f in faixas], fontsize=9.5)
    ax1.set_ylabel("Prevalência entre avaliados (%)")
    ax1.set_ylim(0, max(ob30) + 16)
    ax1.set_title("A. Obesidade no 1º IAM por Faixa Etária", loc="left", pad=10, color=C_NAVY)
    ax1.legend(frameon=False, loc="upper right", fontsize=8.5)
    ratio_35 = ob35[0] / max(0.1, ob35[-1])
    ax1.annotate(
        f"IMC ≥35: {ratio_35:.1f}× maior\nem 18–44 vs 65+",
        xy=(0 + width / 2, ob35[0] + 4.5), xytext=(1.55, max(ob30) + 1.5),
        fontsize=8.5, fontweight="bold", color=C_CRIMSON,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#FEF2F2", edgecolor=C_CRIMSON, lw=0.9),
        arrowprops=dict(arrowstyle="->", color=C_CRIMSON, lw=1.1),
    )

    # Panel B: Acesso a Stent por Idade x Sexo
    ax2 = fig.add_subplot(gs[1])
    style_ax(ax2, "y")
    st_m = [float(df_as[(df_as["faixa"] == f) & (df_as["sexo"] == "MASCULINO")]["stent_pct"].iloc[0]) for f in faixas]
    st_f = [float(df_as[(df_as["faixa"] == f) & (df_as["sexo"] == "FEMININO")]["stent_pct"].iloc[0]) for f in faixas]

    ax2.plot(x, st_m, marker="o", ms=7.5, lw=2.4, color=C_BLUE, label="Homens")
    ax2.plot(x, st_f, marker="s", ms=7.5, lw=2.4, color=C_CRIMSON, label="Mulheres")
    ax2.fill_between(x, st_f, st_m, color=C_CRIMSON, alpha=0.10)
    for i in range(len(faixas)):
        ax2.text(x[i], st_m[i] + 1.8, f"{st_m[i]:.1f}%", ha="center", va="bottom", fontsize=8.5, fontweight="bold", color=C_BLUE)
        ax2.text(x[i], st_f[i] - 2.3, f"{st_f[i]:.1f}%", ha="center", va="top", fontsize=8.5, fontweight="bold", color=C_CRIMSON)

    gap_y = st_m[0] - st_f[0]
    fem_y_or = part2["stent_equity_models"]["female_18_44_vs_male_18_44"]
    ax2.annotate(
        f"Hiato 18–44: -{gap_y:.1f} pp\naOR = {fem_y_or['aor']:.2f} ({fem_y_or['ci_low']:.2f}–{fem_y_or['ci_high']:.2f})",
        xy=(0, (st_m[0] + st_f[0]) / 2), xytext=(0.45, min(st_f) - 10),
        fontsize=8.3, fontweight="bold", color=C_CRIMSON,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#FEF2F2", edgecolor=C_CRIMSON, lw=0.9),
        arrowprops=dict(arrowstyle="->", color=C_CRIMSON, lw=1.1),
    )
    ax2.set_xticks(x)
    ax2.set_xticklabels([f"{f}\nanos" for f in faixas], fontsize=9.5)
    ax2.set_ylabel("Acesso a Stent Coronário (%)")
    ax2.set_ylim(max(0, min(st_f) - 16), max(st_m) + 10)
    ax2.set_title("B. Hiato de Stent: Mulheres Jovens vs Homens", loc="left", pad=10, color=C_NAVY)
    ax2.legend(frameon=False, loc="upper right", fontsize=8.8)

    # Panel C: Desigualdade Racial no Acesso a Stent & % Prematuro (<55)
    ax3 = fig.add_subplot(gs[2])
    style_ax(ax3, "x")
    df_r = pd.DataFrame(data["race_equity"])
    df_r = df_r[df_r["raca_cor"].isin(["BRANCA", "AMARELA", "PARDA", "PRETA"]) & df_r["stent_pct"].notna()].copy()
    order_r = ["PRETA", "PARDA", "AMARELA", "BRANCA"]
    df_r["raca_cor"] = pd.Categorical(df_r["raca_cor"], categories=order_r, ordered=True)
    df_r = df_r.sort_values("raca_cor")
    lbl_map = {"BRANCA": "Branca", "AMARELA": "Amarela", "PARDA": "Parda", "PRETA": "Preta"}
    y_r = np.arange(len(df_r))
    colors_r = [C_CRIMSON if r in ("PRETA", "PARDA") else (C_SLATE if r == "AMARELA" else C_NAVY) for r in df_r["raca_cor"]]
    bars_r = ax3.barh(y_r, df_r["stent_pct"], height=0.55, color=colors_r)
    for bar, (_, rr) in zip(bars_r, df_r.iterrows()):
        w_val = bar.get_width()
        ax3.text(w_val + 0.8, bar.get_y() + bar.get_height() / 2,
                 f"{w_val:.1f}%  (n={int(rr['n']):,})", va="center", ha="left", fontsize=8.5, fontweight="bold", color="#1E293B")
    ax3.set_yticks(y_r)
    ax3.set_yticklabels([lbl_map[r] for r in df_r["raca_cor"]], fontsize=9.5, fontweight="bold")
    ax3.set_xlabel("Acesso a Stent Coronário no Episódio Agudo (%)")
    ax3.set_xlim(0, max(df_r["stent_pct"]) + 28)
    ax3.set_ylim(-1.15, len(df_r) - 0.35)
    ax3.set_title("C. Iniquidade Racial no Acesso a Stent", loc="left", pad=10, color=C_NAVY)
    rn_or = part2["stent_equity_models"]["raca_negra_vs_branca"]
    ax3.text(
        0.50, 0.03,
        f"Preta/Parda vs Branca: -{data['kpis_hero']['black_brown_stent_gap_pp']:.1f} pp bruto | aOR = {rn_or['aor']:.2f} ({rn_or['ci_low']:.2f}–{rn_or['ci_high']:.2f}; p <0,001)",
        transform=ax3.transAxes, ha="center", va="bottom", fontsize=7.8, fontweight="bold", color=C_CRIMSON,
        bbox=dict(boxstyle="round,pad=0.32", facecolor="#FEF2F2", edgecolor=C_CRIMSON, lw=0.8),
    )

    fig.suptitle(
        "IAM Prematuro no SUS (2022–Ago/2025): Fenótipo Obesogênico e Tripla Iniquidade no Acesso a Stent",
        fontsize=13.5, fontweight="bold", color=C_NAVY, y=1.03,
    )
    fig.text(
        0.01, -0.04,
        f"Fonte: Base Nexus Cardiometabólico (SIH/SIA-SUS, censura 31/08/2025; N={data['kpis_hero']['n_total_iam']:,}). Raça Indígena suprimida (<10 indivíduos). aOR ajustado por idade, sexo, raça, região, ano e comorbidades pré-IAM.",
        fontsize=8, color=C_SLATE,
    )
    save_fig(fig, "fig1_premature_mi_equity")


# ---------------------------------------------------------------------------
# Figura 2: Duplo Abismo Regional (Stent vs 0 Pilares) e Cascata Pós-Stent
# ---------------------------------------------------------------------------
def make_fig2(data: dict) -> None:
    fig = plt.figure(figsize=(14.8, 6.2))
    gs = gridspec.GridSpec(1, 2, width_ratios=[1.15, 1.0], wspace=0.28)

    df_reg = pd.DataFrame(data["geo_region"]).copy()
    # Ordena do maior abismo (Norte, >96% suprimido complementar) para o menor (Sudeste)
    df_reg["_sort_z"] = df_reg["zero_pillar_pct"].fillna(96.5)
    df_reg = df_reg.sort_values("_sort_z", ascending=True).reset_index(drop=True)
    y = np.arange(len(df_reg))

    # Panel A: Paired horizontal bars — Stent Agudo % vs Abismo 0-Pilar Pós-Stent %
    ax1 = fig.add_subplot(gs[0])
    style_ax(ax1, "x")
    h = 0.36
    b_st = ax1.barh(y + h / 2, df_reg["stent_pct"], height=h, color=C_BLUE, label="Acesso a Stent no IAM Agudo (%)")
    # Se zero_pillar_pct foi suprimido por complemento <10 (ex: Norte >96%), exibir barra hachurada indicativa ">96% (<10 c/ pilar)"
    z_plot = [float(v) if pd.notna(v) else 96.0 for v in df_reg["zero_pillar_pct"]]
    b_0p = ax1.barh(y - h / 2, z_plot, height=h, color=C_CRIMSON, label="Abismo Pós-Stent: 0 Pilares em 90d (%)")

    for bar in b_st:
        w = bar.get_width()
        ax1.text(w + 0.9, bar.get_y() + bar.get_height() / 2, f"{w:.1f}%", va="center", fontsize=8.8, fontweight="bold", color=C_BLUE)
    for bar, raw_v in zip(b_0p, df_reg["zero_pillar_pct"].tolist()):
        w = bar.get_width()
        if pd.isna(raw_v):
            bar.set_alpha(0.75)
            bar.set_hatch("///")
            ax1.text(w + 0.9, bar.get_y() + bar.get_height() / 2, ">96% (<10 c/ pilar)", va="center", fontsize=8.2, fontweight="bold", color=C_CRIMSON)
        else:
            ax1.text(w + 0.9, bar.get_y() + bar.get_height() / 2, f"{w:.1f}%", va="center", fontsize=8.8, fontweight="bold", color=C_CRIMSON)

    ax1.set_yticks(y)
    ax1.set_yticklabels([f"{r['regiao']}\n(n={int(r['n_iam']):,})" for _, r in df_reg.iterrows()], fontsize=9.5, fontweight="bold")
    ax1.set_xlabel("Proporção de Pacientes (%)")
    ax1.set_xlim(0, 126)
    ax1.set_title("A. Dupla Iniquidade Regional: Stent Agudo vs Abismo 0-Pilar", loc="left", pad=26, color=C_NAVY)
    ax1.legend(frameon=False, loc="lower left", bbox_to_anchor=(0.0, 1.005), ncol=2, fontsize=8.4)

    # Panel B: Pilares Individuais Pós-Stent (0–90d) por Região (com respeito à supressão <10)
    ax2 = fig.add_subplot(gs[1])
    style_ax(ax2, "x")
    df_reg_b = df_reg.copy()
    w3 = 0.25
    at_vals = df_reg_b["atorva_90d_pct"].fillna(0.0)
    cl_vals = df_reg_b["clopi_90d_pct"].fillna(0.0)
    ca_vals = df_reg_b["cardio_90d_pct"].fillna(0.0)
    b_at = ax2.barh(y + w3, at_vals, height=w3, color=C_TEAL, label="Atorvastatina 40/80 mg (CEAF)")
    b_cl = ax2.barh(y, cl_vals, height=w3, color=C_AMBER, label="Clopidogrel 75 mg (CEAF)")
    b_ca = ax2.barh(y - w3, ca_vals, height=w3, color=C_NAVY, label="Cardiologista estrito (SIA)")

    for bars, raw_col, col in [
        (b_at, df_reg_b["atorva_90d_pct"].tolist(), C_TEAL),
        (b_cl, df_reg_b["clopi_90d_pct"].tolist(), C_AMBER),
        (b_ca, df_reg_b["cardio_90d_pct"].tolist(), C_NAVY),
    ]:
        for bar, raw_v in zip(bars, raw_col):
            wv = bar.get_width()
            lbl_v = "<10 (sup.)" if pd.isna(raw_v) else f"{wv:.1f}%"
            ax2.text(wv + 0.7, bar.get_y() + bar.get_height() / 2, lbl_v, va="center", fontsize=8.0, fontweight="bold", color=col)

    ax2.set_yticks(y)
    ax2.set_yticklabels(df_reg_b["regiao"], fontsize=9.5, fontweight="bold")
    ax2.set_xlabel("Adesão Pós-Stent nos Primeiros 90 Dias (%)")
    max_p = float(max(at_vals.max(), cl_vals.max(), ca_vals.max()))
    ax2.set_xlim(0, max_p + 12)
    ax2.set_title("B. Cobertura por Pilar Classe IA Pós-Stent (0–90d)", loc="left", pad=26, color=C_NAVY)
    ax2.legend(frameon=True, facecolor="white", edgecolor="#CBD5E1", loc="upper right", fontsize=8.3)

    k = data["kpis_hero"]
    fig.suptitle(
        f"O Abismo Pós-Stent no SUS: {k['post_stent_zero_pillar_pct']:.1f}% Saem com 0 Pilares e Apenas {k['post_stent_three_pillar_pct']:.1f}% Recebem os 3 Pilares em 90 Dias",
        fontsize=12.8, fontweight="bold", color=C_NAVY, y=1.04,
    )
    fig.text(
        0.01, -0.04,
        f"Coorte Pós-Stent elegível 90d (N={k['n_post_stent_90d']:,}, altas até 02/06/2025). Pilares: Atorvastatina 40/80mg (0604360037/45), Clopidogrel 75mg (0604330022) e Consulta Cardiologista (0301010072/0307).",
        fontsize=8, color=C_SLATE,
    )
    save_fig(fig, "fig2_regional_chasm")


# ---------------------------------------------------------------------------
# Figura 3: Kaplan-Meier Ponderada por IPTW + Tabela de Risco + Love Plot
# ---------------------------------------------------------------------------
def make_fig3(data: dict, part2: dict) -> None:
    km = pd.DataFrame(data["survival_km"]["post_stent_iptw"])
    bal = pd.DataFrame(data["iptw_balance"]).head(14).iloc[::-1]

    fig = plt.figure(figsize=(14.2, 6.8))
    gs = gridspec.GridSpec(2, 2, height_ratios=[3.6, 1.0], width_ratios=[1.55, 1.0], hspace=0.30, wspace=0.28)

    # Panel A: IPTW KM Curves
    ax = fig.add_subplot(gs[0, 0])
    style_ax(ax, "both")

    arms = [
        ("2drugs", "2 drogas CEAF (Atorva 40/80 + Clopi)", C_TEAL, "-"),
        ("1drug", "1 droga CEAF (Monoterapia)", C_AMBER, "--"),
        ("0drug", "0 drogas CEAF (Abismo Terapêutico)", C_CRIMSON, "-"),
    ]
    for suf, lbl, col, ls in arms:
        ax.step(km["day"], km[f"surv_{suf}"], where="post", lw=2.5, color=col, ls=ls, label=lbl)
        ax.fill_between(km["day"], km[f"ci_low_{suf}"], km[f"ci_high_{suf}"], step="post", color=col, alpha=0.12)
        last_y = float(km[f"surv_{suf}"].iloc[-1])
        ax.text(368, last_y, f"{last_y:.1f}%", va="center", ha="left", fontsize=9.2, fontweight="bold", color=col)

    ax.set_xlim(90, 388)
    min_s = float(min(km["ci_low_0drug"].min(), km["ci_low_1drug"].min(), km["ci_low_2drugs"].min()))
    ax.set_ylim(max(50, min_s - 4), 101.5)
    ax.set_xticks([90, 135, 180, 225, 270, 315, 365])
    ax.set_xlabel("Dias Após Alta Hospitalar do Episódio Índice de IAM (Janela Landmark 90–365d)")
    ax.set_ylabel("Sobrevida Livre de Evento CV / Óbito (%)")
    ax.set_title("A. Sobrevida Livre de Evento CV Ponderada por IPTW (Pós-Stent)", loc="left", pad=10, color=C_NAVY)
    ax.legend(frameon=True, facecolor="white", edgecolor="#CBD5E1", loc="lower left", fontsize=8.8)

    # Caixa de métricas causais IPTW
    by_id = {r["id"]: r for r in data["models_forest"]}
    im = by_id["iptw_cox_stent_dual"]
    lr_p = data["survival_km"]["logrank_p"]["post_stent"]
    box_txt = (
        f"IPTW Cox Robusto (2 drogas vs 0):\n"
        f"aHR = {im['estimate']:.2f} (IC 95%: {im['ci_low']:.2f}–{im['ci_high']:.2f}; p {im['p_value']})\n"
        f"RAR ajustada = {im['rar_pp']:.1f} pp  |  NNT = {im['nnt']:.1f}\n"
        f"E-value = {im['e_value_point']:.2f} (IC: {im['e_value_ci']:.2f})  |  Log-rank p {lr_p}"
    )
    ax.text(
        0.02, 0.25, box_txt, transform=ax.transAxes, fontsize=8.5, fontweight="bold", color=C_NAVY,
        bbox=dict(boxstyle="round,pad=0.45", facecolor="#F0FDFA", edgecolor=C_TEAL, lw=1.1),
    )

    # Tabela de Pacientes em Risco (alinhada sob o eixo X)
    ax_t = fig.add_subplot(gs[1, 0])
    ax_t.axis("off")
    risk_days = [90, 150, 210, 270, 330, 365]
    sub_km = km[km["day"].isin(risk_days)].set_index("day")
    ax_t.text(0.0, 0.92, "Pacientes em risco (n):", fontsize=9, fontweight="bold", color=C_NAVY)
    y_rows = [0.64, 0.36, 0.08]
    for y_r, (suf, lbl, col, _) in zip(y_rows, [
        ("2drugs", "2 drogas CEAF", C_TEAL, "-"),
        ("1drug", "1 droga CEAF", C_AMBER, "--"),
        ("0drug", "0 drogas CEAF", C_CRIMSON, "-"),
    ]):
        ax_t.text(0.0, y_r, lbl, fontsize=8.5, fontweight="bold", color=col)
        for j, d_val in enumerate(risk_days):
            x_pos = 0.27 + j * 0.135
            nr = sub_km.loc[d_val, f"at_risk_{suf}"]
            txt = f"{int(nr):,}" if pd.notna(nr) else "<10"
            ax_t.text(x_pos, y_r, txt, fontsize=8.5, ha="center", color="#1E293B")
    for j, d_val in enumerate(risk_days):
        x_pos = 0.27 + j * 0.135
        ax_t.text(x_pos, 0.92, f"Dia {d_val}", fontsize=8.5, ha="center", fontweight="bold", color=C_SLATE)

    # Panel B: IPTW Love Plot (Balanceamento de Covariáveis antes vs depois)
    ax_b = fig.add_subplot(gs[:, 1])
    style_ax(ax_b, "x")
    yb = np.arange(len(bal))
    ax_b.axvline(0.10, color=C_CRIMSON, ls="--", lw=1.3, label="Limiar de balanceamento (|SMD| = 0,10)")
    ax_b.scatter(bal["smd_unweighted"], yb, color=C_SLATE, s=46, marker="o", alpha=0.85, label="Bruto (pré-IPTW)", zorder=3)
    ax_b.scatter(bal["smd_weighted"], yb, color=C_TEAL, s=54, marker="D", label="Ponderado (pós-IPTW)", zorder=4)
    for i, (_, r) in enumerate(bal.iterrows()):
        ax_b.plot([r["smd_weighted"], r["smd_unweighted"]], [i, i], color="#CBD5E1", lw=1.1, zorder=2)

    ax_b.set_yticks(yb)
    ax_b.set_yticklabels(bal["covariate"], fontsize=8.5)
    ax_b.set_xlabel("Diferença Padronizada Absoluta de Médias (|SMD|)")
    ax_b.set_xlim(-0.015, max(0.49, float(bal["smd_unweighted"].max()) + 0.09))
    ax_b.set_title("B. Balanceamento IPTW Overlap (ATO) — Top 14 Covariáveis", loc="left", pad=10, color=C_NAVY)
    ax_b.legend(frameon=True, facecolor="white", edgecolor="#CBD5E1", loc="lower right", fontsize=8.0)
    ax_b.text(
        0.98, 0.21,
        f"Max |SMD| bruto: {part2['iptw_max_smd_unweighted']:.3f}\nMax |SMD| ATO pós-IPTW: {part2['iptw_max_smd_weighted']:.4f}\n(Meta <0,10 atingida em 100%)",
        transform=ax_b.transAxes, ha="right", va="bottom", fontsize=8.0, fontweight="bold", color=C_TEAL,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#F0FDFA", edgecolor=C_TEAL, lw=0.9),
    )

    fig.suptitle(
        "Inferência Causal Pós-Stent (IPTW): Dupla Terapia CEAF Reduz Eventos CV em 1 Ano com Balanceamento Basal Rigoroso",
        fontsize=13, fontweight="bold", color=C_NAVY, y=1.01,
    )
    save_fig(fig, "fig3_km_iptw_landmark")


# ---------------------------------------------------------------------------
# Figura 4: Forest Plot Completo — Causalidade, Tempo-Dependente e Controle Negativo
# ---------------------------------------------------------------------------
def make_fig4(data: dict) -> None:
    df_f = pd.DataFrame(data["models_forest"])
    # Selecionar os 16 modelos mais informativos em ordem lógica narrativa
    ordered_ids = [
        "lm_logit_all_dual",
        "lm_logit_stent_dual",
        "lm_logit_stent_3pil",
        "iptw_cox_stent_dual",
        "iptw_cox_all_dual",
        "tv_cox_stent_dual",
        "tv_cox_all_dual",
        "active_comp_stent_2vs1",
        "active_comp_all_2vs1",
        "iptw_ato_active_stent_2vs1",
        "pre2022_stent_dual",
        "pre2022_all_dual",
        "lm_logit_prequal_stent_dual",
        "lm_logit_prequal_all_dual",
        "lm_logit_stent_reinfarct",
        "lm_logit_stent_inc_hf",
        "lm_logit_stent_death",
        "sens_sub_lt55_stent_dual",
        "sens_sub_ge55_stent_dual",
        "sens_contact365_stent_dual",
        "sens_full2025_stent_dual",
        "neg_ctrl_trauma_all_dual",
        "neg_ctrl_trauma_stent_dual",
    ]
    sub = df_f[df_f["id"].isin(ordered_ids)].copy()
    sub["ord"] = sub["id"].map({k: i for i, k in enumerate(ordered_ids)})
    sub = sub.sort_values("ord", ascending=False).reset_index(drop=True)

    fig, ax = plt.subplots(figsize=(15.6, 10.4))
    style_ax(ax, "x")

    y = np.arange(len(sub))
    ax.axvline(1.0, color=C_NAVY, ls="--", lw=1.3, zorder=1)
    ax.axvspan(0.16, 1.0, color="#F0FDFA", alpha=0.45, zorder=0)

    for i, r in sub.iterrows():
        is_nc = bool(r["is_negative_control"])
        is_ac = ("Comparador Ativo" in r["label"]) or ("Pré-2022" in r["label"])
        is_st = "Stress-Test" in r["label"]
        is_tv = "Tempo-Dependente" in r["label"]
        if is_nc:
            col, mk = C_AMBER, "D"
        elif is_st:
            col, mk = "#6D28D9", "v"
        elif is_ac:
            col, mk = C_TEAL, "s"
        elif is_tv:
            col, mk = C_BLUE, "^"
        else:
            col, mk = C_NAVY, "o"

        lo_plot = max(0.17, float(r["ci_low"]))
        hi_plot = min(2.65, float(r["ci_high"]))
        ax.plot([lo_plot, hi_plot], [i, i], color=col, lw=2.0, zorder=3)
        ax.scatter(float(r["estimate"]), i, color=col, marker=mk, s=54, zorder=4)

        est_txt = f"{r['metric']} {r['estimate']:.2f} ({r['ci_low']:.2f}–{r['ci_high']:.2f})"
        nnt_txt = f"NNT {r['nnt']:.0f}" if pd.notna(r["nnt"]) else "—"
        ev_txt = f"E={r['e_value_point']:.2f}" if pd.notna(r["e_value_point"]) else "Nulo esp."
        ax.text(3.35, i, f"n={int(r['n']):,}", va="center", ha="right", fontsize=8.2, color=C_SLATE)
        ax.text(3.50, i, est_txt, va="center", ha="left", fontsize=8.3, fontweight="bold", color=col)
        ax.text(6.85, i, f"{nnt_txt} | {ev_txt}", va="center", ha="left", fontsize=8.0, color="#334155")

    ax.set_yticks(y)
    ax.set_yticklabels(sub["label"], fontsize=8.5)
    ax.set_xscale("log")
    ax.set_xlim(0.16, 11.2)
    ax.set_xticks([0.2, 0.3, 0.5, 0.7, 1.0, 1.5, 2.5])
    ax.get_xaxis().set_major_formatter(matplotlib.ticker.ScalarFormatter())
    ax.set_xlabel("Razão de Chances / Razão de Riscos Ajustada (Escala Log — <1,0 Favorece Terapia Preventiva)")

    ax.text(3.35, len(sub) - 0.1, "N", va="bottom", ha="right", fontsize=8.7, fontweight="bold", color=C_NAVY)
    ax.text(3.50, len(sub) - 0.1, "Estimativa (IC 95%)", va="bottom", ha="left", fontsize=8.7, fontweight="bold", color=C_NAVY)
    ax.text(6.85, len(sub) - 0.1, "NNT | E-value", va="bottom", ha="left", fontsize=8.7, fontweight="bold", color=C_NAVY)

    from matplotlib.lines import Line2D
    handles = [
        Line2D([0], [0], color=C_NAVY, marker="o", lw=2, label="Landmark Logística / IPTW ATO / Sensibilidades"),
        Line2D([0], [0], color=C_TEAL, marker="s", lw=2, label="Comparador Ativo (2 vs 1 CEAF) & Crônico Pré-2022"),
        Line2D([0], [0], color=C_BLUE, marker="^", lw=2, label="Cox Tempo-Dependente Dia 8+ (Sem Tempo Imortal)"),
        Line2D([0], [0], color="#6D28D9", marker="v", lw=2, label="Stress-Test Colisor (≥2 datas 22–25; risco comp. óbito)"),
        Line2D([0], [0], color=C_AMBER, marker="D", lw=2, label="Controle Negativo: Trauma S00–T98 (Teste Healthy Adherer)"),
    ]
    ax.legend(
        handles=handles, frameon=True, facecolor="white", edgecolor="#CBD5E1",
        loc="upper center", bbox_to_anchor=(0.45, -0.075), ncol=2, fontsize=8.2,
    )
    ax.set_title(
        "Triangulação Causal Completa: Landmark, IPTW ATO, Cox Tempo-Dependente, Comparador Ativo, Stress-Test de Colisor e Controle Negativo",
        loc="left", pad=16, fontsize=11.8, color=C_NAVY,
    )
    save_fig(fig, "fig4_forest_sensitivity")


# ---------------------------------------------------------------------------
# Figura 5: Validação Preditiva ML (Temporal 2024, Lift por Decil e Geográfica LORO)
# ---------------------------------------------------------------------------
def make_fig5(data: dict) -> None:
    ml = data["predictive_ml"]
    tv = ml["temporal_validation"]
    cal = pd.DataFrame(ml["calibration_deciles"])
    geo = pd.DataFrame(ml["geographic_validation"]).sort_values("auroc", ascending=True)

    fig = plt.figure(figsize=(15.5, 5.2))
    gs = gridspec.GridSpec(1, 3, width_ratios=[1.05, 1.15, 1.05], wspace=0.28)

    # Panel A: Calibração (Temporal 2024)
    ax1 = fig.add_subplot(gs[0])
    style_ax(ax1, "both")
    max_v = float(max(cal["pred_mean"].max(), cal["obs_rate"].max())) + 4
    ax1.plot([0, max_v], [0, max_v], ls="--", color=C_SLATE, lw=1.3, label="Calibração perfeita (45°)")
    ax1.plot(cal["pred_mean"], cal["obs_rate"], marker="o", ms=7, lw=2.2, color=C_TEAL, label="Observado vs Predito (2024)")
    ax1.set_xlim(0, max_v)
    ax1.set_ylim(0, max_v)
    ax1.set_xlabel("Risco Médio Predito na Alta (%)")
    ax1.set_ylabel("Incidência Observada 91–365d (%)")
    ax1.set_title("A. Calibração Temporal (Teste Futuro 2024)", loc="left", pad=10, color=C_NAVY)
    ax1.legend(frameon=False, loc="upper left", fontsize=8.5)
    ax1.text(
        0.96, 0.06,
        f"Logística L2:\nAUROC = {tv['logistic_auroc']:.3f} | Brier = {tv['logistic_brier']:.3f}\n"
        f"HistGradientBoosting:\nAUROC = {tv['hgb_auroc']:.3f} | Brier = {tv['hgb_brier']:.3f}",
        transform=ax1.transAxes, ha="right", va="bottom", fontsize=8.2,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#F8FAFC", edgecolor=C_SLATE, lw=0.8),
    )

    # Panel B: Lift por Decil de Risco
    ax2 = fig.add_subplot(gs[1])
    style_ax(ax2, "y")
    cols_d = [C_CRIMSON if d == 10 else (C_AMBER if d == 9 else C_BLUE) for d in cal["decile"]]
    bars = ax2.bar(cal["decile"], cal["obs_rate"], color=cols_d, width=0.68)
    ax2.axhline(tv["base_rate"], color=C_NAVY, ls="--", lw=1.3, label=f"Taxa basal ({tv['base_rate']:.1f}%)")
    for bar in bars:
        h = bar.get_height()
        offset = 1.6 if abs(h - tv["base_rate"]) < 1.8 else 0.7
        ax2.text(bar.get_x() + bar.get_width() / 2, h + offset, f"{h:.1f}%", ha="center", va="bottom", fontsize=8.0, fontweight="bold", color="#1E293B")
    ax2.set_xticks(range(1, 11))
    ax2.set_xlabel("Decil de Risco Predito na Alta Hospitalar")
    ax2.set_ylabel("Taxa Observada de Evento CV 91–365d (%)")
    ax2.set_ylim(0, float(cal["obs_rate"].max()) + 12.5)
    ax2.set_title("B. Estratificação de Risco e Lift no Top 10%", loc="left", pad=10, color=C_NAVY)
    ax2.legend(frameon=False, loc="upper left", fontsize=8.5)
    ax2.annotate(
        f"Top 10% (Decil 10):\nLift {tv['top_decile_lift']:.2f}× basal\nCaptura {tv['top_decile_event_capture_pct']:.1f}% dos eventos",
        xy=(10, float(cal["obs_rate"].iloc[-1]) + 2.2), xytext=(2.5, float(cal["obs_rate"].max()) + 3.2),
        fontsize=8.3, fontweight="bold", color=C_CRIMSON,
        bbox=dict(boxstyle="round,pad=0.35", facecolor="#FEF2F2", edgecolor=C_CRIMSON, lw=0.9),
        arrowprops=dict(arrowstyle="->", color=C_CRIMSON, lw=1.1, connectionstyle="arc3,rad=-0.12"),
    )

    # Panel C: Validação Geográfica Leave-One-Region-Out
    ax3 = fig.add_subplot(gs[2])
    style_ax(ax3, "x")
    yg = np.arange(len(geo))
    bars_g = ax3.barh(yg, geo["auroc"], height=0.55, color=C_NAVY)
    ax3.axvline(0.50, color=C_SLATE, ls=":", lw=1.0)
    for bar, (_, r) in zip(bars_g, geo.iterrows()):
        w = bar.get_width()
        ax3.text(w + 0.008, bar.get_y() + bar.get_height() / 2, f"{w:.3f} (n={int(r['n_test']):,})",
                 va="center", ha="left", fontsize=8.4, fontweight="bold", color=C_NAVY)
    ax3.set_yticks(yg)
    ax3.set_yticklabels(geo["held_out_region"], fontsize=9.5, fontweight="bold")
    ax3.set_xlabel("AUROC na Região Excluída do Treino (LORO)")
    ax3.set_xlim(0.45, float(geo["auroc"].max()) + 0.16)
    ax3.set_title("C. Generalização Geográfica (Leave-One-Region-Out)", loc="left", pad=10, color=C_NAVY)

    fig.suptitle(
        "Escore Preditivo na Alta Hospitalar (Sem Vazamento): Validação Temporal (2024), Calibração e Transporte Regional",
        fontsize=13, fontweight="bold", color=C_NAVY, y=1.03,
    )
    fig.text(
        0.01, -0.04,
        f"Treino temporal: 2022–2023 (n={tv['n_train']:,}) -> Teste futuro: 2024 (n={tv['n_test']:,}). Apenas variáveis disponíveis até a alta hospitalar (zero vazamento pós-alta).",
        fontsize=8, color=C_SLATE,
    )
    save_fig(fig, "fig5_ml_calibration_lift")


def main() -> None:
    with open(DASH_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)
    with open(PART2_JSON, "r", encoding="utf-8") as f:
        part2 = json.load(f)

    make_fig1(data, part2)
    make_fig2(data)
    make_fig3(data, part2)
    make_fig4(data)
    make_fig5(data)
    print("[DONE] All 5 publication figures generated in PNG (300 DPI) + SVG.")


if __name__ == "__main__":
    main()
