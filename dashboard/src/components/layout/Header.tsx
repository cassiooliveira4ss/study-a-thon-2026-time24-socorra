import {
  Activity,
  Ambulance,
  Eye,
  FileCheck2,
  Layers,
  Map,
  ShieldCheck,
  SlidersHorizontal,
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
    id: 'overview',
    shortLabel: 'IAM Prematuro',
    label: 'IAM Prematuro & Equidade',
    shortcut: '1',
    icon: Activity,
  },
  {
    id: 'geography',
    shortLabel: 'Mapa Brasil',
    label: 'Mapa da Desigualdade',
    shortcut: '2',
    icon: Map,
  },
  {
    id: 'urgency',
    shortLabel: 'Custos SUS',
    label: 'Urgência & Custos SUS',
    shortcut: '3',
    icon: Ambulance,
  },
  {
    id: 'evidence',
    shortLabel: 'Impacto 1 Ano',
    label: 'Impacto em 1 Ano',
    shortcut: '4',
    icon: TrendingUp,
  },
  {
    id: 'simulator',
    shortLabel: 'Simulador SUS',
    label: 'Simulador SUS & Risco',
    shortcut: '5',
    icon: SlidersHorizontal,
  },
  {
    id: 'audit',
    shortLabel: 'Auditoria',
    label: 'Auditoria Técnica',
    shortcut: '6',
    icon: FileCheck2,
  },
];

export function Header({
  metadata,
  activeTab,
  presentationMode,
  onTogglePresentationMode,
  onSelectTab,
}: HeaderProps) {
  const suppression = metadata.suppression_threshold || 10;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      {/* Top editorial masthead bar */}
      <div className="border-b border-slate-100 bg-[#0B2545] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center rounded bg-white/15 px-2 py-0.5 font-mono text-[10.5px] font-bold tracking-[0.08em] text-white">
              STUDY-A-THON DASA 2026 · TIME 24 — 24 SOCORRA!
            </span>
            <span className="hidden text-[11.5px] text-slate-200 md:inline">
              {metadata.authors && metadata.authors.length > 0
                ? metadata.authors
                    .map((a) => `${a.name} · ${a.institution}`)
                    .join('  |  ')
                : 'Cássio Oliveira Cardoso · FMUSP  |  Evandro Rorato Maciel Neubern Souza · FAMEMA'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePresentationMode}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold transition ring-1 ring-inset',
                presentationMode
                  ? 'bg-amber-400/20 text-amber-200 ring-amber-300/40 hover:bg-amber-400/30'
                  : 'bg-white/10 text-slate-200 ring-white/20 hover:bg-white/20'
              )}
              title="Atalho: tecla P"
            >
              {presentationMode ? (
                <>
                  <Eye className="h-3 w-3" />
                  Modo Apresentação (Essencial) · P
                </>
              ) : (
                <>
                  <Layers className="h-3 w-3" />
                  Modo Completo (Técnico) · P
                </>
              )}
            </button>
            <span className="hidden items-center gap-1.5 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-teal-200 ring-1 ring-inset ring-teal-400/30 sm:inline-flex">
              <ShieldCheck className="h-3 w-3" />
              Censura {metadata.administrative_censoring || 'ago/2025'} · Células &lt;
              {suppression} suprimidas
            </span>
          </div>
        </div>
      </div>

      {/* Title & Instant 5-Tab Bar */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <div className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-xl font-extrabold tracking-[-0.025em] text-[#0B2545] sm:text-2xl">
                Radar Pós-IAM Brasil
              </h1>
              {metadata.cohort_window && (
                <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                  Coorte {metadata.cohort_window} · Landmark {metadata.landmark_days || 90}d
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 sm:text-[13px]">
              {metadata.subtitle ||
                'Evidência de Mundo Real (RWE) sobre IAM Prematuro, Iniquidade Territorial e Lacuna de Prevenção Secundária no SUS'}
            </p>
          </div>

          <nav
            aria-label="Navegação principal do observatório"
            className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0"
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
                    'group inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-[#0B2545] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-teal-300' : 'text-slate-400 group-hover:text-slate-600'
                    )}
                  />
                  <span className="hidden xl:inline">{tab.label}</span>
                  <span className="xl:hidden">{tab.shortLabel}</span>
                  <kbd
                    className={cn(
                      'hidden rounded px-1 py-0.2 font-mono text-[10px] sm:inline-block',
                      isActive
                        ? 'bg-white/15 text-slate-200'
                        : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                    )}
                  >
                    {tab.shortcut}
                  </kbd>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
