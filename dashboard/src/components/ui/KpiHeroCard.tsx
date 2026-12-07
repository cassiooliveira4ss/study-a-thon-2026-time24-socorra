import type { ReactNode } from 'react';
import { cn } from '../../utils/formatters';

interface KpiHeroCardProps {
  kicker: string;
  value: string;
  unit?: string;
  badge?: string;
  badgeTone?: 'crimson' | 'teal' | 'cobalt' | 'amber' | 'slate';
  subtext: string;
  footnote?: string;
  accent: 'navy' | 'crimson' | 'teal' | 'cobalt';
  icon?: ReactNode;
}

const TOP_BAR: Record<KpiHeroCardProps['accent'], string> = {
  navy: 'bg-gradient-to-r from-[#405bff] to-[#7084ff]',
  cobalt: 'bg-gradient-to-r from-[#7084ff] to-[#3dd6f5]',
  teal: 'bg-gradient-to-r from-[#3dd6f5] to-[#2dd4bf]',
  crimson: 'bg-gradient-to-r from-[#f43f5e] to-[#fb7185]',
};

const VALUE_COLOR: Record<KpiHeroCardProps['accent'], string> = {
  navy: 'text-white',
  cobalt: 'text-[#8ea0ff]',
  teal: 'text-[#3dd6f5]',
  crimson: 'text-[#fb7185]',
};

const BADGE_STYLE: Record<NonNullable<KpiHeroCardProps['badgeTone']>, string> = {
  crimson: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  teal: 'bg-cyan-500/15 text-[#3dd6f5] border-[#3dd6f5]/35',
  cobalt: 'bg-[#405bff]/15 text-[#9aa8ff] border-[#7084ff]/35',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  slate: 'bg-white/[0.06] text-[#d1d3d4] border-white/15',
};

export function KpiHeroCard({
  kicker,
  value,
  unit,
  badge,
  badgeTone = 'slate',
  subtext,
  footnote,
  accent,
  icon,
}: KpiHeroCardProps) {
  return (
    <article className="cockpit-card relative flex h-full flex-col overflow-hidden">
      <div className={cn('h-1 w-full shrink-0', TOP_BAR[accent])} />
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="font-mono text-[11.5px] font-normal uppercase tracking-[0.12em] text-[#c4c7ce]">
              {kicker}
            </p>
            {icon && <div className="text-[#8ea0ff]">{icon}</div>}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              className={cn(
                'font-mono text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[32px]',
                VALUE_COLOR[accent]
              )}
            >
              {value}
            </span>
            {unit && (
              <span className="text-xs font-medium text-[#c4c7ce]">{unit}</span>
            )}
          </div>

          {badge && (
            <div className="mt-3">
              <span
                className={cn(
                  'inline-flex items-center rounded-[30px] border px-2.5 py-0.5 font-mono text-[11.5px] font-medium tabular-nums',
                  BADGE_STYLE[badgeTone]
                )}
              >
                {badge}
              </span>
            </div>
          )}

          <p className="mt-3 text-[13.5px] leading-snug text-[#e2e4e9]">{subtext}</p>
        </div>

        {footnote && (
          <p className="mt-3.5 border-t border-white/[0.08] pt-2.5 text-[12px] font-medium text-[#c4c7ce]">
            {footnote}
          </p>
        )}
      </div>
    </article>
  );
}
