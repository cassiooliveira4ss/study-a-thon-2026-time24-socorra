import { Database, FileJson, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { DashboardLoadStatus } from '../../hooks/useDashboardData';

interface WaitingForDataScreenProps {
  status: Exclude<DashboardLoadStatus, 'ready'>;
  dataUrl: string;
  errorMessage: string | null;
  onReload: () => void;
}

const EXPECTED_SECTIONS = [
  'metadata',
  'kpis_hero',
  'data_quality_audit',
  'age_sex_profile',
  'race_equity',
  'geo_region',
  'geo_uf',
  'care_cascade',
  'survival_km',
  'models_forest',
  'iptw_balance',
  'predictive_ml',
  'simulator_params',
  'sim_mortality_module',
];

export function WaitingForDataScreen({
  status,
  dataUrl,
  errorMessage,
  onReload,
}: WaitingForDataScreenProps) {
  const isLoading = status === 'loading';
  const isError = status === 'error';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded bg-[#0B2545] px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider text-white">
              STUDY-A-THON DASA 2026 · TIME 24 — 24 SOCORRA!
            </span>
            <span className="text-xs font-medium text-slate-500">
              Cássio Oliveira Cardoso (FMUSP) · Evandro Rorato Maciel Neubern Souza (FAMEMA)
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-[11px] font-semibold text-[#0F766E]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Zero dados simulados / contrato estrito JSON
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1.5 w-full bg-[#0B2545]" />
          <div className="p-8">
            <div className="flex items-start gap-4">
              <div
                className={
                  isError
                    ? 'rounded-xl bg-red-50 p-3 text-[#B91C1C]'
                    : 'rounded-xl bg-blue-50 p-3 text-[#0B2545]'
                }
              >
                {isLoading ? (
                  <RefreshCw className="h-6 w-6 animate-spin" />
                ) : isError ? (
                  <ShieldAlert className="h-6 w-6" />
                ) : (
                  <Database className="h-6 w-6" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                  Radar Pós-IAM Brasil · Integração de Pipeline RWE
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  {isLoading
                    ? 'Carregando base estatística oficial...'
                    : isError
                      ? 'Falha na validação do contrato JSON'
                      : 'Aguardando exportação oficial do pipeline estatístico'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {isLoading
                    ? `Lendo e validando os 14 blocos analíticos de ${dataUrl} conforme docs/dashboard_schema.json.`
                    : 'Por rigor científico e governança RWE, este painel nunca exibe estimativas inventadas ou hardcodadas. Todos os indicadores, mapas, curvas Kaplan-Meier, modelos causais e coeficientes da calculadora são carregados exclusivamente do JSON oficial exportado pelo pipeline estatístico.'}
                </p>
              </div>
            </div>

            {errorMessage && !isLoading && (
              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-950">
                <span className="font-bold">Diagnóstico: </span>
                <span className="font-mono">{errorMessage}</span>
              </div>
            )}

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <FileJson className="h-4 w-4 text-[#0B2545]" />
                <span>Endpoint esperado:</span>
                <code className="rounded bg-white px-2 py-0.5 font-mono text-[11.5px] text-[#0B2545] ring-1 ring-slate-200">
                  dashboard/public/data/dashboard_data.json
                </code>
              </div>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                14 seções validadas pelo contrato docs/dashboard_schema.json
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EXPECTED_SECTIONS.map((section) => (
                  <span
                    key={section}
                    className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600"
                  >
                    {section}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Assim que o arquivo real estiver presente em{' '}
                <code className="font-mono text-slate-700">public/data/dashboard_data.json</code>,
                clique ao lado para atualizar.
              </p>
              <button
                type="button"
                onClick={onReload}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Verificar novamente
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
