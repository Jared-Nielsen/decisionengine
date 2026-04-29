import { useEffect, useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface MarketTickerProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

interface TickerSymbol {
  sym: string;
  label: string;
  base: number;
  unit: string;
}

const SYMBOLS: TickerSymbol[] = [
  { sym: 'WTI',  label: 'WTI Crude',     base: 78.45, unit: '/bbl' },
  { sym: 'BRT',  label: 'Brent Crude',   base: 82.10, unit: '/bbl' },
  { sym: 'NG',   label: 'Henry Hub',     base: 2.95,  unit: '/MMBtu' },
  { sym: 'RBOB', label: 'RBOB Gasoline', base: 2.41,  unit: '/gal' },
  { sym: 'ULSD', label: 'ULSD Diesel',   base: 2.62,  unit: '/gal' },
  { sym: 'JET',  label: 'Jet Fuel',      base: 2.73,  unit: '/gal' },
];

export function MarketTicker({ compact = false, highlighted = false }: MarketTickerProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 4000);
    return () => window.clearInterval(id);
  }, []);

  const rows = useMemo(() => {
    const rng = makeRng(2104 + tick);
    return SYMBOLS.map((s) => {
      const drift = (rng() - 0.5) * 0.04;
      const value = s.base * (1 + drift);
      const delta = drift * 100;
      return { ...s, value, delta };
    });
  }, [tick]);

  return (
    <WidgetCard
      title="Market Ticker"
      subtitle="Spot energy benchmarks · 4s refresh"
      icon={TrendingUp}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          live
        </span>
      }
    >
      <ul className={['flex flex-col', compact ? 'gap-1' : 'gap-1.5'].join(' ')}>
        {rows.map((r) => {
          const up = r.delta >= 0;
          return (
            <li
              key={r.sym}
              className="flex items-center justify-between gap-2 rounded-md border border-ink-700 bg-ink-850 px-2 py-1.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                  {r.sym}
                </span>
                <span className={['truncate text-slate-300', compact ? 'text-[11px]' : 'text-xs'].join(' ')}>
                  {r.label}
                </span>
              </div>
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className={['font-mono font-semibold tabular-nums text-white', compact ? 'text-[11px]' : 'text-xs'].join(' ')}>
                  ${r.value.toFixed(r.base < 10 ? 3 : 2)}
                  <span className="ml-0.5 font-sans text-[9px] font-normal text-slate-500">{r.unit}</span>
                </span>
                <span
                  className={[
                    'inline-flex w-14 items-center justify-end font-mono text-[10px]',
                    up ? 'text-emerald-300' : 'text-rose-300',
                  ].join(' ')}
                >
                  {up ? '+' : ''}
                  {r.delta.toFixed(2)}%
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </WidgetCard>
  );
}
