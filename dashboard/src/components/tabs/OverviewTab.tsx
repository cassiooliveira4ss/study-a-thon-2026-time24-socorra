import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  HeartPulse,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import type { AgeSexProfileRow, DashboardData } from '../../types/dashboard';
import {
  SUPPRESSED_LABEL,
  cn,
  formatBrl,
  formatBrlMillions,
  formatCI,
  formatDecimal,
  formatInteger,
  formatPP,
  formatPercent,
  formatRatio,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { KpiHeroCard } from '../ui/KpiHeroCard';
import { StoryBanner } from '../ui/StoryBanner';
import { TermTooltip } from '../ui/TermTooltip';

interface OverviewTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type SexFilter = 'Geral' | 'Feminino' | 'Masculino';
type AgeMetricMode = 'obesity' | 'stent' | 'history' | 'outcomes';
type SexEquityMetric = 'stent_pct' | 'zero_pillar_post_stent_pct' | 'cv_readm_91_365_pct';

const AGE_ORDER = ['18–44', '18-44', '45–54', '45-54', '55–64', '55-64', '65+', '65 ou +'];

function normalizeSex(raw: string): SexFilter {
  const s = raw.trim().toLowerCase();
  if (s === 'f' || s.startsWith('fem')) return 'Feminino';
  if (s === 'm' || s.startsWith('masc')) return 'Masculino';
  return 'Geral';
}

function ageSortIndex(faixa: string): number {
  const idx = AGE_ORDER.findIndex(
    (label) => label.toLowerCase() === faixa.trim().toLowerCase()
  );
  if (idx !== -1) return idx;
  const match = faixa.match(/\d+/);
  return match ? Number(match[0]) : 999;
}

function weightedPair(
  aVal: number | null,
  aWeight: number,
  bVal: number | null,
  bWeight: number
): number | null {
  // Never reconstruct across a suppressed (null) cell to preserve source suppression
  if (aVal === null || bVal === null) return null;
  const denom = aWeight + bWeight;
  if (denom <= 0) return null;
  return Number(((aVal * aWeight + bVal * bWeight) / denom).toFixed(2));
}

function buildCombinedGeneralRows(rows: AgeSexProfileRow[]): AgeSexProfileRow[] {
  const existingGeneral = rows.filter((r) => normalizeSex(r.sexo) === 'Geral');
  if (existingGeneral.length > 0) {
    return existingGeneral
      .slice()
      .sort((a, b) => ageSortIndex(a.faixa) - ageSortIndex(b.faixa));
  }

  const byAge = new Map<
    string,
    { m: AgeSexProfileRow | null; f: AgeSexProfileRow | null }
  >();
  for (const r of rows) {
    const sex = normalizeSex(r.sexo);
    if (sex !== 'Masculino' && sex !== 'Feminino') continue;
    const entry = byAge.get(r.faixa) ?? { m: null, f: null };
    if (sex === 'Masculino') entry.m = r;
    if (sex === 'Feminino') entry.f = r;
    byAge.set(r.faixa, entry);
  }

  return Array.from(byAge.entries())
    .sort(([a], [b]) => ageSortIndex(a) - ageSortIndex(b))
    .map(([faixa, { m, f }]) => {
      if (!m && f) return { ...f, sexo: 'Geral' };
      if (m && !f) return { ...m, sexo: 'Geral' };
      const rm = m as AgeSexProfileRow;
      const rf = f as AgeSexProfileRow;
      const nm = rm.n ?? 0;
      const nf = rf.n ?? 0;
      const nTotal = rm.n !== null && rf.n !== null ? nm + nf : null;

      // Anthropometric metrics weighted by exact observed BMI count (n * bmi_cov_pct)
      const bmiWm = nm * ((rm.bmi_cov_pct ?? 0) / 100);
      const bmiWf = nf * ((rf.bmi_cov_pct ?? 0) / 100);

      // Post-stent zero-pillar weighted by approximate stent cohort (n * stent_pct)
      const stWm = nm * ((rm.stent_pct ?? 0) / 100);
      const stWf = nf * ((rf.stent_pct ?? 0) / 100);

      return {
        faixa,
        sexo: 'Geral',
        n: nTotal,
        stent_pct: weightedPair(rm.stent_pct, nm, rf.stent_pct, nf),
        des_pct: weightedPair(rm.des_pct, nm, rf.des_pct, nf),
        angio_prim_pct: weightedPair(rm.angio_prim_pct, nm, rf.angio_prim_pct, nf),
        uti_pct: weightedPair(rm.uti_pct, nm, rf.uti_pct, nf),
        bmi_cov_pct: weightedPair(rm.bmi_cov_pct, nm, rf.bmi_cov_pct, nf),
        bmi_median: weightedPair(rm.bmi_median, bmiWm, rf.bmi_median, bmiWf),
        obesity_pct: weightedPair(rm.obesity_pct, bmiWm, rf.obesity_pct, bmiWf),
        severe_obesity_pct: weightedPair(
          rm.severe_obesity_pct,
          bmiWm,
          rf.severe_obesity_pct,
          bmiWf
        ),
        no_prior_record_pct: weightedPair(
          rm.no_prior_record_pct,
          nm,
          rf.no_prior_record_pct,
          nf
        ),
        cost_median_brl: weightedPair(rm.cost_median_brl, nm, rf.cost_median_brl, nf),
        cost_total_m:
          rm.cost_total_m !== null && rf.cost_total_m !== null
            ? Number((rm.cost_total_m + rf.cost_total_m).toFixed(2))
            : null,
        zero_pillar_post_stent_pct: weightedPair(
          rm.zero_pillar_post_stent_pct,
          stWm,
          rf.zero_pillar_post_stent_pct,
          stWf
        ),
        cv_readm_91_365_pct: weightedPair(
          rm.cv_readm_91_365_pct,
          nm,
          rf.cv_readm_91_365_pct,
          nf
        ),
        reinfarct_91_365_pct: weightedPair(
          rm.reinfarct_91_365_pct,
          nm,
          rf.reinfarct_91_365_pct,
          nf
        ),
        hf_91_365_pct: weightedPair(rm.hf_91_365_pct, nm, rf.hf_91_365_pct, nf),
        death_91_365_pct: weightedPair(rm.death_91_365_pct, nm, rf.death_91_365_pct, nf),
      };
    });
}

function formatTooltipPercent(value: unknown): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return SUPPRESSED_LABEL;
  return formatPercent(value, 1);
}

export function OverviewTab({
  data,
  presentationMode,
  onToggleMode,
}: OverviewTabProps) {
  const { kpis_hero: kpi, age_sex_profile, race_equity, sim_mortality_module } = data;
  const primaryIptwModel = data.models_forest.find((m) => m.id === 'iptw_cox_stent_dual');
  const iptwNnt = primaryIptwModel?.nnt ?? 12.1;
  const iptwEvalue = primaryIptwModel?.e_value_point ?? 2.61;

  const [sexFilter, setSexFilter] = useState<SexFilter>('Geral');
  const [metricMode, setMetricMode] = useState<AgeMetricMode>('obesity');
  const [sexEquityMetric, setSexEquityMetric] = useState<SexEquityMetric>('stent_pct');

  const combinedGeneralRows = useMemo(
    () => buildCombinedGeneralRows(age_sex_profile),
    [age_sex_profile]
  );

  const filteredAgeRows = useMemo<AgeSexProfileRow[]>(() => {
    if (sexFilter === 'Geral') {
      return combinedGeneralRows;
    }
    return age_sex_profile
      .filter((r) => normalizeSex(r.sexo) === sexFilter)
      .slice()
      .sort((a, b) => ageSortIndex(a.faixa) - ageSortIndex(b.faixa));
  }, [age_sex_profile, combinedGeneralRows, sexFilter]);

  // Sex × Age comparison rows (Feminino vs Masculino side-by-side per age bracket)
  const sexByAgeRows = useMemo(() => {
    const map = new Map<
      string,
      {
        faixa: string;
        fem: AgeSexProfileRow | null;
        masc: AgeSexProfileRow | null;
      }
    >();
    for (const row of age_sex_profile) {
      const sex = normalizeSex(row.sexo);
      if (sex !== 'Feminino' && sex !== 'Masculino') continue;
      const existing = map.get(row.faixa) ?? { faixa: row.faixa, fem: null, masc: null };
      if (sex === 'Feminino') existing.fem = row;
      if (sex === 'Masculino') existing.masc = row;
      map.set(row.faixa, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => ageSortIndex(a.faixa) - ageSortIndex(b.faixa))
      .map((item) => ({
        faixa: item.faixa,
        Feminino: item.fem ? item.fem[sexEquityMetric] : null,
        Masculino: item.masc ? item.masc[sexEquityMetric] : null,
      }));
  }, [age_sex_profile, sexEquityMetric]);

  const severeObesityRatio =
    kpi.severe_obesity_65plus_pct > 0
      ? kpi.severe_obesity_18_44_pct / kpi.severe_obesity_65plus_pct
      : null;

  const metricMeta: Record<
    AgeMetricMode,
    {
      label: string;
      subtitle: string;
      callout: string;
      statBadge: string;
      statTone: 'teal' | 'amber';
      statDetail: string;
      statPlainNote: string;
      tableTitle: string;
      tableExplain: string;
      series: Array<{ key: keyof AgeSexProfileRow; name: string; color: string }>;
    }
  > = {
    obesity: {
      label: 'Obesidade (IMC ≥30 / ≥35)',
      subtitle:
        'Prevalência de obesidade (IMC ≥30) e obesidade grave (IMC ≥35) entre pacientes com registro antropométrico validado.',
      callout:
        severeObesityRatio !== null
          ? `Jovens de 18–44 anos têm ${formatPercent(kpi.obesity_18_44_pct)} de obesidade (vs ${formatPercent(kpi.obesity_65plus_pct)} em 65+) e ${formatDecimal(severeObesityRatio, 1)}× mais obesidade grave (${formatPercent(kpi.severe_obesity_18_44_pct)} vs ${formatPercent(kpi.severe_obesity_65plus_pct)}).`
          : `Obesidade em 18–44 anos: ${formatPercent(kpi.obesity_18_44_pct)} (grave: ${formatPercent(kpi.severe_obesity_18_44_pct)}).`,
      statBadge: 'Significativo · p < 0,001',
      statTone: 'teal',
      statDetail:
        'Obesidade (≥30): p < 0,001 · Obes. grave (≥35): p < 0,001 · IMC mediano: p < 0,001 (SMD +0,26)',
      statPlainNote:
        'Teste estatístico (Qui-quadrado e Kruskal-Wallis): a maior carga de obesidade nos mais jovens é estatisticamente significativa (não se explica pelo acaso).',
      tableTitle: 'Obesidade e peso por faixa etária',
      tableExplain:
        'Percentuais calculados entre pacientes com peso e altura válidos registrados no SUS (~44% a 50% por faixa). Quanto maior a porcentagem, maior a presença de obesidade no grupo.',
      series: [
        { key: 'obesity_pct', name: 'Obesidade (IMC ≥30)', color: '#fbbf24' },
        { key: 'severe_obesity_pct', name: 'Obesidade Grave (IMC ≥35)', color: '#fb7185' },
      ],
    },
    stent: {
      label: 'Taxa de Stent / DES',
      subtitle:
        'Intervenção coronariana percutânea no episódio agudo: stent total, stent farmacológico (DES) e angioplastia primária.',
      callout:
        'Acesso a stent e stent farmacológico (DES) no episódio agudo por faixa etária — permitindo contrastar a oferta intervencionista frente à lacuna de prevenção secundária pós-alta.',
      statBadge: 'Significativo · p < 0,001',
      statTone: 'teal',
      statDetail:
        'Stent (4 faixas): p < 0,001 · DES (<55 vs ≥55): p = 0,018 · Angioplastia primária: p < 0,001',
      statPlainNote:
        'As diferenças entre faixas etárias (e o menor acesso em mulheres jovens: aOR 0,78; p = 0,011) são estatisticamente significativas.',
      tableTitle: 'Procedimentos e gasto na 1ª internação',
      tableExplain:
        'Mostra, em cada faixa etária, quem recebeu stent coronário, stent farmacológico (DES) ou UTI na internação inicial, junto com o gasto mediano pago pelo SUS.',
      series: [
        { key: 'stent_pct', name: 'Stent no IAM (%)', color: '#7084ff' },
        { key: 'des_pct', name: 'Stent Farmacológico / DES (%)', color: '#405bff' },
        { key: 'angio_prim_pct', name: 'Angioplastia Primária (%)', color: '#3dd6f5' },
      ],
    },
    history: {
      label: 'Sem Histórico Prévio',
      subtitle:
        'Proporção de pacientes cujo IAM foi o primeiro evento registrado no SUS (sem histórico prévio no vínculo) e o abismo de 0-pilar pós-stent.',
      callout:
        'Pacientes jovens chegam ao IAM frequentemente sem contato longitudinal prévio registrado no SUS — e, mesmo após receberem stent, enfrentam mais de 53% de abandono terapêutico (0 pilar CEAF em 90d).',
      statBadge: 'Significativo · p < 0,001',
      statTone: 'teal',
      statDetail:
        'Sem registro prévio: p < 0,001 (SMD +0,25) · Abismo 0-pilar pós-stent (90d): p < 0,001',
      statPlainNote:
        'Adultos jovens chegam ao 1º infarto significativamente menos acompanhados antes do evento (p < 0,001), mas sofrem alto abandono pós-alta em todas as idades.',
      tableTitle: 'Acompanhamento antes e depois do infarto',
      tableExplain:
        'Compara a parcela sem nenhum registro prévio no SUS antes do 1º infarto com quem, mesmo após colocar stent, passou 90 dias sem os 3 cuidados especializados pós-alta.',
      series: [
        { key: 'no_prior_record_pct', name: 'Sem Histórico Prévio no SUS (%)', color: '#7084ff' },
        { key: 'zero_pillar_post_stent_pct', name: '0 Pilar Pós-Stent 90d (%)', color: '#fb7185' },
      ],
    },
    outcomes: {
      label: 'Reinfarto & Desfechos 91–365d',
      subtitle:
        'Eventos clínicos em sobreviventes ao landmark de 90 dias: reinternação CV, reinfarto, insuficiência cardíaca (IC) e óbito hospitalar.',
      callout:
        'Atenção clínica: adultos jovens (18–44 anos) apresentam taxa de reinfarto em 91–365 dias (~5,0%) virtualmente idêntica à de idosos 65+ (~5,4%), desmentindo a percepção de baixo risco recorrente no IAM prematuro.',
      statBadge: 'Reinfarto: p = 0,955 (sem diferença)',
      statTone: 'amber',
      statDetail:
        'Reinfarto <55 vs ≥55: 5,4% vs 5,3% (p = 0,955) · Evento CV, IC e Óbito: p < 0,001',
      statPlainNote:
        'O p = 0,955 no reinfarto mostra que jovens voltam a infartar na mesma proporção que idosos — enquanto IC e óbito hospitalar sobem significativamente com a idade (p < 0,001).',
      tableTitle: 'Eventos entre 3 meses e 1 ano após a alta',
      tableExplain:
        'Percentual de sobreviventes que retornaram ao hospital por causa cardiovascular, reinfarto, insuficiência cardíaca (IC) ou óbito entre os dias 91 e 365. Células <10 são suprimidas (LGPD).',
      series: [
        { key: 'cv_readm_91_365_pct', name: 'Reinternação CV (%)', color: '#7084ff' },
        { key: 'reinfarct_91_365_pct', name: 'Reinfarto (%)', color: '#fb7185' },
        { key: 'hf_91_365_pct', name: 'Insuficiência Cardíaca (%)', color: '#fbbf24' },
        { key: 'death_91_365_pct', name: 'Óbito Hospitalar (%)', color: '#c4c7ce' },
      ],
    },
  };

  const activeMetric = metricMeta[metricMode];

  const sexEquityLabel: Record<SexEquityMetric, string> = {
    stent_pct: 'Taxa de Stent no IAM (%)',
    zero_pillar_post_stent_pct: '0-Pilar Pós-Stent em 90d (%)',
    cv_readm_91_365_pct: 'Reinternação CV 91–365d (%)',
  };

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Ato 2 · Retrato da Afecção & Iniquidades"
        headline="Quase 1 em cada 4 infartos no SUS ocorre antes dos 55 anos, com 2,6× mais obesidade grave em jovens e menos acesso a stent para mulheres jovens e Pretos/Pardos."
        highlights={[
          { label: 'IAM <55 anos', value: '23,2% (8.621)' },
          { label: 'Obesidade grave 18–44', value: '2,6× maior' },
          { label: 'Sem registro prévio', value: '40,2% (H 18–44)' },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

      {/* 4 Hero KPI Cards */}
      <div className="space-y-2.5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#c4c7ce]">
          Panorama do estudo em 4 números — quem infarta, quanto custa, onde falha o cuidado e o que muda em 1 ano
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="stagger-1 h-full">
            <KpiHeroCard
              accent="navy"
              kicker="01 · Quem Foi Analisado"
              value={formatInteger(kpi.n_total_iam)}
              unit="adultos no SUS"
              badge={`${formatPercent(kpi.pct_premature_lt55)} tinham menos de 55 anos`}
              badgeTone="amber"
              subtext={`Quase 1 em cada 4 pacientes (${formatInteger(kpi.n_premature_lt55)} adultos) teve o 1º infarto precocemente — sendo ${formatInteger(kpi.n_young_18_44)} jovens de 18 a 44 anos.`}
              footnote={
                presentationMode
                  ? 'Internações por 1º infarto no Brasil (jan/2022–ago/2025)'
                  : 'Internação índice CID-10 I21 · Censura administrativa ago/2025'
              }
              icon={<HeartPulse className="h-4 w-4" />}
            />
          </div>

          <div className="stagger-2 h-full">
            <KpiHeroCard
              accent="cobalt"
              kicker="02 · Gasto Hospitalar no SUS"
              value={formatBrlMillions(kpi.index_cost_brl_m)}
              badge={`${formatPercent(kpi.landmark_zero_pillar_cost_share_pct)} das reinternações sem prevenção`}
              badgeTone="crimson"
              subtext={`Só a 1ª internação custou ${formatBrlMillions(kpi.index_cost_brl_m)}, e as novas internações em 1 ano somaram mais ${formatBrlMillions(kpi.landmark_readm_cost_total_m)} — concentradas em quem saiu sem remédios.`}
              footnote={
                presentationMode
                  ? 'Gasto hospitalar direto pago pelo SUS (sem cobranças duplicadas)'
                  : 'Valores pagos pelo SIH-SUS (deduplicados por atendimento_id · 91–365d)'
              }
              icon={<Wallet className="h-4 w-4" />}
            />
          </div>

          <div className="stagger-3 h-full">
            <KpiHeroCard
              accent="crimson"
              kicker="03 · O Abismo Após o Stent"
              value={formatPercent(kpi.post_stent_zero_pillar_pct)}
              badge={`Só ${formatPercent(kpi.post_stent_three_pillar_pct)} receberam os 3 cuidados`}
              badgeTone="crimson"
              subtext={`6 em cada 10 pacientes que colocaram stent (${formatInteger(kpi.n_post_stent_90d)} sobreviventes) passaram os 90 dias críticos sem registro de atorvastatina, clopidogrel ou cardiologista no SUS.`}
              footnote={
                presentationMode
                  ? 'Os 3 cuidados são recomendados após implante de stent'
                  : 'Lacuna pós-alta em indicação Classe IA (SBC/ESC) · SIA/CEAF 0–90d'
              }
              icon={<AlertTriangle className="h-4 w-4" />}
            />
          </div>

          <div className="stagger-4 h-full">
            {presentationMode ? (
              <KpiHeroCard
                accent="teal"
                kicker="04 · Associação em 1 Ano (Dupla Terapia)"
                value={`−${Math.round((1 - kpi.iptw_post_stent_ahr) * 100)}%`}
                unit="menor taxa observada"
                badge={`≈ 1 evento a menos a cada ${formatDecimal(iptwNnt, 0)} tratados`}
                badgeTone="teal"
                subtext="Pacientes que retiraram Atorvastatina + Clopidogrel nos primeiros 90 dias tiveram metade da taxa observada de reinternação CV ou óbito em 1 ano, entre perfis equivalentes."
                footnote="Associação observacional ajustada · Consistente no controle negativo de trauma"
                icon={<ShieldCheck className="h-4 w-4" />}
              />
            ) : (
              <KpiHeroCard
                accent="teal"
                kicker="04 · Associação Ajustada · Dupla Terapia CEAF"
                value={`aHR ${formatRatio(kpi.iptw_post_stent_ahr)}`}
                badge={`NNT ${formatDecimal(iptwNnt, 1)} · E-value ${formatDecimal(iptwEvalue, 2)} · max |SMD| = 0,007`}
                badgeTone="teal"
                subtext={`IPTW Overlap ATO (IC 95% ${formatCI(kpi.iptw_post_stent_ahr_ci?.[0], kpi.iptw_post_stent_ahr_ci?.[1])}). Sensib. pré-2022 (n=${formatInteger(kpi.n_prequal_post_stent)}): aOR ${formatRatio(kpi.prequal_dual_aor)} (IC 95% ${formatCI(kpi.prequal_dual_aor_ci?.[0], kpi.prequal_dual_aor_ci?.[1])}; NNT ${formatDecimal(kpi.prequal_dual_nnt, 1)}; E-value ${formatDecimal(kpi.prequal_dual_evalue, 2)}).`}
                footnote="Consistente em análises de sensibilidade e controle negativo S00–T98"
                icon={<ShieldCheck className="h-4 w-4" />}
              />
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-white/[0.08] bg-[#131316]/85 px-4 py-2 text-xs text-[#c4c7ce]">
        <span className="font-mono text-[11px] uppercase tracking-wider text-[#8ea0ff]">
          Glossário rápido:
        </span>
        <TermTooltip term="CEAF" />
        <TermTooltip term="aOR" />
        <TermTooltip term="aHR" />
        <TermTooltip term="NNT" />
        <TermTooltip term="E-value" />
        <TermTooltip term="IPTW" />
        <TermTooltip term="ATO" />
        <TermTooltip term="SMD" />
      </div>

      {/* Main Age-Profile Interactive Chart */}
      <EditorialCard
        accent="navy"
        kicker="Perfil Epidemiológico & Desfechos por Faixa Etária"
        title="O Paradoxo do IAM Prematuro no Brasil (18–44 vs 45–54 vs 55–64 vs 65+)"
        subtitle={activeMetric.subtitle}
        action={
          <div className="inline-flex rounded-[30px] border border-white/10 bg-[#0e0e0e] p-1">
            {(['Geral', 'Feminino', 'Masculino'] as SexFilter[]).map((sex) => {
              const active = sexFilter === sex;
              return (
                <button
                  key={sex}
                  type="button"
                  onClick={() => setSexFilter(sex)}
                  className={cn(
                    'rounded-[30px] px-3 py-1 text-xs font-medium transition-all',
                    active
                      ? 'bg-[#405bff] text-white shadow-[0_0_14px_rgba(64,91,255,0.45)]'
                      : 'text-[#c4c7ce] hover:text-white'
                  )}
                >
                  {sex}
                </button>
              );
            })}
          </div>
        }
      >
        {/* Metric Selector Pills */}
        <div className="mb-4 flex flex-wrap gap-2">
          {(Object.keys(metricMeta) as AgeMetricMode[]).map((mode) => {
            const active = metricMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setMetricMode(mode)}
                className={cn(
                  'rounded-[30px] border px-3.5 py-1.5 text-xs font-medium transition-all',
                  active
                    ? 'border-[#7084ff] bg-[#405bff] text-white shadow-[0_0_16px_rgba(64,91,255,0.38)]'
                    : 'border-white/10 bg-[#141418] text-[#d1d3d4] hover:border-[#7084ff]/45 hover:text-white'
                )}
              >
                {metricMeta[mode].label}
              </button>
            );
          })}
        </div>

        {/* Dynamic Evidence Callout + Statistical Significance */}
        <div className="mb-5 rounded-2xl border border-[#7084ff]/25 bg-[#405bff]/10 px-4 py-3.5 text-xs leading-relaxed text-[#e2e4e9]">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#7084ff]" />
              <p className="text-[13px] font-medium text-white">{activeMetric.callout}</p>
            </div>
            <span
              className={cn(
                'inline-flex shrink-0 items-center rounded-[30px] border px-3 py-1 font-mono text-[11px] font-semibold',
                activeMetric.statTone === 'teal'
                  ? 'border-[#3dd6f5]/40 bg-[#3dd6f5]/15 text-[#3dd6f5]'
                  : 'border-amber-400/40 bg-amber-500/15 text-[#fbbf24]'
              )}
            >
              {activeMetric.statBadge}
            </span>
          </div>
          <div className="mt-2.5 flex flex-col gap-1 border-t border-white/[0.08] pt-2.5">
            <p className="font-mono text-[11.5px] text-[#b4c0ff]">{activeMetric.statDetail}</p>
            <p className="text-xs text-[#c4c7ce]">{activeMetric.statPlainNote}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[310px] lg:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={filteredAgeRows}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                <XAxis
                  dataKey="faixa"
                  tick={{ fill: '#d1d3d4', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#414042' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#c4c7ce', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  formatter={(value: unknown, name: string) => [
                    formatTooltipPercent(value),
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: '#141418',
                    borderColor: '#414042',
                    borderRadius: '16px',
                    color: '#ffffff',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.7), 0 0 20px rgba(64,91,255,0.22)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#e4e4e7' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 600 }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: '#d1d3d4' }}
                  iconType="square"
                />
                {activeMetric.series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.name}
                    fill={s.color}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Dynamic Companion Clinical Table Matched to Selected Metric */}
          <div className="flex flex-col justify-between overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#131316]/85 p-4 lg:col-span-5">
            <div>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11.5px] uppercase tracking-[0.1em] text-white">
                  {activeMetric.tableTitle}
                </p>
                <span className="rounded-full border border-white/10 bg-[#0e0e0e] px-2.5 py-0.5 font-mono text-[11px] text-[#c4c7ce]">
                  Sexo: {sexFilter}
                </span>
              </div>

              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-[#c4c7ce]">
                    <th className="py-2 pr-2">Faixa</th>
                    <th className="py-2 px-1.5 text-right">Pacientes</th>
                    {metricMode === 'obesity' && (
                      <>
                        <th className="py-2 px-1.5 text-right">Obes. (≥30)</th>
                        <th className="py-2 px-1.5 text-right">Grave (≥35)</th>
                        <th className="py-2 pl-1.5 text-right">IMC med.</th>
                      </>
                    )}
                    {metricMode === 'stent' && (
                      <>
                        <th className="py-2 px-1.5 text-right">Stent</th>
                        <th className="py-2 px-1.5 text-right">DES</th>
                        <th className="py-2 px-1.5 text-right">UTI</th>
                        <th className="py-2 pl-1.5 text-right">Custo med.</th>
                      </>
                    )}
                    {metricMode === 'history' && (
                      <>
                        <th className="py-2 px-1.5 text-right">Sem histórico</th>
                        <th className="py-2 pl-1.5 text-right">Sem prev. 90d</th>
                      </>
                    )}
                    {metricMode === 'outcomes' && (
                      <>
                        <th className="py-2 px-1.5 text-right">Reint. CV</th>
                        <th className="py-2 px-1.5 text-right">Reinfarto</th>
                        <th className="py-2 px-1.5 text-right">IC</th>
                        <th className="py-2 pl-1.5 text-right">Óbito</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2c2c2c] font-mono tabular-nums">
                  {filteredAgeRows.map((row) => (
                    <tr
                      key={`${row.faixa}-${row.sexo}`}
                      className={cn(
                        'transition-colors hover:bg-white/[0.04]',
                        row.faixa.includes('18') && 'bg-[#405bff]/10'
                      )}
                    >
                      <td className="py-2.5 pr-2 font-sans font-semibold text-white">
                        {row.faixa}
                      </td>
                      <td className="py-2.5 px-1.5 text-right text-[#e2e4e9]">
                        {formatInteger(row.n)}
                      </td>

                      {metricMode === 'obesity' && (
                        <>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#fbbf24]">
                            {row.obesity_pct !== null
                              ? formatPercent(row.obesity_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#fb7185]">
                            {row.severe_obesity_pct !== null
                              ? formatPercent(row.severe_obesity_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 pl-1.5 text-right text-[#e2e4e9]">
                            {row.bmi_median !== null
                              ? formatDecimal(row.bmi_median, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                        </>
                      )}

                      {metricMode === 'stent' && (
                        <>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#8ea0ff]">
                            {row.stent_pct !== null
                              ? formatPercent(row.stent_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 px-1.5 text-right text-[#e2e4e9]">
                            {row.des_pct !== null
                              ? formatPercent(row.des_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 px-1.5 text-right text-[#e2e4e9]">
                            {row.uti_pct !== null
                              ? formatPercent(row.uti_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 pl-1.5 text-right font-semibold text-[#3dd6f5]">
                            {formatBrl(row.cost_median_brl, 0)}
                          </td>
                        </>
                      )}

                      {metricMode === 'history' && (
                        <>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#8ea0ff]">
                            {row.no_prior_record_pct !== null
                              ? formatPercent(row.no_prior_record_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 pl-1.5 text-right font-semibold text-[#fb7185]">
                            {row.zero_pillar_post_stent_pct !== null
                              ? formatPercent(row.zero_pillar_post_stent_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                        </>
                      )}

                      {metricMode === 'outcomes' && (
                        <>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#8ea0ff]">
                            {row.cv_readm_91_365_pct !== null
                              ? formatPercent(row.cv_readm_91_365_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#fb7185]">
                            {row.reinfarct_91_365_pct !== null
                              ? formatPercent(row.reinfarct_91_365_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 px-1.5 text-right font-semibold text-[#fbbf24]">
                            {row.hf_91_365_pct !== null
                              ? formatPercent(row.hf_91_365_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                          <td className="py-2.5 pl-1.5 text-right text-[#e2e4e9]">
                            {row.death_91_365_pct !== null
                              ? formatPercent(row.death_91_365_pct, 1)
                              : SUPPRESSED_LABEL}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-3 border-t border-white/[0.08] pt-2.5 text-xs leading-relaxed text-[#c4c7ce]">
              {activeMetric.tableExplain}
            </p>
          </div>
        </div>
      </EditorialCard>

      {/* Equity Grid: Sex × Age & Race/Color */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Sex × Age Inequity */}
        <EditorialCard
          accent="crimson"
          kicker="Iniquidade Interseccional · Sexo × Idade"
          title="Desigualdade Feminino vs Masculino por Faixa Etária"
          subtitle="Comparação direta de acesso invasivo, lacuna pós-alta e reinternação CV entre mulheres e homens."
          action={
            <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-rose-400/35 bg-rose-500/15 px-3 py-1 font-mono text-[11.5px] font-semibold text-rose-300">
              <span>Mulher 18–44 (DES): −{formatPP(Math.abs(kpi.young_female_stent_gap_pp), 1)} ·</span>
              <TermTooltip term="aOR" />
              <span>0,78 · p = 0,011</span>
            </span>
          }
        >
          <div className="mb-4 flex flex-wrap gap-1.5">
            {(Object.keys(sexEquityLabel) as SexEquityMetric[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSexEquityMetric(m)}
                className={cn(
                  'rounded-[30px] border px-3 py-1 text-[12.5px] font-medium transition-all',
                  sexEquityMetric === m
                    ? 'border-[#7084ff] bg-[#405bff] text-white shadow-[0_0_14px_rgba(64,91,255,0.35)]'
                    : 'border-white/10 bg-[#141418] text-[#d1d3d4] hover:border-[#7084ff]/45 hover:text-white'
                )}
              >
                {sexEquityLabel[m]}
              </button>
            ))}
          </div>

          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sexByAgeRows}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                <XAxis
                  dataKey="faixa"
                  tick={{ fill: '#d1d3d4', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#414042' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#c4c7ce', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <Tooltip
                  formatter={(value: unknown, name: string) => [
                    formatTooltipPercent(value),
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: '#141418',
                    borderColor: '#414042',
                    borderRadius: '16px',
                    color: '#ffffff',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.7), 0 0 20px rgba(64,91,255,0.22)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#e4e4e7' }}
                  labelStyle={{ color: '#ffffff', fontWeight: 600 }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#d1d3d4' }} />
                <Bar
                  dataKey="Feminino"
                  name="Feminino"
                  fill="#fb7185"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="Masculino"
                  name="Masculino"
                  fill="#7084ff"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </EditorialCard>

        {/* Race/Color Inequity */}
        <EditorialCard
          accent="amber"
          kicker="Equidade Racial no SUS"
          title="Desigualdade por Raça/Cor: Acesso, 0-Pilar e Desfechos"
          subtitle="Comparativo de IAM prematuro, revascularização por stent e prevenção secundária CEAF por raça/cor autodeclarada."
          action={
            <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-mono text-[11.5px] font-semibold text-amber-300">
              <span>Pretos/Pardos (Stent): −{formatPP(Math.abs(kpi.black_brown_stent_gap_pp), 1)} ·</span>
              <TermTooltip term="aOR" />
              <span>0,84 · p &lt; 0,001</span>
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]">
                  <th className="py-2 pr-2">Raça/Cor</th>
                  <th className="py-2 px-2 text-right">N</th>
                  <th className="py-2 px-2 text-right">&lt;55a</th>
                  <th className="py-2 px-2 text-right">Stent</th>
                  <th className="py-2 px-2 text-right">0-Pilar 90d</th>
                  <th className="py-2 px-2 text-right">Dupla CEAF</th>
                  <th className="py-2 pl-2 text-right">Reint. CV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2c2c2c] font-mono tabular-nums">
                {race_equity.map((row) => {
                  const isRowSuppressed = row.suppressed && row.n === null;
                  const highlight =
                    /pret|pard|neg/i.test(row.raca_cor) && !isRowSuppressed;
                  return (
                    <tr
                      key={row.raca_cor}
                      className={cn(
                        'transition-colors hover:bg-white/[0.04]',
                        highlight && 'bg-amber-500/10',
                        isRowSuppressed && 'bg-white/[0.02] text-[#9ca0a8]'
                      )}
                    >
                      <td className="py-2.5 pr-2 font-sans font-semibold text-white">
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#c4c7ce]" />
                          <span>{row.raca_cor}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#d1d3d4]">
                        {formatInteger(row.n)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[#d1d3d4]">
                        {formatPercent(row.pct_lt55, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#9aa8ff]">
                        {formatPercent(row.stent_pct, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#fb7185]">
                        {formatPercent(row.zero_pillar_post_stent_pct, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#3dd6f5]">
                        {formatPercent(row.dual_ceaf_post_stent_pct, 1)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-white">
                        {formatPercent(row.cv_readm_91_365_pct, 1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[#c4c7ce]">
            Células com menos de {data.metadata.suppression_threshold || 10} indivíduos
            (ex.: população Indígena) são suprimidas na fonte ({SUPPRESSED_LABEL}) conforme
            boas práticas de privacidade LGPD.
          </p>
        </EditorialCard>
      </div>

      {/* Render external SIM module ONLY in full mode when available */}
      {!presentationMode && sim_mortality_module.available && sim_mortality_module.by_age.length > 0 && (
        <EditorialCard
          accent="navy"
          kicker={`Módulo Complementar Externo · SIM/DATASUS (${sim_mortality_module.years})`}
          title="Mortalidade por IAM (CID I21) e Anos Potenciais de Vida Perdidos (APVP)"
          subtitle={sim_mortality_module.source_note}
          action={
            sim_mortality_module.total_i21_deaths !== null && (
              <span className="rounded-[30px] border border-white/10 bg-[#0e0e0e] px-3 py-1 font-mono text-xs font-semibold text-white">
                Total Óbitos I21: {formatInteger(sim_mortality_module.total_i21_deaths)}
              </span>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-[#c4c7ce]">
                  <th className="py-2 pr-3">Faixa Etária</th>
                  <th className="py-2 px-3 text-right">Óbitos I21</th>
                  <th className="py-2 px-3 text-right">% dos Óbitos</th>
                  <th className="py-2 px-3 text-right">Óbito Extra-Hospitalar</th>
                  <th className="py-2 px-3 text-right">APVP Total</th>
                  <th className="py-2 pl-3 text-right">% do APVP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2c2c2c] font-mono tabular-nums">
                {sim_mortality_module.by_age.map((row) => (
                  <tr key={row.faixa} className="hover:bg-white/[0.04]">
                    <td className="py-2 pr-3 font-sans font-semibold text-white">
                      {row.faixa}
                    </td>
                    <td className="py-2 px-3 text-right text-[#d1d3d4]">
                      {formatInteger(row.deaths)}
                    </td>
                    <td className="py-2 px-3 text-right text-[#d1d3d4]">
                      {formatPercent(row.pct_deaths)}
                    </td>
                    <td className="py-2 px-3 text-right text-[#fb7185]">
                      {formatPercent(row.out_of_hospital_pct)}
                    </td>
                    <td className="py-2 px-3 text-right text-[#d1d3d4]">
                      {formatInteger(row.apvp_total)}
                    </td>
                    <td className="py-2 pl-3 text-right font-semibold text-[#7084ff]">
                      {formatPercent(row.apvp_share_pct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EditorialCard>
      )}
    </div>
  );
}
