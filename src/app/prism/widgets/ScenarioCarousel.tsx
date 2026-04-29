import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, GitBranch, Minus } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import {
  buildScenarioKpis,
  SCENARIO_COLUMNS,
  SCENARIO_TONE,
  valueFor,
  type ScenarioKpi,
  type ScenarioTone,
} from './ScenarioCarousel.data';

interface ScenarioCarouselProps {
  compact?: boolean;
  highlighted?: boolean;
}

export function ScenarioCarousel({ compact = false, highlighted = false }: ScenarioCarouselProps) {
  const kpis = useMemo(() => buildScenarioKpis(), []);

  return (
    <WidgetCard
      title="Scenario Carousel"
      subtitle="Base · Optimistic · Stress"
      icon={GitBranch}
      compact={compact}
      highlighted={highlighted}
    >
      <div className={['grid grid-cols-1 sm:grid-cols-3 gap-2', compact ? '' : 'gap-3'].join(' ')}>
        {SCENARIO_COLUMNS.map((col) => (
          <ScenarioCard key={col.key} tone={col.key} label={col.label} description={col.description} conditions={col.conditions} kpis={kpis} compact={compact} />
        ))}
      </div>
    </WidgetCard>
  );
}

function ScenarioCard({
  tone,
  label,
  description,
  conditions,
  kpis,
  compact,
}: {
  tone: ScenarioTone;
  label: string;
  description: string;
  conditions: string;
  kpis: ScenarioKpi[];
  compact: boolean;
}) {
  const themed = SCENARIO_TONE[tone];
  return (
    <div
      className={[
        'flex flex-col rounded-lg border bg-ink-850/70',
        themed.ring,
        compact ? 'p-2' : 'p-3',
      ].join(' ')}
    >
      <header className="mb-2 flex items-center justify-between gap-2">
        <span
          className={[
            'rounded-full px-2 py-0.5 font-semibold uppercase tracking-[0.18em]',
            compact ? 'text-[9px]' : 'text-[10px]',
            themed.chip,
          ].join(' ')}
        >
          {label}
        </span>
        <span className={['truncate text-slate-400', compact ? 'text-[9px]' : 'text-[10px]'].join(' ')}>{description}</span>
      </header>
      <ul className={['flex flex-col', compact ? 'gap-1' : 'gap-1.5'].join(' ')}>
        {kpis.map((k) => (
          <KpiRow key={k.key} k={k} tone={tone} compact={compact} />
        ))}
      </ul>
      <p
        className={[
          'mt-2 truncate border-t border-ink-700/60 pt-1.5 text-slate-500',
          compact ? 'text-[9px]' : 'text-[10px]',
        ].join(' ')}
        title={conditions}
      >
        {conditions}
      </p>
    </div>
  );
}

function KpiRow({ k, tone, compact }: { k: ScenarioKpi; tone: ScenarioTone; compact: boolean }) {
  const v = valueFor(k, tone);
  const baseVal = k.base;
  const delta = tone === 'base' ? 0 : v - baseVal;
  const deltaPct = tone === 'base' ? 0 : (delta / baseVal) * 100;
  const isImproved =
    delta === 0
      ? false
      : k.higherIsBetter
      ? delta > 0
      : delta < 0;

  const Arrow = delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const tonal =
    tone === 'base'
      ? 'text-slate-300'
      : isImproved
      ? 'text-emerald-300'
      : 'text-rose-300';

  return (
    <li className="flex items-center justify-between gap-1">
      <span className={['truncate text-slate-400', compact ? 'text-[10px]' : 'text-[11px]'].join(' ')}>
        {k.label}
      </span>
      <span className="flex items-center gap-1 whitespace-nowrap">
        <span
          className={[
            'font-mono font-semibold tabular-nums text-white',
            compact ? 'text-[11px]' : 'text-xs',
          ].join(' ')}
        >
          {k.unit === '$' && k.format(v).indexOf('M') === -1 ? '$' : ''}
          {k.format(v)}
          {k.unit === '$' && k.format(v).indexOf('M') !== -1 ? '' : ''}
          {k.unit !== '$' && (
            <span className="ml-0.5 font-sans text-[9px] font-normal text-slate-500">{k.unit}</span>
          )}
        </span>
        {tone !== 'base' && (
          <span className={['inline-flex items-center text-[9px]', tonal].join(' ')}>
            <Arrow className="h-2.5 w-2.5" />
            {(deltaPct >= 0 ? '+' : '') + deltaPct.toFixed(1)}%
          </span>
        )}
      </span>
    </li>
  );
}
