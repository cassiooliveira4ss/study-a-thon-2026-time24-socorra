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
import { TermTooltip } from '../ui/TermTooltip';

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
        <p className="text-sm text-[#c4c7ce]">
          O objeto <code className="text-[#3dd6f5]">mentor_prehospital_module</code> não foi encontrado em{' '}
          <code className="text-[#3dd6f5]">dashboard_data.json</code>.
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
        actLabel="Ato 4 · Urgência, Trajetórias & Custos SUS"
        headline="O SUS gasta R$ 382 milhões em internações dessa coorte — e unir angioplastia com Clopidogrel pós-alta associa-se a custo de reinternação 52% menor e menor gasto anual em 12 meses."
        highlights={[
          { label: 'Gasto hospitalar SUS', value: 'R$ 382,1M' },
          { label: 'Reinternações em 0-Pilar', value: '76,3% do custo' },
          { label: 'Menor custo reint. (ICP+Clopi)', value: `-${formatPercent(postCostDropPct, 0)}` },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
        hiddenBlocksNote="Tabelas detalhadas por perfil e UF ocultas no modo apresentação"
      />

      {/* Clinical Clarification Banner (Full mode only to keep presentation clean) */}
      {!presentationMode && (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#7084ff]/30 bg-[#405bff]/10 px-4 py-3 text-xs text-[#e2e4e9] sm:flex-row sm:items-start sm:gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7084ff]" />
          <div>
            <p className="font-semibold text-white">
              Linha de Cuidado SOCORRA! — Urgência &amp; Emergência, Perfil Angioplastia vs. Clopidogrel e Valor Público no SUS
            </p>
            <p className="mt-0.5 leading-relaxed text-[#c4c7ce]">{mod.clinical_note}</p>
          </div>
        </div>
      )}

      {/* Hero KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="stagger-1 h-full">
          <KpiHeroCard
            accent="cobalt"
            kicker="01 · Entrada pela Urgência"
            value={formatPercent(urg.urg_same_month_pct, 1)}
            badge={`Troponina/ECG no mês: ${formatPercent(urg.tropo_ecg_same_month_pct, 1)}`}
            badgeTone="cobalt"
            subtext="Passaram por UPA ou atendimento de urgência no mês do infarto — porta associada a maior chance de receber angioplastia."
            footnote={
              presentationMode
                ? 'Atendimento pré-hospitalar registrado no SIA-SUS'
                : 'UPA/Urgência associada a maior chance de ICP: aOR 1,26 (p < 0,001)'
            }
            icon={<Ambulance className="h-4 w-4" />}
          />
        </div>
        <div className="stagger-2 h-full">
          <KpiHeroCard
            accent="navy"
            kicker="02 · Transferências na Fase Aguda"
            value={formatPercent(urg.transfer_0_7d_pct, 1)}
            badge={`Angioplastia: ${formatPercent(urg.pci_rate_without_transfer_pct, 1)} → ${formatPercent(urg.pci_rate_with_transfer_pct, 1)}`}
            badgeTone="amber"
            subtext="Quem foi transferido nos primeiros 7 dias teve o dobro da taxa de angioplastia ao chegar a um hospital com hemodinâmica."
            footnote={
              presentationMode
                ? `Gasto adicional com transferências agudas: ${formatBrlMillions(urg.transfer_extra_cost_m, 1)}`
                : `Custo direto de transferências: ${formatBrlMillions(urg.transfer_extra_cost_m, 1)} · aOR ICP 2,06`
            }
            icon={<ArrowRightLeft className="h-4 w-4" />}
          />
        </div>
        <div className="stagger-3 h-full">
          <KpiHeroCard
            accent="teal"
            kicker="03 · Gasto Pós-Alta (ICP + Clopidogrel)"
            value={`−${formatDecimal(postCostDropPct, 0)}%`}
            badge={`${formatBrl(trajComb?.custo_reint_cv_91_365_media_brl)} vs ${formatBrl(trajSoIcp?.custo_reint_cv_91_365_media_brl)}`}
            badgeTone="teal"
            subtext={`Quem combinou angioplastia com Clopidogrel teve metade do gasto médio em reinternações (e taxa caiu de ${formatPercent(trajSoIcp?.cv_readm_91_365_pct, 1)} para ${formatPercent(trajComb?.cv_readm_91_365_pct, 1)}).`}
            footnote={
              presentationMode
                ? 'Comparação entre 91 e 365 dias pós-alta (diferença estatisticamente significativa)'
                : `Mann-Whitney custo pós-alta p ${formatPValue(urg.mw_p_comb_vs_so_icp_post_cost)}`
            }
            icon={<CircleDollarSign className="h-4 w-4" />}
          />
        </div>
        <div className="stagger-4 h-full">
          <KpiHeroCard
            accent="crimson"
            kicker="04 · Gasto Total em 12 Meses"
            value={formatBrl(trajComb?.custo_total_cv_12m_media_brl)}
            badge={`Só ICP: ${formatBrl(trajSoIcp?.custo_total_cv_12m_media_brl)} · Só Clopi: ${formatBrl(trajSoClopi?.custo_total_cv_12m_media_brl)}`}
            badgeTone="crimson"
            subtext="Apesar do custo inicial maior do procedimento, combinar ICP + Clopidogrel termina o ano mais barato para o SUS por evitar reinternações."
            footnote={`Sem ICP e sem Clopidogrel: ${formatPercent(trajNone?.death_91_365_pct, 2)} óbito hospitalar (2,9× maior)`}
            icon={<Activity className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* Main Split: 12-Month SUS Costs + Pre-Hospital Determinants Forest */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT: 12-Month Hospital Cost Composition & Outcomes */}
        <EditorialCard
          accent="navy"
          className="xl:col-span-6"
          kicker="Economia da Saúde & Valor Público SUS · Coorte Landmark 12 Meses"
          title="Diferença de Custo Hospitalar (0–365d) e Desfechos por Trajetória"
          subtitle="Na internação inicial, Só Clopidogrel tem mediana 2,5× menor — mas em 12 meses iguala o custo total da ICP, enquanto ICP + Clopidogrel associa-se a gasto de reinternação 52% menor."
          action={
            <div className="flex rounded-[30px] border border-white/10 bg-[#0e0e0e] p-1 text-[11px]">
              <button
                type="button"
                onClick={() => setCostMode('stacked_12m')}
                className={cn(
                  'rounded-[30px] px-3 py-1 font-medium transition-all',
                  costMode === 'stacked_12m'
                    ? 'bg-[#405bff] text-white shadow-[0_0_12px_rgba(64,91,255,0.45)]'
                    : 'text-[#c4c7ce] hover:text-white'
                )}
              >
                Custo 12m (R$)
              </button>
              <button
                type="button"
                onClick={() => setCostMode('outcomes')}
                className={cn(
                  'rounded-[30px] px-3 py-1 font-medium transition-all',
                  costMode === 'outcomes'
                    ? 'bg-[#405bff] text-white shadow-[0_0_12px_rgba(64,91,255,0.45)]'
                    : 'text-[#c4c7ce] hover:text-white'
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#e2e4e9', fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: '#414042' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `R$ ${(v / 1000).toFixed(0)}k`}
                    tick={{ fill: '#c4c7ce', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: string) => [
                      typeof value === 'number' ? formatBrl(value) : '—',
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
                  <Legend wrapperStyle={{ fontSize: '12.5px', color: '#e2e4e9' }} />
                  <Bar
                    dataKey="agudo"
                    stackId="cost"
                    name="Episódio Agudo (0–7d)"
                    fill="#405bff"
                    maxBarSize={54}
                  />
                  <Bar
                    dataKey="reint8_90"
                    stackId="cost"
                    name="Reinternação Precoce (8–90d)"
                    fill="#fbbf24"
                    maxBarSize={54}
                  />
                  <Bar
                    dataKey="reint91_365"
                    stackId="cost"
                    name="Reinternação CV (91–365d)"
                    fill="#fb7185"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              ) : (
                <BarChart
                  data={costChartData}
                  margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
                  barGap={4}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#e2e4e9', fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: '#414042' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fill: '#c4c7ce', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: string) => [
                      typeof value === 'number' ? formatPercent(value, 2) : '—',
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
                  <Legend wrapperStyle={{ fontSize: '12.5px', color: '#e2e4e9' }} />
                  <Bar
                    dataKey="cvReadm"
                    name="Reinternação CV (91–365d)"
                    fill="#7084ff"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="reinfarto"
                    name="Reinfarto I21"
                    fill="#fbbf24"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="icInc"
                    name="IC Incidente I50"
                    fill="#3dd6f5"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="obito"
                    name="Óbito Intra-Hosp."
                    fill="#fb7185"
                    radius={[4, 4, 0, 0]}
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
                className="rounded-2xl border border-white/[0.08] bg-[#131316] p-3"
              >
                <p className="truncate text-[11.5px] font-semibold text-[#9aa8ff]">
                  {SHORT_TRAJ_LABELS[r.trajetoria] ?? r.trajetoria}
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-white">
                  Med. Ep: {formatBrl(r.custo_ep_mediana_brl)}
                </p>
                <p className="font-mono text-[11.5px] text-[#c4c7ce]">
                  Pós-90d: <span className="font-semibold text-[#fb7185]">{formatBrl(r.custo_reint_cv_91_365_media_brl)}</span>
                </p>
                <p className="font-mono text-[11.5px] text-[#c4c7ce]">
                  Total 12m: {formatBrl(r.custo_total_cv_12m_media_brl)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-[#c4c7ce]">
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
          action={
            <div className="flex items-center gap-2.5 text-xs text-[#c4c7ce]">
              <TermTooltip term="aOR" />
              <TermTooltip term="CEAF" align="right" />
            </div>
          }
        >
          {/* Model Switcher */}
          <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-[30px] border border-white/10 bg-[#0e0e0e] p-1 text-[11px]">
            <button
              type="button"
              onClick={() => setDetModel('pci')}
              className={cn(
                'rounded-[30px] px-2 py-1.5 font-medium transition-all',
                detModel === 'pci'
                  ? 'bg-[#405bff] text-white shadow-[0_0_12px_rgba(64,91,255,0.45)]'
                  : 'text-[#c4c7ce] hover:text-white'
              )}
            >
              Angioplastia (ICP)
            </button>
            <button
              type="button"
              onClick={() => setDetModel('clopi')}
              className={cn(
                'rounded-[30px] px-2 py-1.5 font-medium transition-all',
                detModel === 'clopi'
                  ? 'bg-[#3dd6f5] font-semibold text-[#0e0e0e] shadow-[0_0_12px_rgba(61,214,245,0.45)]'
                  : 'text-[#c4c7ce] hover:text-white'
              )}
            >
              Clopidogrel CEAF
            </button>
            <button
              type="button"
              onClick={() => setDetModel('h2h')}
              className={cn(
                'rounded-[30px] px-2 py-1.5 font-medium transition-all',
                detModel === 'h2h'
                  ? 'bg-[#7084ff] text-white shadow-[0_0_12px_rgba(112,132,255,0.45)]'
                  : 'text-[#c4c7ce] hover:text-white'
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
                ? 'bg-[#6d6e71]'
                : row.aor > 1
                  ? 'bg-[#3dd6f5]'
                  : 'bg-[#fb7185]';
              const textTone = !row.significant
                ? 'text-[#c4c7ce]'
                : row.aor > 1
                  ? 'text-[#3dd6f5]'
                  : 'text-[#fb7185]';

              return (
                <div
                  key={`${row.model_id}-${row.predictor}`}
                  className="grid grid-cols-12 items-center gap-2 rounded-xl border border-white/[0.06] bg-[#131316] px-2.5 py-1.5 text-[11px] transition-colors hover:border-[#7084ff]/30 hover:bg-white/[0.04]"
                >
                  <div className="col-span-5 truncate font-medium text-[#d1d3d4]" title={row.predictor_label}>
                    {row.predictor_label}
                  </div>
                  <div className="relative col-span-4 h-4">
                    {/* Reference line at aOR = 1.0 */}
                    <div
                      className="absolute bottom-0 top-0 w-px bg-[#58595b]"
                      style={{ left: `${oneLinePct}%` }}
                    />
                    {/* CI Whisker */}
                    <div
                      className={cn('absolute top-1/2 h-[2px] -translate-y-1/2 opacity-85', colorClass)}
                      style={{
                        left: `${Math.min(leftPct, rightPct)}%`,
                        width: `${Math.max(1.2, Math.abs(rightPct - leftPct))}%`,
                      }}
                    />
                    {/* Point estimate */}
                    <div
                      className={cn(
                        'absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#131316]',
                        colorClass
                      )}
                      style={{ left: `${ptPct}%` }}
                    />
                  </div>
                  <div className={cn('col-span-3 text-right font-mono text-[11.5px] font-bold tabular-nums', textTone)}>
                    {formatDecimal(row.aor, 2)}{' '}
                    <span className="font-normal text-[#c4c7ce]">({formatPValue(row.p_value)})</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[11.5px] text-[#c4c7ce]">
            <span>
              <span className="inline-block h-2 w-2 rounded-full bg-[#3dd6f5]" /> Aumenta chance (aOR &gt; 1) ·{' '}
              <span className="inline-block h-2 w-2 rounded-full bg-[#fb7185]" /> Reduz chance (aOR &lt; 1) ·{' '}
              <span className="inline-block h-2 w-2 rounded-full bg-[#6d6e71]" /> NS (p ≥ 0,05)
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
              <tr className="border-b border-white/10 bg-[#0e0e0e]/60 font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]">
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
            <tbody className="divide-y divide-[#2c2c2c]">
              {mod.trajectories_4g.map((r, idx) => (
                <tr
                  key={r.trajetoria}
                  className={cn(
                    'transition-colors hover:bg-white/[0.04]',
                    idx === 0 && 'bg-[#3dd6f5]/10'
                  )}
                >
                  <td className="px-3 py-2.5 font-semibold text-white">{r.trajetoria}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#d1d3d4]">
                    {formatInteger(r.n_90d)}{' '}
                    <span className="text-[#c4c7ce]">({formatPercent(r.pct_coorte_90d, 1)})</span>
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{r.idade_iqr}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{formatPercent(r.pct_lt55, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{formatPercent(r.pct_feminino, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{formatPercent(r.pct_preta_parda, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{formatPercent(r.pct_obesidade_30, 1)}</td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-white">
                    {formatPercent(r.pct_comorb_any, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[11px] text-[#c4c7ce]">
                    {formatPercent(r.pct_pre_dm, 1)} / {formatPercent(r.pct_pre_ic, 1)} /{' '}
                    {formatPercent(r.pct_pre_drc, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-[#8ea0ff]">
                    {formatPercent(r.pct_urg_same_month, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono font-semibold text-[#fbbf24]">
                    {formatPercent(r.pct_transfer_0_7d, 1)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right font-mono text-[#d1d3d4]">{formatPercent(r.pct_uti, 1)}</td>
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
                <CartesianGrid strokeDasharray="3 3" stroke="#2c2c2c" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#c4c7ce', fontSize: 12 }}
                  axisLine={{ stroke: '#414042' }}
                />
                <YAxis
                  type="category"
                  dataKey="regiao"
                  width={92}
                  tick={{ fill: '#ffffff', fontSize: 11.5, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: unknown, name: string) => [
                    typeof val === 'number' ? formatPercent(val, 1) : SUPPRESSED_LABEL,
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
                <Legend wrapperStyle={{ fontSize: '12.5px', color: '#e2e4e9' }} />
                <Bar dataKey="icpClopi" stackId="r" name="ICP + Clopi" fill="#3dd6f5" />
                <Bar dataKey="soIcp" stackId="r" name="Só ICP" fill="#7084ff" />
                <Bar dataKey="soClopi" stackId="r" name="Só Clopi" fill="#fbbf24" />
                <Bar dataKey="nenhum" stackId="r" name="Sem ICP/Clopi" fill="#fb7185" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#c4c7ce]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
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
              className="rounded-xl border border-white/15 bg-[#141418] px-3 py-1.5 text-xs font-medium text-white focus:border-[#7084ff] focus:outline-none"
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
            <table className="w-full min-w-[640px] border-collapse text-left text-[12.5px]">
              <thead className="sticky top-0 bg-[#141418]">
                <tr className="border-b border-white/10 font-mono text-[11.5px] uppercase tracking-wider text-[#c4c7ce]">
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
              <tbody className="divide-y divide-[#2c2c2c]">
                {filteredUfs.map((u) => (
                  <tr key={u.code} className="hover:bg-white/[0.04]">
                    <td className="px-2.5 py-1.5 font-semibold text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-[#7084ff]" />
                        {u.code} · {u.name}
                      </span>
                      <span className="ml-1.5 text-[11px] font-normal text-[#c4c7ce]">
                        ({u.regiao})
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#d1d3d4]">
                      {u.n_90d === null ? SUPPRESSED_LABEL : formatInteger(u.n_90d)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono font-semibold text-[#3dd6f5]">
                      {u.pct_icp_clopi === null ? '<10 (sup.)' : formatPercent(u.pct_icp_clopi, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#8ea0ff]">
                      {u.pct_so_icp === null ? '<10 (sup.)' : formatPercent(u.pct_so_icp, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#fbbf24]">
                      {u.pct_so_clopi === null ? '<10 (sup.)' : formatPercent(u.pct_so_clopi, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#fb7185]">
                      {u.pct_nenhum === null ? '<10 (sup.)' : formatPercent(u.pct_nenhum, 1)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#d1d3d4]">
                      {u.custo_ep_icp_brl === null ? '<10 (sup.)' : formatBrl(u.custo_ep_icp_brl)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[#c4c7ce]">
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
