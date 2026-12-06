import { useEffect, useState } from 'react';
import { Header } from './components/layout/Header';
import { AuditTab } from './components/tabs/AuditTab';
import { EvidenceTab } from './components/tabs/EvidenceTab';
import { GeographyTab } from './components/tabs/GeographyTab';
import { OverviewTab } from './components/tabs/OverviewTab';
import { SimulatorTab } from './components/tabs/SimulatorTab';
import { UrgencyCostsTab } from './components/tabs/UrgencyCostsTab';
import { WaitingForDataScreen } from './components/ui/WaitingForDataScreen';
import { useDashboardData } from './hooks/useDashboardData';
import type { DashboardTabId } from './types/dashboard';

const TAB_SHORTCUTS: Record<string, DashboardTabId> = {
  '1': 'overview',
  '2': 'geography',
  '3': 'urgency',
  '4': 'evidence',
  '5': 'simulator',
  '6': 'audit',
};

export function App() {
  const { status, data, errorMessage, dataUrl, reload } = useDashboardData(
    './data/dashboard_data.json'
  );
  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');
  const [presentationMode, setPresentationMode] = useState<boolean>(true);

  // Instant keyboard shortcuts (1-6 tabs, P presentation mode) for live presentation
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

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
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

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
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
        {activeTab === 'audit' && (
          <AuditTab
            data={data}
            presentationMode={presentationMode}
            onToggleMode={() => setPresentationMode((prev) => !prev)}
          />
        )}
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-[11.5px] text-slate-500 sm:px-6">
          <div>
            <span className="font-bold text-[#0B2545]">
              Radar Pós-IAM Brasil · {data.metadata.team_name || 'Time 24 — 24 socorra!'}
            </span>
            <span className="mx-2 text-slate-300">|</span>
            <span>
              Cássio Oliveira Cardoso (FMUSP) · Evandro Rorato Maciel Neubern Souza (FAMEMA)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span>Coorte {data.metadata.cohort_window}</span>
            <span className="text-slate-300">·</span>
            <span>Censura {data.metadata.administrative_censoring}</span>
            <span className="text-slate-300">·</span>
            <span>Atalhos de aba: teclas 1–6</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
