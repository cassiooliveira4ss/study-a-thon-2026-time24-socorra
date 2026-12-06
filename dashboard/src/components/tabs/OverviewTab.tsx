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
      series: [
        { key: 'obesity_pct', name: 'Obesidade (IMC ≥30)', color: '#B45309' },
        { key: 'severe_obesity_pct', name: 'Obesidade Grave (IMC ≥35)', color: '#B91C1C' },
      ],
    },
    stent: {
      label: 'Taxa de Stent / DES',
      subtitle:
        'Intervenção coronariana percutânea no episódio agudo: stent total, stent farmacológico (DES) e angioplastia primária.',
      callout:
        'Acesso a stent e stent farmacológico (DES) no episódio agudo por faixa etária — permitindo contrastar a oferta intervencionista frente à lacuna de prevenção secundária pós-alta.',
      series: [
        { key: 'stent_pct', name: 'Stent no IAM (%)', color: '#0B2545' },
        { key: 'des_pct', name: 'Stent Farmacológico / DES (%)', color: '#1D4ED8' },
        { key: 'angio_prim_pct', name: 'Angioplastia Primária (%)', color: '#0F766E' },
      ],
    },
    history: {
      label: 'Sem Histórico Prévio',
      subtitle:
        'Proporção de pacientes cujo IAM foi o primeiro evento registrado no SUS (sem histórico prévio no vínculo) e o abismo de 0-pilar pós-stent.',
      callout:
        'Pacientes jovens chegam ao IAM frequentemente sem contato longitudinal prévio registrado no SUS — e, mesmo após receberem stent, enfrentam mais de 53% de abandono terapêutico (0 pilar CEAF em 90d).',
      series: [
        { key: 'no_prior_record_pct', name: 'Sem Histórico Prévio no SUS (%)', color: '#1D4ED8' },
        { key: 'zero_pillar_post_stent_pct', name: '0 Pilar Pós-Stent 90d (%)', color: '#B91C1C' },
      ],
    },
    outcomes: {
      label: 'Reinfarto & Desfechos 91–365d',
      subtitle:
        'Eventos clínicos em sobreviventes ao landmark de 90 dias: reinternação CV, reinfarto, insuficiência cardíaca (IC) e óbito hospitalar.',
      callout:
        'Atenção clínica: adultos jovens (18–44 anos) apresentam taxa de reinfarto em 91–365 dias (~5,0%) virtualmente idêntica à de idosos 65+ (~5,4%), desmentindo a percepção de baixo risco recorrente no IAM prematuro.',
      series: [
        { key: 'cv_readm_91_365_pct', name: 'Reinternação CV (%)', color: '#0B2545' },
        { key: 'reinfarct_91_365_pct', name: 'Reinfarto (%)', color: '#B91C1C' },
        { key: 'hf_91_365_pct', name: 'Insuficiência Cardíaca (%)', color: '#B45309' },
        { key: 'death_91_365_pct', name: 'Óbito Hospitalar (%)', color: '#64748B' },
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
        actLabel="Ato 1 & 2 · O que esta tela prova"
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiHeroCard
          accent="navy"
          kicker="Coorte Nacional · IAM no SUS"
          value={formatInteger(kpi.n_total_iam)}
          unit="pacientes"
          badge={`${formatPercent(kpi.pct_premature_lt55)} prematuros (<55 anos)`}
          badgeTone="amber"
          subtext={`${formatInteger(kpi.n_premature_lt55)} casos <55 anos · ${formatInteger(kpi.n_young_18_44)} jovens de 18–44 anos (${formatPercent(kpi.pct_young_18_44)}).`}
          footnote="Internação índice CID I21 · Censura administrativa ago/2025"
          icon={<HeartPulse className="h-4 w-4" />}
        />

        <KpiHeroCard
          accent="cobalt"
          kicker="Custo Índice & Reinternações SUS"
          value={formatBrlMillions(kpi.index_cost_brl_m)}
          badge={`${formatPercent(kpi.landmark_zero_pillar_cost_share_pct)} do custo de reinternação em 0-Pilar`}
          badgeTone="crimson"
          subtext={`Reinternações pós-landmark (91–365d) somam ${formatBrlMillions(kpi.landmark_readm_cost_total_m)} em gasto hospitalar direto no SUS.`}
          footnote="Valores pagos pelo SIH-SUS (deduplicados por atendimento_id)"
          icon={<Wallet className="h-4 w-4" />}
        />

        <KpiHeroCard
          accent="crimson"
          kicker="Abismo Pós-Stent (0 Pilar CEAF · 90d)"
          value={formatPercent(kpi.post_stent_zero_pillar_pct)}
          badge={`Apenas ${formatPercent(kpi.post_stent_three_pillar_pct)} com 3 pilares`}
          badgeTone="crimson"
          subtext={`Em ${formatInteger(kpi.n_post_stent_90d)} sobreviventes pós-stent ao landmark 90d sem atorvastatina, clopidogrel ou consulta cardiológica.`}
          footnote="Lacuna pós-alta em indicação Classe IA (SBC / ESC)"
          icon={<AlertTriangle className="h-4 w-4" />}
        />

        <KpiHeroCard
          accent="teal"
          kicker="Proteção Ajustada · Dupla Terapia CEAF"
          value={`aOR ${formatRatio(kpi.prequal_dual_aor)}`}
          badge={`NNT ${formatDecimal(kpi.prequal_dual_nnt, 1)} · E-value ${formatDecimal(kpi.prequal_dual_evalue, 2)}`}
          badgeTone="teal"
          subtext={`IC 95%: ${formatCI(kpi.prequal_dual_aor_ci?.[0], kpi.prequal_dual_aor_ci?.[1])} (coorte crônica pré-2022, n=${formatInteger(kpi.n_prequal_post_stent)}) · IPTW ATO aHR ${formatRatio(kpi.iptw_post_stent_ahr)} (IC 95% ${formatCI(kpi.iptw_post_stent_ahr_ci?.[0], kpi.iptw_post_stent_ahr_ci?.[1])}).`}
          footnote="Confirmado por IPTW Overlap (max |SMD| = 0,007) e Controle Negativo"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      {/* Main Age-Profile Interactive Chart */}
      <EditorialCard
        accent="navy"
        kicker="Perfil Epidemiológico & Desfechos por Faixa Etária"
        title="O Paradoxo do IAM Prematuro no Brasil (18–44 vs 45–54 vs 55–64 vs 65+)"
        subtitle={activeMetric.subtitle}
        action={
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(['Geral', 'Feminino', 'Masculino'] as SexFilter[]).map((sex) => {
              const active = sexFilter === sex;
              return (
                <button
                  key={sex}
                  type="button"
                  onClick={() => setSexFilter(sex)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-semibold transition-all',
                    active
                      ? 'bg-[#0B2545] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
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
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all',
                  active
                    ? 'border-[#0B2545] bg-[#0B2545] text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                {metricMeta[mode].label}
              </button>
            );
          })}
        </div>

        {/* Dynamic Evidence Callout */}
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-4 py-2.5 text-xs leading-relaxed text-slate-700">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#0B2545]" />
          <p>{activeMetric.callout}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-[310px] lg:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={filteredAgeRows}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="faixa"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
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
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '10px',
                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  iconType="square"
                />
                {activeMetric.series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.name}
                    fill={s.color}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Crisp Companion Clinical Table */}
          <div className="overflow-x-auto lg:col-span-5">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
              Detalhamento clínico · Sexo: {sexFilter}
            </p>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-2">Faixa</th>
                  <th className="py-2 px-2 text-right">N</th>
                  <th className="py-2 px-2 text-right">IMC Med.</th>
                  <th className="py-2 px-2 text-right">UTI</th>
                  <th className="py-2 pl-2 text-right">Custo Med.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredAgeRows.map((row) => (
                  <tr
                    key={`${row.faixa}-${row.sexo}`}
                    className={cn(
                      'transition-colors hover:bg-slate-50',
                      row.faixa.includes('18') && 'bg-amber-50/40'
                    )}
                  >
                    <td className="py-2.5 pr-2 font-sans font-semibold text-slate-900">
                      {row.faixa}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">
                      {formatInteger(row.n)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">
                      {row.bmi_median !== null ? (
                        <span>
                          {formatDecimal(row.bmi_median, 1)}
                          {row.bmi_cov_pct !== null && (
                            <span className="ml-1 text-[10px] text-slate-400">
                              ({formatPercent(row.bmi_cov_pct, 0)})
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">{SUPPRESSED_LABEL}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">
                      {formatPercent(row.uti_pct, 1)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-slate-800">
                      {formatBrl(row.cost_median_brl, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2.5 text-[11px] leading-snug text-slate-500">
              Entre parênteses em IMC Med.: cobertura antropométrica APAC validada.
              Células com contagem &lt;{data.metadata.suppression_threshold || 10} (ex.: óbito
              91–365d em Mulheres 18–44) exibidas como{' '}
              <span className="font-mono">{SUPPRESSED_LABEL}</span>.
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
            <span className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#B91C1C]">
              Gap Stent Mulher 18–44: −{formatPP(Math.abs(kpi.young_female_stent_gap_pp), 1)}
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
                  'rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-all',
                  sexEquityMetric === m
                    ? 'border-[#0B2545] bg-[#0B2545] text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="faixa"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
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
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Feminino"
                  name="Feminino"
                  fill="#B91C1C"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="Masculino"
                  name="Masculino"
                  fill="#0B2545"
                  radius={[4, 4, 0, 0]}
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
            <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#B45309]">
              Gap Stent Pretos/Pardos: −{formatPP(Math.abs(kpi.black_brown_stent_gap_pp), 1)}
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-2">Raça/Cor</th>
                  <th className="py-2 px-2 text-right">N</th>
                  <th className="py-2 px-2 text-right">&lt;55a</th>
                  <th className="py-2 px-2 text-right">Stent</th>
                  <th className="py-2 px-2 text-right">0-Pilar 90d</th>
                  <th className="py-2 px-2 text-right">Dupla CEAF</th>
                  <th className="py-2 pl-2 text-right">Reint. CV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {race_equity.map((row) => {
                  const isRowSuppressed = row.suppressed && row.n === null;
                  const highlight =
                    /pret|pard|neg/i.test(row.raca_cor) && !isRowSuppressed;
                  return (
                    <tr
                      key={row.raca_cor}
                      className={cn(
                        'transition-colors hover:bg-slate-50',
                        highlight && 'bg-amber-50/40',
                        isRowSuppressed && 'bg-slate-50/70 text-slate-400'
                      )}
                    >
                      <td className="py-2.5 pr-2 font-sans font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          <span>{row.raca_cor}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {formatInteger(row.n)}
                      </td>
                      <td className="py-2.5 px-2 text-right text-slate-700">
                        {formatPercent(row.pct_lt55, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#0B2545]">
                        {formatPercent(row.stent_pct, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#B91C1C]">
                        {formatPercent(row.zero_pillar_post_stent_pct, 1)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-[#0F766E]">
                        {formatPercent(row.dual_ceaf_post_stent_pct, 1)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-slate-800">
                        {formatPercent(row.cv_readm_91_365_pct, 1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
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
              <span className="rounded-md bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-800">
                Total Óbitos I21: {formatInteger(sim_mortality_module.total_i21_deaths)}
              </span>
            )
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Faixa Etária</th>
                  <th className="py-2 px-3 text-right">Óbitos I21</th>
                  <th className="py-2 px-3 text-right">% dos Óbitos</th>
                  <th className="py-2 px-3 text-right">Óbito Extra-Hospitalar</th>
                  <th className="py-2 px-3 text-right">APVP Total</th>
                  <th className="py-2 pl-3 text-right">% do APVP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {sim_mortality_module.by_age.map((row) => (
                  <tr key={row.faixa} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-sans font-semibold text-slate-900">
                      {row.faixa}
                    </td>
                    <td className="py-2 px-3 text-right">{formatInteger(row.deaths)}</td>
                    <td className="py-2 px-3 text-right">{formatPercent(row.pct_deaths)}</td>
                    <td className="py-2 px-3 text-right text-[#B91C1C]">
                      {formatPercent(row.out_of_hospital_pct)}
                    </td>
                    <td className="py-2 px-3 text-right">{formatInteger(row.apvp_total)}</td>
                    <td className="py-2 pl-3 text-right font-semibold text-[#0B2545]">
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
