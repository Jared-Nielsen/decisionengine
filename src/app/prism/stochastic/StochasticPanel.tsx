// =============================================================================
// StochasticPanel  —  drop-in replacement for the per-page Panel components
// in src/app/prism/stochastic/pages/. Identical visual contract to the
// MarginIntelligence Panel: title, optional subtitle/icon, a `right` slot,
// children, and the standard reference icon trio (Explain / Data Sources /
// Formulas) when a vizId is provided.
// =============================================================================
import type { ReactNode } from 'react';
import { DataSourceIcon, ExplainButton, FormulaIcon } from '../reference';

interface StochasticPanelProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  /** Stable vizId — wires up the Explain / Data / Formula trio. */
  vizId?: string;
  /** Extra right-side content rendered before the icon trio. */
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function StochasticPanel({
  title,
  subtitle,
  icon,
  vizId,
  right,
  children,
  className = '',
}: StochasticPanelProps) {
  return (
    <section className={`rounded-xl border border-ink-700 bg-ink-900/60 p-4 ${className}`}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          {icon && <div className="mt-0.5 text-amber-400">{icon}</div>}
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
              {title}
            </div>
            {subtitle && (
              <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {right && <div className="text-[11px] text-slate-400">{right}</div>}
          {vizId && (
            <>
              <ExplainButton vizId={vizId} />
              <DataSourceIcon vizId={vizId} />
              <FormulaIcon vizId={vizId} />
            </>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}
