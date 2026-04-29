import { useMemo } from 'react';
import { CalendarRange } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import {
  buildSchedule,
  CATEGORY_COLOR,
  CATEGORY_LABEL,
  type ScheduleCategory,
} from './DynamicSchedule.data';

interface DynamicScheduleProps {
  compact?: boolean;
  highlighted?: boolean;
}

export function DynamicSchedule({ compact = false, highlighted = false }: DynamicScheduleProps) {
  const entries = useMemo(() => buildSchedule(), []);

  // Group rows by category to draw stacked bars.
  const grouped = useMemo(() => {
    const order: ScheduleCategory[] = ['turnaround', 'blend', 'pipeline', 'marine', 'rail', 'optim'];
    return order.map((cat) => ({
      cat,
      items: entries.filter((e) => e.category === cat),
    }));
  }, [entries]);

  return (
    <WidgetCard
      title="Dynamic Schedule"
      subtitle="Next 7 days · all platforms"
      icon={CalendarRange}
      compact={compact}
      highlighted={highlighted}
      right={
        <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
          {(['turnaround', 'blend', 'pipeline', 'marine', 'rail', 'optim'] as ScheduleCategory[]).map((c) => (
            <span key={c} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: CATEGORY_COLOR[c] }} />
              {CATEGORY_LABEL[c]}
            </span>
          ))}
        </div>
      }
    >
      <div className="flex flex-col gap-1.5">
        {/* Day axis header */}
        <div className="flex items-center gap-2 pl-20 pr-1">
          <DayAxis compact={compact} />
        </div>

        <div className={['flex flex-col', compact ? 'gap-0.5' : 'gap-1'].join(' ')}>
          {grouped.map(({ cat, items }) => (
            <CategoryRow key={cat} cat={cat} items={items} compact={compact} />
          ))}
        </div>
      </div>
    </WidgetCard>
  );
}

function DayAxis({ compact }: { compact: boolean }) {
  const labels = ['Today', 'D+1', 'D+2', 'D+3', 'D+4', 'D+5', 'D+6'];
  return (
    <div className="relative flex-1 select-none">
      <div className={['flex justify-between', compact ? 'text-[9px]' : 'text-[10px]', 'text-slate-500'].join(' ')}>
        {labels.map((l) => (
          <span key={l} className="tabular-nums uppercase tracking-wider">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

function CategoryRow({
  cat,
  items,
  compact,
}: {
  cat: ScheduleCategory;
  items: { id: string; title: string; facility: string; startDay: number; durationDay: number; risk: 'low' | 'med' | 'high' }[];
  compact: boolean;
}) {
  const color = CATEGORY_COLOR[cat];
  const label = CATEGORY_LABEL[cat];
  return (
    <div className="flex items-center gap-2">
      <div className={['flex w-20 flex-shrink-0 items-center gap-1.5', compact ? 'text-[10px]' : 'text-[11px]'].join(' ')}>
        <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}80` }} />
        <span className="truncate text-slate-300">{label}</span>
      </div>
      <div className={['relative flex-1 rounded border border-ink-800 bg-ink-850/60', compact ? 'h-4' : 'h-6'].join(' ')}>
        {/* Day grid */}
        {[1, 2, 3, 4, 5, 6].map((d) => (
          <div
            key={d}
            className="absolute inset-y-0 border-l border-ink-800/70"
            style={{ left: `${(d / 7) * 100}%` }}
          />
        ))}
        {items.map((it) => {
          const left = (it.startDay / 7) * 100;
          const width = Math.max(1.5, (it.durationDay / 7) * 100);
          return (
            <div
              key={it.id}
              className="absolute inset-y-0.5 cursor-default rounded-sm transition hover:brightness-110"
              style={{
                left: `${left}%`,
                width: `${width}%`,
                background: color,
                opacity: it.risk === 'high' ? 1 : it.risk === 'med' ? 0.8 : 0.55,
                outline: it.risk === 'high' ? `1px solid ${color}` : 'none',
                boxShadow: it.risk === 'high' ? `0 0 6px ${color}` : undefined,
              }}
              title={`${it.title} · ${it.facility} · ${it.durationDay.toFixed(1)}d (${it.risk})`}
            />
          );
        })}
      </div>
    </div>
  );
}
