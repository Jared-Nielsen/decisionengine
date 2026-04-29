import { useMemo } from 'react';
import { Leaf } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface Co2TrajectoryProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

export function Co2Trajectory({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: Co2TrajectoryProps) {
  const { actual, target, projected, gap } = useMemo(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 23) | 0;
    const rng = makeRng(seed);
    const start = 100;
    const horizon = 13; // months 0..12
    const actuals: number[] = [];
    const targets: number[] = [];
    const projections: number[] = [];
    for (let i = 0; i < horizon; i++) {
      // glide path: -3% per month nominal target
      const t = start * Math.pow(0.97, i);
      targets.push(t);
      // actual lags slightly with noise; only first 7 months are 'actual'
      if (i <= 6) {
        const a = start * Math.pow(0.985, i) + (rng() - 0.5) * 1.5;
        actuals.push(a);
      }
      // projection extrapolates from the last actual
      if (i >= 6) {
        const p = (actuals[6] ?? start) * Math.pow(0.97, i - 6);
        projections.push(p);
      }
    }
    return {
      actual: actuals,
      target: targets,
      projected: projections,
      gap: projections[projections.length - 1] - targets[targets.length - 1],
    };
  }, [locationId]);

  // viewBox geometry
  const W = 280;
  const H = 120;
  const padX = 18;
  const padY = 10;
  const horizon = target.length;

  const allValues = [...actual, ...target, ...projected];
  const minV = Math.min(...allValues) * 0.95;
  const maxV = Math.max(...allValues) * 1.02;
  const x = (i: number) => padX + (i / (horizon - 1)) * (W - padX * 2);
  const y = (v: number) => padY + (1 - (v - minV) / (maxV - minV)) * (H - padY * 2);

  const targetPath = target.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const actualPath = actual.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const projectedPath = projected
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(6 + i).toFixed(1)} ${y(v).toFixed(1)}`)
    .join(' ');

  const tone = gap > 1 ? 'rose' : gap < -1 ? 'emerald' : 'amber';
  const toneColor = tone === 'rose' ? '#fb7185' : tone === 'emerald' ? '#34d399' : '#fbbf24';

  return (
    <WidgetCard
      title="CO2 Trajectory"
      subtitle="Index 100 baseline · 12-month glide path"
      icon={Leaf}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className={['font-mono text-[11px] tabular-nums'].join(' ')} style={{ color: toneColor }}>
          {gap >= 0 ? '+' : ''}
          {gap.toFixed(1)} vs target
        </span>
      }
    >
      <div className="rounded-md border border-ink-700 bg-ink-850/60 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
          <defs>
            <linearGradient id="co2-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={toneColor} stopOpacity={0.25} />
              <stop offset="100%" stopColor={toneColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          {/* Y grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((p, i) => (
            <line
              key={i}
              x1={padX}
              x2={W - padX}
              y1={padY + p * (H - padY * 2)}
              y2={padY + p * (H - padY * 2)}
              stroke="#1a2542"
              strokeWidth={0.5}
              strokeDasharray="2 3"
            />
          ))}
          {/* Target path */}
          <path d={targetPath} stroke="#64748b" strokeDasharray="3 3" strokeWidth={1.2} fill="none" />
          {/* Projected band fill */}
          <path
            d={`${projectedPath} L ${x(horizon - 1).toFixed(1)} ${(H - padY).toFixed(1)} L ${x(6).toFixed(1)} ${(H - padY).toFixed(1)} Z`}
            fill="url(#co2-fill)"
          />
          {/* Projected path */}
          <path d={projectedPath} stroke={toneColor} strokeDasharray="4 2" strokeWidth={1.6} fill="none" />
          {/* Actual */}
          <path d={actualPath} stroke="#22d3ee" strokeWidth={2} fill="none" strokeLinecap="round" />
          {actual.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={1.6} fill="#22d3ee" />
          ))}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
        <Legend dotColor="#22d3ee" label="Actual" />
        <Legend dotColor={toneColor} dashed label="Projected" />
        <Legend dotColor="#64748b" dashed label="Target glide path" />
      </div>
    </WidgetCard>
  );
}

function Legend({ dotColor, dashed, label }: { dotColor: string; dashed?: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="h-[2px] w-4"
        style={{
          background: dashed ? `repeating-linear-gradient(90deg, ${dotColor} 0 4px, transparent 4px 7px)` : dotColor,
        }}
      />
      <span>{label}</span>
    </span>
  );
}
