import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { useIsPopout, usePopout } from './usePopout';
import { PopoutChrome } from './PopoutChrome';
import { QuarterSelector } from './quarter/QuarterSelector';

interface PageScaffoldProps {
  title: string;
  subtitle?: string;
  highlight?: boolean;
  /**
   * When true (default), render the Q1-Q4 selector to the left of the
   * Pop-out button. Pages without time-bounded data can opt out.
   */
  showQuarterSelector?: boolean;
  /**
   * Extra controls (e.g. Voice tour) rendered in the right header cluster,
   * left of the quarter selector and Pop-out button.
   */
  headerActions?: ReactNode;
  children?: ReactNode;
}

export function PageScaffold({
  title,
  subtitle,
  highlight,
  showQuarterSelector = true,
  headerActions,
  children,
}: PageScaffoldProps) {
  const isPopout = useIsPopout();
  const popOut = usePopout();

  return (
    <div className="flex h-full flex-col">
      {isPopout && <PopoutChrome title={title} />}
      {!isPopout && (
        <div className="flex items-start justify-between gap-4 border-b border-ink-800 px-6 py-5">
          <div className="min-w-0 flex-shrink">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-white">{title}</h1>
              {highlight && (
                <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                  Highest ROI
                </span>
              )}
            </div>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
          </div>
          {/* Right cluster — quarter selector + pop-out, sized up to half the
              page width on lens pages so the selector breathes. */}
          <div className="flex w-full max-w-[50%] flex-shrink-0 items-center justify-end gap-2">
            {showQuarterSelector && <QuarterSelector />}
            {headerActions}
            <button
              type="button"
              onClick={popOut}
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-md border border-ink-600 bg-ink-900/60 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
              title="Open this view in a new window for a second monitor"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Pop out
            </button>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-auto p-6">
        {children ?? <ComingSoon title={title} />}
      </div>
    </div>
  );
}

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-6 ultrawide:grid-cols-8">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-dashed border-ink-700 bg-ink-900/50 p-6 text-sm text-slate-500"
        >
          <div className="mb-2 text-[10px] uppercase tracking-[0.2em] text-slate-600">
            {title} · panel {i + 1}
          </div>
          <div className="h-24 rounded bg-ink-800/40" />
          <div className="mt-3 text-xs text-slate-500">Scaffold placeholder.</div>
        </div>
      ))}
    </div>
  );
}
