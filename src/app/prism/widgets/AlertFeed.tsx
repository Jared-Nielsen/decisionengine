import { useMemo } from 'react';
import { Bell } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import { makeRng, pick } from './prng';

interface AlertFeedProps {
  compact?: boolean;
  highlighted?: boolean;
  locationId?: string;
}

type Severity = 'info' | 'warn' | 'danger';

interface Alert {
  id: string;
  severity: Severity;
  title: string;
  source: string;
  age: string;
}

const TITLES: Record<Severity, string[]> = {
  info: [
    'Schedule re-optimised',
    'Forecast refreshed',
    'New blend recipe published',
    'Throughput target met',
  ],
  warn: [
    'Tank inventory approaching min',
    'Vibration trending up — pump P-403',
    'Margin gap widening on cracker',
    'Pipeline nomination late',
  ],
  danger: [
    'Unplanned outage — CDU-2 column',
    'Safety interlock tripped — FCC',
    'Hydrogen header pressure low',
    'Compressor surge detected',
  ],
};

const SOURCES = ['SCADA', 'PI', 'MES', 'OSI', 'CDF', 'ScheduleOptim', 'Watchdog'];
const AGES = ['just now', '1m', '4m', '12m', '37m', '1h', '2h'];

const SEV_COLOR: Record<Severity, string> = {
  info: 'border-cyan-400/40 bg-cyan-400/5 text-cyan-200',
  warn: 'border-amber-400/40 bg-amber-400/5 text-amber-200',
  danger: 'border-rose-400/40 bg-rose-400/5 text-rose-200',
};

const SEV_DOT: Record<Severity, string> = {
  info: 'bg-cyan-400',
  warn: 'bg-amber-400',
  danger: 'bg-rose-400',
};

export function AlertFeed({
  compact = false,
  highlighted = false,
  locationId = 'enterprise',
}: AlertFeedProps) {
  const alerts = useMemo<Alert[]>(() => {
    const seed = locationId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 41) | 0;
    const rng = makeRng(seed);
    const result: Alert[] = [];
    const severities: Severity[] = ['danger', 'warn', 'warn', 'warn', 'info', 'info', 'info', 'info'];
    severities.forEach((sev, i) => {
      result.push({
        id: `a-${i}`,
        severity: sev,
        title: pick(rng, TITLES[sev]),
        source: pick(rng, SOURCES),
        age: AGES[Math.min(i, AGES.length - 1)],
      });
    });
    return result;
  }, [locationId]);

  const counts = alerts.reduce(
    (a, x) => {
      a[x.severity] += 1;
      return a;
    },
    { info: 0, warn: 0, danger: 0 } as Record<Severity, number>,
  );

  return (
    <WidgetCard
      title="Alert Feed"
      subtitle="Operational events · last 2 hours"
      icon={Bell}
      compact={compact}
      highlighted={highlighted}
      right={
        <div className="flex items-center gap-1 text-[10px]">
          <span className="rounded-full border border-rose-400/40 bg-rose-400/10 px-1.5 py-0.5 font-mono text-rose-200">
            {counts.danger}
          </span>
          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 font-mono text-amber-200">
            {counts.warn}
          </span>
          <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-1.5 py-0.5 font-mono text-cyan-200">
            {counts.info}
          </span>
        </div>
      }
    >
      <ul className={['flex flex-col', compact ? 'gap-1' : 'gap-1.5'].join(' ')}>
        {alerts.map((a) => (
          <li
            key={a.id}
            className={[
              'flex items-center gap-2 rounded-md border px-2 py-1.5',
              SEV_COLOR[a.severity],
            ].join(' ')}
          >
            <span className={['h-1.5 w-1.5 flex-shrink-0 rounded-full', SEV_DOT[a.severity]].join(' ')} />
            <span className={['flex-1 truncate', compact ? 'text-[11px]' : 'text-xs'].join(' ')}>
              {a.title}
            </span>
            <span className="hidden font-mono text-[9px] uppercase tracking-wider text-slate-400 sm:inline">
              {a.source}
            </span>
            <span className="font-mono text-[10px] text-slate-400">{a.age}</span>
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
