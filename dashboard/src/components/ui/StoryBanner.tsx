import { Eye, Layers, Sparkles } from 'lucide-react';

interface StoryBannerProps {
  actLabel: string;
  headline: string;
  highlights: Array<{ label: string; value: string }>;
  presentationMode: boolean;
  onToggleMode?: () => void;
  hiddenBlocksNote?: string;
}

export function StoryBanner({
  actLabel,
  headline,
  highlights,
  presentationMode,
  onToggleMode,
  hiddenBlocksNote,
}: StoryBannerProps) {
  return (
    <section className="rounded-xl border border-[#0B2545]/15 bg-gradient-to-r from-[#0B2545] via-[#103159] to-[#0F4C5C] px-5 py-4 text-white shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/20 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-teal-200 ring-1 ring-inset ring-teal-300/30">
              <Sparkles className="h-3 w-3" />
              {actLabel}
            </span>
            {presentationMode && hiddenBlocksNote && (
              <span className="text-[11px] text-slate-300">
                · {hiddenBlocksNote}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold leading-snug text-white sm:text-[15.5px]">
            {headline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {highlights.map((h) => (
            <div
              key={h.label}
              className="rounded-lg bg-white/10 px-3 py-1.5 backdrop-blur-sm ring-1 ring-inset ring-white/15"
            >
              <div className="text-[10px] font-medium uppercase tracking-wide text-slate-300">
                {h.label}
              </div>
              <div className="font-mono text-xs font-bold text-teal-200 sm:text-[13px]">
                {h.value}
              </div>
            </div>
          ))}

          {onToggleMode && (
            <button
              type="button"
              onClick={onToggleMode}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#0B2545] shadow-sm transition hover:bg-teal-50"
              title="Alternar entre Modo Apresentação (enxuto) e Modo Completo (técnico)"
            >
              {presentationMode ? (
                <>
                  <Layers className="h-3.5 w-3.5 text-[#0F766E]" />
                  Ver detalhes técnicos
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#0F766E]" />
                  Voltar ao modo apresentação
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
