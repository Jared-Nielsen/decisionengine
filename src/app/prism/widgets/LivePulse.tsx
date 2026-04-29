import { useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import {
  buildPulseMetrics,
  pulseValue,
  trendOf,
  type PulseMetric,
  type PulseStatus,
} from './LivePulse.data';

interface LivePulseProps {
  compact?: boolean;
  highlighted?: boolean;
}

const STATUS_RING: Record<PulseStatus, string> = {
  ok: 'border-emerald-400/30 bg-emerald-400/5',
  warn: 'border-amber-400/40 bg-amber-400/5',
  danger: 'border-rose-400/40 bg-rose-400/5',
};

const STATUS_DOT: Record<PulseStatus, string> = {
  ok: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]',
  warn: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]',
  danger: 'bg-rose-400 shadow-[0_0_8px_rgba(244,114,128,0.7)]',
};

const STROKE: Record<PulseStatus, string> = {
  ok: '#34d399',
  warn: '#fbbf24',
  danger: '#fb7185',
};

export function LivePulse({ compact = false, highlighted = false }: LivePulseProps) {
  const metrics = useMemo(() => buildPulseMetrics(), []);
  const [tick, setTick] = useState(0);

  // Every ~3s, advance the tick to refresh the pulsing values.
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 3000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <WidgetCard
      title="Live Pulse"
      subtitle="Enterprise KPIs · refreshed every 3s"
      icon={Activity}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          live
        </span>
      }
    >
      <div
        className={[
          'grid gap-2',
          compact
            ? 'grid-cols-3 sm:grid-cols-6'
            : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
        ].join(' ')}
      >
        {metrics.map((m) => (
          <PulseTile key={m.key} m={m} tick={tick} compact={compact} />
        ))}
      </div>
    </WidgetCard>
  );
}

function PulseTile({
  m,
  tick,
  compact,
}: {
  m: PulseMetric;
  tick: number;
  compact: boolean;
}) {
  const value = pulseValue(m, tick);
  const trend = trendOf(m.spark);
  const trendGood =
    (trend === 'up' && m.goodDirection === 'up') ||
    (trend === 'down' && m.goodDirection === 'down');
  const trendColor =
    trend === 'flat'
      ? 'text-slate-400'
      : trendGood
      ? 'text-emerald-300'
      : 'text-rose-300';

  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;

  return (
    <div
      className={[
        'flex flex-col rounded-lg border px-2.5',
        compact ? 'py-1.5' : 'py-2.5',
        STATUS_RING[m.status],
      ].join(' ')}
    >
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5">
          <span className={['h-1.5 w-1.5 rounded-full', STATUS_DOT[m.status]].join(' ')} />
          <span
            className={[
              'truncate uppercase tracking-[0.14em] text-slate-400',
              compact ? 'text-[9px]' : 'text-[10px]',
            ].join(' ')}
          >
            {m.label}
          </span>
        </div>
        <span className={['inline-flex items-center gap-0.5', compact ? 'text-[9px]' : 'text-[10px]', trendColor].join(' ')}>
          <TrendIcon className="h-2.5 w-2.5" />
          {(m.delta > 0 ? '+' : '') + m.delta.toFixed(1)}%
        </span>
      </div>
      <div
        className={[
          'mt-0.5 font-mono font-semibold tabular-nums text-white',
          compact ? 'text-base leading-5' : 'text-xl leading-6',
        ].join(' ')}
      >
        {m.prefix ?? ''}
        {m.format(value)}
        {m.unit && (
          <span className={['ml-1 font-sans font-normal text-slate-400', compact ? 'text-[9px]' : 'text-[10px]'].join(' ')}>
            {m.unit}
          </span>
        )}
      </div>
      <div className={compact ? 'mt-0.5 h-5' : 'mt-1 h-7'}>
        <Spark values={m.spark} color={STROKE[m.status]} />
      </div>
    </div>
  );
}

function Spark({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 100;
  const h = 100;
  const stride = w / (values.length - 1);
  const pts = values
    .map((v, i) => `${(i * stride).toFixed(2)},${((1 - (v - min) / range) * h).toFixed(2)}`)
    .join(' ');
  const last = values[values.length - 1];
  const lastY = (1 - (last - min) / range) * h;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-full w-full">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={w} cy={lastY} r={2.4} fill={color}>
        <animate attributeName="r" values="2.4;3.6;2.4" dur="2.2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.5;1" dur="2.2s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}
