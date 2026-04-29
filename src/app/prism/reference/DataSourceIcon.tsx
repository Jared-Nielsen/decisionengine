import { Database } from 'lucide-react';
import { useReference } from './ReferenceContext';
import { findVizFormulas } from './formulas';

interface DataSourceIconProps {
  /** vizId conventionally formatted as `<app>:<viz>`. */
  vizId: string;
  className?: string;
  /** Override hover title. */
  title?: string;
}

/**
 * Small database button that opens the Reference panel scoped to the data
 * sources linked to a single visualization. Drop it into the header of every
 * viz card next to <FormulaIcon/>.
 *
 * The viz→sources mapping comes from `VizFormulaSet.dataSourceIds` on the
 * registered formula set. If a viz has no linked sources the button falls
 * back to opening the unscoped Data Sources list.
 */
export function DataSourceIcon({ vizId, className, title }: DataSourceIconProps) {
  const { openDataSourcesForViz, openDataSources } = useReference();
  const set = findVizFormulas(vizId);
  const ids = set?.dataSourceIds ?? [];
  const label = set?.label;

  return (
    <button
      type="button"
      onClick={() => {
        if (ids.length > 0) {
          openDataSourcesForViz(vizId, ids, label);
        } else {
          openDataSources();
        }
      }}
      title={
        title ??
        (ids.length > 0
          ? `Data sources for this visualization (${ids.length})`
          : 'Open data sources registry')
      }
      aria-label={title ?? 'Open data source reference for this visualization'}
      className={[
        'inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-900/70 text-slate-400 transition',
        'hover:border-cyan-400/50 hover:bg-ink-800 hover:text-cyan-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50',
        className ?? '',
      ].join(' ')}
    >
      <Database className="h-3.5 w-3.5" />
    </button>
  );
}
