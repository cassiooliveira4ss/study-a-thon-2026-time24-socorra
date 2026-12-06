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
  Ambulance,
  ArrowRightLeft,
  Building2,
  CircleDollarSign,
  Info,
  ShieldAlert,
} from 'lucide-react';
import type { DashboardData, MentorDeterminantRow } from '../../types/dashboard';
import {
  SUPPRESSED_LABEL,
  cn,
  formatBrl,
  formatBrlMillions,
  formatDecimal,
  formatInteger,
  formatPercent,
  formatPValue,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { KpiHeroCard } from '../ui/KpiHeroCard';
import { StoryBanner } from '../ui/StoryBanner';

interface UrgencyCostsTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type DeterminantModelKey = 'pci' | 'clopi' | 'h2h';
type CostChartMode = 'stacked_12m' | 'outcomes';

const SHORT_TRAJ_LABELS: Record<string, string> = {
  'ICP + Clopidogrel (Combinada)': 'ICP + Clopidogrel',
  'Só Angioplastia (Sem Clopidogrel)': 'Só Angioplastia',
  'Só Clopidogrel (Clínico s/ ICP)': 'Só Clopidogrel',
  'Sem ICP e Sem Clopidogrel': 'Sem ICP / s/ Clopi',
};

function logPos(val: number, minLog = 0.025, maxLog = 6.0): number {
  const clamped = Math.max(minLog, Math.min(maxLog, val));
  const lo = Math.log(minLog);
  const hi = Math.log(maxLog);
  return ((Math.log(clamped) - lo) / (hi - lo)) * 100;
}

export function UrgencyCostsTab({
  data,
  presentationMode,
  onToggleMode,
}: UrgencyCostsTabProps) {
  const mod = data.mentor_prehospital_module;
  const [detModel, setDetModel] = useState<DeterminantModelKey>('pci');
  const [costMode, setCostMode] = useState<CostChartMode>('stacked_12m');
  const [selectedRegFilter, setSelectedRegFilter] = useState<string>('Todas');

  const detRows: MentorDeterminantRow[] = useMemo(() => {
    if (!mod) return [];
    if (detModel === 'pci') return mod.determinants_angioplastia;
    if (detModel === 'clopi') return mod.determinants_clopidogrel;
    return mod.determinants_h2h_icp_vs_clopi;
  }, [mod, detModel]);

  const costChartData = useMemo(() => {
    if (!mod) return [];
    return mod.trajectories_4g.map((r) => ({
      name: SHORT_TRAJ_LABELS[r.trajetoria] ?? r.trajetoria,
      fullName: r.trajetoria,
      agudo: r.custo_ep_media_brl ?? 0,
      reint8_90: r.custo_reint_8_90_media_brl ?? 0,
      reint91_365: r.custo_reint_cv_91_365_media_brl ?? 0,
      total12m: r.custo_total_cv_12m_media_brl ?? 0,
      medianaEp: r.custo_ep_mediana_brl ?? 0,
      cvReadm: r.cv_readm_91_365_pct ?? 0,
      reinfarto: r.reinfarct_91_365_pct ?? 0,
      icInc: r.inc_hf_91_365_pct ?? 0,
      obito: r.death_91_365_pct ?? 0,
    }));
  }, [mod]);

  const regionChartData = useMemo(() => {
    if (!mod) return [];
    return mod.geo_region_trajectories.map((r) => ({
      regiao: r.name,
      icpClopi: r.pct_icp_clopi ?? 0,
      soIcp: r.pct_so_icp ?? 0,
      soClopi: r.pct_so_clopi ?? 0,
      nenhum: r.pct_nenhum ?? 0,
      suppressed: r.suppressed,
      custoIcp: r.custo_ep_icp_brl,
      custoClinico: r.custo_ep_clinico_brl,
      urgPct: r.pct_urg_same_month,
      transfPct: r.pct_transfer_0_7d,
    }));
  }, [mod]);

  const filteredUfs = useMemo(() => {
    if (!mod) return [];
    return mod.geo_uf_trajectories.filter(
      (u) => selectedRegFilter === 'Todas' || u.regiao === selectedRegFilter
    );
  }, [mod, selectedRegFilter]);

  if (!mod) {
    return (
      <EditorialCard
        accent="amber"
        title="Módulo Pré-Hospitalar & Custos (SOCORRA!) indisponível"
        subtitle="Execute src/analysis/05_mentor_prehospital_angio_vs_clopi.py para gerar os dados."
      >
        <p className="text-sm text-slate-600">
          O objeto <code>mentor_prehospital_module</code> não foi encontrado em{' '}
          <code>dashboard_data.json</code>.
        </p>
      </EditorialCard>
    );
  }

  const urg = mod.urgency_summary;
  const trajComb = mod.trajectories_4g[0];
  const trajSoIcp = mod.trajectories_4g[1];
  const trajSoClopi = mod.trajectories_4g[2];
  const trajNone = mod.trajectories_4g[3];

  const postCostDropPct =
    trajSoIcp?.custo_reint_cv_91_365_media_brl &&
    trajComb?.custo_reint_cv_91_365_media_brl
      ? ((1 -
          trajComb.custo_reint_cv_91_365_media_brl /
            trajSoIcp.custo_reint_cv_91_365_media_brl) *
          100)
      : 51.7;

  const oneLinePct = logPos(1.0);

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Ato 3 · Urgência & Custos no SUS"
        headline="O SUS gasta R$ 382 milhões em internações dessa coorte — mas unir angioplastia com Clopidogrel pós-alta corta pela metade o custo de reinternação e fecha o ano mais barato."
        highlights={[
          { label: 'Gasto hospitalar SUS', value: 'R$ 382,1M' },
          { label: 'Reinternações em 0-Pilar', value: '76,3% do custo' },
          { label: 'Queda custo reint. (ICP+Clopi)', value: `-${formatPercent(postCostDropPct, 0)}` },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
        hiddenBlocksNote="Tabelas detalhadas por perfil e UF ocultas no modo apresentação"
      />

      {/* Clinical Clarification Banner (Full mode only to keep presentation clean) */}
      {!presentationMode && (
        <div className="flex flex-col gap-2 rounded-xl border border-blue-200/90 bg-blue-50/70 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-start sm:gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
          <div>
            <p className="font-bold text-[#0B2545]">
              Linha de Cuidado SOCORRA! — Urgência &amp; Emergência, Perfil Angioplastia vs. Clopidogrel e Valor Público no SUS
            </p>
            <p className="mt-0.5 leading-relaxed text-slate-600">{mod.clinical_note}</p>
          </div>
        </div>
      )}

      {/* Hero KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiHeroCard
          accent="cobalt"
          kicker="Porta de Urgência · Pré-Hospitalar"
          value={formatPercent(urg.urg_same_month_pct, 1)}
          badge={`Troponina/ECG: ${formatPercent(urg.tropo_ecg_same_month_pct, 1)}`}
          badgeTone="cobalt"
          subtext="Passaram por UPA / Urgência / Classificação de Risco no mês do IAM"
          footnote="UPA/Urgência eleva chance de ICP: aOR 1,26 (p < 0,001)"
          icon={<Ambulance className="h-4 w-4" />}
        />
        <KpiHeroCard
          accent="navy"
          kicker="Transferências Agudas (0–7d)"
          value={formatPercent(urg.transfer_0_7d_pct, 1)}
          badge={`ICP: ${formatPercent(urg.pci_rate_without_transfer_pct, 1)} → ${formatPercent(urg.pci_rate_with_transfer_pct, 1)}`}
          badgeTone="amber"
          subtext="Taxa de angioplastia dobra entre transferidos para centros com hemodinâmica"
          footnote={`Custo direto de transferências: ${formatBrlMillions(urg.transfer_extra_cost_m, 1)} · aOR ICP 2,06`}
          icon={<ArrowRightLeft className="h-4 w-4" />}
        />
        <KpiHeroCard
          accent="teal"
          kicker="Custo Pós-Alta 91–365d (ICP+Clopi)"
          value={`−${formatDecimal(postCostDropPct, 0)}%`}
          badge={`${formatBrl(trajComb?.custo_reint_cv_91_365_media_brl)} vs ${formatBrl(trajSoIcp?.custo_reint_cv_91_365_media_brl)}`}
          badgeTone="teal"
          subtext={`Reinternação CV pós-ICP cai de ${formatPercent(trajSoIcp?.cv_readm_91_365_pct, 1)} → ${formatPercent(trajComb?.cv_readm_91_365_pct, 1)} com Clopidogrel`}
          footnote={`Mann-Whitney custo pós-alta p ${formatPValue(urg.mw_p_comb_vs_so_icp_post_cost)}`}
          icon={<CircleDollarSign className="h-4 w-4" />}
        />
        <KpiHeroCard
          accent="crimson"
          kicker="Paradoxo de Custo Total em 12m"
          value={formatBrl(trajComb?.custo_total_cv_12m_media_brl)}
          badge={`Só ICP: ${formatBrl(trajSoIcp?.custo_total_cv_12m_media_brl)} · Só Clopi: ${formatBrl(trajSoClopi?.custo_total_cv_12m_media_brl)}`}
          badgeTone="crimson"
          subtext="ICP + Clopidogrel termina MAIS BARATO no hospital em 12 meses que estratégias isoladas"
          footnote={`Duplo abandono (Sem ICP/Clopi): ${formatPercent(trajNone?.death_91_365_pct, 2)} óbito (2,9× maior)`}
          icon={<Activity className="h-4 w-4" />}
        />
      </div>

      {/* Main Split: 12-Month SUS Costs + Pre-Hospital Determinants Forest */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT: 12-Month Hospital Cost Composition & Outcomes */}
        <EditorialCard
          accent="navy"
          className="xl:col-span-6"
          kicker="Economia da Saúde & Valor Público SUS · Coorte Landmark 12 Meses"
          title="Diferença de Custo Hospitalar (0–365d) e Desfechos por Trajetória"
          subtitle="Na internação inicial, Só Clopidogrel tem mediana 2,5× menor — mas em 12 meses iguala o custo total da ICP, enquanto ICP + Clopidogrel corta pela metade o gasto de reinternação."
          action={
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setCostMode('stacked_12m')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold transition-all',
                  costMode === 'stacked_12m'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Custo 12m (R$)
              </button>
              <button
                type="button"
                onClick={() => setCostMode('outcomes')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold transition-all',
                  costMode === 'outcomes'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Desfechos (%)
              </button>
            </div>
          }
        >
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              {costMode === 'stacked_12m' ? (
                <BarChart
                  data={costChartData}
                  margin={{ top: 12, right: 16, left: 6, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: string) => [
                      typeof value === 'number' ? formatBrl(value) : '—',
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Bar
                    dataKey="agudo"
                    stackId="cost"
                    name="Episódio Agudo (0–7d)"
                    fill="#0B2545"
                    maxBarSize={54}
                  />
                  <Bar
                    dataKey="reint8_90"
                    stackId="cost"
                    name="Reinternação Precoce (8–90d)"
                    fill="#D97706"
                    maxBarSize={54}
                  />
                  <Bar
                    dataKey="reint91_365"
                    stackId="cost"
                    name="Reinternação CV (91–365d)"
                    fill="#B91C1C"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={costChartData}
                  margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: string) => [
                      typeof value === 'number' ? formatPercent(value, 2) : '—',
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                  <Bar
                    dataKey="cvReadm"
                    name="Reinternação CV (91–365d)"
                    fill="#0B2545"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="reinfarto"
                    name="Reinfarto I21"
                    fill="#D97706"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="icInc"
                    name="IC Incidente I50"
                    fill="#1D4ED8"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="obito"
                    name="Óbito Intra-Hosp."
                    fill="#B91C1C"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Median vs Mean Callout Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {mod.trajectories_4g.map((r) => (
              <div
                key={r.trajetoria}
                className="rounded-lg border border-slate-200/90 bg-slate-50/70 p-2.5"
              >
                <p className="truncate text-[10.5px] font-bold text-[#0B2545]">
                  {SHORT_TRAJ_LABELS[r.trajetoria] ?? r.trajetoria}
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-slate-900">
                  Med. Ep: {formatBrl(r.custo_ep_mediana_brl)}
                </p>
                <p className="font-mono text-[10.5px] text-slate-600">
                  Pós-90d: <span className="font-semibold text-[#B91C1C]">{formatBrl(r.custo_reint_cv_91_365_media_brl)}</span>
                </p>
                <p className="font-mono text-[10.5px] text-slate-500">
                  Total 12m: {formatBrl(r.custo_total_cv_12m_media_brl)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Testes não-paramétricos (Kruskal-Wallis): custo agudo p {formatPValue(urg.kw_p_ep_cost)} ·
            custo pós-alta CV 91–365d p {formatPValue(urg.kw_p_post_cv_cost)} · custo total 12m p{' '}
            {formatPValue(urg.kw_p_tot12_cost)}.
          </p>
        </EditorialCard>

        {/* RIGHT: Multivariable Pre-Hospital Determinants Forest */}
        <EditorialCard
          accent="teal"
          className="xl:col-span-6"
          kicker="Regressão Logística Multivariável HC1 · Escala Logarítmica (aOR, IC 95%)"
          title="Quais Fatores Pré-Hospitalares Determinam ICP vs. Clopidogrel?"
          subtitle="Alterne entre os determinantes de Angioplastia, Clopidogrel CEAF e a comparação direta cabeça-a-cabeça (Só Angioplastia vs. Só Clopidogrel Clínico)."
        >
          {/* Model Switcher */}
          <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setDetModel('pci')}
              className={cn(
                'rounded-md px-2 py-1.5 font-semibold transition-all',
                detModel === 'pci'
                  ? 'bg-[#0B2545] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Angioplastia (ICP)
            </button>
            <button
              type="button"
              onClick={() => setDetModel('clopi')}
              className={cn(
                'rounded-md px-2 py-1.5 font-semibold transition-all',
                detModel === 'clopi'
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Clopidogrel CEAF
            </button>
            <button
              type="button"
              onClick={() => setDetModel('h2h')}
              className={cn(
                'rounded-md px-2 py-1.5 font-semibold transition-all',
                detModel === 'h2h'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Só ICP vs Só Clopi
            </button>
          </div>

          {/* Interactive Forest Rows */}
          <div className="max-h-[385px] space-y-1.5 overflow-y-auto pr-1">
            {detRows.map((row) => {
              const leftPct = logPos(row.ci_low);
              const rightPct = logPos(row.ci_high);
              const ptPct = logPos(row.aor);
              const colorClass = !row.significant
                ? 'bg-slate-400'
                : row.aor > 1
                  ? 'bg-[#0F766E]'
                  : 'bg-[#B91C1C]';
              const textTone = !row.significant
                ? 'text-slate-500'
                : row.aor > 1
                  ? 'text-[#0F766E]'
                  : 'text-[#B91C1C]';

              return (
                <div
                  key={`${row.model_id}-${row.predictor}`}
                  className="grid grid-cols-12 items-center gap-2 rounded-md border border-slate-100 bg-white px-2.5 py-1.5 text-[11px] hover:bg-slate-50"
                >
                  <div className="col-span-5 truncate font-medium text-slate-800" title={row.predictor_label}>
                    {row.predictor_label}
                  </div>
                  <div className="relative col-span-4 h-4">
                    {/* Reference line at aOR = 1.0 */}
                    <div
                      className="absolute bottom-0 top-0 w-px bg-slate-400/80"
                      style={{ left: `${oneLinePct}%` }}
                    />
                    {/* CI Whisker */}
                    <div
                      className={cn('absolute top-1/2 h-[2px] -translate-y-1/2 opacity-80', colorClass)}
                      style={{
                        left: `${Math.min(leftPct, rightPct)}%`,
                        width: `${Math.max(1.2, Math.abs(rightPct - leftPct))}%`,
                      }}
                    />
                    {/* Point estimate */}
                    <div
                      className={cn(
                        'absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white',
                        colorClass
                      )}
                      style={{ left: `${ptPct}%` }}
                    />
                  </div>
                  <div className={cn('col-span-3 text-right font-mono text-[10.5px] font-bold tabular-nums', textTone)}>
                    {formatDecimal(row.aor, 2)}{' '}
                    <span className="font-normal text-slate-400">({formatPValue(row.p_value)})</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[10.5px] text-slate-500">
            <span>
              <span className="inline-block h-2 w-2 rounded-full bg-[#0F766E]" /> Aumenta chance (aOR &gt; 1) ·{' '}
              <span className="inline-block h-2 w-2 rounded-full bg-[#B91C1C]" /> Reduz chance (aOR &lt; 1) ·{' '}
              <span className="inline-block h-2 w-2 rounded-full bg-slate-400" /> NS (p ≥ 0,05)
            </span>
            <span className="font-mono">
              Ref. regional: Sudeste · N = {formatInteger(detRows[0]?.n)}
            </span>
          </div>
        </EditorialCard>
      </div>

      {/* Epidemiological & Comorbidity Profile Comparison Table + Regional/UF details (Full mode only) */}
      {!presentationMode && (
      <>
      <EditorialCard
        accent="cobalt"
        kicker="Perfil Epidemiológico Completo · Comorbidades Pré-IAM (Zero Look-Ahead) & Urgência"
        title="Perfil Clínico-Epidemiológico: Angioplastia vs. Clopidogrel vs. Combinada vs. Sem Acesso"
        subtitle="Comparação direta das variáveis demográficas, antropométricas, comorbidades registradas pré-IAM e porta de entrada pré-hospitalar (N = 33.774 sobreviventes 90d)."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="px-3 py-2.5">Trajetória Real (0–90d)</th>
                <th className="px-2.5 py-2.5 text-right">N (% Coorte)</th>
                <th className="px-2.5 py-2.5 text-right">Idade Med.</th>
                <th className="px-2.5 py-2.5 text-right">&lt;55a</th>
                <th className="px-2.5 py-2.5 text-right">Fem.</th>
                <th className="px-2.5 py-2.5 text-right">Pretos/Pardos</th>
                <th className="px-2.5 py-2.5 text-right">Obes. IMC≥30</th>
                <th className="px-2.5 py-2.5 text-right">≥1 Comorb.</th>
                <th className="px-2.5 py-2.5 text-right">DM / IC / DRC</th>
                <th className="px-2.5 py-2.5 text-right">UPA/Urg Mês</th>
                <th className="px-2.5 py-2.5 text-right">Transf. 0–7d</th>
                <th className="px-2.5 py-2.5 text-right">UTI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mod.trajectories_4g.map((r, idx) => (
                <tr
                  key={r.trajetoria}
                  className={cn(
                    'transition-colors hover:bg-slate-50',
                    idx === 0 && 'bg-teal-50/35'
                  )}
                >
                  <td className="px-3 py-2.5 font-bold text-[#0B2545]">{r.trajetoria}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">
                    {formatInteger(r.n_90d)}{' '}
                    <span className="text-slate-500">({formatPercent(r.pct_coorte_90d, 1)})</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{r.idade_iqr}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{formatPercent(r.pct_lt55, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{formatPercent(r.pct_feminino, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{formatPercent(r.pct_preta_parda, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{formatPercent(r.pct_obesidade_30, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-slate-900">
                    {formatPercent(r.pct_comorb_any, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[11px] text-slate-600">
                    {formatPercent(r.pct_pre_dm, 1)} / {formatPercent(r.pct_pre_ic, 1)} /{' '}
                    {formatPercent(r.pct_pre_drc, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-[#1D4ED8]">
                    {formatPercent(r.pct_urg_same_month, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-[#B45309]">
                    {formatPercent(r.pct_transfer_0_7d, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono">{formatPercent(r.pct_uti, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Regional (5) & State (27 UFs) Breakdown */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <EditorialCard
          accent="crimson"
          className="xl:col-span-5"
          kicker="5 Macrorregiões · Distribuição das 4 Trajetórias (%)"
          title="Onde a Hemodinâmica Chega, mas o Clopidogrel CEAF Falha"
          subtitle="Norte, Nordeste e Centro-Oeste operam quase integralmente sem Clopidogrel CEAF, concentrando pacientes em Só Angioplastia ou Duplo Abandono."
        >
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regionChartData}
                layout="vertical"
                margin={{ top: 6, right: 16, left: 14, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="regiao"
                  width={92}
                  tick={{ fill: '#0F172A', fontSize: 11.5, fontWeight: 600 }}
                />
                <Tooltip
                  formatter={(val: unknown, name: string) => [
                    typeof val === 'number' ? formatPercent(val, 1) : SUPPRESSED_LABEL,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="icpClopi" stackId="r" name="ICP + Clopi" fill="#0F766E" />
                <Bar dataKey="soIcp" stackId="r" name="Só ICP" fill="#1D4ED8" />
                <Bar dataKey="soClopi" stackId="r" name="Só Clopi" fill="#D97706" />
                <Bar dataKey="nenhum" stackId="r" name="Sem ICP/Clopi" fill="#B91C1C" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            Região Norte possui células de Clopidogrel com n &lt; 10 suprimidas na fonte (plotadas como 0% residual na barra empilhada).
          </p>
        </EditorialCard>

        <EditorialCard
          accent="navy"
          className="xl:col-span-7"
          kicker="Detalhamento Estadual (27 UFs) · Custos & Trajetórias"
          title="Painel por Estado: Trajetórias ICP × Clopidogrel e Custo Mediano Agudo"
          subtitle="Filtre por macrorregião para auditar cada UF. Qualquer célula com 1 ≤ n < 10 é suprimida na fonte."
          action={
            <select
              aria-label="Filtrar UFs por região"
              value={selectedRegFilter}
              onChange={(e) => setSelectedRegFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800"
            >
              <option value="Todas">Todas as 5 Regiões (27 UFs)</option>
              <option value="Sudeste">Sudeste</option>
              <option value="Sul">Sul</option>
              <option value="Nordeste">Nordeste</option>
              <option value="Centro-Oeste">Centro-Oeste</option>
              <option value="Norte">Norte</option>
            </select>
          }
        >
          <div className="max-h-[310px] overflow-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[11.5px]">
              <thead className="sticky top-0 bg-slate-50">
                <tr className="border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-2.5 py-2">UF / Região</th>
                  <th className="px-2 py-2 text-right">N (90d)</th>
                  <th className="px-2 py-2 text-right">ICP+Clopi</th>
                  <th className="px-2 py-2 text-right">Só ICP</th>
                  <th className="px-2 py-2 text-right">Só Clopi</th>
                  <th className="px-2 py-2 text-right">Nenhum</th>
                  <th className="px-2 py-2 text-right">Med. ICP</th>
                  <th className="px-2 py-2 text-right">Med. Clínico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUfs.map((u) => (
                  <tr key={u.code} className="hover:bg-slate-50">
                    <td className="px-2.5 py-1.5 font-semibold text-[#0B2545]">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-slate-400" />
                        {u.code} · {u.name}
                      </span>
                      <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                        ({u.regiao})
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono">
                      {u.n_90d === null ? SUPPRESSED_LABEL : formatInteger(u.n_90d)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-semibold text-[#0F766E]">
                      {u.pct_icp_clopi === null ? '<10 (sup.)' : formatPercent(u.pct_icp_clopi, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#1D4ED8]">
                      {u.pct_so_icp === null ? '<10 (sup.)' : formatPercent(u.pct_so_icp, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#B45309]">
                      {u.pct_so_clopi === null ? '<10 (sup.)' : formatPercent(u.pct_so_clopi, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#B91C1C]">
                      {u.pct_nenhum === null ? '<10 (sup.)' : formatPercent(u.pct_nenhum, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-slate-700">
                      {u.custo_ep_icp_brl === null ? '<10 (sup.)' : formatBrl(u.custo_ep_icp_brl)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-slate-600">
                      {u.custo_ep_clinico_brl === null ? '<10 (sup.)' : formatBrl(u.custo_ep_clinico_brl)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EditorialCard>
      </div>
      </>
      )}
    </div>
  );
}
