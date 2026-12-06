"""
01_build_cohort.py — Pipeline ETL Reprodutível (Cenário A: IAM Prematuro + Abismo Pós-IAM/Pós-Stent)
Time 24 ("24 socorra!") — Study-a-thon Dasa 2026
Autores: Cássio Oliveira Cardoso (FMUSP) & Evandro Rorato Maciel Neubern Souza (FAMEMA)

Cuidados Metodológicos Inegociáveis da Base Nexus Cardiometabólico:
1. Censura administrativa principal em 2025-08-31 (com coorte auxiliar até 2025-12-31 para sensibilidade),
   comprovada por auditoria mensal de completude (~39% de queda de APACs a partir de 2025-09).
2. SIH (base='sih_sp'): deduplicação estrita por atendimento_id com verificação programática de zero
   divergência em val_tot_internacao; nunca somar val_tot_internacao linha a linha.
3. cidsec == '0000' em 100% dos registros SIH 2022–2025: comorbidades basais construídas ESTRITAMENTE
   via eventos anteriores (SIA com dt_atend < date_trunc('month', dt_adm_idx); SIH com dt_atend < dt_adm_idx).
   JAMAIS usar flags teve_* de pacientes.parquet como covariáveis basais (vazamento temporal!).
4. Separação explícita de transferências agudas (Sobreposição / Dias 0–7 pós-alta) vs reinternações reais
   (Dias 8–30, 31–90, 91–365). O episódio agudo de IAM (AIH índice + transferência aguda <=7d) captura
   corretamente stents colocados após transferência para hospital com hemodinâmica e óbitos na transferência.
5. Limpeza de peso_altura.parquet: peso 25–300 kg, altura 120–230 cm, IMC 12–75.
6. Construção de flag is_prequalified (>=2 datas cardiometabólicas distintas em 2022–2025 estritamente
   anteriores ao IAM índice) para zerar matematicamente o viés de colisor de entrada na coorte Nexus.
7. Construção de controle negativo de desfecho (S00–T98: traumas/causas externas em 91–365d) e flag
   contact_after_365 (sobrevida comprovada no SUS após 365d ou óbito intra-hospitalar em 91–365d).
"""

from __future__ import annotations

import json
import os
from pathlib import Path
import duckdb
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DATA_RAW = ROOT / "Nexus DADOS"
DATA_PROC = ROOT / "data" / "processed"
OUT_TABLES = ROOT / "outputs" / "tables"

for d in [DATA_PROC, OUT_TABLES, ROOT / "outputs" / "figures", ROOT / "outputs" / "dashboard_data", ROOT / "outputs" / ".mplconfig"]:
    d.mkdir(parents=True, exist_ok=True)


UF_TO_REGION_SQL = """
CASE {col}
  WHEN 'AC' THEN 'Norte' WHEN 'AP' THEN 'Norte' WHEN 'AM' THEN 'Norte'
  WHEN 'PA' THEN 'Norte' WHEN 'RO' THEN 'Norte' WHEN 'RR' THEN 'Norte' WHEN 'TO' THEN 'Norte'
  WHEN 'AL' THEN 'Nordeste' WHEN 'BA' THEN 'Nordeste' WHEN 'CE' THEN 'Nordeste'
  WHEN 'MA' THEN 'Nordeste' WHEN 'PB' THEN 'Nordeste' WHEN 'PE' THEN 'Nordeste'
  WHEN 'PI' THEN 'Nordeste' WHEN 'RN' THEN 'Nordeste' WHEN 'SE' THEN 'Nordeste'
  WHEN 'DF' THEN 'Centro-Oeste' WHEN 'GO' THEN 'Centro-Oeste' WHEN 'MT' THEN 'Centro-Oeste' WHEN 'MS' THEN 'Centro-Oeste'
  WHEN 'ES' THEN 'Sudeste' WHEN 'MG' THEN 'Sudeste' WHEN 'RJ' THEN 'Sudeste' WHEN 'SP' THEN 'Sudeste'
  WHEN 'PR' THEN 'Sul' WHEN 'RS' THEN 'Sul' WHEN 'SC' THEN 'Sul'
  ELSE NULL
END
"""

STATE_NAME_TO_UF_SQL = """
CASE {col}
  WHEN 'Acre' THEN 'AC' WHEN 'Alagoas' THEN 'AL' WHEN 'Amapá' THEN 'AP' WHEN 'Amazonas' THEN 'AM'
  WHEN 'Bahia' THEN 'BA' WHEN 'Ceará' THEN 'CE' WHEN 'Distrito Federal' THEN 'DF' WHEN 'Espírito Santo' THEN 'ES'
  WHEN 'Goiás' THEN 'GO' WHEN 'Maranhão' THEN 'MA' WHEN 'Mato Grosso' THEN 'MT' WHEN 'Mato Grosso do Sul' THEN 'MS'
  WHEN 'Minas Gerais' THEN 'MG' WHEN 'Pará' THEN 'PA' WHEN 'Paraíba' THEN 'PB' WHEN 'Paraná' THEN 'PR'
  WHEN 'Pernambuco' THEN 'PE' WHEN 'Piauí' THEN 'PI' WHEN 'Rio de Janeiro' THEN 'RJ' WHEN 'Rio Grande do Norte' THEN 'RN'
  WHEN 'Rio Grande do Sul' THEN 'RS' WHEN 'Rondônia' THEN 'RO' WHEN 'Roraima' THEN 'RR' WHEN 'Santa Catarina' THEN 'SC'
  WHEN 'São Paulo' THEN 'SP' WHEN 'Sergipe' THEN 'SE' WHEN 'Tocantins' THEN 'TO'
  ELSE NULL
END
"""


def run_monthly_completeness_audit(con: duckdb.DuckDBPyConnection, ev_glob: str) -> dict:
    """Exporta auditoria mensal 2024-01 a 2025-12 comprovando lag de ~39% nas APACs a partir de 2025-09."""
    df = con.execute(f"""
        SELECT
            strftime(dt_atend, '%Y-%m') AS ym,
            COUNT(DISTINCT CASE WHEN base='sih_sp' AND cidpri LIKE 'I21%' THEN atendimento_id END)::BIGINT AS sih_iam_aihs,
            SUM(CASE WHEN base='sia_am' THEN 1 ELSE 0 END)::BIGINT AS sia_am_rows,
            COUNT(DISTINCT CASE WHEN base='sih_sp' THEN atendimento_id END)::BIGINT AS sih_all_aihs,
            SUM(CASE WHEN base='sia_bi' THEN 1 ELSE 0 END)::BIGINT AS sia_bi_rows,
            (strftime(dt_atend, '%Y-%m') >= '2025-09') AS censored_zone
        FROM read_parquet('{ev_glob}')
        WHERE dt_atend >= DATE '2024-01-01' AND dt_atend <= DATE '2025-12-31'
        GROUP BY 1
        ORDER BY 1
    """).df()

    peak_row = df.loc[df["ym"] == "2025-08"].iloc[0]
    dec_row = df.loc[df["ym"] == "2025-12"].iloc[0]
    sia_drop_pct = round(100.0 * (1.0 - dec_row["sia_am_rows"] / peak_row["sia_am_rows"]), 1)
    sih_drop_pct = round(100.0 * (1.0 - dec_row["sih_iam_aihs"] / peak_row["sih_iam_aihs"]), 1)
    df["sia_am_pct_of_2025_08_peak"] = (100.0 * df["sia_am_rows"] / peak_row["sia_am_rows"]).round(1)

    out_path = OUT_TABLES / "audit_monthly_completeness.csv"
    df.to_csv(out_path, index=False)
    print(f"[AUDIT] Monthly completeness saved -> {out_path} (SIA-AM drop 2025-08->2025-12: -{sia_drop_pct}%, SIH-IAM drop: -{sih_drop_pct}%)")
    return {
        "sia_am_peak_2025_08": int(peak_row["sia_am_rows"]),
        "sia_am_2025_12": int(dec_row["sia_am_rows"]),
        "sia_am_drop_pct": float(sia_drop_pct),
        "sih_iam_2025_08": int(peak_row["sih_iam_aihs"]),
        "sih_iam_2025_12": int(dec_row["sih_iam_aihs"]),
        "sih_iam_drop_pct": float(sih_drop_pct),
    }


def build_cohort(
    con: duckdb.DuckDBPyConnection,
    censor_date: str,
    out_parquet: Path,
    export_audits: bool = False,
    build_time_varying: bool = False,
) -> dict:
    """Constrói coorte longitudinal de 1º IAM (I21%) sem vazamento temporal até censor_date."""
    ev_glob = str(DATA_RAW / "eventos_202*.parquet").replace("\\", "/")
    pac_path = str(DATA_RAW / "pacientes.parquet").replace("\\", "/")
    pa_path = str(DATA_RAW / "peso_altura.parquet").replace("\\", "/")

    # 1. Deduplicação de todas as AIHs SIH por atendimento_id + auditoria de divergência de custo e cidsec
    con.execute("DROP TABLE IF EXISTS sih_dedup;")
    con.execute(f"""
        CREATE TEMP TABLE sih_dedup AS
        SELECT
            atendimento_id,
            ANY_VALUE(patient_id) AS patient_id,
            ANY_VALUE(dt_atend) AS dt_atend,
            ANY_VALUE(dt_saida_inter) AS dt_saida_inter,
            ANY_VALUE(cidpri) AS cidpri,
            ANY_VALUE(val_tot_internacao) AS val_tot_internacao,
            COUNT(DISTINCT val_tot_internacao) AS n_distinct_val,
            ANY_VALUE(qt_diarias) AS qt_diarias,
            ANY_VALUE(qt_diarias_uti) AS qt_diarias_uti,
            ANY_VALUE(nu_idade) AS nu_idade,
            ANY_VALUE(nm_sexo) AS nm_sexo,
            ANY_VALUE(nm_racacor) AS nm_racacor,
            ANY_VALUE(uf_residencia) AS uf_residencia,
            ANY_VALUE(nm_estado_instituicao) AS nm_estado_instituicao,
            ANY_VALUE(nm_regiao_instituicao) AS nm_regiao_instituicao,
            ANY_VALUE(coduni) AS coduni,
            ANY_VALUE(espec_leito) AS espec_leito,
            MAX(CASE WHEN cidsec IS NOT NULL AND cidsec <> '' AND cidsec <> '0000' THEN 1 ELSE 0 END) AS has_real_cidsec,
            MAX(CASE WHEN morte = 'Com óbito' THEN 1 ELSE 0 END) AS in_hosp_death,
            MAX(CASE WHEN COALESCE(qt_diarias_uti, 0) > 0 THEN 1 ELSE 0 END) AS has_uti,
            -- Procedimentos coronarianos via códigos SIGTAP exatos (proc_id e sp_procrea)
            MAX(CASE WHEN proc_id = '0702040614' THEN 1 ELSE 0 END) AS has_des,
            MAX(CASE WHEN proc_id = '0702040533' THEN 1 ELSE 0 END) AS has_bms,
            MAX(CASE WHEN proc_id IN ('0702040614','0702040533','0406030030','0406030022','0406030073')
                      OR sp_procrea IN ('0406030030','0406030022','0406030073') THEN 1 ELSE 0 END) AS has_stent,
            MAX(CASE WHEN proc_id = '0406030049' OR sp_procrea = '0406030049' THEN 1 ELSE 0 END) AS has_angio_prim,
            MAX(CASE WHEN proc_id IN ('0406030014','0406030022','0406030030','0406030049','0406030065','0406030073')
                      OR sp_procrea IN ('0406030014','0406030022','0406030030','0406030049','0406030065','0406030073') THEN 1 ELSE 0 END) AS has_any_pci,
            MAX(CASE WHEN proc_id IN ('0406010927','0406010935','0406010943','0406010951','0406011206','0406010811','0406010706')
                      OR sp_procrea IN ('0406010927','0406010935','0406010943','0406010951','0406011206','0406010811','0406010706') THEN 1 ELSE 0 END) AS has_cabg,
            COUNT(*) AS n_sih_lines
        FROM read_parquet('{ev_glob}')
        WHERE base = 'sih_sp'
        GROUP BY atendimento_id
    """)

    audit_sih = con.execute("""
        SELECT
            COUNT(*) AS n_i21_aihs,
            SUM(n_sih_lines) AS n_i21_raw_lines,
            SUM(CASE WHEN n_distinct_val > 1 THEN 1 ELSE 0 END) AS n_div_val,
            SUM(has_real_cidsec) AS n_real_cidsec
        FROM sih_dedup
        WHERE cidpri LIKE 'I21%'
    """).fetchone()
    assert audit_sih[2] == 0, f"ERRO: {audit_sih[2]} AIHs I21 possuem divergência em val_tot_internacao!"
    print(f"[SIH AUDIT] {audit_sih[0]:,} AIHs I21 ({audit_sih[1]:,} linhas brutas; razão {audit_sih[1]/audit_sih[0]:.1f}x); divergência val_tot_internacao={audit_sih[2]}; cidsec preenchido real={audit_sih[3]}")

    # 2. 1º IAM índice por patient_id (>=18 anos, dt_atend <= censor_date)
    con.execute("DROP TABLE IF EXISTS idx_iam;")
    con.execute(f"""
        CREATE TEMP TABLE idx_iam AS
        WITH ranked AS (
            SELECT
                s.*,
                ROW_NUMBER() OVER (
                    PARTITION BY s.patient_id
                    ORDER BY s.dt_atend ASC, s.dt_saida_inter ASC, s.val_tot_internacao DESC, s.atendimento_id ASC
                ) AS rn
            FROM sih_dedup s
            WHERE s.cidpri LIKE 'I21%'
              AND s.nu_idade BETWEEN 18 AND 115
              AND s.dt_atend <= DATE '{censor_date}'
        )
        SELECT
            r.patient_id,
            r.atendimento_id AS atendimento_id_idx,
            r.dt_atend AS dt_adm_idx,
            r.dt_saida_inter AS dt_saida_idx,
            EXTRACT(YEAR FROM r.dt_atend)::INTEGER AS ano_idx,
            r.cidpri AS cidpri_idx,
            r.nu_idade AS idade,
            CASE
                WHEN r.nu_idade BETWEEN 18 AND 44 THEN '18-44'
                WHEN r.nu_idade BETWEEN 45 AND 54 THEN '45-54'
                WHEN r.nu_idade BETWEEN 55 AND 64 THEN '55-64'
                ELSE '65+'
            END AS faixa_etaria,
            (r.nu_idade < 55)::INTEGER AS prematuro_lt55,
            (r.nu_idade <= 44)::INTEGER AS jovem_18_44,
            p.sexo,
            (p.sexo = 'FEMININO')::INTEGER AS is_female,
            p.raca_cor,
            p.uf_residencia AS uf_res,
            ({UF_TO_REGION_SQL.format(col='p.uf_residencia')}) AS regiao_res,
            COALESCE(({STATE_NAME_TO_UF_SQL.format(col='r.nm_estado_instituicao')}), p.uf_residencia) AS uf_hosp,
            COALESCE(NULLIF(r.nm_regiao_instituicao, ''), ({UF_TO_REGION_SQL.format(col='p.uf_residencia')})) AS regiao_hosp,
            r.coduni AS coduni_idx,
            r.val_tot_internacao AS val_idx,
            r.qt_diarias AS qt_diarias_idx,
            COALESCE(r.qt_diarias_uti, 0) AS qt_uti_idx,
            r.has_uti AS has_uti_idx,
            r.in_hosp_death AS obito_idx,
            r.has_stent AS has_stent_idx,
            r.has_des AS has_des_idx,
            r.has_bms AS has_bms_idx,
            r.has_angio_prim AS has_angio_prim_idx,
            r.has_any_pci AS has_any_pci_idx,
            r.has_cabg AS has_cabg_idx,
            COALESCE(p.n_cid_cardiometabolicos_distintos_antes_2022, 0) AS n_cid_cm_pre2022,
            COALESCE(p.n_datas_evento_cardiometabolico_antes_2022, 0) AS n_datas_cm_pre2022,
            (COALESCE(p.n_cid_cardiometabolicos_distintos_antes_2022, 0) > 0)::INTEGER AS pre_2022_any
        FROM ranked r
        JOIN read_parquet('{pac_path}') p ON r.patient_id = p.patient_id
        WHERE r.rn = 1
    """)

    # 3. Auditoria de Transferências Agudas (Dias <=7 pós-alta índice) vs Reinternações Reais (8-30, 31-90, 91-365)
    if export_audits:
        df_transfer = con.execute(f"""
            WITH sub AS (
                SELECT
                    i.patient_id,
                    s.atendimento_id,
                    s.has_stent,
                    s.val_tot_internacao,
                    s.cidpri,
                    s.in_hosp_death,
                    DATEDIFF('day', i.dt_saida_idx, s.dt_atend) AS days_from_idx_disch
                FROM idx_iam i
                JOIN sih_dedup s
                  ON i.patient_id = s.patient_id
                 AND s.atendimento_id <> i.atendimento_id_idx
                 AND s.dt_atend >= i.dt_adm_idx
                 AND s.dt_atend <= DATE '{censor_date}'
                WHERE i.obito_idx = 0
            )
            SELECT
                CASE
                    WHEN days_from_idx_disch <= 7 THEN '0-7d'
                    WHEN days_from_idx_disch BETWEEN 8 AND 30 THEN '8-30d'
                    WHEN days_from_idx_disch BETWEEN 31 AND 90 THEN '31-90d'
                    WHEN days_from_idx_disch BETWEEN 91 AND 365 THEN '91-365d'
                    ELSE NULL
                END AS win,
                COUNT(*)::BIGINT AS n_aihs,
                ROUND(100.0 * AVG(has_stent), 2) AS stent_pct,
                ROUND(SUM(val_tot_internacao) / 1e6, 2) AS cost_brl_m,
                ROUND(100.0 * AVG(CASE WHEN LEFT(cidpri,3) BETWEEN 'I20' AND 'I25' OR cidpri LIKE 'I50%' OR LEFT(cidpri,3) BETWEEN 'I60' AND 'I69' THEN 1 ELSE 0 END), 2) AS cv_cid_pct,
                ROUND(100.0 * AVG(in_hosp_death), 2) AS death_pct
            FROM sub
            WHERE days_from_idx_disch <= 365
            GROUP BY 1
            ORDER BY CASE win WHEN '0-7d' THEN 1 WHEN '8-30d' THEN 2 WHEN '31-90d' THEN 3 ELSE 4 END
        """).df()
        df_transfer = df_transfer.rename(columns={"win": "window"})
        labels = {
            "0-7d": "Transferência Aguda / Sobreposição (Dias 0–7)",
            "8-30d": "Reinternação Precoce (Dias 8–30)",
            "31-90d": "Reinternação Subaguda (Dias 31–90)",
            "91-365d": "Reinternação Tardia — Landmark (Dias 91–365)",
        }
        df_transfer["label"] = df_transfer["window"].map(labels)
        df_transfer["is_acute_transfer"] = df_transfer["window"] == "0-7d"
        df_transfer = df_transfer[["window", "label", "n_aihs", "stent_pct", "cost_brl_m", "cv_cid_pct", "death_pct", "is_acute_transfer"]]
        out_tr = OUT_TABLES / "audit_transfer_split.csv"
        df_transfer.to_csv(out_tr, index=False)
        print(f"[AUDIT] Transfer split saved -> {out_tr}")
        print(df_transfer.to_string(index=False))

    # 4. Episódio agudo de IAM (AIH índice + transferências agudas <=7d pós-alta índice)
    con.execute("DROP TABLE IF EXISTS ep_acute;")
    con.execute(f"""
        CREATE TEMP TABLE ep_acute AS
        WITH transfers AS (
            SELECT
                i.patient_id,
                COUNT(*) AS n_transfer_aihs_0_7d,
                SUM(s.val_tot_internacao) AS val_transfer_0_7d,
                SUM(s.qt_diarias) AS qt_diarias_transfer_0_7d,
                MAX(s.dt_saida_inter) AS max_transfer_dt_saida,
                MAX(s.has_stent) AS tr_stent,
                MAX(s.has_des) AS tr_des,
                MAX(s.has_bms) AS tr_bms,
                MAX(s.has_angio_prim) AS tr_angio_prim,
                MAX(s.has_any_pci) AS tr_any_pci,
                MAX(s.has_cabg) AS tr_cabg,
                MAX(s.has_uti) AS tr_uti,
                MAX(s.in_hosp_death) AS tr_obito
            FROM idx_iam i
            JOIN sih_dedup s
              ON i.patient_id = s.patient_id
             AND s.atendimento_id <> i.atendimento_id_idx
             AND s.dt_atend >= i.dt_adm_idx
             AND DATEDIFF('day', i.dt_saida_idx, s.dt_atend) <= 7
             AND s.dt_atend <= DATE '{censor_date}'
            WHERE i.obito_idx = 0
            GROUP BY i.patient_id
        )
        SELECT
            i.*,
            COALESCE(t.n_transfer_aihs_0_7d, 0)::INTEGER AS n_transfer_aihs_0_7d,
            (COALESCE(t.n_transfer_aihs_0_7d, 0) > 0)::INTEGER AS had_transfer_0_7d,
            COALESCE(t.val_transfer_0_7d, 0.0) AS val_transfer_0_7d,
            (i.val_idx + COALESCE(t.val_transfer_0_7d, 0.0)) AS val_ep,
            (i.qt_diarias_idx + COALESCE(t.qt_diarias_transfer_0_7d, 0))::INTEGER AS qt_diarias_ep,
            GREATEST(i.dt_saida_idx, COALESCE(t.max_transfer_dt_saida, i.dt_saida_idx)) AS dt_saida,
            GREATEST(i.has_stent_idx, COALESCE(t.tr_stent, 0))::INTEGER AS has_stent,
            GREATEST(i.has_des_idx, COALESCE(t.tr_des, 0))::INTEGER AS has_des,
            GREATEST(i.has_bms_idx, COALESCE(t.tr_bms, 0))::INTEGER AS has_bms,
            GREATEST(i.has_angio_prim_idx, COALESCE(t.tr_angio_prim, 0))::INTEGER AS has_angio_prim,
            GREATEST(i.has_any_pci_idx, COALESCE(t.tr_any_pci, 0))::INTEGER AS has_any_pci,
            GREATEST(i.has_cabg_idx, COALESCE(t.tr_cabg, 0))::INTEGER AS has_cabg,
            GREATEST(i.has_uti_idx, COALESCE(t.tr_uti, 0))::INTEGER AS has_uti,
            GREATEST(i.obito_idx, COALESCE(t.tr_obito, 0))::INTEGER AS obito_ep
        FROM idx_iam i
        LEFT JOIN transfers t ON i.patient_id = t.patient_id
    """)

    # 5. Comorbidades basais ESTRITAMENTE pré-IAM (ZERO look-ahead! Nunca usar teve_*)
    con.execute("DROP TABLE IF EXISTS pre_comorb;")
    con.execute(f"""
        CREATE TEMP TABLE pre_comorb AS
        SELECT
            i.patient_id,
            COUNT(*)::INTEGER AS n_pre_any_events,
            COUNT(DISTINCT CASE WHEN e.base = 'sih_sp' THEN e.atendimento_id END)::INTEGER AS n_pre_sih,
            COUNT(DISTINCT CASE WHEN e.base <> 'sih_sp' THEN date_trunc('month', e.dt_atend) END)::INTEGER AS n_pre_sia_months,
            COUNT(DISTINCT CASE WHEN e.grupo_cardiometabolico IS NOT NULL THEN e.dt_atend END)::INTEGER AS n_pre_cm_dates_22_25,
            MIN(CASE WHEN e.grupo_cardiometabolico IS NOT NULL THEN e.dt_atend END) AS first_pre_cm_dt_22_25,
            MAX(CASE WHEN e.grupo_cardiometabolico IS NOT NULL THEN e.dt_atend END) AS last_pre_cm_dt_22_25,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'E10' AND 'E14' THEN 1 ELSE 0 END)::INTEGER AS pre_dm,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'I10' AND 'I15' THEN 1 ELSE 0 END)::INTEGER AS pre_has,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'I20' AND 'I25' THEN 1 ELSE 0 END)::INTEGER AS pre_dic,
            MAX(CASE WHEN e.cidpri LIKE 'I50%' THEN 1 ELSE 0 END)::INTEGER AS pre_ic,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'I60' AND 'I69' THEN 1 ELSE 0 END)::INTEGER AS pre_avc,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'I70' AND 'I79' THEN 1 ELSE 0 END)::INTEGER AS pre_dap,
            MAX(CASE WHEN e.cidpri LIKE 'N18%' THEN 1 ELSE 0 END)::INTEGER AS pre_drc,
            MAX(CASE WHEN LEFT(e.cidpri, 3) BETWEEN 'E65' AND 'E68' THEN 1 ELSE 0 END)::INTEGER AS pre_obes_cid,
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id IN ('0604360037','0604360045','0604360029','0604360010') THEN 1 ELSE 0 END)::INTEGER AS pre_atorva,
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id IN ('0604360037','0604360045') THEN 1 ELSE 0 END)::INTEGER AS pre_atorva_high,
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id = '0604330022' THEN 1 ELSE 0 END)::INTEGER AS pre_clopi,
            MAX(CASE WHEN e.base IN ('sia_bi','sia_ad') AND e.nm_cboprof = 'Médico cardiologista'
                      AND e.proc_id IN ('0301010072','0301010307') THEN 1 ELSE 0 END)::INTEGER AS pre_cardio
        FROM ep_acute i
        JOIN read_parquet('{ev_glob}') e
          ON i.patient_id = e.patient_id
         AND (
              (e.base = 'sih_sp' AND e.dt_atend < i.dt_adm_idx AND e.atendimento_id <> i.atendimento_id_idx)
              OR (e.base <> 'sih_sp' AND e.dt_atend < date_trunc('month', i.dt_adm_idx))
         )
        GROUP BY i.patient_id
    """)

    # 6. Antropometria limpa (peso 25-300 kg, altura 120-230 cm, IMC 12-75)
    con.execute("DROP TABLE IF EXISTS anthro;")
    con.execute(f"""
        CREATE TEMP TABLE anthro AS
        WITH cleaned AS (
            SELECT
                pa.patient_id,
                pa.competencia,
                TRY_CAST(TRIM(pa.am_peso) AS DOUBLE) AS peso_kg,
                TRY_CAST(TRIM(pa.am_altura) AS DOUBLE) AS altura_cm,
                TRY_CAST(TRIM(pa.am_peso) AS DOUBLE) / POWER(TRY_CAST(TRIM(pa.am_altura) AS DOUBLE) / 100.0, 2) AS bmi
            FROM read_parquet('{pa_path}') pa
            WHERE pa.patient_id IN (SELECT patient_id FROM ep_acute)
              AND TRY_CAST(TRIM(pa.am_peso) AS DOUBLE) BETWEEN 25 AND 300
              AND TRY_CAST(TRIM(pa.am_altura) AS DOUBLE) BETWEEN 120 AND 230
              AND (TRY_CAST(TRIM(pa.am_peso) AS DOUBLE) / POWER(TRY_CAST(TRIM(pa.am_altura) AS DOUBLE) / 100.0, 2)) BETWEEN 12 AND 75
              AND pa.competencia <= DATE '{censor_date}'
        ),
        ranked_ever AS (
            SELECT
                i.patient_id,
                c.peso_kg,
                c.altura_cm,
                c.bmi,
                ABS(DATEDIFF('day', c.competencia, i.dt_adm_idx)) AS bmi_abs_days,
                ROW_NUMBER() OVER (
                    PARTITION BY i.patient_id
                    ORDER BY ABS(DATEDIFF('day', c.competencia, i.dt_adm_idx)) ASC, c.competencia DESC
                ) AS rn
            FROM ep_acute i
            JOIN cleaned c ON i.patient_id = c.patient_id
        ),
        ranked_pre AS (
            SELECT
                i.patient_id,
                c.bmi AS bmi_pre_only,
                ROW_NUMBER() OVER (
                    PARTITION BY i.patient_id
                    ORDER BY c.competencia DESC
                ) AS rn
            FROM ep_acute i
            JOIN cleaned c
              ON i.patient_id = c.patient_id
             AND c.competencia <= date_trunc('month', i.dt_adm_idx)
        )
        SELECT
            e.patient_id,
            e.peso_kg,
            e.altura_cm,
            e.bmi AS bmi_closest,
            e.bmi_abs_days,
            1::INTEGER AS bmi_ever,
            (e.bmi_abs_days <= 365)::INTEGER AS bmi_within_1y,
            (e.bmi >= 30.0)::INTEGER AS obesity_30,
            (e.bmi >= 35.0)::INTEGER AS severe_obesity_35,
            p.bmi_pre_only
        FROM ranked_ever e
        LEFT JOIN ranked_pre p ON e.patient_id = p.patient_id AND p.rn = 1
        WHERE e.rn = 1
    """)

    # 7. Exposições pós-alta (Janela Landmark 0–90d + 1ª data pós-alta para Cox Tempo-Dependente)
    con.execute("DROP TABLE IF EXISTS post_exp;")
    con.execute(f"""
        CREATE TEMP TABLE post_exp AS
        SELECT
            i.patient_id,
            -- Janela 0-90d pós-alta (respeitando granularidade mensal SIA: >= date_trunc('month', dt_saida))
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id IN ('0604360037','0604360045')
                      AND e.dt_atend <= i.dt_saida + INTERVAL 90 DAY THEN 1 ELSE 0 END)::INTEGER AS atorva_high_90d,
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id IN ('0604360037','0604360045','0604360029','0604360010')
                      AND e.dt_atend <= i.dt_saida + INTERVAL 90 DAY THEN 1 ELSE 0 END)::INTEGER AS atorva_any_90d,
            MAX(CASE WHEN e.base = 'sia_am' AND e.proc_id = '0604330022'
                      AND e.dt_atend <= i.dt_saida + INTERVAL 90 DAY THEN 1 ELSE 0 END)::INTEGER AS clopi_90d,
            MAX(CASE WHEN e.base IN ('sia_bi','sia_ad') AND e.nm_cboprof = 'Médico cardiologista'
                      AND e.proc_id IN ('0301010072','0301010307')
                      AND e.dt_atend <= i.dt_saida + INTERVAL 90 DAY THEN 1 ELSE 0 END)::INTEGER AS cardio_strict_90d,
            -- Primeira data pós-alta (até censor_date) para Cox Tempo-Dependente
            MIN(CASE WHEN e.base = 'sia_am' AND e.proc_id IN ('0604360037','0604360045') THEN e.dt_atend END) AS first_atorva_high_post_dt,
            MIN(CASE WHEN e.base = 'sia_am' AND e.proc_id = '0604330022' THEN e.dt_atend END) AS first_clopi_post_dt,
            MIN(CASE WHEN e.base IN ('sia_bi','sia_ad') AND e.nm_cboprof = 'Médico cardiologista'
                      AND e.proc_id IN ('0301010072','0301010307') THEN e.dt_atend END) AS first_cardio_post_dt
        FROM ep_acute i
        JOIN read_parquet('{ev_glob}') e
          ON i.patient_id = e.patient_id
         AND e.base IN ('sia_am', 'sia_bi', 'sia_ad')
         AND e.dt_atend >= date_trunc('month', i.dt_saida)
         AND e.dt_atend <= DATE '{censor_date}'
        WHERE i.obito_ep = 0
        GROUP BY i.patient_id
    """)

    # 8. Desfechos Pós-Alta (8-90d, Landmark 91-365d, Sobrevida Dia 90 e Dia 8, Controle Negativo S00-T98)
    # Nota: Exclui AIHs que foram parte do episódio agudo (atendimento_id_idx e transferências <=7d pós dt_saida_idx)
    con.execute("DROP TABLE IF EXISTS post_outcomes;")
    con.execute(f"""
        CREATE TEMP TABLE post_outcomes AS
        WITH post_sih AS (
            SELECT
                i.patient_id,
                i.dt_saida,
                s.atendimento_id,
                s.dt_atend,
                s.dt_saida_inter,
                s.cidpri,
                s.val_tot_internacao,
                s.in_hosp_death,
                DATEDIFF('day', i.dt_saida, s.dt_atend) AS days_post,
                (LEFT(s.cidpri, 3) BETWEEN 'I20' AND 'I25'
                 OR s.cidpri LIKE 'I50%'
                 OR LEFT(s.cidpri, 3) BETWEEN 'I60' AND 'I69'
                 OR s.in_hosp_death = 1)::INTEGER AS is_cv_event,
                (s.cidpri LIKE 'I21%')::INTEGER AS is_reinfarct,
                (s.cidpri LIKE 'I50%')::INTEGER AS is_hf,
                (LEFT(s.cidpri, 1) IN ('S', 'T'))::INTEGER AS is_trauma
            FROM ep_acute i
            JOIN sih_dedup s
              ON i.patient_id = s.patient_id
             AND s.atendimento_id <> i.atendimento_id_idx
             AND s.dt_atend > i.dt_saida
             AND NOT (s.dt_atend >= i.dt_adm_idx AND DATEDIFF('day', i.dt_saida_idx, s.dt_atend) <= 7)
             AND s.dt_atend <= DATE '{censor_date}'
            WHERE i.obito_ep = 0
        )
        SELECT
            patient_id,
            -- Eventos intermediários Dias 1-90 pós-alta do episódio agudo
            MAX(CASE WHEN days_post BETWEEN 1 AND 90 AND in_hosp_death = 1 THEN 1 ELSE 0 END)::INTEGER AS death_1_90d,
            MAX(CASE WHEN days_post BETWEEN 8 AND 90 AND is_cv_event = 1 THEN 1 ELSE 0 END)::INTEGER AS cv_readm_8_90d,
            MAX(CASE WHEN days_post BETWEEN 1 AND 90 AND is_hf = 1 THEN 1 ELSE 0 END)::INTEGER AS hf_1_90d,
            COALESCE(SUM(CASE WHEN days_post BETWEEN 8 AND 90 THEN val_tot_internacao ELSE 0 END), 0.0) AS readm_cost_8_90d,
            -- Desfechos Landmark Dias 91-365
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 AND is_cv_event = 1 THEN 1 ELSE 0 END)::INTEGER AS cv_event_91_365,
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 AND is_reinfarct = 1 THEN 1 ELSE 0 END)::INTEGER AS reinfarct_91_365,
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 AND is_hf = 1 THEN 1 ELSE 0 END)::INTEGER AS hf_91_365,
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 AND in_hosp_death = 1 THEN 1 ELSE 0 END)::INTEGER AS hosp_death_91_365,
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 THEN 1 ELSE 0 END)::INTEGER AS any_readm_91_365,
            MAX(CASE WHEN days_post BETWEEN 91 AND 365 AND is_trauma = 1 THEN 1 ELSE 0 END)::INTEGER AS neg_ctrl_trauma_91_365,
            COALESCE(SUM(CASE WHEN days_post BETWEEN 91 AND 365 AND is_cv_event = 1 THEN val_tot_internacao ELSE 0 END), 0.0) AS cv_readm_cost_91_365,
            COALESCE(SUM(CASE WHEN days_post BETWEEN 91 AND 365 THEN val_tot_internacao ELSE 0 END), 0.0) AS any_readm_cost_91_365,
            -- Datas do 1º evento para sobrevivência Landmark (a partir do Dia 91) e Dia 8+
            MIN(CASE WHEN days_post BETWEEN 91 AND 365 AND is_cv_event = 1 THEN dt_atend END) AS first_cv_lm_dt,
            MIN(CASE WHEN days_post BETWEEN 91 AND 365 AND in_hosp_death = 1 THEN dt_atend END) AS first_death_lm_dt,
            MIN(CASE WHEN days_post >= 8 AND is_cv_event = 1 THEN dt_atend END) AS first_cv_d8_dt,
            MIN(CASE WHEN days_post >= 8 AND in_hosp_death = 1 THEN dt_atend END) AS first_death_d8_dt
        FROM post_sih
        GROUP BY patient_id
    """)

    # 9. Sensibilidade Sobrevida Comprovada (qualquer evento SUS após dt_saida + 365d em toda a base 2022-2025)
    con.execute("DROP TABLE IF EXISTS contact_365;")
    con.execute(f"""
        CREATE TEMP TABLE contact_365 AS
        SELECT
            i.patient_id,
            1::INTEGER AS any_sus_after_365
        FROM ep_acute i
        JOIN read_parquet('{ev_glob}') e
          ON i.patient_id = e.patient_id
         AND e.dt_atend > i.dt_saida + INTERVAL 365 DAY
        WHERE i.obito_ep = 0
        GROUP BY i.patient_id
    """)

    # 10. Montar tabela analítica final por paciente
    con.execute("DROP TABLE IF EXISTS final_cohort;")
    con.execute(f"""
        CREATE TEMP TABLE final_cohort AS
        SELECT
            i.*,
            -- Comorbidades pré-IAM
            COALESCE(c.n_pre_any_events, 0) AS n_pre_any_events,
            COALESCE(c.n_pre_sih, 0) AS n_pre_sih,
            COALESCE(c.n_pre_sia_months, 0) AS n_pre_sia_months,
            COALESCE(c.n_pre_cm_dates_22_25, 0) AS n_pre_cm_dates_22_25,
            COALESCE(c.pre_dm, 0) AS pre_dm,
            COALESCE(c.pre_has, 0) AS pre_has,
            COALESCE(c.pre_dic, 0) AS pre_dic,
            COALESCE(c.pre_ic, 0) AS pre_ic,
            COALESCE(c.pre_avc, 0) AS pre_avc,
            COALESCE(c.pre_dap, 0) AS pre_dap,
            COALESCE(c.pre_drc, 0) AS pre_drc,
            COALESCE(c.pre_obes_cid, 0) AS pre_obes_cid,
            COALESCE(c.pre_atorva, 0) AS pre_atorva,
            COALESCE(c.pre_atorva_high, 0) AS pre_atorva_high,
            COALESCE(c.pre_clopi, 0) AS pre_clopi,
            COALESCE(c.pre_cardio, 0) AS pre_cardio,
            (COALESCE(c.pre_dm,0)+COALESCE(c.pre_has,0)+COALESCE(c.pre_dic,0)+COALESCE(c.pre_ic,0)
             +COALESCE(c.pre_avc,0)+COALESCE(c.pre_dap,0)+COALESCE(c.pre_drc,0))::INTEGER AS comorb_count,
            (i.pre_2022_any = 0 AND COALESCE(c.n_pre_any_events, 0) = 0)::INTEGER AS no_prior_record,
            -- Pré-qualificação Nexus (zera viés de colisor)
            (COALESCE(c.n_pre_cm_dates_22_25, 0) >= 2)::INTEGER AS is_prequalified,
            (COALESCE(c.n_pre_cm_dates_22_25, 0) >= 2 AND DATEDIFF('day', c.first_pre_cm_dt_22_25, c.last_pre_cm_dt_22_25) >= 89)::INTEGER AS is_prequal_strict3m,
            (c.first_pre_cm_dt_22_25 IS NOT NULL AND DATEDIFF('day', c.first_pre_cm_dt_22_25, i.dt_adm_idx) >= 89)::INTEGER AS is_prequal_with_idx3m,
            -- Antropometria limpa
            a.peso_kg,
            a.altura_cm,
            a.bmi_closest,
            a.bmi_abs_days,
            COALESCE(a.bmi_ever, 0) AS bmi_ever,
            COALESCE(a.bmi_within_1y, 0) AS bmi_within_1y,
            a.obesity_30,
            a.severe_obesity_35,
            a.bmi_pre_only,
            -- Elegibilidade pós-alta
            (i.obito_ep = 0 AND COALESCE(o.death_1_90d, 0) = 0 AND i.dt_saida <= (DATE '{censor_date}' - INTERVAL 90 DAY))::INTEGER AS elig_90d,
            (i.obito_ep = 0 AND COALESCE(o.death_1_90d, 0) = 0 AND i.dt_saida <= (DATE '{censor_date}' - INTERVAL 365 DAY))::INTEGER AS elig_landmark,
            (i.obito_ep = 0 AND i.dt_saida <= (DATE '{censor_date}' - INTERVAL 8 DAY))::INTEGER AS elig_d8,
            -- Exposições 0-90d
            COALESCE(e.atorva_high_90d, 0) AS atorva_high_90d,
            COALESCE(e.atorva_any_90d, 0) AS atorva_any_90d,
            COALESCE(e.clopi_90d, 0) AS clopi_90d,
            COALESCE(e.cardio_strict_90d, 0) AS cardio_strict_90d,
            (COALESCE(e.atorva_high_90d, 0) + COALESCE(e.clopi_90d, 0))::INTEGER AS n_ceaf_drugs_90d,
            (COALESCE(e.atorva_high_90d, 0) + COALESCE(e.clopi_90d, 0) + COALESCE(e.cardio_strict_90d, 0))::INTEGER AS n_pillars_strict_90d,
            e.first_atorva_high_post_dt,
            e.first_clopi_post_dt,
            e.first_cardio_post_dt,
            -- Desfechos 8-90d e Landmark 91-365d
            COALESCE(o.death_1_90d, 0) AS death_1_90d,
            COALESCE(o.cv_readm_8_90d, 0) AS cv_readm_8_90d,
            COALESCE(o.hf_1_90d, 0) AS hf_1_90d,
            COALESCE(o.readm_cost_8_90d, 0.0) AS readm_cost_8_90d,
            COALESCE(o.cv_event_91_365, 0) AS cv_event_91_365,
            COALESCE(o.reinfarct_91_365, 0) AS reinfarct_91_365,
            COALESCE(o.hf_91_365, 0) AS hf_91_365,
            CASE WHEN COALESCE(c.pre_ic, 0) = 0 AND COALESCE(o.hf_1_90d, 0) = 0 THEN COALESCE(o.hf_91_365, 0) ELSE NULL END AS incident_hf_91_365,
            COALESCE(o.hosp_death_91_365, 0) AS hosp_death_91_365,
            COALESCE(o.any_readm_91_365, 0) AS any_readm_91_365,
            COALESCE(o.neg_ctrl_trauma_91_365, 0) AS neg_ctrl_trauma_91_365,
            COALESCE(o.cv_readm_cost_91_365, 0.0) AS cv_readm_cost_91_365,
            COALESCE(o.any_readm_cost_91_365, 0.0) AS any_readm_cost_91_365,
            -- Sobrevida verificada após 365d (sensibilidade ausência de SIM)
            (COALESCE(k.any_sus_after_365, 0) = 1 OR COALESCE(o.hosp_death_91_365, 0) = 1)::INTEGER AS contact_after_365,
            -- Sobrevivência Landmark (tempo em dias a partir do Dia 90, máx 275 dias -> Dia 365)
            CASE
                WHEN o.first_cv_lm_dt IS NOT NULL THEN 1
                ELSE 0
            END::INTEGER AS event_lm_cv,
            CASE
                WHEN o.first_cv_lm_dt IS NOT NULL THEN GREATEST(1, DATEDIFF('day', i.dt_saida + INTERVAL 90 DAY, o.first_cv_lm_dt))
                ELSE GREATEST(1, DATEDIFF('day', i.dt_saida + INTERVAL 90 DAY,
                     LEAST(i.dt_saida + INTERVAL 365 DAY, DATE '{censor_date}')))
            END::INTEGER AS time_lm_days,
            -- Sobrevivência a partir do Dia 8 até censura administrativa (para Cox Tempo-Dependente)
            CASE WHEN o.first_cv_d8_dt IS NOT NULL THEN 1 ELSE 0 END::INTEGER AS event_d8_cv,
            CASE
                WHEN o.first_cv_d8_dt IS NOT NULL THEN GREATEST(8, DATEDIFF('day', i.dt_saida, o.first_cv_d8_dt))
                ELSE GREATEST(8, DATEDIFF('day', i.dt_saida, DATE '{censor_date}'))
            END::INTEGER AS stop_d8_days
        FROM ep_acute i
        LEFT JOIN pre_comorb c ON i.patient_id = c.patient_id
        LEFT JOIN anthro a ON i.patient_id = a.patient_id
        LEFT JOIN post_exp e ON i.patient_id = e.patient_id
        LEFT JOIN post_outcomes o ON i.patient_id = o.patient_id
        LEFT JOIN contact_365 k ON i.patient_id = k.patient_id
    """)

    out_str = str(out_parquet).replace("\\", "/")
    con.execute(f"COPY final_cohort TO '{out_str}' (FORMAT PARQUET, COMPRESSION ZSTD);")

    summary = con.execute("""
        SELECT
            COUNT(*) AS n_total,
            SUM(prematuro_lt55) AS n_lt55,
            SUM(jovem_18_44) AS n_18_44,
            SUM(has_stent) AS n_stent_ep,
            SUM(has_stent_idx) AS n_stent_idx,
            SUM(obito_ep) AS n_obito_ep,
            SUM(elig_90d) AS n_elig_90d,
            SUM(CASE WHEN elig_90d=1 AND has_stent=1 THEN 1 ELSE 0 END) AS n_post_stent_90d,
            SUM(elig_landmark) AS n_elig_lm,
            SUM(CASE WHEN elig_landmark=1 AND has_stent=1 THEN 1 ELSE 0 END) AS n_post_stent_lm,
            SUM(CASE WHEN elig_landmark=1 AND has_stent=1 AND is_prequalified=1 THEN 1 ELSE 0 END) AS n_prequal_post_stent_lm,
            ROUND(SUM(val_idx)/1e6, 2) AS idx_cost_m,
            ROUND(SUM(CASE WHEN elig_landmark=1 THEN cv_readm_cost_91_365 ELSE 0 END)/1e6, 2) AS lm_cv_cost_m
        FROM final_cohort
    """).df().iloc[0].to_dict()
    print(f"[COHORT {censor_date}] Saved -> {out_parquet}")
    for k, v in summary.items():
        print(f"   {k}: {v}")

    # 11. Construir tabela counting-process (start, stop) para Cox Tempo-Dependente (Dia 8 até censor_date)
    if build_time_varying:
        df_tv_base = con.execute("""
            SELECT
                patient_id, dt_saida, stop_d8_days, event_d8_cv,
                first_atorva_high_post_dt, first_clopi_post_dt, first_cardio_post_dt,
                idade, is_female, prematuro_lt55, raca_cor, regiao_res, ano_idx,
                has_stent, has_des, has_uti, has_cabg, qt_diarias_ep,
                pre_dm, pre_has, pre_dic, pre_ic, pre_avc, pre_dap, pre_drc,
                pre_atorva, pre_clopi, pre_2022_any, n_pre_sih, n_pre_sia_months,
                is_prequalified, is_prequal_with_idx3m
            FROM final_cohort
            WHERE elig_d8 = 1 AND stop_d8_days > 8
        """).df()

        # Constrói intervalos (start, stop] exatos sem viés de tempo imortal:
        # Nota metodológica: como SIA registra dia 01 do mês, para evitar causalidade reversa
        # intra-mês (internação no dia 5 seguida de dispensação no dia 20 carimbada dia 01),
        # definimos a data conservadora de ativação = último dia do mês da 1ª dispensação (ou Dia 8 se já ativa antes do Dia 8).
        records = []
        base_cols = [
            "idade", "is_female", "prematuro_lt55", "raca_cor", "regiao_res", "ano_idx",
            "has_stent", "has_des", "has_uti", "has_cabg", "qt_diarias_ep",
            "pre_dm", "pre_has", "pre_dic", "pre_ic", "pre_avc", "pre_dap", "pre_drc",
            "pre_atorva", "pre_clopi", "pre_2022_any", "n_pre_sih", "n_pre_sia_months",
            "is_prequalified", "is_prequal_with_idx3m",
        ]

        dt_saida_s = pd.to_datetime(df_tv_base["dt_saida"])

        def to_end_of_month_day_offset(dt_col: pd.Series) -> np.ndarray:
            s = pd.to_datetime(dt_col)
            # Último dia do mês da competência SIA -> garante que dispensação no mesmo mês de um evento não seja contada antes do evento
            eom = s + pd.offsets.MonthEnd(0)
            diff = (eom - dt_saida_s).dt.days.to_numpy(dtype="float64")
            return diff

        t_at = to_end_of_month_day_offset(df_tv_base["first_atorva_high_post_dt"])
        t_cl = to_end_of_month_day_offset(df_tv_base["first_clopi_post_dt"])
        t_ca = to_end_of_month_day_offset(df_tv_base["first_cardio_post_dt"])

        pids = df_tv_base["patient_id"].to_numpy()
        stops = df_tv_base["stop_d8_days"].to_numpy(dtype="int64")
        events = df_tv_base["event_d8_cv"].to_numpy(dtype="int64")
        cov_vals = df_tv_base[base_cols].to_dict("records")

        for idx_i in range(len(df_tv_base)):
            pid = int(pids[idx_i])
            t_end = int(stops[idx_i])
            ev_i = int(events[idx_i])

            # Pontos de mudança estritamente dentro de (8, t_end)
            ta = t_at[idx_i]
            tc = t_cl[idx_i]
            tcard = t_ca[idx_i]

            cuts = {8, t_end}
            for tx in (ta, tc, tcard):
                if not np.isnan(tx) and 8 < tx < t_end:
                    cuts.add(int(tx))
            sorted_cuts = sorted(cuts)
            cov = cov_vals[idx_i]

            for j in range(len(sorted_cuts) - 1):
                s0 = sorted_cuts[j]
                s1 = sorted_cuts[j + 1]
                if s1 <= s0:
                    continue
                at_on = int((not np.isnan(ta)) and (ta <= s0))
                cl_on = int((not np.isnan(tc)) and (tc <= s0))
                ca_on = int((not np.isnan(tcard)) and (tcard <= s0))
                n_ceaf = at_on + cl_on
                row = {
                    "patient_id": pid,
                    "start": s0,
                    "stop": s1,
                    "event": ev_i if (j == len(sorted_cuts) - 2) else 0,
                    "tv_atorva_high": at_on,
                    "tv_clopi": cl_on,
                    "tv_cardio": ca_on,
                    "tv_n_ceaf": n_ceaf,
                    "tv_dual_ceaf": int(n_ceaf == 2),
                    "tv_any_ceaf": int(n_ceaf >= 1),
                    "tv_n_pillars": n_ceaf + ca_on,
                }
                row.update(cov)
                records.append(row)

        df_tv = pd.DataFrame.from_records(records)
        tv_out = DATA_PROC / "iam_time_varying.parquet"
        df_tv.to_parquet(tv_out, index=False, compression="zstd")
        print(f"[TIME-VARYING] Saved -> {tv_out} ({len(df_tv):,} intervals across {df_tv['patient_id'].nunique():,} patients; events={df_tv['event'].sum():,})")

    return {
        "censor_date": censor_date,
        "audit_sih_i21_aihs": int(audit_sih[0]),
        "audit_sih_i21_raw_lines": int(audit_sih[1]),
        "audit_sih_div_val": int(audit_sih[2]),
        "audit_sih_real_cidsec": int(audit_sih[3]),
        **{k: (float(v) if isinstance(v, (np.floating, float)) else int(v)) for k, v in summary.items()},
    }


def main() -> None:
    con = duckdb.connect()
    con.execute("PRAGMA threads=4;")
    ev_glob = str(DATA_RAW / "eventos_202*.parquet").replace("\\", "/")

    comp_audit = run_monthly_completeness_audit(con, ev_glob)
    main_summary = build_cohort(
        con=con,
        censor_date="2025-08-31",
        out_parquet=DATA_PROC / "iam_cohort.parquet",
        export_audits=True,
        build_time_varying=True,
    )
    sens_summary = build_cohort(
        con=con,
        censor_date="2025-12-31",
        out_parquet=DATA_PROC / "iam_cohort_2025full.parquet",
        export_audits=False,
        build_time_varying=False,
    )

    meta_audit = {
        "monthly_completeness_audit": comp_audit,
        "primary_cohort_2025_08_31": main_summary,
        "sensitivity_cohort_2025_12_31": sens_summary,
    }
    with open(DATA_PROC / "etl_audit_summary.json", "w", encoding="utf-8") as f:
        json.dump(meta_audit, f, indent=2, ensure_ascii=False)
    print("[DONE] 01_build_cohort.py completed successfully.")


if __name__ == "__main__":
    main()
