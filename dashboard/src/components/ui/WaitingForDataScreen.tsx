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
    <div className="relative min-h-screen overflow-hidden bg-[#0e0e0e] text-white">
      <div className="cockpit-grid-bg pointer-events-none fixed inset-0 z-0" />
      <header className="relative z-10 border-b border-white/10 bg-[#191919]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-[30px] border border-[#7084ff]/40 bg-[#405bff]/20 px-3 py-1 font-mono text-[11px] font-medium tracking-wider text-[#b4c0ff]">
              STUDY-A-THON DASA 2026 · TIME 24 — 24 SOCORRA!
            </span>
            <span className="text-xs font-medium text-[#a7a9ac]">
              Cássio Oliveira Cardoso (FMUSP) · Evandro Rorato Maciel Neubern Souza (FAMEMA)
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/35 bg-[#3dd6f5]/10 px-3 py-1 text-[11px] font-medium text-[#3dd6f5]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Zero dados simulados / contrato estrito JSON
          </span>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-6 py-16">
        <div className="cockpit-card overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#405bff] via-[#7084ff] to-[#3dd6f5]" />
          <div className="p-8">
            <div className="flex items-start gap-4">
              <div
                className={
                  isError
                    ? 'rounded-2xl border border-rose-400/30 bg-rose-500/15 p-3 text-rose-300'
                    : 'rounded-2xl border border-[#7084ff]/35 bg-[#405bff]/15 p-3 text-[#7084ff]'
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
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7084ff]">
                  Radar Pós-IAM Brasil · Integração de Pipeline RWE
                </p>
                <h1 className="mt-1 text-2xl font-medium tracking-tight text-white">
                  {isLoading
                    ? 'Carregando base estatística oficial...'
                    : isError
                      ? 'Falha na validação do contrato JSON'
                      : 'Aguardando exportação oficial do pipeline estatístico'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#d1d3d4]">
                  {isLoading
                    ? `Lendo e validando os 14 blocos analíticos de ${dataUrl} conforme docs/dashboard_schema.json.`
                    : 'Por rigor científico e governança RWE, este painel nunca exibe estimativas inventadas ou hardcodadas. Todos os indicadores, mapas, curvas Kaplan-Meier, modelos causais e coeficientes da calculadora são carregados exclusivamente do JSON oficial exportado pelo pipeline estatístico.'}
                </p>
              </div>
            </div>

            {errorMessage && !isLoading && (
              <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-200">
                <span className="font-bold">Diagnóstico: </span>
                <span className="font-mono">{errorMessage}</span>
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-white/10 bg-[#0e0e0e]/70 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#d1d3d4]">
                <FileJson className="h-4 w-4 text-[#7084ff]" />
                <span>Endpoint esperado:</span>
                <code className="rounded-lg border border-white/10 bg-[#191919] px-2 py-0.5 font-mono text-[11.5px] text-[#3dd6f5]">
                  dashboard/public/data/dashboard_data.json
                </code>
              </div>
              <p className="mt-3 font-mono text-[10.5px] uppercase tracking-wider text-[#a7a9ac]">
                14 seções validadas pelo contrato docs/dashboard_schema.json
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EXPECTED_SECTIONS.map((section) => (
                  <span
                    key={section}
                    className="rounded-[30px] border border-white/10 bg-[#191919] px-2.5 py-0.5 font-mono text-[11px] text-[#a7a9ac]"
                  >
                    {section}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#a7a9ac]">
                Assim que o arquivo real estiver presente em{' '}
                <code className="font-mono text-[#d1d3d4]">public/data/dashboard_data.json</code>,
                clique ao lado para atualizar.
              </p>
              <button
                type="button"
                onClick={onReload}
                className="inline-flex items-center gap-2 rounded-[30px] bg-[#405bff] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(64,91,255,0.45)] transition-colors hover:bg-[#546dff]"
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
