import { useMemo } from 'react';
import { Atom } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface H2BalanceMiniProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

interface Node {
  id: string;
  label: string;
  rate: number;
  side: 'supply' | 'demand';
}

export function H2BalanceMini({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: H2BalanceMiniProps) {
  const { supply, demand, supplyTotal, demandTotal, balance } = useMemo(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 17) | 0;
    const rng = makeRng(seed);
    const supplyNodes: Node[] = [
      { id: 'smr',   label: 'SMR Unit',   rate: 60 + rng() * 30, side: 'supply' },
      { id: 'ccr',   label: 'CCR Off-gas', rate: 18 + rng() * 12, side: 'supply' },
      { id: 'imp',   label: 'Pipeline Imp', rate: 8 + rng() * 8,  side: 'supply' },
    ];
    const demandNodes: Node[] = [
      { id: 'hds',   label: 'Hydrotreaters', rate: 35 + rng() * 18, side: 'demand' },
      { id: 'hck',   label: 'Hydrocracker',  rate: 28 + rng() * 14, side: 'demand' },
      { id: 'iso',   label: 'Isom / Sat-gas',rate: 10 + rng() * 6,  side: 'demand' },
    ];
    const sT = supplyNodes.reduce((a, n) => a + n.rate, 0);
    const dT = demandNodes.reduce((a, n) => a + n.rate, 0);
    return {
      supply: supplyNodes,
      demand: demandNodes,
      supplyTotal: sT,
      demandTotal: dT,
      balance: sT - dT,
    };
  }, [locationId]);

  const denom = Math.max(supplyTotal, demandTotal) || 1;
  const balanceTone = balance >= 0 ? 'text-emerald-300' : 'text-rose-300';

  return (
    <WidgetCard
      title="H2 Balance"
      subtitle="Hydrogen supply vs demand · MMscf/d"
      icon={Atom}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className={['font-mono text-[11px] tabular-nums', balanceTone].join(' ')}>
          {balance >= 0 ? '+' : ''}
          {balance.toFixed(1)}
        </span>
      }
    >
      <div className={['grid grid-cols-2 gap-3', compact ? '' : 'gap-4'].join(' ')}>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <span>Supply</span>
            <span className="font-mono text-emerald-300">{supplyTotal.toFixed(1)}</span>
          </div>
          <ul className="flex flex-col gap-1">
            {supply.map((n) => (
              <NodeBar key={n.id} node={n} denom={denom} tone="emerald" compact={compact} />
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <span>Demand</span>
            <span className="font-mono text-amber-300">{demandTotal.toFixed(1)}</span>
          </div>
          <ul className="flex flex-col gap-1">
            {demand.map((n) => (
              <NodeBar key={n.id} node={n} denom={denom} tone="amber" compact={compact} />
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-2 rounded-md border border-ink-700 bg-ink-850 px-2 py-1.5 text-[10px] text-slate-400">
        Net balance:{' '}
        <span className={['font-mono font-semibold', balanceTone].join(' ')}>
          {balance >= 0 ? 'surplus ' : 'deficit '}
          {Math.abs(balance).toFixed(1)} MMscf/d
        </span>
      </div>
    </WidgetCard>
  );
}

function NodeBar({
  node,
  denom,
  tone,
  compact,
}: {
  node: Node;
  denom: number;
  tone: 'emerald' | 'amber';
  compact: boolean;
}) {
  const pct = (node.rate / denom) * 100;
  const grad = tone === 'emerald'
    ? 'from-emerald-500/70 to-emerald-300'
    : 'from-amber-500/70 to-amber-300';
  return (
    <li>
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className={compact ? 'truncate' : ''}>{node.label}</span>
        <span className="font-mono text-slate-300">{node.rate.toFixed(1)}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-850 mt-0.5">
        <div className={['h-full bg-gradient-to-r', grad].join(' ')} style={{ width: `${pct}%` }} />
      </div>
    </li>
  );
}
