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
  navy: 'border-t-2 border-t-[#405bff]',
  crimson: 'border-t-2 border-t-[#fb7185]',
  teal: 'border-t-2 border-t-[#3dd6f5]',
  cobalt: 'border-t-2 border-t-[#7084ff]',
  amber: 'border-t-2 border-t-[#fbbf24]',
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
        'cockpit-card flex h-full flex-col',
        ACCENT_BORDER[accent],
        className
      )}
    >
      {(title || kicker || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            {kicker && (
              <p className="mb-1 font-mono text-[11.5px] font-normal uppercase tracking-[0.14em] text-[#8ea0ff]">
                {kicker}
              </p>
            )}
            {title && (
              <h2 className="text-[17px] font-medium tracking-[-0.02em] text-white sm:text-[18px]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#c4c7ce]">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn('flex-1 p-5 sm:p-6', bodyClassName)}>{children}</div>
    </section>
  );
}
