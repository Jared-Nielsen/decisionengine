import { Sigma } from 'lucide-react';
import { useReference } from './ReferenceContext';

interface FormulaIconProps {
  /** vizId conventionally formatted as `<app>:<viz>` (eg `refinery-lp:objective-contour`). */
  vizId: string;
  className?: string;
  /** Override hover title. */
  title?: string;
}

/**
 * Small Σ button that opens the Reference panel scoped to a single
 * visualization. Drop it into the header of every viz card.
 */
export function FormulaIcon({ vizId, className, title }: FormulaIconProps) {
  const { openFormulasForViz } = useReference();
  return (
    <button
      type="button"
      onClick={() => openFormulasForViz(vizId)}
      title={title ?? 'Formulas for this visualization'}
      aria-label={title ?? 'Open formula reference for this visualization'}
      className={[
        'inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-900/70 text-slate-400 transition',
        'hover:border-amber-400/50 hover:bg-ink-800 hover:text-amber-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50',
        className ?? '',
      ].join(' ')}
    >
      <Sigma className="h-3.5 w-3.5" />
    </button>
  );
}
