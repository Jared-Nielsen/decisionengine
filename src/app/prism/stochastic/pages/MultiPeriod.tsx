import { useMemo } from 'react';
import {
  BarChart3,
  CalendarDays,
  Gauge,
  Layers,
  TrendingUp,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  HORIZON_WEEKS,
  PRODUCTION_COLORS,
  PRODUCTION_LABEL,
  buildCashFlow,
  buildDuals,
  buildGantt,
  buildInventory,
  buildKpis,
  buildProduction,
  buildRisk,
  buildWeekMeta,
  type ActivityRow,
  type CashFlowWeek,
  type DualRow,
  type InventoryTrajectory,
  type KpiCard,
  type ProductionKey,
  type ProductionWeek,
  type RiskWeek,
  type WeekMeta,
} from './MultiPeriod.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const MULTI_PERIOD_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="multi-period-kpi-strip"]',
    title: 'Plan KPIs',
    narration:
      'Six headline tiles roll the twelve-week plan into a quick read: total horizon contribution, average margin per day, demand service level, turnaround coverage, peak inventory utilisation, and cumulative shortfall risk. Each tile carries a sparkline of the prior weeks and a delta percent against the previous plan. Status pips turn green when on target, amber on the threshold, and red on a breach. Scan this strip first to see whether the plan is healthy.',
  },
  {
    selector: '[data-voice-tour="multi-period-period-gantt"]',
    title: 'Period Gantt',
    narration:
      'A week-by-week activity grid for every major asset and campaign in the plan. Each row is a stream — CDU, FCC, blends, turnarounds, marine, sales — and each column is a week in the horizon. Bar opacity encodes utilisation intensity and the number inside is the percent activity. The amber-tinted columns are locked weeks where the optimiser cannot reshuffle anything, so use it to spot pinch weeks and turnaround conflicts.',
  },
  {
    selector: '[data-voice-tour="multi-period-inventory-trajectory"]',
    title: 'Inventory trajectory',
    narration:
      'Each line is days-of-cover for one tank class — crude, gasoline, distillate, jet, residual — across the twelve-week horizon. The amber dashed band is the operating target window every tank should stay inside. Lines that dip toward the floor warn of a draw risk; lines that pierce the ceiling flag inventory builds. Read this together with the demand-vs-production panel since imbalances there flow directly into the builds and draws here.',
  },
  {
    selector: '[data-voice-tour="multi-period-demand-vs-production"]',
    title: 'Demand vs production',
    narration:
      'The stacked area is what we plan to make each week, broken down by gasoline, diesel, jet, asphalt, and other bottoms. The red line on top is committed demand — contracts plus spot forecast. When the red line rises above the stack you have a shortfall, the column is tinted red, and the marker is circled. Reading the line against the stack tells you whether the plan is supply-led or demand-led week by week.',
  },
  {
    selector: '[data-voice-tour="multi-period-dual-heatmap"]',
    title: 'Dual-price heatmap',
    narration:
      'Each row is a constraint in the LP — CDU charge, FCC severity, hydrogen, sulphur cap, marine berth, tank capacity — and each column is a week. The cell colour is the shadow price, dollars gained per unit of relaxation. Bright red cells with a rosy outline are binding bottlenecks; cooler cells are slack. Scan across rows to see when a constraint bites and down columns to see which lever matters most in any given week.',
  },
  {
    selector: '[data-voice-tour="multi-period-cashflow-waterfall"]',
    title: 'Cash-flow waterfall',
    narration:
      'Amber bars are weekly margin contribution — revenue minus crude, energy, logistics, carry, and tax. Red bars below zero are CapEx draws on turnaround or project weeks. The cyan line traces the cumulative running total across the horizon and the right-edge label is the closing horizon total. Use this view to find the weeks driving the plan value and to confirm CapEx bumps do not push cumulative cash through an unacceptable trough.',
  },
  {
    selector: '[data-voice-tour="multi-period-risk-band"]',
    title: 'Risk band',
    narration:
      'The amber line is the deterministic plan margin week by week. The tinted envelope around it is the plus or minus one-sigma band once price uncertainty propagates through the LP. Faint cyan threads are individual Monte-Carlo sample paths from the stochastic overlay, giving you a feel for what realised margin might actually look like. Wide bands flag weeks most exposed to price moves; narrow bands are robust weeks.',
  },
];

// =============================================================================
// Page
// =============================================================================
export function MultiPeriod() {
  const kpis = useMemo(() => buildKpis(), []);
  const gantt = useMemo(() => buildGantt(), []);
  const inventory = useMemo(() => buildInventory(), []);
  const production = useMemo(() => buildProduction(), []);
  const duals = useMemo(() => buildDuals(), []);
  const cash = useMemo(() => buildCashFlow(), []);
  const risk = useMemo(() => buildRisk(), []);
  const weekMeta = useMemo(() => buildWeekMeta(), []);

  return (
    <PageScaffold
      title="Multi-Period S&amp;OP Planning"
      subtitle="Rolling-horizon plan across crude, units, blends, sales, and tankage. 12-week deterministic LP with stochastic overlay."
      headerActions={<VoiceTourButton steps={MULTI_PERIOD_TOUR_STEPS} />}
    >
      <div className="flex flex-col gap-6">
        <StochasticRoiBanner />

        <div data-voice-tour="multi-period-kpi-strip">
          <Panel
            vizId="multi-period:kpi-strip"
            title="Plan KPIs"
            subtitle="Horizon margin · service level · turnaround coverage."
            icon={<Gauge className="h-4 w-4" />}
          >
            <KpiStrip kpis={kpis} />
          </Panel>
        </div>

        <div data-voice-tour="multi-period-period-gantt">
          <Panel
            vizId="multi-period:period-gantt"
            title="Period Gantt — 12-week plan"
            subtitle="Activity intensity across CDU, FCC, blend campaigns, turnarounds, marine arrivals, and sales."
            icon={<CalendarDays className="h-4 w-4" />}
          >
            <GanttPanel rows={gantt} weekMeta={weekMeta} />
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div data-voice-tour="multi-period-inventory-trajectory" className="xl:col-span-2">
            <Panel
              vizId="multi-period:inventory-trajectory"
              title="Inventory trajectory"
              subtitle="Days-of-cover by tank-class with operating target band."
              icon={<Layers className="h-4 w-4" />}
            >
              <InventoryPanel data={inventory} />
            </Panel>
          </div>
          <div data-voice-tour="multi-period-demand-vs-production">
            <Panel
              vizId="multi-period:demand-vs-production"
              title="Demand vs production"
              subtitle="Stacked production vs demand line · shortfall flags."
              icon={<BarChart3 className="h-4 w-4" />}
            >
              <ProductionPanel weeks={production} />
            </Panel>
          </div>
        </div>

        <div data-voice-tour="multi-period-dual-heatmap">
          <Panel
            vizId="multi-period:dual-heatmap"
            title="Dual-price heatmap"
            subtitle="Shadow price per relaxation unit per week. Red cells are binding constraints."
            icon={<BarChart3 className="h-4 w-4" />}
          >
            <DualHeatmap rows={duals} />
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div data-voice-tour="multi-period-cashflow-waterfall" className="xl:col-span-2">
            <Panel
              vizId="multi-period:cashflow-waterfall"
              title="Cash-flow waterfall"
              subtitle="Weekly margin (with CapEx bumps) and cumulative running total over the horizon."
              icon={<TrendingUp className="h-4 w-4" />}
            >
              <CashFlowPanel weeks={cash} />
            </Panel>
          </div>
          <div data-voice-tour="multi-period-risk-band">
            <Panel
              vizId="multi-period:risk-band"
              title="Risk band"
              subtitle="Plan margin vs ±1σ envelope · Monte-Carlo overlay sample."
              icon={<TrendingUp className="h-4 w-4" />}
            >
              <RiskPanel weeks={risk} />
            </Panel>
          </div>
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// KPI strip
// =============================================================================
function KpiStrip({ kpis }: { kpis: KpiCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} k={k} />
      ))}
    </div>
  );
}

function KpiTile({ k }: { k: KpiCard }) {
  const tone = k.tone;
  const toneColor =
    tone === 'ok'
      ? 'text-emerald-400'
      : tone === 'warn'
        ? 'text-amber-400'
        : tone === 'danger'
          ? 'text-rose-400'
          : 'text-slate-300';
  const deltaSign = k.delta > 0 ? '+' : '';
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{k.label}</div>
        <div className={`font-mono text-[10px] ${toneColor}`}>
          {deltaSign}
          {k.delta.toFixed(1)}%
        </div>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <div className="font-mono text-xl text-white">{k.value}</div>
        {k.unit && <div className="text-[11px] text-slate-400">{k.unit}</div>}
      </div>
      <Sparkline values={k.spark} tone={tone} />
      <div className="mt-1 text-[10px] text-slate-500">{k.hint}</div>
    </div>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: KpiCard['tone'] }) {
  if (values.length === 0) return null;
  const W = 200;
  const H = 30;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1e-6, max - min);
  const px = (i: number) => (i / (values.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / span) * (H - 4) - 2;
  const path = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');
  const stroke =
    tone === 'ok'
      ? '#34d399'
      : tone === 'warn'
        ? '#fbbf24'
        : tone === 'danger'
          ? '#f87171'
          : '#22d3ee';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} className="mt-2">
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" />
    </svg>
  );
}

// =============================================================================
// Period Gantt
// =============================================================================
function GanttPanel({ rows, weekMeta }: { rows: ActivityRow[]; weekMeta: WeekMeta[] }) {
  const W = 1200;
  const labelW = 170;
  const padT = 36;
  const padB = 26;
  const rowH = 36;
  const gap = 6;
  const innerW = W - labelW - 16;
  const colW = innerW / HORIZON_WEEKS;
  const H = padT + rows.length * (rowH + gap) + padB;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        {rows.map((r) => (
          <span key={r.key} className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-3 rounded-sm" style={{ background: r.color }} />
            {r.label}
          </span>
        ))}
        <span className="ml-auto inline-flex items-center gap-1.5 text-slate-400">
          <span className="h-2 w-3 rounded-sm border border-amber-400/50 bg-amber-400/10" />
          Locked weeks
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H * 0.78}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.45)" rx={6} />

        {/* Week column header + locked overlays */}
        {Array.from({ length: HORIZON_WEEKS }, (_, i) => {
          const x = labelW + i * colW;
          const locked = weekMeta[i].locked;
          return (
            <g key={i}>
              {locked && (
                <rect
                  x={x}
                  y={padT - 4}
                  width={colW}
                  height={H - padT - padB + 8}
                  fill="rgba(251,191,36,0.06)"
                />
              )}
              <line
                x1={x}
                x2={x}
                y1={padT - 6}
                y2={H - padB + 4}
                stroke="#1a2542"
                strokeDasharray="2 4"
              />
              <text
                x={x + colW / 2}
                y={padT - 12}
                textAnchor="middle"
                fontSize="10"
                fill={locked ? '#fbbf24' : '#94a3b8'}
                fontFamily="ui-monospace, monospace"
              >
                W{i + 1}
              </text>
            </g>
          );
        })}
        {/* right edge */}
        <line
          x1={labelW + HORIZON_WEEKS * colW}
          x2={labelW + HORIZON_WEEKS * colW}
          y1={padT - 6}
          y2={H - padB + 4}
          stroke="#243155"
        />

        {/* Rows */}
        {rows.map((row, ri) => {
          const yRow = padT + ri * (rowH + gap);
          return (
            <g key={row.key}>
              {/* row label */}
              <text x={10} y={yRow + rowH / 2 - 2} fontSize="11" fill="#e2e8f0" fontWeight={600}>
                {row.label}
              </text>
              <text x={10} y={yRow + rowH / 2 + 11} fontSize="9" fill="#64748b">
                {row.sub}
              </text>
              {/* row baseline */}
              <line
                x1={labelW}
                x2={labelW + HORIZON_WEEKS * colW}
                y1={yRow + rowH}
                y2={yRow + rowH}
                stroke="#1a2542"
              />
              {/* cells */}
              {row.cells.map((v, i) => {
                if (v <= 0) return null;
                const x = labelW + i * colW + 3;
                const w = colW - 6;
                const barH = Math.max(6, v * (rowH - 8));
                const y = yRow + (rowH - barH) / 2;
                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={barH}
                      rx={3}
                      fill={row.color}
                      fillOpacity={0.25 + v * 0.55}
                      stroke={row.color}
                      strokeOpacity={0.55}
                    />
                    {v > 0.4 && (
                      <text
                        x={x + w / 2}
                        y={y + barH / 2 + 3}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#0b1220"
                        fontFamily="ui-monospace, monospace"
                      >
                        {(v * 100).toFixed(0)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// =============================================================================
// Inventory trajectory — multi-line over horizon
// =============================================================================
function InventoryPanel({ data }: { data: InventoryTrajectory }) {
  const W = 1000;
  const H = 280;
  const padL = 38;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const N = data.series[0].days.length; // HORIZON_WEEKS + 1

  const allValues = data.series.flatMap((s) => s.days);
  const vMin = Math.max(0, Math.min(...allValues, data.targetLo) - 1);
  const vMax = Math.max(...allValues, data.targetHi) + 1;

  const px = (i: number) => padL + (i / (N - 1)) * innerW;
  const py = (v: number) => padT + innerH - ((v - vMin) / (vMax - vMin)) * innerH;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        {data.series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-0.5 w-4" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="h-2 w-3 rounded-sm border border-amber-400/40 bg-amber-400/10" />
          Target band {data.targetLo}–{data.targetHi}d
        </span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">
          12-week horizon · weekly snapshots
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx={6} />

        {/* gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + g * innerH}
            y2={padT + g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}

        {/* target band */}
        <rect
          x={padL}
          y={py(data.targetHi)}
          width={innerW}
          height={Math.max(0, py(data.targetLo) - py(data.targetHi))}
          fill="rgba(251, 191, 36, 0.08)"
          stroke="rgba(251, 191, 36, 0.35)"
          strokeDasharray="4 4"
        />

        {/* series */}
        {data.series.map((s) => {
          const path = s.days
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
            .join(' ');
          return (
            <g key={s.key}>
              <path d={path} fill="none" stroke={s.color} strokeWidth="1.6" />
              {/* terminal dot */}
              <circle cx={px(N - 1)} cy={py(s.days[N - 1])} r={3} fill={s.color} />
            </g>
          );
        })}

        {/* y labels */}
        {[vMin, (vMin + vMax) / 2, vMax].map((v, i) => (
          <text
            key={i}
            x={padL - 6}
            y={py(v) + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            {v.toFixed(0)}d
          </text>
        ))}

        {/* x labels (weeks) */}
        {Array.from({ length: HORIZON_WEEKS + 1 }, (_, i) => i).map((i) => (
          <text
            key={i}
            x={px(i)}
            y={H - 8}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            {i === 0 ? 'W0' : `W${i}`}
          </text>
        ))}
      </svg>
    </div>
  );
}

// =============================================================================
// Demand vs production stacked area
// =============================================================================
function ProductionPanel({ weeks }: { weeks: ProductionWeek[] }) {
  const W = 520;
  const H = 280;
  const padL = 36;
  const padR = 8;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const order: ProductionKey[] = ['gasoline', 'diesel', 'jet', 'asphalt', 'other'];
  const totals = weeks.map((w) => order.reduce((s, k) => s + w[k], 0));
  const yMax = Math.max(...totals, ...weeks.map((w) => w.demand)) * 1.08;
  const yMin = 0;

  const px = (i: number) => padL + (i / (weeks.length - 1)) * innerW;
  const py = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  // Build cumulative stack levels
  const stack: number[][] = weeks.map((w) => {
    let acc = 0;
    return order.map((k) => {
      acc += w[k];
      return acc;
    });
  });

  const buildArea = (idx: number): string => {
    const upper = stack.map((s) => s[idx]);
    const lower = idx === 0 ? weeks.map(() => 0) : stack.map((s) => s[idx - 1]);
    let path = '';
    upper.forEach((u, i) => {
      const x = px(i);
      const y = py(u);
      path += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });
    for (let i = lower.length - 1; i >= 0; i--) {
      const x = px(i);
      const y = py(lower[i]);
      path += ` L ${x} ${y}`;
    }
    path += ' Z';
    return path;
  };

  // Identify shortfall weeks (demand > production total)
  const shortfalls = weeks
    .map((w, i) => ({ i, gap: w.demand - totals[i] }))
    .filter((d) => d.gap > 0);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
        {order.map((k) => (
          <span key={k} className="inline-flex items-center gap-1 text-slate-300">
            <span className="h-2 w-3 rounded-sm" style={{ background: PRODUCTION_COLORS[k] }} />
            <span className="text-[10px]">{PRODUCTION_LABEL[k]}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1 text-slate-300">
          <span className="h-0.5 w-4 bg-rose-400" />
          <span className="text-[10px]">Demand</span>
        </span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">kbbl/wk</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx={6} />

        {/* gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + g * innerH}
            y2={padT + g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}

        {/* shortfall column highlights */}
        {shortfalls.map((s) => {
          const colW = innerW / weeks.length;
          const x = padL + (s.i / (weeks.length - 1)) * innerW - colW / 2;
          return (
            <rect
              key={s.i}
              x={x}
              y={padT}
              width={colW}
              height={innerH}
              fill="rgba(248,113,113,0.08)"
            />
          );
        })}

        {/* stacked production */}
        {order.map((k, idx) => (
          <path
            key={k}
            d={buildArea(idx)}
            fill={PRODUCTION_COLORS[k]}
            fillOpacity={0.55}
            stroke={PRODUCTION_COLORS[k]}
            strokeOpacity={0.45}
          />
        ))}

        {/* demand line */}
        <path
          d={weeks
            .map((w, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(w.demand).toFixed(2)}`)
            .join(' ')}
          fill="none"
          stroke="#f87171"
          strokeWidth="1.6"
        />
        {weeks.map((w, i) => (
          <circle key={i} cx={px(i)} cy={py(w.demand)} r={2.5} fill="#f87171" />
        ))}

        {/* shortfall markers */}
        {shortfalls.map((s) => (
          <g key={`m-${s.i}`}>
            <circle cx={px(s.i)} cy={py(weeks[s.i].demand)} r={5} fill="none" stroke="#f87171" strokeWidth={1.4} />
          </g>
        ))}

        {/* y labels */}
        {[yMin, yMax / 2, yMax].map((v, i) => (
          <text
            key={i}
            x={padL - 6}
            y={py(v) + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            {v.toFixed(0)}
          </text>
        ))}

        {/* x labels */}
        {[0, 3, 6, 9, 11].map((i) => (
          <text
            key={i}
            x={px(i)}
            y={H - 8}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            W{i + 1}
          </text>
        ))}
      </svg>
    </div>
  );
}

// =============================================================================
// Dual-price heatmap
// =============================================================================
function DualHeatmap({ rows }: { rows: DualRow[] }) {
  const allDuals = rows.flatMap((r) => r.dual);
  const max = Math.max(...allDuals, 0.1);

  const colorFor = (v: number, binding: boolean) => {
    if (binding) {
      // red intensity scale
      const t = Math.min(1, v / max);
      const r = Math.round(190 + 60 * t);
      const g = Math.round(60 - 30 * t);
      const b = Math.round(60 - 30 * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
    // amber/cool gradient for non-binding shadow prices
    const t = Math.min(1, v / max);
    const r = Math.round(20 + 220 * t);
    const g = Math.round(35 + 140 * t);
    const b = Math.round(85 - 70 * t);
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm" style={{ background: 'rgb(220, 55, 55)' }} />
            <span>Binding</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm" style={{ background: colorFor(max, false) }} />
            <span>Slack · high $/relax</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm" style={{ background: colorFor(0, false) }} />
            <span>Slack · low</span>
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">$/unit relaxation</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate" style={{ borderSpacing: '3px' }}>
          <thead>
            <tr>
              <th className="w-44 text-left text-[10px] uppercase tracking-[0.18em] text-slate-500"> </th>
              {Array.from({ length: HORIZON_WEEKS }, (_, i) => (
                <th
                  key={i}
                  className="text-center text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500"
                >
                  W{i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="pr-2 text-left text-[11px] text-slate-300">{r.label}</td>
                {r.dual.map((v, i) => {
                  const binding = r.binding[i];
                  return (
                    <td key={i}>
                      <div
                        className="relative flex h-9 items-center justify-center rounded"
                        style={{
                          background: colorFor(v, binding),
                          outline: binding
                            ? '1px solid rgba(248, 113, 113, 0.95)'
                            : '1px solid rgba(36, 49, 85, 0.6)',
                        }}
                        title={`${r.label} · W${i + 1} · $${v.toFixed(2)}/unit ${binding ? '(binding)' : ''}`}
                      >
                        <span className="font-mono text-[10px] text-ink-950">
                          {v < 0.05 ? '·' : `$${v.toFixed(1)}`}
                        </span>
                        {binding && (
                          <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-rose-200" />
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =============================================================================
// Cash-flow waterfall — weekly bars + running total line
// =============================================================================
function CashFlowPanel({ weeks }: { weeks: CashFlowWeek[] }) {
  const W = 1000;
  const H = 280;
  const padL = 50;
  const padR = 16;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const colW = innerW / weeks.length;
  const barW = colW * 0.6;

  // y-axis spans both weekly bar values and cumulative line
  const allValues = [
    ...weeks.map((w) => w.margin),
    ...weeks.map((w) => -w.capex),
    ...weeks.map((w) => w.cumulative),
    0,
  ];
  const yMin = Math.min(...allValues) * 1.05;
  const yMax = Math.max(...allValues) * 1.05;
  const py = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
  const yZero = py(0);

  const linePath = weeks
    .map((w, i) => {
      const x = padL + i * colW + colW / 2;
      const y = py(w.cumulative);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <div>
      <div className="mb-2 flex items-center gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm bg-amber-400" />
          <span>Weekly margin</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-sm bg-rose-400" />
          <span>CapEx</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-cyan-300" />
          <span>Cumulative</span>
        </span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">$M</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx={6} />

        {/* gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + innerH * g;
          const v = yMax - g * (yMax - yMin);
          return (
            <g key={g}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#1a2542" strokeDasharray="3 4" />
              <text
                x={padL - 6}
                y={y + 3}
                fontSize="9"
                fill="#64748b"
                textAnchor="end"
                fontFamily="ui-monospace, monospace"
              >
                ${v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* zero line */}
        <line x1={padL} x2={W - padR} y1={yZero} y2={yZero} stroke="#475569" strokeWidth={1.2} />

        {/* margin bars */}
        {weeks.map((w, i) => {
          const cx = padL + i * colW + colW / 2;
          const x = cx - barW / 2;
          const top = py(w.margin);
          const bot = yZero;
          return (
            <g key={`m-${i}`}>
              <rect
                x={x}
                y={top}
                width={barW}
                height={Math.max(2, bot - top)}
                rx={2}
                fill="#fbbf24"
                fillOpacity={0.85}
              />
              <text
                x={cx}
                y={top - 4}
                textAnchor="middle"
                fontSize="9"
                fill="#e2e8f0"
                fontFamily="ui-monospace, monospace"
              >
                {w.margin.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* capex (negative) bumps */}
        {weeks.map((w, i) => {
          if (w.capex <= 0) return null;
          const cx = padL + i * colW + colW / 2;
          const x = cx - barW / 2;
          const top = yZero;
          const bot = py(-w.capex);
          return (
            <g key={`cx-${i}`}>
              <rect
                x={x}
                y={top}
                width={barW}
                height={Math.max(2, bot - top)}
                rx={2}
                fill="#f87171"
                fillOpacity={0.85}
              />
              <text
                x={cx}
                y={bot + 10}
                textAnchor="middle"
                fontSize="9"
                fill="#fca5a5"
                fontFamily="ui-monospace, monospace"
              >
                -{w.capex}
              </text>
            </g>
          );
        })}

        {/* cumulative line */}
        <path d={linePath} fill="none" stroke="#67e8f9" strokeWidth={2} />
        {weeks.map((w, i) => {
          const cx = padL + i * colW + colW / 2;
          return (
            <circle key={`d-${i}`} cx={cx} cy={py(w.cumulative)} r={3} fill="#22d3ee" />
          );
        })}

        {/* x labels */}
        {weeks.map((w, i) => (
          <text
            key={`x-${i}`}
            x={padL + i * colW + colW / 2}
            y={H - 16}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            W{w.week + 1}
          </text>
        ))}

        {/* terminal cumulative label */}
        {(() => {
          const last = weeks[weeks.length - 1];
          const cx = padL + (weeks.length - 1) * colW + colW / 2;
          const cy = py(last.cumulative);
          return (
            <g>
              <text
                x={cx + 8}
                y={cy - 6}
                fontSize="10"
                fill="#67e8f9"
                fontFamily="ui-monospace, monospace"
              >
                ${last.cumulative.toFixed(0)}M
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

// =============================================================================
// Risk band — plan margin vs ±1σ
// =============================================================================
function RiskPanel({ weeks }: { weeks: RiskWeek[] }) {
  const W = 520;
  const H = 280;
  const padL = 36;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allValues = weeks.flatMap((w) => [w.lo, w.hi, w.plan, ...w.samples]);
  const yMin = Math.min(...allValues) - 1;
  const yMax = Math.max(...allValues) + 1;

  const px = (i: number) => padL + (i / (weeks.length - 1)) * innerW;
  const py = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  const bandPath = (() => {
    const up = weeks
      .map((w, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(w.hi).toFixed(2)}`)
      .join(' ');
    const down = weeks
      .slice()
      .reverse()
      .map((w, i) => {
        const idx = weeks.length - 1 - i;
        return `L${px(idx).toFixed(2)} ${py(w.lo).toFixed(2)}`;
      })
      .join(' ');
    return `${up} ${down} Z`;
  })();

  const planPath = weeks
    .map((w, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(w.plan).toFixed(2)}`)
    .join(' ');

  // Reconstruct sample paths: weeks[i].samples[p] is path p's value at week i.
  const numPaths = weeks[0].samples.length;
  const samplePaths = Array.from({ length: numPaths }, (_, p) =>
    weeks.map((w, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(w.samples[p]).toFixed(2)}`).join(' '),
  );

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <span className="h-0.5 w-4 bg-amber-400" />
          Plan
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <span className="h-2 w-3 rounded-sm border border-amber-400/40 bg-amber-400/15" />
          ±1σ band
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-300">
          <span className="h-0.5 w-4 bg-cyan-300/50" />
          MC paths
        </span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">$M/d</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx={6} />

        {/* gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + g * innerH}
            y2={padT + g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}

        {/* sigma band */}
        <path d={bandPath} fill="rgba(251, 191, 36, 0.13)" stroke="rgba(251, 191, 36, 0.45)" />

        {/* MC sample paths */}
        {samplePaths.map((p, i) => (
          <path key={i} d={p} fill="none" stroke="#67e8f9" strokeOpacity={0.35} strokeWidth={1} />
        ))}

        {/* plan line */}
        <path d={planPath} fill="none" stroke="#fbbf24" strokeWidth={2} />
        {weeks.map((w, i) => (
          <circle key={i} cx={px(i)} cy={py(w.plan)} r={2.6} fill="#fbbf24" />
        ))}

        {/* y labels */}
        {[yMin, (yMin + yMax) / 2, yMax].map((v, i) => (
          <text
            key={i}
            x={padL - 6}
            y={py(v) + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            ${v.toFixed(0)}
          </text>
        ))}

        {/* x labels */}
        {[0, 3, 6, 9, 11].map((i) => (
          <text
            key={i}
            x={px(i)}
            y={H - 8}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            W{i + 1}
          </text>
        ))}
      </svg>
    </div>
  );
}
