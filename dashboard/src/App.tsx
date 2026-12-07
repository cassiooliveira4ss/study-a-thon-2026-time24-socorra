import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Header } from './components/layout/Header';
import { AuditTab } from './components/tabs/AuditTab';
import { ConclusionsTab } from './components/tabs/ConclusionsTab';
import { EvidenceTab } from './components/tabs/EvidenceTab';
import { GeographyTab } from './components/tabs/GeographyTab';
import { OverviewTab } from './components/tabs/OverviewTab';
import { SimulatorTab } from './components/tabs/SimulatorTab';
import { StudyContextTab } from './components/tabs/StudyContextTab';
import { UrgencyCostsTab } from './components/tabs/UrgencyCostsTab';
import { WaitingForDataScreen } from './components/ui/WaitingForDataScreen';
import { useDashboardData } from './hooks/useDashboardData';
import type { DashboardTabId } from './types/dashboard';
import { formatInteger } from './utils/formatters';

const TAB_SHORTCUTS: Record<string, DashboardTabId> = {
  '1': 'study',
  '2': 'overview',
  '3': 'geography',
  '4': 'urgency',
  '5': 'evidence',
  '6': 'simulator',
  '7': 'conclusions',
  '8': 'audit',
};

export function App() {
  const { status, data, errorMessage, dataUrl, reload } = useDashboardData(
    './data/dashboard_data.json'
  );
  const [activeTab, setActiveTab] = useState<DashboardTabId>('study');
  const [presentationMode, setPresentationMode] = useState<boolean>(true);

  // Instant keyboard shortcuts (1-7 tabs, P presentation mode) for live presentation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'p' || e.key === 'P') {
        setPresentationMode((prev) => !prev);
        return;
      }
      const nextTab = TAB_SHORTCUTS[e.key];
      if (nextTab) {
        setActiveTab(nextTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (status !== 'ready' || !data) {
    return (
      <WaitingForDataScreen
        status={status === 'ready' ? 'loading' : status}
        dataUrl={dataUrl}
        errorMessage={errorMessage}
        onReload={reload}
      />
    );
  }

  const suppression = data.metadata.suppression_threshold || 10;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[#0e0e0e] text-white">
      {/* Ambient Neon Control Room Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="cockpit-grid-bg absolute inset-0" />
        <div className="animate-ambient-orb absolute -top-44 left-1/4 h-[460px] w-[460px] rounded-full bg-[#405bff] opacity-[0.16] blur-[140px]" />
        <div
          className="animate-ambient-orb absolute -top-20 right-[12%] h-[360px] w-[360px] rounded-full bg-[#3dd6f5] opacity-[0.10] blur-[130px]"
          style={{ animationDelay: '-4s' }}
        />
      </div>

      <Header
        metadata={data.metadata}
        activeTab={activeTab}
        presentationMode={presentationMode}
        onTogglePresentationMode={() => setPresentationMode((prev) => !prev)}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Two-Line Hero Headline + Telemetry Strip (shown on Tabs 2-7; Tab 1 renders its own centered scroll hero) */}
      {activeTab !== 'study' && (
        <section className="relative z-10 mx-auto w-full max-w-[1400px] px-4 pt-7 pb-2 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-2">
              <p className="font-mono text-[11px] font-normal uppercase tracking-[0.15em] text-[#a7a9ac]">
                STUDY-A-THON DASA 2026 · TIME 24 — PROJETO SOCORRA! · COORTE NEXUS (N ={' '}
                {formatInteger(data.kpis_hero.n_total_iam)})
              </p>
              <h1 className="text-[26px] font-medium leading-[1.06] tracking-[-0.03em] sm:text-[38px]">
                <span className="block text-white">Salvos na urgência do SUS.</span>
                <span className="block bg-gradient-to-r from-[#7084ff] via-[#8ea0ff] to-[#3dd6f5] bg-clip-text text-transparent">
                  Perdidos no abismo pós-alta.
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-[30px] border border-white/10 bg-[#191919]/90 px-3.5 py-1.5 font-mono text-[11px] text-[#d1d3d4]">
                Cássio O. Cardoso · FMUSP &nbsp;|&nbsp; Evandro R. M. N. Souza · FAMEMA
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#3dd6f5]/30 bg-[#3dd6f5]/10 px-3.5 py-1.5 font-mono text-[11px] text-[#3dd6f5]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Censura {data.metadata.administrative_censoring || '2025-08-31'} · Células &lt;
                {suppression} suprimidas
              </span>
            </div>
          </div>
        </section>
      )}

      <main className="relative z-10 mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6">
        <div key={activeTab} className="animate-cockpit-reveal">
          {activeTab === 'study' && (
            <StudyContextTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
          {activeTab === 'overview' && (
            <OverviewTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
            />
          )}
          {activeTab === 'geography' && (
            <GeographyTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
            />
          )}
          {activeTab === 'urgency' && (
            <UrgencyCostsTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
            />
          )}
          {activeTab === 'evidence' && (
            <EvidenceTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
            />
          )}
          {activeTab === 'simulator' && (
            <SimulatorTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
            />
          )}
          {activeTab === 'conclusions' && (
            <ConclusionsTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
          {activeTab === 'audit' && (
            <AuditTab
              data={data}
              presentationMode={presentationMode}
              onToggleMode={() => setPresentationMode((prev) => !prev)}
              onNavigateStudy={() => {
                setActiveTab('study');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </main>

      <footer className="relative z-10 mt-10 border-t border-white/10 bg-[#0e0e0e]/90">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#c4c7ce] sm:px-6">
          <div>
            <span className="font-semibold text-white">
              Radar Pós-IAM Brasil · {data.metadata.team_name || 'Time 24 — 24 socorra!'}
            </span>
            <span className="mx-2 text-[#58595b]">|</span>
            <span className="text-[#e2e4e9]">
              Cássio Oliveira Cardoso (FMUSP) · Evandro Rorato Maciel Neubern Souza (FAMEMA)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11.5px] text-[#c4c7ce]">
            <span>Coorte {data.metadata.cohort_window}</span>
            <span className="text-[#58595b]">·</span>
            <span>Censura {data.metadata.administrative_censoring}</span>
            <span className="text-[#58595b]">·</span>
            <span>Atalhos: teclas 1–8 · P</span>
          </div>
        </div>
        <div className="mx-auto max-w-[1400px] border-t border-white/[0.06] px-4 py-2.5 text-[11.5px] leading-relaxed text-[#9ca0a8] sm:px-6">
          Dados: Nexus Cardiometabólico — Study a thon Dasa Brasil 2026, Precision Data, versão 2026.11, sob Termos de Uso de Dados v1.0 · Ref.: Oliveira JCB et al., Pharmacoepidemiol Drug Saf. 2026;35(6):e70391 (doi:10.1002/pds.70391). Recorte de média/alta complexidade (SIH/SIA-SUS; subpopulação selecionada, não representa toda a população brasileira); resultados exclusivamente agregados com células &lt;10 suprimidas. Uso acadêmico/científico sem fins comerciais.
        </div>
      </footer>
    </div>
  );
}

export default App;
