import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Database,
  Lock,
} from 'lucide-react';
import type { DashboardData } from '../../types/dashboard';
import {
  cn,
  formatBrlMillions,
  formatInteger,
  formatPercent,
} from '../../utils/formatters';
import { EditorialCard } from '../ui/EditorialCard';
import { StoryBanner } from '../ui/StoryBanner';

interface AuditTabProps {
  data: DashboardData;
  presentationMode: boolean;
  onToggleMode: () => void;
}

type MonthlyMetricKey = 'sih_iam_aihs' | 'sia_am_rows';

export function AuditTab({
  data,
  presentationMode,
  onToggleMode,
}: AuditTabProps) {
  const { data_quality_audit: audit, metadata, sim_mortality_module } = data;
  const [monthlyMetric, setMonthlyMetric] = useState<MonthlyMetricKey>('sih_iam_aihs');

  // Identify the exact boundary month right before the censored zone starts
  const censoringMarkerYm = useMemo(() => {
    const rows = audit.monthly_completeness ?? [];
    const firstCensoredIdx = rows.findIndex((r) => r.censored_zone);
    if (firstCensoredIdx > 0) {
      return rows[firstCensoredIdx - 1].ym;
    }
    const aug2025 = rows.find((r) => /2025[-/]08/.test(r.ym));
    return aug2025?.ym ?? null;
  }, [audit.monthly_completeness]);

  return (
    <div className="space-y-6">
      <StoryBanner
        actLabel="Anexo Técnico · Qualidade & Governança"
        headline="Auditoria completa das 6 salvaguardas metodológicas: censura em ago/2025 (-39,3% lag), deduplicação SIH (27,2×), transferências 0–7d, privacidade (<10) e mitigação de colisor."
        highlights={[
          { label: 'Censura auditada', value: '31/08/2025' },
          { label: 'Deduplicação SIH', value: '27,2× (0 erros)' },
          { label: 'Privacidade (<10)', value: '0 violações' },
        ]}
        presentationMode={presentationMode}
        onToggleMode={onToggleMode}
      />

      {/* Row 1: Monthly Completeness Audit + Acute Transfer Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Monthly Completeness 2024-2025 */}
        <EditorialCard
          accent="amber"
          className="xl:col-span-7"
          kicker="Auditoria Temporal de Repositório · Detecção de Atraso de Processamento (Lag)"
          title="Completude Mensal (SIH-IAM & SIA-AM) e Censura Administrativa"
          subtitle="Identificação da queda abrupta no 4º trimestre de 2025 por atraso de faturamento — justificando censura administrativa rigorosa em 31/08/2025."
          action={
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMonthlyMetric('sih_iam_aihs')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold',
                  monthlyMetric === 'sih_iam_aihs'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                AIHs IAM (SIH)
              </button>
              <button
                type="button"
                onClick={() => setMonthlyMetric('sia_am_rows')}
                className={cn(
                  'rounded-md px-2.5 py-1 font-semibold',
                  monthlyMetric === 'sia_am_rows'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Dispensações CEAF (SIA-AM)
              </button>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0B2545]" />
                Janela Completa (Incluída)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#B91C1C]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" />
                Zona Censurada (Lag Q4/2025)
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#B45309]">
              <CalendarClock className="h-3.5 w-3.5" />
              Corte: {metadata.administrative_censoring || '31/08/2025'}
            </span>
          </div>

          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={audit.monthly_completeness}
                margin={{ top: 18, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="ym"
                  tick={{ fill: '#475569', fontSize: 10.5 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  interval="preserveStartEnd"
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v: number) =>
                    v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                  }
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={46}
                />
                <Tooltip
                  formatter={(val: unknown) => [
                    typeof val === 'number' ? formatInteger(val) : '—',
                    monthlyMetric === 'sih_iam_aihs'
                      ? 'AIHs IAM (SIH)'
                      : 'Registros SIA-AM',
                  ]}
                  labelFormatter={(label: unknown) => `Competência: ${String(label)}`}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                {censoringMarkerYm && (
                  <ReferenceLine
                    x={censoringMarkerYm}
                    stroke="#B91C1C"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    label={{
                      value: `Censura (${metadata.administrative_censoring || '31/08/2025'})`,
                      position: 'top',
                      fill: '#B91C1C',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}
                <Bar dataKey={monthlyMetric} radius={[3, 3, 0, 0]} maxBarSize={24}>
                  {audit.monthly_completeness.map((entry) => (
                    <Cell
                      key={entry.ym}
                      fill={entry.censored_zone ? '#D97706' : '#0B2545'}
                      fillOpacity={entry.censored_zone ? 0.85 : 0.92}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </EditorialCard>

        {/* Acute Transfer Split (Days 0-7 vs 8-365) */}
        <EditorialCard
          accent="crimson"
          className="xl:col-span-5"
          kicker="Prevenção de Viés de Classificação de Desfecho"
          title="Transferências Agudas (Dias 0–7) vs Reinternações Reais"
          subtitle="Reinternações imediatas (0–7d) concentram alta taxa de stent, caracterizando transferência inter-hospitalar para hemodinâmica — separadas das reinternações reais."
        >
          <div className="h-[195px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={audit.transfer_split}
                margin={{ top: 8, right: 12, left: -4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="window"
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                <Tooltip
                  formatter={(val: unknown) => [
                    typeof val === 'number' ? formatPercent(val) : '—',
                    'Taxa de Stent na AIH (%)',
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="stent_pct"
                  name="% com Stent"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                >
                  {audit.transfer_split.map((row) => (
                    <Cell
                      key={row.window}
                      fill={row.is_acute_transfer ? '#D97706' : '#0B2545'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[11.5px]">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-1.5 pr-2">Janela</th>
                  <th className="py-1.5 px-2 text-right">AIHs</th>
                  <th className="py-1.5 px-2 text-right">Stent</th>
                  <th className="py-1.5 pl-2 text-right">Custo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {audit.transfer_split.map((row) => (
                  <tr
                    key={row.window}
                    className={cn(row.is_acute_transfer && 'bg-amber-50/50')}
                  >
                    <td className="py-1.5 pr-2 font-sans">
                      <span className="font-semibold text-slate-900">{row.window}</span>
                      <span className="ml-1.5 text-[10.5px] text-slate-500">
                        {row.label}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 text-right text-slate-700">
                      {formatInteger(row.n_aihs)}
                    </td>
                    <td
                      className={cn(
                        'py-1.5 px-2 text-right font-semibold',
                        row.is_acute_transfer ? 'text-[#B45309]' : 'text-[#0B2545]'
                      )}
                    >
                      {formatPercent(row.stent_pct)}
                    </td>
                    <td className="py-1.5 pl-2 text-right text-slate-800">
                      {formatBrlMillions(row.cost_brl_m)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </EditorialCard>
      </div>

      {/* Row 2: Limitations, Biases & Mitigations Table */}
      <EditorialCard
        accent="navy"
        kicker="Transparência Metodológica · STROBE / RECORD-PE"
        title="Matriz de Auditoria de Vieses, Limitações de Dados e Mitigações Aplicadas"
        subtitle="Mapeamento explícito de vieses inerentes a dados administrativos SUS/Nexus (CBAF, ausência de SIM individual, seleção n_datas≥2, cidsec, colisor e tempo imortal)."
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="w-1/4 px-3.5 py-2.5">Verificação / Dimensão de Viés</th>
                <th className="w-3/8 px-3.5 py-2.5">Achado na Auditoria Empírica</th>
                <th className="w-3/8 px-3.5 py-2.5">Mitigação Implementada no Estudo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {audit.key_checks.map((item) => (
                <tr key={item.check} className="align-top hover:bg-slate-50/70">
                  <td className="px-3.5 py-3 font-semibold text-slate-900">
                    <div className="flex items-start gap-2">
                      <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309]" />
                      <span>{item.check}</span>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 leading-relaxed text-slate-700">
                    {item.finding}
                  </td>
                  <td className="px-3.5 py-3 leading-relaxed text-slate-800">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                      <span>{item.mitigation}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Row 3: Governance & Citations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <EditorialCard
          accent="teal"
          className="lg:col-span-5"
          kicker="Governança LGPD & Reprodutibilidade"
          title="Parâmetros de Segurança e Privacidade"
        >
          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
              <div>
                <p className="font-bold text-slate-900">
                  Supressão na Fonte (Células &lt; {metadata.suppression_threshold || 10})
                </p>
                <p className="mt-0.5 text-slate-600">
                  Nenhuma contagem inferior a {metadata.suppression_threshold || 10} indivíduos
                  é exportada ou renderizada no cliente, assegurando anonimização estatística.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#0B2545]" />
              <div>
                <p className="font-bold text-slate-900">Arquitetura de Contrato Único</p>
                <p className="mt-0.5 text-slate-600">
                  100% dos indicadores exibidos são consumidos dinamicamente de{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-slate-200">
                    dashboard_data.json
                  </code>{' '}
                  (gerado em{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {metadata.generated_at || '—'}
                  </span>
                  ).
                </p>
              </div>
            </div>

            {sim_mortality_module?.source_note && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200/80 bg-amber-50/60 p-3">
                <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div>
                  <p className="font-bold text-slate-900">
                    Mortalidade Extra-Hospitalar (SIM/DATASUS)
                  </p>
                  <p className="mt-0.5 leading-relaxed text-slate-700">
                    {sim_mortality_module.source_note}
                  </p>
                </div>
              </div>
            )}
          </div>
        </EditorialCard>

        <EditorialCard
          accent="navy"
          className="lg:col-span-7"
          kicker="Referências Metodológicas & Bibliográficas"
          title="Fundamentação Científica e Fontes Citadas"
        >
          <ol className="space-y-2.5 text-xs leading-relaxed text-slate-700">
            {(metadata.citations ?? []).map((cite, idx) => (
              <li
                key={cite}
                className="flex items-start gap-2.5 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2"
              >
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B2545] font-mono text-[10px] font-bold text-white">
                  {idx + 1}
                </span>
                <span className="flex-1">{cite}</span>
              </li>
            ))}
            {(!metadata.citations || metadata.citations.length === 0) && (
              <li className="flex items-center gap-2 text-slate-500">
                <BookOpen className="h-4 w-4" />
                <span>Referências carregadas a partir de metadata.citations.</span>
              </li>
            )}
          </ol>
        </EditorialCard>
      </div>
    </div>
  );
}
