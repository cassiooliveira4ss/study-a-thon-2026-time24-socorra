import {
  Activity,
  Ambulance,
  BookOpen,
  Calculator,
  Eye,
  FileCheck2,
  Flag,
  Layers,
  Map,
  TrendingUp,
} from 'lucide-react';
import type { DashboardMetadata, DashboardTabId } from '../../types/dashboard';
import { cn } from '../../utils/formatters';

interface HeaderProps {
  metadata: DashboardMetadata;
  activeTab: DashboardTabId;
  presentationMode: boolean;
  onTogglePresentationMode: () => void;
  onSelectTab: (tab: DashboardTabId) => void;
}

const TABS: Array<{
  id: DashboardTabId;
  shortLabel: string;
  label: string;
  shortcut: string;
  icon: typeof Activity;
}> = [
  {
    id: 'study',
    shortLabel: 'Visão Geral',
    label: 'Visão Geral',
    shortcut: '1',
    icon: BookOpen,
  },
  {
    id: 'overview',
    shortLabel: 'Prematuro',
    label: 'IAM Prematuro',
    shortcut: '2',
    icon: Activity,
  },
  {
    id: 'geography',
    shortLabel: 'Mapa',
    label: 'Mapa Brasil',
    shortcut: '3',
    icon: Map,
  },
  {
    id: 'urgency',
    shortLabel: 'Custos',
    label: 'Custos SUS',
    shortcut: '4',
    icon: Ambulance,
  },
  {
    id: 'evidence',
    shortLabel: '1 Ano',
    label: 'Desfechos 1 Ano',
    shortcut: '5',
    icon: TrendingUp,
  },
  {
    id: 'simulator',
    shortLabel: 'Risco',
    label: 'Risco na Alta',
    shortcut: '6',
    icon: Calculator,
  },
  {
    id: 'conclusions',
    shortLabel: 'Conclusões',
    label: 'Conclusões',
    shortcut: '7',
    icon: Flag,
  },
  {
    id: 'audit',
    shortLabel: 'Auditoria',
    label: 'Auditoria',
    shortcut: '8',
    icon: FileCheck2,
  },
];

export function Header({
  activeTab,
  presentationMode,
  onTogglePresentationMode,
  onSelectTab,
}: HeaderProps) {
  return (
    <header className="sticky top-3 z-40 px-3 sm:px-6">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2.5 rounded-[60px] border border-white/10 bg-[#191919]/90 px-3.5 py-2 shadow-[0_8px_28px_rgba(0,0,0,0.6),0_0_32px_rgba(64,91,255,0.16)] backdrop-blur-xl sm:px-5">
        {/* Left: Brand mark */}
        <div className="flex items-center gap-2.5 pl-1">
          <span className="relative flex h-2.5 w-2.5 items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-full bg-[#405bff] animate-signal-pulse" />
          </span>
          <span className="text-sm font-semibold tracking-[-0.02em] text-white sm:text-[15px]">
            Radar Pós-IAM
          </span>
          <span className="hidden rounded-[30px] border border-[#7084ff]/35 bg-[#405bff]/15 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#9aa8ff] sm:inline-flex">
            TIME 24
          </span>
        </div>

        {/* Center: Segmented Tab Control */}
        <nav
          aria-label="Navegação principal do observatório"
          className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-[30px] border border-white/[0.07] bg-[#0e0e0e]/80 p-1 lg:order-2 lg:w-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  'group inline-flex shrink-0 items-center gap-1.5 rounded-[30px] px-2.5 py-1.5 text-xs font-medium transition-all duration-200',
                  isActive
                    ? 'bg-[#405bff]/20 text-white ring-1 ring-inset ring-[#7084ff]/50 shadow-[0_0_18px_rgba(64,91,255,0.28)]'
                    : 'text-[#c4c7ce] hover:bg-white/[0.05] hover:text-white'
                )}
              >
                {isActive ? (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#405bff] shadow-[0_0_10px_#405bff] animate-signal-pulse" />
                ) : (
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#9ca0a8] transition-colors group-hover:text-white" />
                )}
                <span className="hidden xl:inline">{tab.label}</span>
                <span className="xl:hidden">{tab.shortLabel}</span>
                <kbd
                  className={cn(
                    'hidden rounded-full px-1.5 py-0.2 font-mono text-[10.5px] sm:inline-block',
                    isActive
                      ? 'bg-[#405bff]/30 text-[#e2e4e9]'
                      : 'bg-[#191919] text-[#9ca0a8] group-hover:text-[#c4c7ce]'
                  )}
                >
                  {tab.shortcut}
                </kbd>
              </button>
            );
          })}
        </nav>

        {/* Right: Primary Voltage Blue CTA */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
          <button
            type="button"
            onClick={onTogglePresentationMode}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[30px] px-3.5 py-2 text-xs font-semibold transition-all duration-200',
              presentationMode
                ? 'bg-[#405bff] text-white shadow-[0_0_20px_rgba(64,91,255,0.45)] hover:bg-[#546dff]'
                : 'border border-[#7084ff] bg-transparent text-[#9aa8ff] hover:bg-[#405bff]/20 hover:text-white'
            )}
            title="Atalho: tecla P"
          >
            {presentationMode ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Modo Apresentação · P</span>
                <span className="sm:hidden">Essencial · P</span>
              </>
            ) : (
              <>
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Modo Técnico · P</span>
                <span className="sm:hidden">Técnico · P</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
