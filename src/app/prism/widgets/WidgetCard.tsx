import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface WidgetCardProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  right?: ReactNode;
  children: ReactNode;
  compact?: boolean;
  highlighted?: boolean;
  className?: string;
}

/**
 * Shared chrome for cross-cutting wall widgets.
 *  - Dark ink theme
 *  - Optional `compact` prop reduces padding/spacing for dense wall layouts
 *  - `highlighted` adds an amber ring used by the Mission Control auto-cycle
 */
export function WidgetCard({
  title,
  subtitle,
  icon: Icon,
  right,
  children,
  compact = false,
  highlighted = false,
  className = '',
}: WidgetCardProps) {
  return (
    <section
      className={[
        'flex flex-col overflow-hidden rounded-xl border bg-ink-900/60 backdrop-blur',
        compact ? 'p-3' : 'p-4',
        highlighted
          ? 'border-amber-400/60 shadow-[0_0_0_1px_rgba(251,191,36,0.35),0_8px_30px_rgba(251,191,36,0.08)]'
          : 'border-ink-700',
        'transition-[box-shadow,border-color] duration-300',
        className,
      ].join(' ')}
    >
      <header
        className={[
          'flex items-start justify-between gap-3',
          compact ? 'mb-2' : 'mb-3',
        ].join(' ')}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {Icon && <Icon className={compact ? 'h-3.5 w-3.5 text-amber-300' : 'h-4 w-4 text-amber-300'} />}
            <h3
              className={[
                'truncate font-semibold tracking-tight text-white',
                compact ? 'text-[13px]' : 'text-sm',
              ].join(' ')}
            >
              {title}
            </h3>
          </div>
          {subtitle && !compact && (
            <p className="mt-0.5 truncate text-[11px] text-slate-400">{subtitle}</p>
          )}
        </div>
        {right}
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </section>
  );
}
