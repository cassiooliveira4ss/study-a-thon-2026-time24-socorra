import { useMemo, useState } from 'react';
import brazilMapRaw from '@svg-maps/brazil';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Info, MapPin, ShieldAlert } from 'lucide-react';
import type { DashboardData, GeoRegionRow, GeoUfRow } from '../../types/dashboard';
import {
  SUPPRESSED_LABEL,
  cn,
  formatBrlMillions,
  formatInteger,
  formatPercent,
  isSuppressedValue,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';

interface GeographyTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type MapIndicatorKey =
  | 'zero_pillar_pct'
  | 'stent_pct'
  | 'dual_ceaf_pct'
  | 'cv_readm_91_365_pct'
  | 'pct_lt55';

interface IndicatorConfig {
  key: MapIndicatorKey;
  label: string;
  shortLabel: string;
  description: string;
  higherIsWorse: boolean;
  palette: [string, string, string, string, string];
  barColor: string;
}

const INDICATORS: IndicatorConfig[] = [
  {
    key: 'zero_pillar_pct',
    label: 'Abismo 0-Pilar Pós-Stent (90d)',
    shortLabel: '0-Pilar Pós-Stent',
    description:
      'Percentual de sobreviventes pós-stent sem nenhum registro de atorvastatina, clopidogrel ou consulta cardiológica nos primeiros 90 dias.',
    higherIsWorse: true,
    palette: ['#FEE2E2', '#FCA5A5', '#EF4444', '#B91C1C', '#7F1D1D'],
    barColor: '#B91C1C',
  },
  {
    key: 'stent_pct',
    label: 'Taxa de Stent no IAM',
    shortLabel: 'Stent no IAM',
    description:
      'Percentual de internações índice por IAM (CID I21) com implante de stent coronariano no SUS.',
    higherIsWorse: false,
    palette: ['#DBEAFE', '#93C5FD', '#3B82F6', '#1D4ED8', '#0B2545'],
    barColor: '#1D4ED8',
  },
  {
    key: 'dual_ceaf_pct',
    label: 'Dupla Terapia CEAF (90d)',
    shortLabel: 'Dupla CEAF',
    description:
      'Percentual de pacientes pós-stent com dispensação combinada de atorvastatina + clopidogrel via CEAF em 90 dias.',
    higherIsWorse: false,
    palette: ['#CCFBF1', '#5EEAD4', '#14B8A6', '#0F766E', '#115E59'],
    barColor: '#0F766E',
  },
  {
    key: 'cv_readm_91_365_pct',
    label: 'Reinternação CV (91–365d)',
    shortLabel: 'Reinternação CV',
    description:
      'Taxa de reinternação cardiovascular entre os dias 91 e 365 após o landmark de 90 dias.',
    higherIsWorse: true,
    palette: ['#FEF3C7', '#FCD34D', '#F59E0B', '#D97706', '#9A3412'],
    barColor: '#B45309',
  },
  {
    key: 'pct_lt55',
    label: 'Proporção IAM Prematuro (<55)',
    shortLabel: 'IAM Prematuro <55',
    description:
      'Participação percentual de adultos com menos de 55 anos no total estadual de internações por IAM.',
    higherIsWorse: true,
    palette: ['#E0E7FF', '#A5B4FC', '#6366F1', '#4338CA', '#312E81'],
    barColor: '#4338CA',
  },
];

// Defensive CJS/ESM unwrap for @svg-maps/brazil
const BRAZIL_MAP =
  'locations' in brazilMapRaw
    ? brazilMapRaw
    : (brazilMapRaw as unknown as { default: typeof brazilMapRaw }).default;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function interpolatePalette(
  t: number,
  palette: [string, string, string, string, string]
): string {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (palette.length - 1);
  const idx = Math.min(palette.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const [r1, g1, b1] = hexToRgb(palette[idx]);
  const [r2, g2, b2] = hexToRgb(palette[idx + 1]);
  const r = Math.round(r1 + (r2 - r1) * localT);
  const g = Math.round(g1 + (g2 - g1) * localT);
  const b = Math.round(b1 + (b2 - b1) * localT);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Formats a regional metric cleanly, preserving source-level complementary suppression:
 * Norte has zero_pillar_pct = null because <10 post-stent patients received any pillar (>96%).
 */
function formatRegionMetric(reg: GeoRegionRow, key: MapIndicatorKey): string {
  const val = reg[key];
  if (val === null || val === undefined) {
    if (reg.regiao === 'Norte' && key === 'zero_pillar_pct') {
      return '>96% (<10 c/ pilar)';
    }
    return SUPPRESSED_LABEL;
  }
  return formatPercent(val, 1);
}

interface RegionChartDatum {
  regiao: string;
  plotValue: number | null;
  displayLabel: string;
  isComplementarySuppressed: boolean;
  isNullSuppressed: boolean;
  rawRow: GeoRegionRow;
}

export function GeographyTab({
  data,
  presentationMode,
  onToggleMode,
}: GeographyTabProps) {
  const { geo_uf, geo_region } = data;

  const [indicatorKey, setIndicatorKey] = useState<MapIndicatorKey>('zero_pillar_pct');
  const [hoveredUf, setHoveredUf] = useState<string | null>(null);
  const [pinnedUf, setPinnedUf] = useState<string>(() => {
    const sp = geo_uf.find((u) => u.uf.toLowerCase() === 'sp');
    return sp ? sp.uf.toLowerCase() : (geo_uf[0]?.uf.toLowerCase() ?? 'sp');
  });

  const activeConfig = useMemo(
    () => INDICATORS.find((i) => i.key === indicatorKey) ?? INDICATORS[0],
    [indicatorKey]
  );

  const ufLookup = useMemo(() => {
    const map = new Map<string, GeoUfRow>();
    for (const row of geo_uf) {
      map.set(row.uf.trim().toLowerCase(), row);
    }
    return map;
  }, [geo_uf]);

  // Cell-level suppression: ONLY check whether the selected metric itself is null
  const { minVal, maxVal, bestUf, worstUf, validUfCount } = useMemo(() => {
    const valid = geo_uf.filter((u) => !isSuppressedValue(u[indicatorKey]));
    if (valid.length === 0) {
      return { minVal: 0, maxVal: 100, bestUf: null, worstUf: null, validUfCount: 0 };
    }
    const sorted = valid
      .slice()
      .sort((a, b) => (a[indicatorKey] as number) - (b[indicatorKey] as number));
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    return {
      minVal: lowest[indicatorKey] as number,
      maxVal: highest[indicatorKey] as number,
      bestUf: activeConfig.higherIsWorse ? lowest : highest,
      worstUf: activeConfig.higherIsWorse ? highest : lowest,
      validUfCount: valid.length,
    };
  }, [geo_uf, indicatorKey, activeConfig.higherIsWorse]);

  const getUfFill = (ufCodeLower: string): string => {
    const row = ufLookup.get(ufCodeLower);
    if (!row || isSuppressedValue(row[indicatorKey])) {
      return '#E2E8F0';
    }
    const val = row[indicatorKey] as number;
    const span = maxVal - minVal;
    const t = span > 0 ? (val - minVal) / span : 0.5;
    return interpolatePalette(t, activeConfig.palette);
  };

  const activeUfCode = hoveredUf ?? pinnedUf;
  const activeUfRow = ufLookup.get(activeUfCode) ?? null;

  // Null-safe sorted macrorregiões data for BarChart + Table
  const regionChartData = useMemo<RegionChartDatum[]>(() => {
    const mapped = geo_region.map((reg): RegionChartDatum => {
      const val = reg[indicatorKey];
      const isNorteZeroPillar = reg.regiao === 'Norte' && indicatorKey === 'zero_pillar_pct' && val === null;
      return {
        regiao: reg.regiao,
        // For Norte complementary suppression (>96% with <10 patients having a pillar),
        // plot a visual sentinel bar at 96.5% styled distinctly (dashed/muted crimson) with exact label ">96% (<10 c/ pilar)"
        plotValue: isNorteZeroPillar ? 96.5 : val,
        displayLabel: formatRegionMetric(reg, indicatorKey),
        isComplementarySuppressed: isNorteZeroPillar,
        isNullSuppressed: val === null && !isNorteZeroPillar,
        rawRow: reg,
      };
    });

    return mapped.sort((a, b) => {
      const av = a.plotValue ?? -1;
      const bv = b.plotValue ?? -1;
      return bv - av;
    });
  }, [geo_region, indicatorKey]);

  const hasRegionalSuppression = regionChartData.some(
    (r) => r.isComplementarySuppressed || r.isNullSuppressed
  );

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Ato 2 & 3 · Mapa da Desigualdade"
        headline="A desigualdade territorial é dupla: o acesso a stent quase dobra do Norte para o Sul, e mais de 96% dos pacientes pós-stent no Norte saem sem prevenção secundária em 90 dias."
        highlights={[
          { label: 'Stent Sul vs Norte', value: '64,8% vs 36,4%' },
          { label: '0 Pilares Brasil', value: '59,9%' },
          { label: '0 Pilares Norte', value: '>96%' },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

      {/* Indicator Selector Strip */}
      <EditorialCard
        accent="navy"
        kicker="Geografia da Desigualdade Cardiovascular · 27 UFs e 5 Macrorregiões"
        title="Mapa Coroplético Interativo do Cuidado Pós-IAM no SUS"
        subtitle={activeConfig.description}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {INDICATORS.map((ind) => {
              const active = ind.key === indicatorKey;
              return (
                <button
                  key={ind.key}
                  type="button"
                  onClick={() => setIndicatorKey(ind.key)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all',
                    active
                      ? 'border-[#0B2545] bg-[#0B2545] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  {ind.label}
                </button>
              );
            })}
          </div>

          {/* Quick Extreme Jump Buttons */}
          {bestUf && worstUf && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setPinnedUf(worstUf.uf.toLowerCase())}
                className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#B91C1C] hover:bg-red-100"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Pior: {worstUf.uf.toUpperCase()} ({formatPercent(worstUf[indicatorKey])})
              </button>
              <button
                type="button"
                onClick={() => setPinnedUf(bestUf.uf.toLowerCase())}
                className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F766E] hover:bg-teal-100"
              >
                <ArrowDownRight className="h-3.5 w-3.5" />
                Melhor: {bestUf.uf.toUpperCase()} ({formatPercent(bestUf[indicatorKey])})
              </button>
            </div>
          )}
        </div>

        {/* Main 12-col Map + State Card Layout */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Brazil SVG Choropleth */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 lg:col-span-7">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                {validUfCount}/27 UFs exibidas neste indicador · clique em qualquer UF
              </span>
              <select
                aria-label="Selecionar UF"
                value={pinnedUf}
                onChange={(e) => setPinnedUf(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-[#0B2545] focus:outline-none"
              >
                {geo_uf
                  .slice()
                  .sort((a, b) => a.uf_name.localeCompare(b.uf_name, 'pt-BR'))
                  .map((u) => (
                    <option key={u.uf} value={u.uf.toLowerCase()}>
                      {u.uf.toUpperCase()} — {u.uf_name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="relative mx-auto flex w-full max-w-[520px] items-center justify-center py-2">
              <svg
                viewBox={BRAZIL_MAP.viewBox}
                className="h-auto max-h-[460px] w-full select-none drop-shadow-[0_2px_6px_rgba(15,23,42,0.06)]"
                role="img"
                aria-label={`Mapa coroplético do Brasil por UF: ${activeConfig.label}`}
              >
                <defs>
                  <pattern
                    id="suppressed-hatch"
                    width="6"
                    height="6"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="6" height="6" fill="#E2E8F0" />
                    <line x1="0" y1="0" x2="0" y2="6" stroke="#94A3B8" strokeWidth="1.5" />
                  </pattern>
                </defs>
                {BRAZIL_MAP.locations.map((loc) => {
                  const id = loc.id.toLowerCase();
                  const row = ufLookup.get(id);
                  const isCellSuppressed = !row || isSuppressedValue(row[indicatorKey]);
                  const isPinned = pinnedUf === id;
                  const isHovered = hoveredUf === id;
                  const fill = isCellSuppressed ? 'url(#suppressed-hatch)' : getUfFill(id);

                  return (
                    <path
                      key={id}
                      d={loc.path}
                      fill={fill}
                      stroke={isPinned || isHovered ? '#0B2545' : '#FFFFFF'}
                      strokeWidth={isPinned ? 2.4 : isHovered ? 2.0 : 1.0}
                      className="cursor-pointer transition-all duration-150"
                      style={{
                        filter:
                          isHovered || isPinned
                            ? 'brightness(0.95) drop-shadow(0 1px 2px rgba(11,37,69,0.25))'
                            : undefined,
                      }}
                      onMouseEnter={() => setHoveredUf(id)}
                      onMouseLeave={() => setHoveredUf(null)}
                      onClick={() => setPinnedUf(id)}
                    >
                      <title>
                        {row ? `${row.uf_name} (${row.uf.toUpperCase()})` : loc.name}:{' '}
                        {row && !isSuppressedValue(row[indicatorKey])
                          ? formatPercent(row[indicatorKey], 1)
                          : SUPPRESSED_LABEL}
                      </title>
                    </path>
                  );
                })}
              </svg>

              {/* Floating Hover Pill inside Map Frame */}
              {hoveredUf && activeUfRow && (
                <div className="pointer-events-none absolute right-2 top-2 rounded-lg border border-slate-300 bg-white/95 px-3 py-2 shadow-md backdrop-blur">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {activeUfRow.regiao}
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    {activeUfRow.uf_name} ({activeUfRow.uf.toUpperCase()})
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#0B2545]">
                    {activeConfig.shortLabel}:{' '}
                    {formatPercent(activeUfRow[indicatorKey], 1)}
                  </p>
                </div>
              )}
            </div>

            {/* Colorbar Legend */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3">
              <div className="flex flex-1 flex-col gap-1">
                <div
                  className="h-2.5 w-full max-w-[300px] rounded-full border border-slate-300/80"
                  style={{
                    background: `linear-gradient(to right, ${activeConfig.palette.join(', ')})`,
                  }}
                />
                <div className="flex w-full max-w-[300px] justify-between font-mono text-[10.5px] font-semibold text-slate-600">
                  <span>{formatPercent(minVal)}</span>
                  <span>{formatPercent((minVal + maxVal) / 2)}</span>
                  <span>{formatPercent(maxVal)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-600">
                <span
                  className="inline-block h-3.5 w-5 rounded border border-slate-300"
                  style={{
                    background:
                      'repeating-linear-gradient(45deg, #E2E8F0, #E2E8F0 2px, #94A3B8 2px, #94A3B8 3.5px)',
                  }}
                />
                <span>{SUPPRESSED_LABEL}</span>
              </div>
            </div>
          </div>

          {/* Right Panel: Detailed State Card */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              {activeUfRow ? (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B2545] font-mono text-xs font-bold text-white">
                          {activeUfRow.uf.toUpperCase()}
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {activeUfRow.uf_name}
                          </h3>
                          <p className="text-xs font-medium text-slate-500">
                            Região {activeUfRow.regiao} ·{' '}
                            {hoveredUf ? 'Visualizando ao passar o mouse' : 'UF selecionada'}
                          </p>
                        </div>
                      </div>
                    </div>
                    <MapPin className="h-4 w-4 text-slate-400" />
                  </div>

                  {activeUfRow.suppressed && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] font-medium text-amber-900">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        Células individuais com &lt;{data.metadata.suppression_threshold || 10}{' '}
                        indivíduos nesta UF foram suprimidas na fonte ({SUPPRESSED_LABEL}).
                      </span>
                    </div>
                  )}

                  {/* Highlighted Active Metric */}
                  <div className="mt-4 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Indicador em Destaque · {activeConfig.label}
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B2545]">
                      {formatPercent(activeUfRow[indicatorKey], 1)}
                    </p>
                  </div>

                  {/* Full State Metrics Grid (cell-level null check only!) */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                    <StateMetricTile
                      label="Total IAM (N)"
                      value={formatInteger(activeUfRow.n_iam)}
                    />
                    <StateMetricTile
                      label="IAM Prematuro (<55)"
                      value={formatPercent(activeUfRow.pct_lt55, 1)}
                    />
                    <StateMetricTile
                      label="Taxa de Stent"
                      value={formatPercent(activeUfRow.stent_pct, 1)}
                      tone="cobalt"
                    />
                    <StateMetricTile
                      label="Pós-Stent 90d (N)"
                      value={formatInteger(activeUfRow.n_post_stent_90d)}
                    />
                    <StateMetricTile
                      label="0-Pilar Pós-Stent 90d"
                      value={formatPercent(activeUfRow.zero_pillar_pct, 1)}
                      tone="crimson"
                    />
                    <StateMetricTile
                      label="Dupla Terapia CEAF"
                      value={formatPercent(activeUfRow.dual_ceaf_pct, 1)}
                      tone="teal"
                    />
                    <StateMetricTile
                      label="Reinternação CV 91–365d"
                      value={formatPercent(activeUfRow.cv_readm_91_365_pct, 1)}
                    />
                    <StateMetricTile
                      label="Custo Reinternações"
                      value={formatBrlMillions(activeUfRow.readm_cost_m, 2)}
                    />
                  </div>

                  {/* 3-Pillar Mini Bars */}
                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Desagregação dos 3 Pilares Pós-Stent (90d)
                    </p>
                    <PillarBar
                      label="Atorvastatina CEAF"
                      value={activeUfRow.atorva_90d_pct}
                      color="bg-[#0F766E]"
                    />
                    <PillarBar
                      label="Clopidogrel CEAF"
                      value={activeUfRow.clopi_90d_pct}
                      color="bg-[#1D4ED8]"
                    />
                    <PillarBar
                      label="Consulta Cardiologia"
                      value={activeUfRow.cardio_90d_pct}
                      color="bg-[#0B2545]"
                    />
                  </div>
                </>
              ) : (
                <p className="text-sm text-slate-500">
                  Selecione uma Unidade Federativa no mapa para visualizar o detalhamento.
                </p>
              )}
            </div>
          </div>
        </div>
      </EditorialCard>

      {/* 5 Macrorregiões Comparative Bar Chart + Breakdown Table */}
      <EditorialCard
        accent="cobalt"
        kicker="Síntese Macrorregional · Norte · Nordeste · Centro-Oeste · Sudeste · Sul"
        title={`Comparativo das 5 Macrorregiões — ${activeConfig.label}`}
        subtitle="Gradiente territorial de acesso à revascularização, lacuna CEAF em 90 dias e desfechos hospitalares."
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-5">
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={regionChartData}
                  layout="vertical"
                  margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 'auto']}
                    tickFormatter={(v: number) => `${v}%`}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="regiao"
                    width={95}
                    tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(_val: unknown, _name: string, item: { payload?: RegionChartDatum }) => [
                      item.payload?.displayLabel ?? SUPPRESSED_LABEL,
                      activeConfig.shortLabel,
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#CBD5E1',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="plotValue" radius={[0, 5, 5, 0]} maxBarSize={28}>
                    {regionChartData.map((entry, idx) => (
                      <Cell
                        key={entry.regiao}
                        fill={
                          entry.isComplementarySuppressed
                            ? '#991B1B'
                            : idx === 0
                              ? activeConfig.barColor
                              : `${activeConfig.barColor}BF`
                        }
                        fillOpacity={entry.isComplementarySuppressed ? 0.55 : 1}
                        stroke={entry.isComplementarySuppressed ? '#991B1B' : undefined}
                        strokeDasharray={entry.isComplementarySuppressed ? '4 2' : undefined}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {hasRegionalSuppression && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B2545]" />
                <span>
                  {indicatorKey === 'zero_pillar_pct'
                    ? 'Norte: barra tracejada representa limite inferior (>96%), pois <10 pacientes pós-stent tiveram algum pilar (supressão complementar LGPD).'
                    : 'Células regionais sem barra indicam supressão LGPD (<10 indivíduos no numerador).'}
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto xl:col-span-7">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-2">Região</th>
                  <th className="py-2 px-2 text-right">IAM (N)</th>
                  <th className="py-2 px-2 text-right">Stent</th>
                  <th className="py-2 px-2 text-right">0-Pilar</th>
                  <th className="py-2 px-2 text-right">Dupla CEAF</th>
                  <th className="py-2 px-2 text-right">Cardio 90d</th>
                  <th className="py-2 px-2 text-right">Reint. CV</th>
                  <th className="py-2 pl-2 text-right">Custo Reint.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {regionChartData.map(({ rawRow: reg }) => (
                  <tr key={reg.regiao} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2 font-sans font-semibold text-slate-900">
                      {reg.regiao}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">
                      {formatInteger(reg.n_iam)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-[#1D4ED8]">
                      {formatPercent(reg.stent_pct)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-[#B91C1C]">
                      {formatRegionMetric(reg, 'zero_pillar_pct')}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-[#0F766E]">
                      {formatRegionMetric(reg, 'dual_ceaf_pct')}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700">
                      {formatPercent(reg.cardio_90d_pct)}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-800">
                      {formatPercent(reg.cv_readm_91_365_pct)}
                    </td>
                    <td className="py-2.5 pl-2 text-right text-slate-800">
                      {formatBrlMillions(reg.readm_cost_m, 2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </EditorialCard>
    </div>
  );
}

function StateMetricTile({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: 'default' | 'crimson' | 'teal' | 'cobalt';
}) {
  const isSuppressedText = value === SUPPRESSED_LABEL;
  const toneClass = isSuppressedText
    ? 'text-slate-400 text-[11px] font-medium'
    : {
        default: 'text-slate-900',
        crimson: 'text-[#B91C1C]',
        teal: 'text-[#0F766E]',
        cobalt: 'text-[#1D4ED8]',
      }[tone];

  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
      <p className="text-[10.5px] font-medium text-slate-500">{label}</p>
      <p className={cn('mt-0.5 font-mono text-[13px] font-bold tabular-nums', toneClass)}>
        {value}
      </p>
    </div>
  );
}

function PillarBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number | null;
  color: string;
}) {
  const isSupp = isSuppressedValue(value);
  const widthPct = isSupp ? 0 : Math.max(0, Math.min(100, value as number));

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11.5px]">
        <span className="font-medium text-slate-700">{label}</span>
        <span
          className={cn(
            'font-mono tabular-nums',
            isSupp ? 'text-[10.5px] text-slate-400' : 'font-semibold text-slate-800'
          )}
        >
          {formatPercent(value, 1)}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        {!isSupp && (
          <div
            className={cn('h-full rounded-full transition-all duration-300', color)}
            style={{ width: `${widthPct}%` }}
          />
        )}
      </div>
    </div>
  );
}
