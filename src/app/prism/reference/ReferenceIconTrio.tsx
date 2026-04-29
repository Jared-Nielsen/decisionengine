// =============================================================================
// ReferenceIconTrio  —  Explain · Data Sources · Formulas, in one shot.
//
// Drop into any visualization card header that doesn't already use the
// shared StochasticPanel / Margin Intelligence Panel (eg. bespoke section
// components written before the trio was standardized).
// =============================================================================
import { DataSourceIcon } from './DataSourceIcon';
import { ExplainButton } from './ExplainPopover';
import { FormulaIcon } from './FormulaIcon';

interface Props {
  vizId: string;
  className?: string;
}

export function ReferenceIconTrio({ vizId, className }: Props) {
  return (
    <div className={['flex items-center gap-2', className ?? ''].join(' ')}>
      <ExplainButton vizId={vizId} />
      <DataSourceIcon vizId={vizId} />
      <FormulaIcon vizId={vizId} />
    </div>
  );
}
