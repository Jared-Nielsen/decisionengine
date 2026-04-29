import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuarter, type Quarter } from './QuarterContext';

const QUARTERS: Quarter[] = [1, 2, 3, 4];

/**
 * Compact Q1-Q4 + year selector. Designed to sit on the right side of a page
 * header (immediately left of a Pop-out button), spanning roughly half the
 * available right-cluster width on lens pages.
 */
export function QuarterSelector({ className }: { className?: string }) {
  const { year, quarter, setQuarter, setYear } = useQuarter();
  const now = new Date();
  const isCurrentYear = year === now.getUTCFullYear();

  return (
    <div
      className={[
        'flex items-center gap-1 rounded-md border border-ink-700 bg-ink-900/60 px-1.5 py-1 text-[11px]',
        className ?? '',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => setYear(year - 1)}
        aria-label="Previous year"
        className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
      >
        <ChevronLeft className="h-3 w-3" />
      </button>
      <span className="px-1 font-mono text-[11px] text-slate-200" aria-live="polite">
        {year}
      </span>
      <button
        type="button"
        onClick={() => setYear(year + 1)}
        disabled={isCurrentYear}
        aria-label="Next year"
        className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400"
      >
        <ChevronRight className="h-3 w-3" />
      </button>
      <span className="mx-1 h-4 w-px bg-ink-700" aria-hidden />
      <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Quarter">
        {QUARTERS.map((q) => {
          const active = q === quarter;
          return (
            <button
              key={q}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setQuarter(q)}
              className={[
                'min-w-[28px] rounded px-1.5 py-0.5 font-mono transition',
                active
                  ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/50'
                  : 'text-slate-400 hover:bg-ink-800 hover:text-amber-200',
              ].join(' ')}
            >
              Q{q}
            </button>
          );
        })}
      </div>
    </div>
  );
}
