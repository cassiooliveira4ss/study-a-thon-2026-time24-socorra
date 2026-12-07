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
    <section className="relative overflow-hidden rounded-[28px] border border-[#7084ff]/30 bg-[linear-gradient(130deg,rgba(64,91,255,0.20)_0%,rgba(20,20,24,0.96)_48%,rgba(14,14,14,0.98)_100%)] px-6 py-6 text-white shadow-[0_12px_40px_rgba(0,0,0,0.45),0_0_36px_rgba(64,91,255,0.14)] sm:px-8 sm:py-7">
      {/* Subtle ambient glow layers */}
      <div className="pointer-events-none absolute -top-20 -left-16 h-56 w-56 rounded-full bg-[#405bff]/20 blur-[90px]" />
      <div className="pointer-events-none absolute -right-12 -bottom-20 h-48 w-48 rounded-full bg-[#3dd6f5]/10 blur-[85px]" />

      <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left: Narrative Centerpiece */}
        <div className="flex min-w-0 flex-col gap-3.5 lg:col-span-8">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#405bff]/20 px-3.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#b4c0ff] ring-1 ring-inset ring-[#7084ff]/45">
            <Sparkles className="h-3 w-3 shrink-0 text-[#3dd6f5]" />
            {actLabel}
          </span>

          <p className="max-w-[58ch] text-[18px] font-medium leading-[1.4] tracking-[-0.02em] text-white sm:text-[21px] lg:text-[22px]">
            {headline}
          </p>

          {(onToggleMode || (presentationMode && hiddenBlocksNote)) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {onToggleMode && (
                <button
                  type="button"
                  onClick={onToggleMode}
                  className="inline-flex items-center gap-1.5 rounded-[30px] border border-[#7084ff]/50 bg-[#405bff]/10 px-4 py-1.5 text-xs font-semibold text-[#b4c0ff] transition-all duration-200 hover:bg-[#405bff]/25 hover:text-white"
                  title="Alternar entre Modo Apresentação (enxuto) e Modo Completo (técnico)"
                >
                  {presentationMode ? (
                    <>
                      <Layers className="h-3.5 w-3.5 text-[#3dd6f5]" />
                      Ver detalhes técnicos
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#3dd6f5]" />
                      Voltar ao modo apresentação
                    </>
                  )}
                </button>
              )}
              {presentationMode && hiddenBlocksNote && (
                <span className="text-xs text-[#c4c7ce]">
                  {hiddenBlocksNote}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Stacked Detail Boxes (one below another) */}
        <div className="flex flex-col gap-2.5 lg:col-span-4 lg:border-l lg:border-white/[0.08] lg:pl-6">
          {highlights.map((h) => (
            <div
              key={h.label}
              className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0e0e0e]/75 py-2.5 pr-4 pl-[18px] backdrop-blur-md transition-colors hover:border-[#3dd6f5]/35"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-[#7084ff] to-[#3dd6f5]"
              />
              <div className="font-mono text-[11px] uppercase tracking-[0.11em] text-[#c4c7ce]">
                {h.label}
              </div>
              <div className="mt-0.5 font-mono text-[13.5px] font-semibold leading-snug text-[#3dd6f5]">
                {h.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
