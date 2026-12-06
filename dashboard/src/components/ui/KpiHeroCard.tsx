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
  navy: 'bg-[#0B2545]',
  crimson: 'bg-[#B91C1C]',
  teal: 'bg-[#0F766E]',
  cobalt: 'bg-[#1D4ED8]',
};

const VALUE_COLOR: Record<KpiHeroCardProps['accent'], string> = {
  navy: 'text-[#0B2545]',
  crimson: 'text-[#B91C1C]',
  teal: 'text-[#0F766E]',
  cobalt: 'text-[#1D4ED8]',
};

const BADGE_STYLE: Record<NonNullable<KpiHeroCardProps['badgeTone']>, string> = {
  crimson: 'bg-red-50 text-[#B91C1C] border-red-200/80',
  teal: 'bg-teal-50 text-[#0F766E] border-teal-200/80',
  cobalt: 'bg-blue-50 text-[#1D4ED8] border-blue-200/80',
  amber: 'bg-amber-50 text-[#B45309] border-amber-200/80',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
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
    <article className="relative overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)]">
      <div className={cn('h-1 w-full', TOP_BAR[accent])} />
      <div className="flex h-full flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              {kicker}
            </p>
            {icon && <div className="text-slate-400">{icon}</div>}
          </div>

          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              className={cn(
                'font-mono text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[31px]',
                VALUE_COLOR[accent]
              )}
            >
              {value}
            </span>
            {unit && (
              <span className="text-xs font-semibold text-slate-500">{unit}</span>
            )}
          </div>

          {badge && (
            <div className="mt-2.5">
              <span
                className={cn(
                  'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11.5px] font-semibold tabular-nums',
                  BADGE_STYLE[badgeTone]
                )}
              >
                {badge}
              </span>
            </div>
          )}

          <p className="mt-2.5 text-[12.5px] leading-snug text-slate-700">{subtext}</p>
        </div>

        {footnote && (
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-500">
            {footnote}
          </p>
        )}
      </div>
    </article>
  );
}
