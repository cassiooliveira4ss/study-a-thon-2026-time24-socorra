import type { ReactNode } from 'react';
import { cn } from '../../utils/formatters';

interface EditorialCardProps {
  title?: string;
  subtitle?: string;
  kicker?: string;
  action?: ReactNode;
  accent?: 'none' | 'navy' | 'crimson' | 'teal' | 'cobalt' | 'amber';
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

const ACCENT_BORDER: Record<NonNullable<EditorialCardProps['accent']>, string> = {
  none: '',
  navy: 'border-t-2 border-t-[#0B2545]',
  crimson: 'border-t-2 border-t-[#B91C1C]',
  teal: 'border-t-2 border-t-[#0F766E]',
  cobalt: 'border-t-2 border-t-[#1D4ED8]',
  amber: 'border-t-2 border-t-[#B45309]',
};

export function EditorialCard({
  title,
  subtitle,
  kicker,
  action,
  accent = 'none',
  className,
  bodyClassName,
  children,
}: EditorialCardProps) {
  return (
    <section
      className={cn(
        'rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        ACCENT_BORDER[accent],
        className
      )}
    >
      {(title || kicker || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            {kicker && (
              <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                {kicker}
              </p>
            )}
            {title && (
              <h2 className="text-[16px] font-bold tracking-[-0.015em] text-slate-900">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}
