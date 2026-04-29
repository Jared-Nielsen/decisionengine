import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Target, TrendingUp } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { buildMarginCapture, type MarginLever } from './MarginCapture.data';

interface MarginCaptureProps {
  compact?: boolean;
  highlighted?: boolean;
}

export function MarginCapture({ compact = false, highlighted = false }: MarginCaptureProps) {
  const data = useMemo(() => buildMarginCapture(), []);
  const gap = data.realized - data.target;
  const dod = data.realized - data.prior;

  // Sort by absolute contribution to surface the top movers.
  const ranked = useMemo(
    () => [...data.levers].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).slice(0, 5),
    [data.levers],
  );
  const maxAbs = Math.max(...ranked.map((l) => Math.abs(l.contribution)));

  return (
    <WidgetCard
      title="Margin Capture"
      subtitle="Realized vs optimum · top 5 levers"
      icon={TrendingUp}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
          {(gap >= 0 ? '+' : '') + gap.toFixed(2)} gap
        </span>
      }
    >
      <div className={['flex flex-col', compact ? 'gap-2' : 'gap-3'].join(' ')}>
        <div className="grid grid-cols-3 gap-2">
          <Stat
            label="Realized"
            value={`$${data.realized.toFixed(2)}`}
            delta={dod}
            tone="white"
            compact={compact}
          />
          <Stat
            label="Target"
            value={`$${data.target.toFixed(2)}`}
            tone="amber"
            compact={compact}
            iconRight={<Target className="h-3 w-3 text-amber-300" />}
          />
          <Stat
            label="Prior 24h"
            value={`$${data.prior.toFixed(2)}`}
            tone="slate"
            compact={compact}
          />
        </div>

        {/* Gap bar — realized vs target */}
        <GapBar realized={data.realized} target={data.target} compact={compact} />

        {/* Stacked attribution */}
        <div className={compact ? 'mt-1' : 'mt-2'}>
          <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-slate-400">
            <span>Attribution · top movers</span>
            <span className="font-mono text-slate-500">$/bbl</span>
          </div>
          <ul className={['flex flex-col', compact ? 'gap-1' : 'gap-1.5'].join(' ')}>
            {ranked.map((l) => (
              <LeverRow key={l.key} lever={l} maxAbs={maxAbs} compact={compact} />
            ))}
          </ul>
        </div>
      </div>
    </WidgetCard>
  );
}

function Stat({
  label,
  value,
  delta,
  tone,
  compact,
  iconRight,
}: {
  label: string;
  value: string;
  delta?: number;
  tone: 'white' | 'amber' | 'slate';
  compact: boolean;
  iconRight?: React.ReactNode;
}) {
  const toneClass =
    tone === 'amber'
      ? 'text-amber-300'
      : tone === 'slate'
      ? 'text-slate-300'
      : 'text-white';
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[9px] uppercase tracking-[0.16em] text-slate-500">{label}</span>
        {iconRight}
      </div>
      <div
        className={[
          'font-mono font-semibold tabular-nums',
          compact ? 'text-sm' : 'text-base',
          toneClass,
        ].join(' ')}
      >
        {value}
      </div>
      {typeof delta === 'number' && (
        <div
          className={[
            'mt-0.5 flex items-center gap-0.5 text-[9px]',
            delta >= 0 ? 'text-emerald-300' : 'text-rose-300',
          ].join(' ')}
        >
          {delta >= 0 ? <ArrowUpRight className="h-2.5 w-2.5" /> : <ArrowDownRight className="h-2.5 w-2.5" />}
          {(delta >= 0 ? '+' : '') + delta.toFixed(2)} vs prior
        </div>
      )}
    </div>
  );
}

function GapBar({ realized, target, compact }: { realized: number; target: number; compact: boolean }) {
  // Map both onto a 0..target+25% scale so the realised bar is short of the target marker.
  const max = target * 1.25;
  const realPct = Math.min(100, (realized / max) * 100);
  const targetPct = Math.min(100, (target / max) * 100);
  return (
    <div>
      <div
        className={[
          'relative w-full overflow-hidden rounded-full border border-ink-700 bg-ink-850',
          compact ? 'h-2' : 'h-3',
        ].join(' ')}
      >
        <div
          className="h-full bg-gradient-to-r from-cyan-500/70 to-cyan-400"
          style={{ width: `${realPct}%` }}
        />
        <div
          className="absolute inset-y-0 w-[2px] bg-amber-300"
          style={{ left: `${targetPct}%`, boxShadow: '0 0 6px rgba(251,191,36,0.7)' }}
          aria-hidden
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
        <span>Realized ${realized.toFixed(2)}</span>
        <span className="text-amber-300">Target ${target.toFixed(2)}</span>
      </div>
    </div>
  );
}

function LeverRow({ lever, maxAbs, compact }: { lever: MarginLever; maxAbs: number; compact: boolean }) {
  const pct = Math.min(100, (Math.abs(lever.contribution) / maxAbs) * 100);
  const isLift = lever.kind === 'lift';
  return (
    <li className="flex items-center gap-2">
      <span className={['flex-shrink-0 truncate', compact ? 'w-28 text-[11px]' : 'w-36 text-xs', 'text-slate-300'].join(' ')}>
        {lever.label}
      </span>
      <div className="relative flex-1">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-850">
          <div
            className={[
              'h-full rounded-full',
              isLift
                ? 'bg-gradient-to-r from-emerald-500/70 to-emerald-300'
                : 'bg-gradient-to-r from-rose-500/70 to-rose-300',
            ].join(' ')}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span
        className={[
          'w-12 text-right font-mono tabular-nums',
          compact ? 'text-[10px]' : 'text-[11px]',
          isLift ? 'text-emerald-300' : 'text-rose-300',
        ].join(' ')}
      >
        {(lever.contribution >= 0 ? '+' : '') + lever.contribution.toFixed(2)}
      </span>
    </li>
  );
}
