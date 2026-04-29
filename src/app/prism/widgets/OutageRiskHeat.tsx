import { useMemo } from 'react';
import { Flame } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface OutageRiskHeatProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

const ASSETS = [
  'CDU-1', 'CDU-2', 'VDU-1', 'FCC',  'HCK',  'CCR',
  'ALK',   'ISO',   'HDS',   'SR',   'DCU',  'SMR',
];

const HOURS = ['0h', '4h', '8h', '12h', '16h', '20h', '24h'];

function colorFor(v: number): string {
  // 0..1 from cool to hot
  if (v < 0.2) return '#0e7490';
  if (v < 0.4) return '#0891b2';
  if (v < 0.55) return '#facc15';
  if (v < 0.7) return '#f59e0b';
  if (v < 0.85) return '#f97316';
  return '#ef4444';
}

export function OutageRiskHeat({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: OutageRiskHeatProps) {
  const cells = useMemo(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) | 0;
    const rng = makeRng(seed);
    return ASSETS.map(() =>
      HOURS.map((_, i) => {
        // base risk + slight upward drift through horizon
        const base = rng();
        const drift = i * 0.04;
        return Math.min(0.98, base * 0.7 + drift);
      }),
    );
  }, [locationId]);

  return (
    <WidgetCard
      title="Outage Risk Heat"
      subtitle="24h forward unplanned-outage probability"
      icon={Flame}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="rounded-full border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose-200">
          watch
        </span>
      }
    >
      <div className="overflow-hidden rounded-md border border-ink-700 bg-ink-850/60">
        <div className="grid grid-cols-[3.25rem_1fr] items-center gap-1 px-2 py-1 text-[9px] uppercase tracking-[0.16em] text-slate-500">
          <span>Asset</span>
          <div className="grid grid-cols-7 gap-1">
            {HOURS.map((h) => (
              <span key={h} className="text-center font-mono">{h}</span>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-0.5 px-2 pb-1.5">
          {ASSETS.map((asset, i) => (
            <div key={asset} className="grid grid-cols-[3.25rem_1fr] items-center gap-1">
              <span className={['font-mono text-slate-300', compact ? 'text-[10px]' : 'text-[11px]'].join(' ')}>
                {asset}
              </span>
              <div className="grid grid-cols-7 gap-1">
                {cells[i].map((v, j) => (
                  <div
                    key={j}
                    className="h-3 rounded-sm"
                    style={{
                      backgroundColor: colorFor(v),
                      opacity: 0.55 + 0.45 * v,
                      boxShadow: v > 0.8 ? `0 0 6px ${colorFor(v)}` : undefined,
                    }}
                    title={`${asset} · ${HOURS[j]} · ${(v * 100).toFixed(0)}%`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span>Low</span>
        <div className="flex h-2 flex-1 mx-2 overflow-hidden rounded-full">
          {[0.1, 0.3, 0.5, 0.65, 0.8, 0.95].map((v) => (
            <span key={v} className="flex-1" style={{ background: colorFor(v) }} />
          ))}
        </div>
        <span>High</span>
      </div>
    </WidgetCard>
  );
}
