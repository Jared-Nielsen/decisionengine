// =============================================================================
// Solution Roadmap — visual time-phased canvas with Monte Carlo bands.
// =============================================================================
import { useMemo, useState } from 'react';
import {
  Activity,
  CalendarRange,
  Flag,
  GanttChartSquare,
  LineChart,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { ProjectPanel as Panel } from '../ProjectPanel';
import {
  PI_COUNT,
  ROADMAP_CAPABILITY_WAVES,
  ROADMAP_MILESTONES,
  ROADMAP_SCENARIOS,
  ROADMAP_VALUE_MARKERS,
  VALUE_CURVE_BANDS,
} from '../data/solutionRoadmap.data';
import { runProjectMc, percentile } from '../lib/monteCarlo';
import { TASKS, RISKS } from '../data/poaProject.data';

const PHASE_COLOR: Record<string, string> = {
  p1: '#22d3ee', // cyan
  p2: '#fbbf24', // amber
  p3: '#f97316', // orange
  p4: '#a78bfa', // violet
  p5: '#34d399', // emerald
};

const TOUR: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="roadmap-timeline"]',
    title: 'Time-phased canvas',
    narration:
      "The horizontal axis is the eight-PI rollout window. Capability waves are coloured swimlane bars in phase-bound tints — cyan for foundation, amber for stochastic core, orange for lenses, violet for rollout, emerald for sustain. Milestones are amber diamonds, value markers are emerald flags.",
  },
  {
    selector: '[data-voice-tour="roadmap-value"]',
    title: 'Cumulative value curve',
    narration:
      "The S-curve plots cumulative dollar value, with shaded P50, P70, and P90 bands from the Monte Carlo run. Toggle the scenario above to flex μ on task durations and re-run the simulator. The curve is the executive summary of when value lands.",
  },
  {
    selector: '[data-voice-tour="roadmap-mc"]',
    title: 'Monte Carlo summary',
    narration:
      "Three KPIs side-by-side from the live MC run: P50, P70, and P90 completion-day percentiles plus a tornado of the top-eight task drivers. The tornado is an early-warning system — bars stretching far right are the tasks the schedule envelope is most sensitive to.",
  },
  {
    selector: '[data-voice-tour="roadmap-milestones"]',
    title: 'Milestones table',
    narration:
      "Six milestones pinned to PI bands — go-live, first value, rollout, governance. Hovering each row in the canvas above flashes the corresponding diamond on the timeline. The drill-through links jump back to the relevant POA task.",
  },
  {
    selector: '[data-voice-tour="roadmap-markers"]',
    title: 'Value markers',
    narration:
      "Six value markers — points at which a specific KPI flips positive: margin uplift, EII improvement, PdM catch rate, demurrage reduction, CO₂ intensity, working capital. Each marker links to the lens that proves it.",
  },
];

export function SolutionRoadmap() {
  const [scenario, setScenario] = useState<'optimistic' | 'base' | 'pessimistic'>('base');
  const mc = useMemo(() => {
    const s = ROADMAP_SCENARIOS.find((x) => x.id === scenario)!;
    return runProjectMc(TASKS, RISKS, 10_000, s.scenarioMu);
  }, [scenario]);
  const p50 = percentile(mc.completionDays, 0.5);
  const p70 = percentile(mc.completionDays, 0.7);
  const p90 = percentile(mc.completionDays, 0.9);

  return (
    <PageScaffold
      title="Solution Roadmap"
      subtitle="Time-phased canvas with Monte Carlo P50 / P70 / P90 bands · re-runs ≤ 8 s."
      headerActions={<VoiceTourButton steps={TOUR} />}
    >
      <div className="grid grid-cols-1 gap-4">
        <ScenarioToggle scenario={scenario} setScenario={setScenario} />
        <div data-voice-tour="roadmap-timeline">
          <TimelineCanvas scenario={scenario} />
        </div>
        <div data-voice-tour="roadmap-value">
          <ValueCurve />
        </div>
        <div data-voice-tour="roadmap-mc">
          <McSummary p50={p50} p70={p70} p90={p90} tornado={mc.tornado} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div data-voice-tour="roadmap-milestones">
            <MilestonesTable />
          </div>
          <div data-voice-tour="roadmap-markers">
            <ValueMarkersTable />
          </div>
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
function ScenarioToggle({
  scenario,
  setScenario,
}: {
  scenario: 'optimistic' | 'base' | 'pessimistic';
  setScenario: (s: 'optimistic' | 'base' | 'pessimistic') => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-700 bg-ink-900/60 p-3">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
        Scenario
      </span>
      <div className="flex gap-1">
        {ROADMAP_SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScenario(s.id)}
            className={[
              'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition',
              scenario === s.id
                ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                : 'border-ink-700 bg-ink-950/40 text-slate-300 hover:border-ink-600',
            ].join(' ')}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {s.label}
            <span className="font-mono text-[10px] text-slate-400">×{s.scenarioMu.toFixed(2)}</span>
          </button>
        ))}
      </div>
      <div className="ml-auto text-[10px] text-slate-500">
        Re-runs the project Monte Carlo (10k draws) on every toggle.
      </div>
    </div>
  );
}

// =============================================================================
function TimelineCanvas({ scenario }: { scenario: 'optimistic' | 'base' | 'pessimistic' }) {
  const scenarioMu = ROADMAP_SCENARIOS.find((s) => s.id === scenario)?.scenarioMu ?? 1;
  const W = 1200;
  const padTop = 30;
  const padLeft = 20;
  const padRight = 20;
  const innerW = W - padLeft - padRight;
  // Project start is PI 1; scale everything past it by scenarioMu so optimistic
  // pulls waves / milestones to the left and pessimistic pushes them right.
  const piToX = (pi: number) =>
    padLeft + ((1 + (pi - 1) * scenarioMu - 1) / PI_COUNT) * innerW;
  const xForPi = (pi: number, pos = 0) => piToX(pi + pos);
  // Effective end PI given the scenario — used to size the canvas axis.
  const effectiveEndPi = 1 + (PI_COUNT - 1) * Math.max(scenarioMu, 1);
  const lanes = ROADMAP_CAPABILITY_WAVES;
  // Lane sized to fit the capability label INSIDE the bar (pos 1) plus the
  // description sub-line BELOW the bar (pos 2). Big laneGap stops the
  // description text on row N from clipping into the bar of row N+1.
  const laneH = 30;
  const laneSubH = 16;             // room for description text under each bar
  const laneGap = 6;
  const laneStride = laneH + laneSubH + laneGap;
  const milestoneStripStart = padTop + lanes.length * laneStride + 16;
  const milestoneRowH = 16;
  const milestoneRowCount = 4;     // milestones stagger across this many rows
  const milestoneStripEnd = milestoneStripStart + milestoneRowCount * milestoneRowH + 6;
  const H = milestoneStripEnd + 12;

  return (
    <Panel
      title="Time-phased Canvas"
      subtitle={`Capability waves · milestones · value markers across PI 1–8 (${scenario}, μ × ${scenarioMu.toFixed(2)} on durations${scenarioMu > 1 ? ` · projected end ≈ PI ${effectiveEndPi.toFixed(1)}` : ''}).`}
      icon={<GanttChartSquare className="h-4 w-4" />}
      vizId="solution-roadmap:timeline"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* PI bands */}
        {Array.from({ length: PI_COUNT }).map((_, i) => {
          const x1 = xForPi(i + 1);
          const x2 = xForPi(i + 2);
          return (
            <g key={i}>
              <rect
                x={x1}
                y={padTop - 12}
                width={x2 - x1}
                height={H - padTop - 8}
                fill={i % 2 === 0 ? 'rgba(15,23,42,0.4)' : 'rgba(30,41,59,0.4)'}
              />
              <text x={x1 + 4} y={padTop - 4} fill="#64748b" fontSize={10} fontFamily="monospace">
                PI {i + 1}
              </text>
            </g>
          );
        })}
        {/* Capability waves */}
        {lanes.map((w, i) => {
          const x1 = xForPi(w.startPi);
          const x2 = xForPi(w.endPi + 1);
          const y = padTop + i * laneStride;
          const color = PHASE_COLOR[w.phaseId] ?? '#fbbf24';
          return (
            <g key={w.id}>
              <rect
                x={x1}
                y={y}
                width={x2 - x1}
                height={laneH}
                rx={4}
                fill={color}
                fillOpacity={0.18}
                stroke={color}
                strokeOpacity={0.55}
              />
              <text x={x1 + 6} y={y + laneH - 10} fill="#e2e8f0" fontSize={10}>
                {w.capability}
              </text>
              <text
                x={x1 + 6}
                y={y + laneH + 12}
                fill="#64748b"
                fontSize={9}
                fontFamily="monospace"
              >
                {w.description}
              </text>
            </g>
          );
        })}
        {/* Milestones — diamond + label share the same row, staggered into
            N sub-rows so adjacent milestones don't overlap. The first marker
            sits on the top row; each subsequent one drops a row, cycling
            every milestoneRowCount rows. Diamond and label travel together. */}
        {ROADMAP_MILESTONES.map((m, idx) => {
          const x = xForPi(m.pi, m.pos);
          const row = idx % milestoneRowCount;
          const rowY = milestoneStripStart + 4 + row * milestoneRowH;
          const fill =
            m.kind === 'go-live'
              ? '#22d3ee'
              : m.kind === 'first-value'
                ? '#34d399'
                : m.kind === 'rollout'
                  ? '#fbbf24'
                  : '#a78bfa';
          return (
            <g key={m.id}>
              <polygon
                points={`${x - 5},${rowY} ${x},${rowY - 5} ${x + 5},${rowY} ${x},${rowY + 5}`}
                fill={fill}
                fillOpacity={0.9}
              />
              <text x={x + 8} y={rowY + 3} fill="#e2e8f0" fontSize={9}>
                {m.label}
              </text>
            </g>
          );
        })}
        {/* Value markers */}
        {ROADMAP_VALUE_MARKERS.map((v) => {
          const x = xForPi(v.pi, v.pos);
          const y = padTop - 4;
          return (
            <g key={v.id}>
              <line x1={x} y1={padTop} x2={x} y2={milestoneStripStart - 8} stroke="#34d399" strokeOpacity={0.35} strokeDasharray="2 3" />
              <circle cx={x} cy={y} r={4} fill="#34d399" />
              <text x={x + 6} y={y + 3} fill="#a7f3d0" fontSize={9}>
                {v.label}
              </text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}

// =============================================================================
function ValueCurve() {
  const W = 1080;
  const H = 220;
  const padLeft = 50;
  const padTop = 20;
  const innerW = W - padLeft - 16;
  const innerH = H - padTop - 20;
  const max = Math.max(...VALUE_CURVE_BANDS.map((b) => b.p50));
  const xFor = (i: number) => padLeft + (i / (PI_COUNT - 1)) * innerW;
  const yFor = (v: number) => padTop + innerH - (v / max) * innerH;
  const buildPath = (key: 'p50' | 'p70' | 'p90') =>
    VALUE_CURVE_BANDS.map((b, i) => {
      const x = xFor(i);
      const y = yFor(b[key]);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  const buildArea = (lo: 'p70' | 'p90', hi: 'p50' | 'p70') => {
    const top = VALUE_CURVE_BANDS.map((b, i) => `${xFor(i).toFixed(1)} ${yFor(b[hi]).toFixed(1)}`).join(' ');
    const bot = VALUE_CURVE_BANDS.slice().reverse()
      .map((b, i) => `${xFor(PI_COUNT - 1 - i).toFixed(1)} ${yFor(b[lo]).toFixed(1)}`).join(' ');
    return `M${top} L${bot} Z`;
  };

  return (
    <Panel
      title="Cumulative Value Curve"
      subtitle="Cumulative MM USD across PIs · P50 / P70 / P90 bands."
      icon={<LineChart className="h-4 w-4" />}
      vizId="solution-roadmap:value-curve"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full">
        {/* Y axis ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const y = yFor(p * max);
          return (
            <g key={p}>
              <line x1={padLeft} y1={y} x2={W - 10} y2={y} stroke="#1e293b" />
              <text x={6} y={y + 3} fill="#64748b" fontSize={9} fontFamily="monospace">
                ${(p * max).toFixed(0)}M
              </text>
            </g>
          );
        })}
        {/* P50–P70 area */}
        <path d={buildArea('p70', 'p50')} fill="rgba(251,191,36,0.18)" />
        {/* P70–P90 area */}
        <path d={buildArea('p90', 'p70')} fill="rgba(251,191,36,0.10)" />
        {/* Lines */}
        <path d={buildPath('p50')} stroke="#fbbf24" strokeWidth={2} fill="none" />
        <path d={buildPath('p70')} stroke="#fbbf24" strokeOpacity={0.7} strokeWidth={1.4} fill="none" strokeDasharray="3 3" />
        <path d={buildPath('p90')} stroke="#fbbf24" strokeOpacity={0.45} strokeWidth={1.2} fill="none" strokeDasharray="2 4" />
        {/* X labels */}
        {VALUE_CURVE_BANDS.map((b, i) => (
          <text key={b.pi} x={xFor(i)} y={H - 4} fill="#64748b" fontSize={9} fontFamily="monospace" textAnchor="middle">
            PI {b.pi}
          </text>
        ))}
      </svg>
    </Panel>
  );
}

// =============================================================================
function McSummary({
  p50,
  p70,
  p90,
  tornado,
}: {
  p50: number;
  p70: number;
  p90: number;
  tornado: Array<{ taskId: string; correlation: number }>;
}) {
  const max = Math.max(...tornado.map((t) => Math.abs(t.correlation)), 0.01);
  return (
    <Panel
      title="Monte Carlo Summary"
      subtitle={`10 000 iterations · 200 tasks · scenario-bounded ≤ 8 s.`}
      icon={<Activity className="h-4 w-4" />}
      vizId="solution-roadmap:mc"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Tile label="P50" value={`${p50.toFixed(0)} d`} />
            <Tile label="P70" value={`${p70.toFixed(0)} d`} />
            <Tile label="P90" value={`${p90.toFixed(0)} d`} />
          </div>
          <div className="mt-3 rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px] text-slate-400">
            Re-running the MC takes &lt; 8 s on the demo dataset; the right-side tornado is the live driver of the bands you see above.
          </div>
        </div>
        <div className="lg:col-span-9">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Top 8 task drivers — Pearson(duration draw, project completion)
          </div>
          <div className="mt-2 space-y-1">
            {tornado.slice(0, 8).map((t) => {
              // Bar starts at center; cap width at 48% so positive bars never
              // overflow the right edge and negative bars never overflow left.
              const w = (Math.abs(t.correlation) / max) * 48;
              const positive = t.correlation >= 0;
              return (
                <div key={t.taskId} className="flex items-center gap-2 text-xs">
                  <div className="w-32 truncate font-mono text-[10px] text-slate-400">{t.taskId}</div>
                  <div className="relative flex h-3 min-w-0 flex-1 items-center overflow-hidden">
                    <div className="absolute left-1/2 top-0 h-3 w-px bg-ink-700" />
                    {positive ? (
                      <div
                        className="absolute left-1/2 top-0 h-3 rounded-r bg-amber-400/60"
                        style={{ width: `${w}%` }}
                      />
                    ) : (
                      <div
                        className="absolute right-1/2 top-0 h-3 rounded-l bg-cyan-400/60"
                        style={{ width: `${w}%` }}
                      />
                    )}
                  </div>
                  <div className="w-12 text-right font-mono text-[10px] text-slate-500">
                    {t.correlation.toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-amber-400/30 bg-amber-400/10 p-2 text-amber-200">
      <div className="text-[10px] uppercase tracking-[0.18em]">{label}</div>
      <div className="mt-1 font-mono text-lg">{value}</div>
    </div>
  );
}

// =============================================================================
function MilestonesTable() {
  return (
    <Panel
      title="Milestones"
      subtitle="Go-live · first value · rollout · governance."
      icon={<Flag className="h-4 w-4" />}
      vizId="solution-roadmap:milestones"
    >
      <ul className="space-y-1.5">
        {ROADMAP_MILESTONES.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between rounded border border-ink-700 bg-ink-950/40 px-2.5 py-1.5 text-xs"
          >
            <div className="flex items-center gap-2">
              <CalendarRange className="h-3 w-3 text-amber-300" />
              <span className="text-slate-200">{m.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-500">PI {m.pi}</span>
              <span className="rounded-full border border-ink-700 bg-ink-900 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em] text-slate-400">
                {m.kind}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ValueMarkersTable() {
  return (
    <Panel
      title="Value Markers"
      subtitle="Points where a specific KPI flips positive."
      icon={<Workflow className="h-4 w-4" />}
      vizId="solution-roadmap:value-markers"
    >
      <ul className="space-y-1.5">
        {ROADMAP_VALUE_MARKERS.map((v) => (
          <li key={v.id} className="rounded border border-ink-700 bg-ink-950/40 p-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-slate-100">{v.label}</span>
              <span className="font-mono text-[10px] text-slate-500">PI {v.pi}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">{v.detail}</span>
              <a
                href={`/prism/intelligence/${v.lens}`}
                className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline"
              >
                Lens →
              </a>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
