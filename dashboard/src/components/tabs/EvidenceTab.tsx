import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, ShieldCheck, ShieldQuestion, TrendingUp } from 'lucide-react';
import type {
  DashboardData,
  ForestModelRow,
  SurvivalKmPoint,
} from '../../types/dashboard';
import {
  SUPPRESSED_LABEL,
  cn,
  formatBrl,
  formatBrlMillions,
  formatCI,
  formatDecimal,
  formatInteger,
  formatPValue,
  formatPercent,
  formatRatio,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';

interface EvidenceTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type SurvivalCohortKey = 'post_stent_iptw' | 'all_iam_iptw' | 'prequal_post_stent_unadj';
type CascadeViewMode = 'pillars' | 'funnel' | 'trend';

interface KmArmConfig {
  survKey: 'surv_0drug' | 'surv_1drug' | 'surv_2drugs';
  lowKey: 'ci_low_0drug' | 'ci_low_1drug' | 'ci_low_2drugs';
  highKey: 'ci_high_0drug' | 'ci_high_1drug' | 'ci_high_2drugs';
  riskKey: 'at_risk_0drug' | 'at_risk_1drug' | 'at_risk_2drugs';
  label: string;
  shortLabel: string;
  color: string;
  dashed?: boolean;
}

const KM_ARMS: KmArmConfig[] = [
  {
    survKey: 'surv_2drugs',
    lowKey: 'ci_low_2drugs',
    highKey: 'ci_high_2drugs',
    riskKey: 'at_risk_2drugs',
    label: '2 Drogas CEAF (Atorvastatina + Clopidogrel)',
    shortLabel: '2 Drogas CEAF',
    color: '#0F766E',
  },
  {
    survKey: 'surv_1drug',
    lowKey: 'ci_low_1drug',
    highKey: 'ci_high_1drug',
    riskKey: 'at_risk_1drug',
    label: '1 Droga CEAF (Monoterapia)',
    shortLabel: '1 Droga CEAF',
    color: '#B45309',
    dashed: true,
  },
  {
    survKey: 'surv_0drug',
    lowKey: 'ci_low_0drug',
    highKey: 'ci_high_0drug',
    riskKey: 'at_risk_0drug',
    label: '0 Drogas CEAF (Abismo Terapêutico)',
    shortLabel: '0 Drogas CEAF',
    color: '#B91C1C',
  },
];

const FLAGSHIP_MODEL_IDS = new Set([
  'lm_logit_stent_dual',
  'lm_logit_all_dual',
  'iptw_cox_stent_dual',
  'iptw_ate_cox_stent_dual',
  'iptw_cox_all_dual',
  'tv_cox_stent_dual',
  'pre2022_stent_dual',
  'active_comp_stent_2vs1',
  'iptw_ato_active_stent_2vs1',
  'lm_logit_prequal_stent_dual',
  'sens_sub_lt55_stent_dual',
  'sens_contact365_stent_dual',
]);

interface KmTooltipProps {
  active?: boolean;
  label?: number | string;
  payload?: Array<{ payload?: SurvivalKmPoint }>;
}

function CustomKmTooltip({ active, label, payload }: KmTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="min-w-[260px] rounded-xl border border-slate-300 bg-white/95 p-3 shadow-lg backdrop-blur">
      <p className="border-b border-slate-100 pb-1.5 text-xs font-bold text-[#0B2545]">
        Dia {label} pós-IAM (Landmark 90d)
      </p>
      <div className="mt-2 space-y-2 text-[11.5px]">
        {KM_ARMS.map((arm) => {
          const surv = pt[arm.survKey];
          const lo = pt[arm.lowKey];
          const hi = pt[arm.highKey];
          const atRisk = pt[arm.riskKey];
          if (typeof surv !== 'number') return null;
          return (
            <div key={arm.survKey} className="space-y-0.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: arm.color }}
                  />
                  {arm.shortLabel}
                </span>
                <span className="font-mono font-bold tabular-nums" style={{ color: arm.color }}>
                  {formatPercent(surv, 2)}
                </span>
              </div>
              <div className="flex items-center justify-between pl-4 font-mono text-[10.5px] text-slate-500 tabular-nums">
                <span>
                  IC 95%: {typeof lo === 'number' && typeof hi === 'number' ? `${formatDecimal(lo, 2)}–${formatDecimal(hi, 2)}%` : '—'}
                </span>
                <span>
                  Em risco: {typeof atRisk === 'number' ? formatInteger(atRisk) : '—'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function EvidenceTab({
  data,
  presentationMode,
  onToggleMode,
}: EvidenceTabProps) {
  const { survival_km, care_cascade, models_forest, iptw_balance } = data;

  const [kmCohort, setKmCohort] = useState<SurvivalCohortKey>('post_stent_iptw');
  const [cascadeMode, setCascadeMode] = useState<CascadeViewMode>('pillars');
  const [forestCategory, setForestCategory] = useState<string>('Resumo Executivo');
  const [showAllBalance, setShowAllBalance] = useState(false);

  const kmCohortOptions: Array<{
    key: SurvivalCohortKey;
    label: string;
    subtitle: string;
    pValue: string;
  }> = [
    {
      key: 'post_stent_iptw',
      label: 'Pós-Stent — IPTW Overlap (ATO)',
      subtitle:
        'Curva de sobrevida livre de evento CV ponderada por escore de propensão (IPTW) em pacientes pós-stent (Dias 90–365).',
      pValue: survival_km.logrank_p.post_stent,
    },
    {
      key: 'all_iam_iptw',
      label: 'Todos os IAM — IPTW Ponderado',
      subtitle:
        'Curva ponderada por IPTW na coorte nacional completa de sobreviventes ao landmark de 90 dias.',
      pValue: survival_km.logrank_p.all_iam,
    },
    {
      key: 'prequal_post_stent_unadj',
      label: 'Crônico Pré-2022 / Pré-Qualificado',
      subtitle:
        'Subcoorte com vínculo cardiometabólico prévio ao IAM — mitiga viés de colisor na coorte longitudinal Nexus.',
      pValue: survival_km.logrank_p.prequal_post_stent,
    },
  ];

  const activeKmOption =
    kmCohortOptions.find((o) => o.key === kmCohort) ?? kmCohortOptions[0];

  const kmPoints = useMemo<SurvivalKmPoint[]>(() => {
    return (survival_km[kmCohort] ?? [])
      .slice()
      .sort((a, b) => Number(a.day) - Number(b.day));
  }, [survival_km, kmCohort]);

  const kmYMin = useMemo(() => {
    let minVal = 100;
    for (const pt of kmPoints) {
      for (const arm of KM_ARMS) {
        const v = pt[arm.survKey];
        if (typeof v === 'number' && v < minVal) minVal = v;
      }
    }
    return Math.max(50, Math.floor((minVal - 2.5) / 5) * 5);
  }, [kmPoints]);

  // Extract At-Risk table checkpoints closest to Days 90, 180, 270, 365
  const atRiskCheckpoints = useMemo(() => {
    if (kmPoints.length === 0) return [];
    const targetDays = [90, 180, 270, 365];
    return targetDays.map((target) => {
      let closest = kmPoints[0];
      let bestDiff = Math.abs(Number(closest.day) - target);
      for (const pt of kmPoints) {
        const diff = Math.abs(Number(pt.day) - target);
        if (diff < bestDiff) {
          closest = pt;
          bestDiff = diff;
        }
      }
      return closest;
    });
  }, [kmPoints]);

  // Forest Plot Categories & Filtering
  const forestCategories = useMemo(() => {
    const unique = Array.from(
      new Set(
        models_forest.filter((m) => !m.is_negative_control).map((m) => m.category)
      )
    );
    return ['Resumo Executivo', 'Todos', ...unique];
  }, [models_forest]);

  const { mainForestModels, negControlModels, logBounds } = useMemo(() => {
    const neg = models_forest.filter((m) => m.is_negative_control);
    const mainAll = models_forest.filter((m) => !m.is_negative_control);
    const main =
      forestCategory === 'Todos'
        ? mainAll
        : forestCategory === 'Resumo Executivo'
          ? mainAll.filter((m) => FLAGSHIP_MODEL_IDS.has(m.id))
          : mainAll.filter((m) => m.category === forestCategory);

    const allVisible = [...main, ...neg];
    let minEst = 0.2;
    let maxEst = 2.0;
    if (allVisible.length > 0) {
      const lows = allVisible.map((m) => Math.max(0.1, m.ci_low));
      const highs = allVisible.map((m) => Math.min(7.5, m.ci_high));
      minEst = Math.min(0.2, Math.min(...lows) * 0.85);
      maxEst = Math.max(2.0, Math.max(...highs) * 1.15);
    }
    return {
      mainForestModels: main,
      negControlModels: neg,
      logBounds: { min: minEst, max: maxEst },
    };
  }, [models_forest, forestCategory]);

  // IPTW Balance (Love Plot) summary
  const sortedBalance = useMemo(() => {
    return iptw_balance
      .slice()
      .sort((a, b) => Math.abs(b.smd_unweighted) - Math.abs(a.smd_unweighted));
  }, [iptw_balance]);

  const visibleBalance = showAllBalance ? sortedBalance : sortedBalance.slice(0, 15);

  const balanceStats = useMemo(() => {
    if (sortedBalance.length === 0) {
      return { balancedCount: 0, total: 0, maxWeighted: 0, maxUnweighted: 0 };
    }
    const balancedCount = sortedBalance.filter(
      (r) => Math.abs(r.smd_weighted) < 0.1
    ).length;
    const maxWeighted = Math.max(...sortedBalance.map((r) => Math.abs(r.smd_weighted)));
    const maxUnweighted = Math.max(
      ...sortedBalance.map((r) => Math.abs(r.smd_unweighted))
    );
    return {
      balancedCount,
      total: sortedBalance.length,
      maxWeighted,
      maxUnweighted,
    };
  }, [sortedBalance]);

  const loveMaxX = Math.max(0.25, Math.ceil((balanceStats.maxUnweighted + 0.05) * 10) / 10);

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Ato 4 · Impacto Clínico em 1 Ano"
        headline="Pacientes pós-stent com dupla terapia nos primeiros 90 dias têm metade do risco de reinternação CV ou óbito em 1 ano (NNT 12) — validado com controle negativo de trauma nulo."
        highlights={[
          { label: 'IPTW Overlap (ATO)', value: 'aHR 0,50 (NNT 12)' },
          { label: 'Sobrevida 1 ano', value: '90,9% vs 82,9%' },
          { label: 'Controle Negativo', value: 'aOR 1,04 (p=0,90)' },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
        hiddenBlocksNote="Love Plot de 30 covariáveis oculto no modo apresentação"
      />

      {/* Row 1: Survival Curves + Care Cascade / Trend */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Kaplan-Meier Landmark 90-365d */}
        <EditorialCard
          accent="teal"
          className="xl:col-span-7"
          kicker={`Sobrevida Livre de Evento CV · Landmark ${data.metadata.landmark_days || 90}–365 Dias`}
          title="Curvas de Sobrevida (Kaplan-Meier / IPTW)"
          subtitle={activeKmOption.subtitle}
          action={
            <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11.5px] font-bold text-[#0F766E]">
              <TrendingUp className="h-3.5 w-3.5" />
              Log-rank {formatPValue(activeKmOption.pValue)}
            </span>
          }
        >
          {/* Cohort Switcher */}
          <div className="mb-4 flex flex-wrap gap-1.5">
            {kmCohortOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setKmCohort(opt.key)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all',
                  kmCohort === opt.key
                    ? 'border-[#0B2545] bg-[#0B2545] text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="h-[290px]">
            {kmPoints.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={kmPoints}
                  margin={{ top: 10, right: 18, left: 4, bottom: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="day"
                    type="number"
                    domain={[90, 365]}
                    ticks={[90, 120, 150, 180, 210, 240, 270, 300, 330, 365]}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    label={{
                      value: 'Dias após a internação índice (Landmark = Dia 90)',
                      position: 'insideBottom',
                      offset: -8,
                      style: { fill: '#64748B', fontSize: 11, fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    domain={[kmYMin, 100]}
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip content={<CustomKmTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11.5px', paddingTop: '10px' }} />
                  {KM_ARMS.map((arm) => (
                    <Line
                      key={arm.survKey}
                      type="stepAfter"
                      dataKey={arm.survKey}
                      name={arm.label}
                      stroke={arm.color}
                      strokeWidth={2.6}
                      strokeDasharray={arm.dashed ? '6 4' : undefined}
                      dot={false}
                      activeDot={{ r: 4.5 }}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 text-xs text-slate-500">
                Série de sobrevida não disponível para esta coorte.
              </div>
            )}
          </div>

          {/* Lancet-style Number at Risk Mini-Table */}
          {atRiskCheckpoints.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-0.5 pr-2">Em risco (N)</th>
                    {atRiskCheckpoints.map((pt) => (
                      <th key={String(pt.day)} className="py-0.5 px-2 text-right font-mono">
                        Dia {pt.day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {KM_ARMS.map((arm) => (
                    <tr key={arm.riskKey}>
                      <td className="py-0.5 pr-2 font-sans font-semibold" style={{ color: arm.color }}>
                        {arm.shortLabel}
                      </td>
                      {atRiskCheckpoints.map((pt) => (
                        <td
                          key={`${arm.riskKey}-${pt.day}`}
                          className="py-0.5 px-2 text-right text-slate-700"
                        >
                          {typeof pt[arm.riskKey] === 'number'
                            ? formatInteger(pt[arm.riskKey] as number)
                            : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-2 text-[11px] text-slate-500">
            Eixo Y ampliado ({kmYMin}%–100%) destacando a separação cumulativa pós-landmark
            (Dia 90), eliminando viés de tempo imortal. Passe o mouse para ver IC 95% e N em risco.
          </p>
        </EditorialCard>

        {/* Right Companion Card: Post-Stent Pillars / Funnel / Yearly Trend */}
        <EditorialCard
          accent="navy"
          className="xl:col-span-5"
          kicker="Cascata de Prevenção Secundária · Pós-Stent"
          title="Pilares CEAF, Funil e Tendência 2022–2025"
          action={
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              {(
                [
                  { id: 'pillars', label: 'Pilares' },
                  { id: 'funnel', label: 'Funil' },
                  { id: 'trend', label: '2022–25' },
                ] as Array<{ id: CascadeViewMode; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCascadeMode(tab.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-semibold transition-all',
                    cascadeMode === tab.id
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          {cascadeMode === 'pillars' && (
            <div className="space-y-4">
              <div className="h-[195px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={care_cascade.post_stent_pillars}
                    margin={{ top: 6, right: 8, left: -6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="group"
                      tick={{ fill: '#334155', fontSize: 10, fontWeight: 600 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                      tickLine={false}
                      interval={0}
                      tickFormatter={(v: string) =>
                        v.replace(/\s*\(.*?\)\s*/g, '').trim()
                      }
                    />
                    <YAxis
                      tickFormatter={(v: number) => `${v}%`}
                      tick={{ fill: '#64748B', fontSize: 10.5 }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                    />
                    <Tooltip
                      formatter={(val: unknown, name: string) => [
                        typeof val === 'number' ? formatPercent(val) : SUPPRESSED_LABEL,
                        name,
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '11.5px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="cv_readm_pct"
                      name="Reint. CV"
                      fill="#0B2545"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="reinfarct_pct"
                      name="Reinfarto"
                      fill="#B91C1C"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="hf_pct"
                      name="Insuf. Cardíaca"
                      fill="#B45309"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[11.5px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-1.5 pr-2">Estrato</th>
                      <th className="py-1.5 px-1.5 text-right">% Coorte</th>
                      <th className="py-1.5 px-1.5 text-right">Reint. CV</th>
                      <th className="py-1.5 px-1.5 text-right">Óbito</th>
                      <th className="py-1.5 pl-1.5 text-right">Custo Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {care_cascade.post_stent_pillars.map((row) => (
                      <tr key={row.group} className="hover:bg-slate-50">
                        <td className="py-1.5 pr-2 font-sans font-semibold text-slate-900">
                          {row.group}
                        </td>
                        <td className="py-1.5 px-1.5 text-right text-slate-600">
                          {formatPercent(row.pct_cohort)}
                        </td>
                        <td className="py-1.5 px-1.5 text-right font-semibold text-[#0B2545]">
                          {formatPercent(row.cv_readm_pct)}
                        </td>
                        <td
                          className={cn(
                            'py-1.5 px-1.5 text-right',
                            row.death_pct === null
                              ? 'text-[10px] text-slate-400'
                              : 'text-slate-700'
                          )}
                        >
                          {formatPercent(row.death_pct)}
                        </td>
                        <td
                          className="py-1.5 pl-1.5 text-right text-slate-800"
                          title={`Custo médio: ${formatBrl(row.mean_cost_brl)}`}
                        >
                          {formatBrlMillions(row.total_cost_m, 2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10.5px] text-slate-500">
                Nota: em &ldquo;3 pilares (Completo)&rdquo; (n=180), desfechos raros com &lt;10
                eventos (reinfarto, IC, óbito) são suprimidos na fonte ({SUPPRESSED_LABEL}).
              </p>
            </div>
          )}

          {cascadeMode === 'funnel' && (
            <div className="space-y-3 pt-1">
              {care_cascade.steps_all_iam.map((step, idx) => (
                <div key={step.stage} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {idx + 1}. {step.stage}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-[#0B2545]">
                      {formatInteger(step.n)}{' '}
                      <span className="text-[11px] font-medium text-slate-500">
                        ({formatPercent(step.pct)})
                      </span>
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        idx === 0
                          ? 'bg-[#0B2545]'
                          : idx === care_cascade.steps_all_iam.length - 1
                            ? 'bg-[#0F766E]'
                            : 'bg-[#1D4ED8]'
                      )}
                      style={{ width: `${Math.max(2, Math.min(100, step.pct))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{step.detail}</p>
                </div>
              ))}
            </div>
          )}

          {cascadeMode === 'trend' && (
            <div className="space-y-2">
              <div className="h-[310px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={care_cascade.yearly_trend_post_stent}
                    margin={{ top: 10, right: 14, left: -4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                      axisLine={{ stroke: '#CBD5E1' }}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `${v}%`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                    />
                    <Tooltip
                      formatter={(val: unknown, name: string) => [
                        typeof val === 'number' ? formatPercent(val) : SUPPRESSED_LABEL,
                        name,
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                    <Line
                      type="monotone"
                      dataKey="zero_pillar_pct"
                      name="0-Pilar (%)"
                      stroke="#B91C1C"
                      strokeWidth={2.5}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="atorva_pct"
                      name="Atorvastatina"
                      stroke="#0F766E"
                      strokeWidth={2.2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="clopi_pct"
                      name="Clopidogrel"
                      stroke="#1D4ED8"
                      strokeWidth={2.2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="cardio_pct"
                      name="Cardiologista"
                      stroke="#0B2545"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-slate-500">
                Evolução anual de cobertura dos 3 pilares nos 90 dias pós-stent (coortes com
                censura administrativa em {data.metadata.administrative_censoring}).
              </p>
            </div>
          )}
        </EditorialCard>
      </div>

      {/* Row 2: Interactive Forest Plot */}
      <EditorialCard
        accent="cobalt"
        kicker={`Inferência Causal & ${models_forest.length} Análises de Sensibilidade (aOR / aHR · IC 95% · NNT · E-value)`}
        title="Forest Plot — Efetividade Real da Terapia CEAF, Auditoria de Colisor e Controle Negativo"
        subtitle="Modelos Landmark, IPTW Overlap (ATO), Cox Tempo-Dependente (Dia 8+), Crônico Pré-2022, Comparador Ativo (2 vs 1), Stress-Test de Colisor e Falsificação Trauma S00–T98."
      >
        {/* Filter Pills */}
        <div className="mb-4 flex flex-wrap gap-1.5">
          {forestCategories.map((cat) => {
            const label =
              cat === 'Todos'
                ? `Todos (${models_forest.filter((m) => !m.is_negative_control).length} + ${negControlModels.length} CN)`
                : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setForestCategory(cat)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-all',
                  forestCategory === cat
                    ? 'border-[#0B2545] bg-[#0B2545] text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[920px]">
            {/* Forest Header Row */}
            <div className="grid grid-cols-12 items-center gap-2 border-b border-slate-200 pb-2 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              <div className="col-span-4">Modelo / Exposição &amp; Desfecho</div>
              <div className="col-span-1 text-right">N</div>
              <div className="col-span-3 px-2 text-center">
                <span>← Proteção CEAF</span>
                <span className="mx-2 text-slate-300">|</span>
                <span>1,0</span>
                <span className="mx-2 text-slate-300">|</span>
                <span>Maior Risco →</span>
              </div>
              <div className="col-span-2 text-right">Estimativa (IC 95%)</div>
              <div className="col-span-1 text-right">NNT</div>
              <div className="col-span-1 text-right">E-value</div>
            </div>

            {/* Primary & Sensitivity Rows */}
            <div className="divide-y divide-slate-100">
              {mainForestModels.map((row) => (
                <ForestRow key={row.id} row={row} logBounds={logBounds} />
              ))}
            </div>

            {/* Negative Control Dedicated Verification Block */}
            {negControlModels.length > 0 && (
              <div className="mt-4 overflow-hidden rounded-xl border border-indigo-200/90 bg-indigo-50/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 bg-indigo-100/50 px-3.5 py-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                    <ShieldQuestion className="h-4 w-4 text-indigo-700" />
                    <span>
                      Teste de Falsificação — Controle Negativo (Trauma / Causas Externas CID S00–T98)
                    </span>
                  </div>
                  <span className="rounded bg-white px-2 py-0.5 text-[10.5px] font-semibold text-indigo-800 ring-1 ring-indigo-200">
                    Efeito nulo (IC 95% cruza 1,00) · Confirma ausência de viés de usuário saudável
                  </span>
                </div>
                <div className="divide-y divide-indigo-100/80 px-2">
                  {negControlModels.map((row) => (
                    <ForestRow key={row.id} row={row} logBounds={logBounds} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </EditorialCard>

      {/* Row 3: Love Plot (IPTW Covariate Balance) — shown in Full Mode */}
      {!presentationMode && (
      <EditorialCard
        accent="teal"
        kicker={`Diagnóstico de Escore de Propensão · ${balanceStats.total} Covariáveis Basais · Diferença Média Padronizada (|SMD|)`}
        title="Love Plot de Balanceamento IPTW Overlap (Antes vs Depois da Ponderação)"
        subtitle="Linha tracejada vertical em |SMD| = 0,10 indica o limiar padrão de equilíbrio entre grupos tratados e não tratados."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#0F766E]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {balanceStats.balancedCount}/{balanceStats.total} covariáveis &lt; 0,10 após IPTW
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
              SMD máx pós-IPTW: {formatDecimal(balanceStats.maxWeighted, 4)}
            </span>
          </div>
        }
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full border-2 border-[#B91C1C] bg-white" />
              <span className="font-medium text-slate-700">
                Original (Não Ponderado · máx {formatDecimal(balanceStats.maxUnweighted, 3)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-full bg-[#0F766E]" />
              <span className="font-medium text-slate-700">
                Ponderado IPTW (máx {formatDecimal(balanceStats.maxWeighted, 4)})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-[#0B2545]" />
              <span className="font-medium text-slate-700">Limiar (SMD = 0,10)</span>
            </div>
          </div>

          {sortedBalance.length > 15 && (
            <button
              type="button"
              onClick={() => setShowAllBalance((v) => !v)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              {showAllBalance
                ? 'Mostrar Top 15 covariáveis'
                : `Ver todas as ${sortedBalance.length} covariáveis`}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px] space-y-1.5">
            {visibleBalance.map((row) => {
              const unw = Math.abs(row.smd_unweighted);
              const w = Math.abs(row.smd_weighted);
              const unwPct = Math.min(100, (unw / loveMaxX) * 100);
              const wPct = Math.min(100, (w / loveMaxX) * 100);
              const thresholdPct = (0.1 / loveMaxX) * 100;
              const leftConnect = Math.min(unwPct, wPct);
              const widthConnect = Math.abs(unwPct - wPct);

              return (
                <div
                  key={row.covariate}
                  className="grid grid-cols-12 items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-slate-50"
                >
                  <div className="col-span-4 truncate text-xs font-semibold text-slate-800">
                    {row.covariate}
                  </div>
                  <div className="relative col-span-6 h-5">
                    {/* Balanced zone 0..0.10 */}
                    <div
                      className="absolute bottom-0 top-0 rounded-l bg-teal-50/70"
                      style={{ left: 0, width: `${thresholdPct}%` }}
                    />
                    {/* Baseline axis */}
                    <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-slate-200" />
                    {/* Threshold dashed line at 0.10 */}
                    <div
                      className="absolute bottom-0 top-0 border-l-2 border-dashed border-[#0B2545]/70"
                      style={{ left: `${thresholdPct}%` }}
                    />
                    {/* Connecting line */}
                    <div
                      className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-slate-400/70"
                      style={{
                        left: `${leftConnect}%`,
                        width: `${widthConnect}%`,
                      }}
                    />
                    {/* Unweighted dot */}
                    <div
                      title={`Não ponderado |SMD| = ${formatDecimal(unw, 4)}`}
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#B91C1C] bg-white shadow-sm"
                      style={{ left: `${unwPct}%` }}
                    />
                    {/* Weighted dot */}
                    <div
                      title={`IPTW ponderado |SMD| = ${formatDecimal(w, 4)}`}
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0F766E] ring-2 ring-white shadow-sm"
                      style={{ left: `${wPct}%` }}
                    />
                  </div>
                  <div className="col-span-2 flex justify-end gap-2 font-mono text-[11px] tabular-nums">
                    <span className="text-[#B91C1C]">{formatDecimal(unw, 3)}</span>
                    <span className="text-slate-300">→</span>
                    <span className="font-bold text-[#0F766E]">{formatDecimal(w, 4)}</span>
                  </div>
                </div>
              );
            })}

            {/* Bottom X-axis ticks */}
            <div className="grid grid-cols-12 items-center gap-3 pt-1">
              <div className="col-span-4 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Covariável ({visibleBalance.length}/{sortedBalance.length})
              </div>
              <div className="relative col-span-6 h-4 font-mono text-[10.5px] text-slate-500">
                <span className="absolute left-0">0,00</span>
                <span
                  className="absolute -translate-x-1/2 font-bold text-[#0B2545]"
                  style={{ left: `${(0.1 / loveMaxX) * 100}%` }}
                >
                  0,10
                </span>
                <span className="absolute right-0">{formatDecimal(loveMaxX, 2)}</span>
              </div>
              <div className="col-span-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                Antes → IPTW
              </div>
            </div>
          </div>
        </div>
      </EditorialCard>
      )}
    </div>
  );
}

function ForestRow({
  row,
  logBounds,
}: {
  row: ForestModelRow;
  logBounds: { min: number; max: number };
}) {
  const logMin = Math.log(logBounds.min);
  const logMax = Math.log(logBounds.max);
  const toPct = (v: number) => {
    const safe = Math.max(logBounds.min, Math.min(logBounds.max, v));
    return ((Math.log(safe) - logMin) / (logMax - logMin)) * 100;
  };

  const nullPct = toPct(1.0);
  const estPct = toPct(row.estimate);
  const lowPct = toPct(row.ci_low);
  const highPct = toPct(row.ci_high);

  // Positive retention/survival outcomes (aOR > 1 means BETTER survival/retention!)
  const isRetentionOutcome = /sobrevida|retenção|retencao|contato/i.test(
    `${row.label} ${row.outcome}`
  );
  const isProtective =
    !row.is_negative_control &&
    (isRetentionOutcome ? row.ci_low > 1.0 : row.ci_high < 1.0);
  const isHarmful =
    !row.is_negative_control && !isRetentionOutcome && row.ci_low > 1.0;

  const pointColor = row.is_negative_control
    ? '#4338CA'
    : isRetentionOutcome
      ? '#1D4ED8'
      : isProtective
        ? '#0F766E'
        : isHarmful
          ? '#B91C1C'
          : '#475569';

  return (
    <div className="grid grid-cols-12 items-center gap-2 py-2.5 text-xs transition-colors hover:bg-slate-50/90">
      <div className="col-span-4 pr-2">
        <div className="flex items-center gap-1.5">
          {isProtective && (
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: pointColor }}
            />
          )}
          <p className="font-semibold leading-snug text-slate-900">{row.label}</p>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {row.exposure} · <span className="font-medium text-slate-600">{row.outcome}</span>
          {isRetentionOutcome && (
            <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8]">
              aOR &gt; 1 = maior retenção
            </span>
          )}
        </p>
      </div>

      <div className="col-span-1 text-right font-mono text-[11.5px] tabular-nums text-slate-600">
        {formatInteger(row.n)}
      </div>

      {/* Log-Scale Graphic Track */}
      <div className="relative col-span-3 h-7 px-2">
        <div className="relative h-full w-full">
          {/* Reference null line at 1.0 */}
          <div
            className="absolute bottom-0 top-0 border-l-[1.5px] border-dashed border-slate-400"
            style={{ left: `${nullPct}%` }}
          />
          {/* CI whisker */}
          <div
            className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full"
            style={{
              left: `${lowPct}%`,
              width: `${Math.max(1, highPct - lowPct)}%`,
              backgroundColor: pointColor,
            }}
          />
          {/* Left & right whisker caps */}
          <div
            className="absolute top-1/2 h-2.5 w-[1.5px] -translate-y-1/2"
            style={{ left: `${lowPct}%`, backgroundColor: pointColor }}
          />
          <div
            className="absolute top-1/2 h-2.5 w-[1.5px] -translate-y-1/2"
            style={{ left: `${highPct}%`, backgroundColor: pointColor }}
          />
          {/* Point estimate diamond */}
          <div
            title={`${row.metric} ${formatRatio(row.estimate)} (IC 95%: ${formatCI(row.ci_low, row.ci_high)})`}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-white shadow-sm"
            style={{ left: `${estPct}%`, backgroundColor: pointColor }}
          />
        </div>
      </div>

      <div className="col-span-2 text-right font-mono tabular-nums">
        <p className="font-bold" style={{ color: pointColor }}>
          {row.metric} {formatRatio(row.estimate)}{' '}
          <span className="font-normal text-slate-600">
            ({formatCI(row.ci_low, row.ci_high)})
          </span>
        </p>
        <p className="text-[10.5px] text-slate-500">{formatPValue(row.p_value)}</p>
      </div>

      <div className="col-span-1 text-right font-mono text-[11.5px] font-semibold tabular-nums text-slate-800">
        {row.nnt !== null ? formatDecimal(row.nnt, 1) : '—'}
        {row.rar_pp !== null && (
          <p className="text-[10px] font-normal text-slate-500">
            RAR {formatDecimal(row.rar_pp, 1)} pp
          </p>
        )}
      </div>

      <div className="col-span-1 text-right font-mono text-[11.5px] tabular-nums text-slate-700">
        {row.e_value_point !== null ? formatDecimal(row.e_value_point, 2) : '—'}
        {row.e_value_ci !== null && (
          <p className="text-[10px] text-slate-400">IC {formatDecimal(row.e_value_ci, 2)}</p>
        )}
      </div>
    </div>
  );
}
