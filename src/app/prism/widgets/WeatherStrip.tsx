import { useMemo } from 'react';
import { CloudSun } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng } from './prng';

interface WeatherStripProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

interface DayForecast {
  day: string;
  high: number;
  low: number;
  cond: 'sun' | 'cloud' | 'rain' | 'storm';
  wind: number;
}

const DAY_LABELS = ['Today', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CONDS: Array<DayForecast['cond']> = ['sun', 'cloud', 'rain', 'storm'];

export function WeatherStrip({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: WeatherStripProps) {
  const days = useMemo<DayForecast[]>(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 53) | 0;
    const rng = makeRng(seed);
    return DAY_LABELS.map((d) => {
      const high = 70 + Math.round(rng() * 25);
      return {
        day: d,
        high,
        low: high - 10 - Math.round(rng() * 12),
        cond: CONDS[Math.floor(rng() * CONDS.length)],
        wind: 5 + Math.round(rng() * 22),
      };
    });
  }, [locationId]);

  const today = days[0];

  return (
    <WidgetCard
      title="Weather Strip"
      subtitle="7-day site forecast"
      icon={CloudSun}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="font-mono text-[11px] text-slate-300">
          {today.high}°/{today.low}°F
        </span>
      }
    >
      <div className={['grid grid-cols-7 gap-1', compact ? '' : 'gap-2'].join(' ')}>
        {days.map((d) => (
          <DayTile key={d.day} d={d} compact={compact} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
        <Stat label="Wind" value={`${today.wind} mph`} tone="cyan" />
        <Stat
          label="Risk"
          value={today.cond === 'storm' ? 'Storm watch' : today.cond === 'rain' ? 'Rain' : 'Clear'}
          tone={today.cond === 'storm' ? 'rose' : today.cond === 'rain' ? 'amber' : 'emerald'}
        />
        <Stat label="Visibility" value="10 mi" tone="slate" />
      </div>
    </WidgetCard>
  );
}

function DayTile({ d, compact }: { d: DayForecast; compact: boolean }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-1 py-1.5 text-center">
      <div className={['uppercase tracking-wider text-slate-500', compact ? 'text-[8px]' : 'text-[9px]'].join(' ')}>
        {d.day}
      </div>
      <div className="my-1 flex h-6 items-center justify-center">
        <CondGlyph cond={d.cond} />
      </div>
      <div className={['font-mono text-white', compact ? 'text-[10px]' : 'text-[11px]'].join(' ')}>
        {d.high}°
      </div>
      <div className={['font-mono text-slate-500', compact ? 'text-[9px]' : 'text-[10px]'].join(' ')}>
        {d.low}°
      </div>
    </div>
  );
}

function CondGlyph({ cond }: { cond: DayForecast['cond'] }) {
  const W = 24;
  const H = 24;
  if (cond === 'sun') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <circle cx={12} cy={12} r={4.5} fill="#fbbf24" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i * Math.PI) / 4;
          const x1 = 12 + Math.cos(a) * 7;
          const y1 = 12 + Math.sin(a) * 7;
          const x2 = 12 + Math.cos(a) * 9.5;
          const y2 = 12 + Math.sin(a) * 9.5;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fbbf24" strokeWidth={1.4} strokeLinecap="round" />;
        })}
      </svg>
    );
  }
  if (cond === 'cloud') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <ellipse cx={9} cy={14} rx={5.5} ry={4} fill="#94a3b8" />
        <ellipse cx={15} cy={13} rx={6} ry={4.5} fill="#cbd5e1" />
      </svg>
    );
  }
  if (cond === 'rain') {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <ellipse cx={12} cy={9} rx={6} ry={3.5} fill="#94a3b8" />
        {[6, 12, 18].map((x) => (
          <line key={x} x1={x} y1={14} x2={x - 1.5} y2={20} stroke="#22d3ee" strokeWidth={1.4} strokeLinecap="round" />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="h-full w-full">
      <ellipse cx={12} cy={9} rx={7} ry={4} fill="#475569" />
      <polygon points="11,12 8,18 12,18 10,22 14,16 11,16 13,12" fill="#fbbf24" />
    </svg>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: 'cyan' | 'rose' | 'amber' | 'emerald' | 'slate' }) {
  const toneClass =
    tone === 'cyan'
      ? 'text-cyan-300'
      : tone === 'rose'
      ? 'text-rose-300'
      : tone === 'amber'
      ? 'text-amber-300'
      : tone === 'emerald'
      ? 'text-emerald-300'
      : 'text-slate-300';
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1">
      <div className="text-[9px] uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className={['font-mono text-[11px]', toneClass].join(' ')}>{value}</div>
    </div>
  );
}
