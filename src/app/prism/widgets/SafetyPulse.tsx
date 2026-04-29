import { useMemo } from 'react';
import { ShieldCheck } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface SafetyPulseProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

interface KpiTile {
  label: string;
  value: string;
  delta?: string;
  tone: 'emerald' | 'amber' | 'rose' | 'slate';
}

export function SafetyPulse({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: SafetyPulseProps) {
  const data = useMemo(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 67) | 0;
    const rng = makeRng(seed);
    const daysSinceLti = 100 + Math.floor(rng() * 250);
    const reportedHazards = 4 + Math.floor(rng() * 8);
    const auditScore = 86 + Math.floor(rng() * 12);
    const trifr = (0.4 + rng() * 0.6).toFixed(2);

    // 12-month trend for TRIFR
    const trend: number[] = [];
    let v = 0.7 + rng() * 0.6;
    for (let i = 0; i < 12; i++) {
      v = Math.max(0.2, v + (rng() - 0.55) * 0.12);
      trend.push(v);
    }
    return { daysSinceLti, reportedHazards, auditScore, trifr, trend };
  }, [locationId]);

  const tiles: KpiTile[] = [
    {
      label: 'Days since LTI',
      value: String(data.daysSinceLti),
      tone: data.daysSinceLti > 200 ? 'emerald' : data.daysSinceLti > 90 ? 'amber' : 'rose',
    },
    {
      label: 'TRIFR (TTM)',
      value: data.trifr,
      tone: parseFloat(data.trifr) < 0.6 ? 'emerald' : parseFloat(data.trifr) < 0.8 ? 'amber' : 'rose',
      delta: 'rolling 12-mo',
    },
    {
      label: 'Open hazards',
      value: String(data.reportedHazards),
      tone: data.reportedHazards < 6 ? 'emerald' : 'amber',
      delta: 'this week',
    },
    {
      label: 'Audit score',
      value: `${data.auditScore}%`,
      tone: data.auditScore > 92 ? 'emerald' : 'amber',
      delta: 'last cycle',
    },
  ];

  return (
    <WidgetCard
      title="Safety Pulse"
      subtitle="Process & personnel safety"
      icon={ShieldCheck}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
          green
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((t) => (
          <Tile key={t.label} t={t} compact={compact} />
        ))}
      </div>

      <div className="mt-2 rounded-md border border-ink-700 bg-ink-850/60 p-2">
        <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-slate-500">
          <span>TRIFR trend · 12 months</span>
          <span className="font-mono text-emerald-300">↓ improving</span>
        </div>
        <Spark values={data.trend} />
      </div>
    </WidgetCard>
  );
}

function Tile({ t, compact }: { t: KpiTile; compact: boolean }) {
  const toneClass =
    t.tone === 'emerald'
      ? 'text-emerald-300'
      : t.tone === 'amber'
      ? 'text-amber-300'
      : t.tone === 'rose'
      ? 'text-rose-300'
      : 'text-slate-300';
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-[0.16em] text-slate-500">{t.label}</div>
      <div className={['font-mono font-semibold tabular-nums', compact ? 'text-base' : 'text-lg', toneClass].join(' ')}>
        {t.value}
      </div>
      {t.delta && <div className="text-[9px] text-slate-500">{t.delta}</div>}
    </div>
  );
}

function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const W = 200;
  const H = 36;
  const stride = W / (values.length - 1);
  const pts = values
    .map((v, i) => `${(i * stride).toFixed(2)},${((1 - (v - min) / range) * H).toFixed(2)}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-8 w-full">
      <polyline
        points={pts}
        fill="none"
        stroke="#34d399"
        strokeWidth={1.6}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
