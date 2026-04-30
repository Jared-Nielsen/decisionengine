// =============================================================================
// Turnaround & Capex Scheduler — multi-year refinery TAR + capital portfolio
// view. Eight major sections drive the planner workflow:
//
//   1. KPI strip           — six rolling-12 indicators with delta + spark.
//   2. Master Gantt        — 7 sites x 36 months, lane-packed stacking, with
//                            quarter gridlines, permit shading, blackouts,
//                            "now" line, dashed P10/P90 slip halos.
//   3. Capex portfolio     — NPV vs CapEx scatter, bubble = uplift, color =
//                            lever, with computed Pareto frontier curve.
//   4. Resource leveling   — six-trade stacked area over 18 months with cap
//                            line + over-allocation overlay.
//   5. Critical-path DAG   — 12-node sample TAR network. Click a node OR an
//                            edge to slide in a detail panel with bound
//                            data-source pills (Live + Open in Reference).
//   6. Opportunity cost    — twin-axis line + bars + dashed unmet backlog.
//   7. Permit calendar     — 7x36 heatmap. Click a cell -> centered modal
//                            (no hover info, escape/backdrop close) with
//                            permit name, issuing body, source pills.
//   8. Scenario compare    — Current / Optimized / Stress side-by-side.
//
// Quarter integration: the AnimatePresence key fades data when the user
// changes quarter. The data builders in TurnaroundCapex.data.ts are
// deterministic zero-arg today (single canonical horizon) — we still
// resolve `seedFor(BASE_SEED)` so the per-quarter motion key is stable
// and the page is wired for future per-quarter datasets.
// =============================================================================

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Database,
  GitBranch,
  Layers,
  ShieldAlert,
  TrendingUp,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import { useQuarter } from '../quarter/QuarterContext';
import { useReference } from '../reference/ReferenceContext';
import { findDataSource } from '../reference/data-sources';
import { DataSourceIcon, ExplainButton, FormulaIcon } from '../reference';
import { VoiceTourButton, type VoiceTourStep } from '../voice-tour';
import {
  HORIZON_MONTHS,
  LEVER_COLORS,
  NOW_MONTH,
  PERMIT_SHADED_MONTHS,
  QUARTERS,
  SITES,
  TRADE_COLORS,
  buildBlackouts,
  buildCalendar,
  buildCapex,
  buildDag,
  buildKpis,
  buildOppCost,
  buildPortfolio,
  buildResourceDemand,
  buildScenarios,
  buildTurnarounds,
  paretoFrontier,
  type CalendarCell,
  type CapexProject,
  type DagEdge,
  type DagNode,
  type KpiCard as KpiCardData,
  type Lever,
  type OppCostMonth,
  type PortfolioPoint,
  type ResourceDay,
  type ScenarioCard,
  type Trade,
  type TurnaroundEvent,
} from './TurnaroundCapex.data';

const BASE_SEED = 0xca7e2;

// =============================================================================
// Voice tour
// =============================================================================

const TURNAROUND_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="tc-kpis"]',
    title: 'Turnaround & capex KPIs',
    narration:
      'Six rolling-twelve indicators frame the entire portfolio: total committed capital, planned turnaround days, days saved versus plan, schedule slip risk, opportunity-cost gap, and the share of the plan already past final investment decision.',
  },
  {
    selector: '[data-voice-tour="tc-gantt"]',
    title: 'Multi-year master Gantt',
    narration:
      'Seven refineries down the rows, thirty-six months across the top. Within each row events are lane-packed so overlapping work appears stacked rather than colliding. Amber bars are turnarounds, cyan bars are capital projects. Dashed rose halos show the P-ten to P-ninety slip envelope. Pink bands are adjacency blackouts the planner cannot stack.',
  },
  {
    selector: '[data-voice-tour="tc-portfolio"]',
    title: 'Capex portfolio scatter',
    narration:
      'Capital cost on the x-axis, net present value on the y-axis. Bubble size scales with expected uplift in dollars per day. The dashed amber curve is the Pareto frontier — the set of projects that maximise return for any given capital budget.',
  },
  {
    selector: '[data-voice-tour="tc-resources"]',
    title: 'Resource leveling',
    narration:
      'Six craft trades stacked over the next eighteen months. The thick amber line is the available labour cap. Wherever the stack pierces the cap we shade the over-allocation in rose, signalling the schedule needs to flatten or borrow crews.',
  },
  {
    selector: '[data-voice-tour="tc-dag"]',
    title: 'Critical-path DAG',
    narration:
      'Twelve-node task network for the upcoming Catlettsburg crude unit turnaround. Amber edges form the critical path. Click any node or edge to inspect predecessors, slack, and the bound data sources powering that step — PI tags for sensors, SAP for materials, lab LIMS for assays, APC for setpoints.',
  },
  {
    selector: '[data-voice-tour="tc-oppcost"]',
    title: 'Opportunity-cost overlay',
    narration:
      'Monthly opportunity-cost gap as a dollars-per-day line, capex spend as cyan bars, unmet backlog as a dashed line. Annotations call out specific recommended pulls or defers from the optimizer.',
  },
  {
    selector: '[data-voice-tour="tc-calendar"]',
    title: 'Permit & constraint calendar',
    narration:
      'Seven sites by thirty-six months. Green is clear, amber is permit pending, rose is hard blackout. Click a cell for the agency, expected resolution, and the contract or registry source backing that constraint.',
  },
];

// =============================================================================
// Source-binding heuristics
// -----------------------------------------------------------------------------
// Each DAG node + each calendar event needs 2-3 source IDs from the registry.
// PI for sensors, Cognite for context, SAP for materials, Lab LIMS for assays,
// APC for setpoints, Flowcal for custody, SIRION for contracts, Model Registry
// for engineering reference docs.
// =============================================================================

interface SourceBinding {
  id: string;
  reason: string;
}

const DAG_NODE_SOURCES: Record<string, SourceBinding[]> = {
  n1: [
    { id: 'sirion-clm', reason: 'Permit-to-work + contractor LOTO contracts' },
    { id: 'cognite-cdf', reason: 'P&ID and isolation list context' },
    { id: 'rest-model-registry', reason: 'Approved isolation procedure rev' },
  ],
  n2: [
    { id: 'pi-galveston', reason: 'Steam header pressure / temperature trend' },
    { id: 'apc-galveston', reason: 'Steam-out setpoint sequence' },
    { id: 'sirion-clm', reason: 'Blinding service contract' },
  ],
  n3: [
    { id: 'pi-galveston', reason: 'Tower delta-P decay during chemical wash' },
    { id: 'lab-lims-products', reason: 'Wash-water assays' },
    { id: 'cognite-cdf', reason: 'Tower internals 3D context' },
  ],
  n4: [
    { id: 'sap-s4', reason: 'Heater retube material reservation' },
    { id: 'cognite-cdf', reason: 'Coil ISO drawings + history' },
    { id: 'rest-model-registry', reason: 'Heater performance curves' },
  ],
  n5: [
    { id: 'pi-galveston', reason: 'Historical tray fouling temperature' },
    { id: 'lab-lims-products', reason: 'Internals coupon analysis' },
  ],
  n6: [
    { id: 'pi-galveston', reason: 'Pump-around bearing vibration' },
    { id: 'sap-s4', reason: 'Mechanical seal kit issuance' },
  ],
  n7: [
    { id: 'cognite-cdf', reason: 'Reactor weld map + UT history' },
    { id: 'sap-s4', reason: 'Inconel buttering rod inventory' },
    { id: 'rest-model-registry', reason: 'PWHT thermal procedure' },
  ],
  n8: [
    { id: 'apc-galveston', reason: 'Loop tuning constants of record' },
    { id: 'pi-galveston', reason: 'Loop step-test response trends' },
  ],
  n9: [
    { id: 'pi-galveston', reason: 'Exchanger U-value drift baseline' },
    { id: 'lab-lims-products', reason: 'Tube-side foulant assay' },
  ],
  n10: [
    { id: 'sap-s4', reason: 'Gasket + bolt issue + return MRP' },
    { id: 'sirion-clm', reason: 'Mechanical contractor scope contract' },
    { id: 'cognite-cdf', reason: 'Boxing checksheet context' },
  ],
  n11: [
    { id: 'pi-galveston', reason: 'Hydrotest pressure ramp' },
    { id: 'flowcal-pipe', reason: 'Custody-quality pressure custody log' },
  ],
  n12: [
    { id: 'apc-galveston', reason: 'Cutover sequence / ramp setpoints' },
    { id: 'pi-galveston', reason: 'Live unit start-up tag stream' },
    { id: 'cognite-cdf', reason: 'Operating envelope monitoring' },
  ],
};

const DAG_EDGE_REASONS: Record<string, string> = {
  'n1->n2': 'Permit must close before steam-out can start (FS, lag 0d)',
  'n2->n3': 'Tower must be steamed before chemical wash (FS, lag 8h)',
  'n2->n4': 'Heater isolation must complete before retube cut-out (FS, lag 0d, saturated)',
  'n2->n5': 'Tray inspection requires unit isolation complete (FS, lag 0d)',
  'n3->n6': 'Pump-around can begin once tower is clean (FS, lag 1d)',
  'n4->n7': 'Reactor weld waits on heater coil readiness (FS, lag 0d, saturated)',
  'n5->n8': 'Loop check follows tray inspection (FS, lag 0d)',
  'n6->n9': 'Exchanger work follows pump-around (FS, lag 0d)',
  'n7->n10': 'Reassembly waits on weld + PWHT signoff (FS, lag 1d)',
  'n8->n10': 'Reassembly waits on loop functional check (FS, lag 0d)',
  'n9->n10': 'Reassembly waits on exchanger close-up (FS, lag 0d)',
  'n10->n11': 'Pressure test waits on box-up (FS, lag 0d)',
  'n11->n12': 'Cutover begins after pressure test acceptance (FS, lag 0d)',
};

const CALENDAR_PERMIT_SOURCES: SourceBinding[] = [
  { id: 'sirion-clm', reason: 'Permit + agreement repository' },
  { id: 'rest-model-registry', reason: 'Approved compliance template' },
];

const CALENDAR_BLACKOUT_SOURCES: SourceBinding[] = [
  { id: 'sirion-clm', reason: 'Adjacency MOU + supply guarantee' },
  { id: 'cognite-cdf', reason: 'Operating envelope / unit context' },
  { id: 'rest-model-registry', reason: 'Network supply model' },
];

const CALENDAR_CLEAR_SOURCES: SourceBinding[] = [
  { id: 'cognite-cdf', reason: 'Site model snapshot' },
];

// =============================================================================
// Page entry
// =============================================================================

export function TurnaroundCapex() {
  const { key, seedFor } = useQuarter();
  // seedFor is reserved for future per-quarter datasets — current data
  // builders are deterministic and zero-arg by design.
  void seedFor(BASE_SEED);

  const kpis = useMemo(() => buildKpis(), []);
  const turnarounds = useMemo(() => buildTurnarounds(), []);
  const capex = useMemo(() => buildCapex(), []);
  const blackouts = useMemo(() => buildBlackouts(), []);
  const portfolio = useMemo(() => buildPortfolio(), []);
  const resources = useMemo(() => buildResourceDemand(), []);
  const dag = useMemo(() => buildDag(), []);
  const oppCost = useMemo(() => buildOppCost(), []);
  const calendar = useMemo(() => buildCalendar(), []);
  const scenarios = useMemo(() => buildScenarios(), []);

  return (
    <PageScaffold
      title="Turnaround & Capex Scheduler"
      subtitle="Dynamic scheduling that treats turnarounds and capital projects as joint optimization variables."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="space-y-4"
        >
          <div className="flex items-center justify-end">
            <VoiceTourButton steps={TURNAROUND_TOUR_STEPS} />
          </div>

          <div data-voice-tour="tc-kpis">
            <KpiStrip items={kpis} />
          </div>

          <div data-voice-tour="tc-gantt">
            <GanttPanel
              turnarounds={turnarounds}
              capex={capex}
              blackouts={blackouts}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div data-voice-tour="tc-portfolio" className="xl:col-span-2">
              <PortfolioPanel points={portfolio} />
            </div>
            <div data-voice-tour="tc-resources">
              <ResourcePanel rows={resources} />
            </div>
          </div>

          <div data-voice-tour="tc-dag">
            <DagPanel nodes={dag.nodes} edges={dag.edges} />
          </div>

          <div data-voice-tour="tc-oppcost">
            <OppCostPanel rows={oppCost} />
          </div>

          <div data-voice-tour="tc-calendar">
            <CalendarPanel cells={calendar} />
          </div>

          <ScenarioCompare cards={scenarios} />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// =============================================================================
// Shared primitives
// =============================================================================

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  vizId,
  right,
}: {
  icon: typeof Database;
  title: string;
  subtitle?: string;
  vizId: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
          <Icon className="h-3.5 w-3.5 text-amber-400" />
          <span>{title}</span>
        </div>
        {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-2">
        {right && <div className="flex items-center gap-2">{right}</div>}
        <ExplainButton vizId={vizId} />
        <DataSourceIcon vizId={vizId} />
        <FormulaIcon vizId={vizId} />
      </div>
    </div>
  );
}

function SourcePill({
  binding,
}: {
  binding: SourceBinding;
}) {
  const { openLiveStreamForNode, openNode } = useReference();
  const src = findDataSource(binding.id);
  const label = src?.name ?? binding.id;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-accent-400/30 bg-accent-400/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-accent-200"
      title={binding.reason}
    >
      <Database className="h-2.5 w-2.5" />
      <button
        type="button"
        onClick={() => openNode(binding.id)}
        className="font-semibold transition hover:text-accent-100"
      >
        {label}
      </button>
      <button
        type="button"
        onClick={() => openLiveStreamForNode(binding.id)}
        title="Open live stream"
        className="ml-1 inline-flex items-center gap-0.5 rounded border border-amber-400/40 bg-amber-400/10 px-1 py-0.5 text-[9px] font-semibold text-amber-200 transition hover:border-amber-400/70 hover:bg-amber-400/20"
      >
        <Zap className="h-2.5 w-2.5" /> live
      </button>
    </span>
  );
}

// =============================================================================
// 1. KPI STRIP
// =============================================================================

function KpiStrip({ items }: { items: KpiCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map((k) => (
        <KpiCardView key={k.key} k={k} />
      ))}
    </div>
  );
}

function KpiCardView({ k }: { k: KpiCardData }) {
  const toneText =
    k.status === 'ok'
      ? 'text-ok'
      : k.status === 'warn'
        ? 'text-warn'
        : k.status === 'danger'
          ? 'text-danger'
          : 'text-slate-300';
  const toneStroke =
    k.status === 'ok'
      ? '#10b981'
      : k.status === 'warn'
        ? '#f59e0b'
        : k.status === 'danger'
          ? '#ef4444'
          : '#94a3b8';
  const deltaSign = k.delta > 0 ? '+' : '';
  return (
    <div className="panel p-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
        {k.label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`text-xl font-semibold ${toneText}`}>{k.value}</span>
        {k.unit && <span className="text-[10px] text-slate-500">{k.unit}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className={`text-[10px] font-mono ${toneText}`}>
          {deltaSign}
          {k.delta.toFixed(1)}% YoY
        </span>
        <Sparkline values={k.spark} stroke={toneStroke} />
      </div>
    </div>
  );
}

function Sparkline({ values, stroke }: { values: number[]; stroke: string }) {
  if (values.length === 0) return null;
  const w = 64;
  const h = 18;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / span) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth={1.4} />
    </svg>
  );
}

// =============================================================================
// 2. MASTER GANTT — lane-packed stacking
// -----------------------------------------------------------------------------
// For each refinery row, we sort the row's events by start month and greedily
// place each one in the lowest lane that has no overlap. Lane height is fixed
// (LANE_H = 26) and the row height grows with the lane count so the timeline
// always fits without overlap.
// =============================================================================

const GANTT_LEFT = 120; // px reserved for refinery labels
const MIN_ROW_H = 56;
const ROW_PAD_TOP = 8;
const ROW_PAD_BOTTOM = 8;
const LANE_H = 26;

interface GanttBar {
  id: string;
  kind: 'turnaround' | 'capex';
  siteId: string;
  start: number; // months
  end: number; // months
  label: string;
  tooltip: string;
  slipP10: number; // days, negative
  slipP90: number; // days, positive
}

interface GanttRow {
  siteId: string;
  bars: { bar: GanttBar; lane: number }[];
  laneCount: number;
  height: number;
  yOffset: number;
}

function packLanes(bars: GanttBar[]): { items: { bar: GanttBar; lane: number }[]; laneCount: number } {
  const sorted = [...bars].sort((a, b) => a.start - b.start);
  const laneEnds: number[] = []; // index = lane, value = end month of last bar
  const items: { bar: GanttBar; lane: number }[] = [];
  for (const b of sorted) {
    let lane = -1;
    for (let i = 0; i < laneEnds.length; i++) {
      if (laneEnds[i] <= b.start) {
        lane = i;
        break;
      }
    }
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(b.end);
    } else {
      laneEnds[lane] = b.end;
    }
    items.push({ bar: b, lane });
  }
  return { items, laneCount: Math.max(1, laneEnds.length) };
}

function GanttPanel({
  turnarounds,
  capex,
  blackouts,
}: {
  turnarounds: TurnaroundEvent[];
  capex: CapexProject[];
  blackouts: ReturnType<typeof buildBlackouts>;
}) {
  const [hover, setHover] = useState<{
    bar: GanttBar;
    x: number;
    y: number;
  } | null>(null);

  const taBars: GanttBar[] = turnarounds.map((t) => ({
    id: t.id,
    kind: 'turnaround',
    siteId: t.siteId,
    start: t.startMonth,
    end: t.startMonth + Math.max(0.5, t.durationDays / 30),
    label: t.unit,
    tooltip: `${t.unit} TAR · ${t.vendor} · $${t.capexMM}M · ${t.durationDays}d · ${t.scope}`,
    slipP10: t.slipP10,
    slipP90: t.slipP90,
  }));
  const cxBars: GanttBar[] = capex.map((c) => ({
    id: c.id,
    kind: 'capex',
    siteId: c.siteId,
    start: c.startMonth,
    end: c.startMonth + c.durationMonths,
    label: c.name,
    tooltip: `${c.name} · ${c.lever} · $${c.capexMM}M capex · NPV $${c.npvMM}M · uplift $${c.upliftKpd}K/d`,
    slipP10: c.slipP10,
    slipP90: c.slipP90,
  }));
  const allBars = [...taBars, ...cxBars];

  // Layout rows
  const rows: GanttRow[] = [];
  let yCursor = 0;
  for (const site of SITES) {
    const siteBars = allBars.filter((b) => b.siteId === site.id);
    const { items, laneCount } = packLanes(siteBars);
    const height = Math.max(
      MIN_ROW_H,
      ROW_PAD_TOP + Math.max(1, laneCount) * LANE_H + ROW_PAD_BOTTOM,
    );
    rows.push({ siteId: site.id, bars: items, laneCount, height, yOffset: yCursor });
    yCursor += height;
  }
  const totalHeight = yCursor;

  // Geometry
  const monthsW = 1100; // px
  const xOf = (m: number) => GANTT_LEFT + (m / HORIZON_MONTHS) * monthsW;
  const totalW = GANTT_LEFT + monthsW + 16;

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={CalendarClock}
        title="Multi-year master Gantt"
        subtitle="7 refineries · 36 months · lane-packed stacking · amber TAR · cyan capex · dashed P10/P90 halo"
        vizId="turnaround-capex:gantt"
        right={<GanttLegend />}
      />
      <div className="relative overflow-x-auto" onMouseLeave={() => setHover(null)}>
        <svg width={totalW} height={totalHeight + 36} className="block">
          {/* quarter gridlines */}
          {QUARTERS.map((q) => (
            <g key={q.month}>
              <line
                x1={xOf(q.month)}
                x2={xOf(q.month)}
                y1={28}
                y2={totalHeight + 28}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={xOf(q.month) + 4}
                y={20}
                fill="#94a3b8"
                fontSize={10}
                fontFamily="ui-monospace, monospace"
              >
                {q.label}
              </text>
            </g>
          ))}

          {/* permit shading bands */}
          {PERMIT_SHADED_MONTHS.map((p) => (
            <rect
              key={p.month}
              x={xOf(p.month)}
              y={28}
              width={xOf(p.month + 1) - xOf(p.month)}
              height={totalHeight}
              fill="#fbbf24"
              opacity={0.05}
            />
          ))}

          {/* blackout bands — only intersect rows for the two affected sites */}
          {blackouts.map((b, i) => {
            const sites = [b.siteIdA, b.siteIdB];
            return sites.map((sId) => {
              const row = rows.find((r) => r.siteId === sId);
              if (!row) return null;
              return (
                <rect
                  key={`${i}-${sId}`}
                  x={xOf(b.startMonth)}
                  y={28 + row.yOffset + 2}
                  width={xOf(b.endMonth) - xOf(b.startMonth)}
                  height={row.height - 4}
                  fill="#fb7185"
                  opacity={0.18}
                />
              );
            });
          })}

          {/* row separators + labels */}
          {rows.map((r) => {
            const site = SITES.find((s) => s.id === r.siteId)!;
            return (
              <g key={r.siteId}>
                <line
                  x1={0}
                  x2={totalW}
                  y1={28 + r.yOffset}
                  y2={28 + r.yOffset}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={12}
                  y={28 + r.yOffset + r.height / 2 + 4}
                  fill="#e2e8f0"
                  fontSize={11}
                  fontFamily="ui-monospace, monospace"
                >
                  {site.short}
                </text>
                <text
                  x={12}
                  y={28 + r.yOffset + r.height / 2 + 16}
                  fill="#64748b"
                  fontSize={9}
                >
                  {site.name}
                </text>
              </g>
            );
          })}
          <line
            x1={0}
            x2={totalW}
            y1={28 + totalHeight}
            y2={28 + totalHeight}
            stroke="#1e293b"
            strokeWidth={1}
          />

          {/* now line */}
          <line
            x1={xOf(NOW_MONTH)}
            x2={xOf(NOW_MONTH)}
            y1={28}
            y2={28 + totalHeight}
            stroke="#fbbf24"
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
          <text
            x={xOf(NOW_MONTH) + 4}
            y={28 + totalHeight + 12}
            fill="#fbbf24"
            fontSize={10}
            fontFamily="ui-monospace, monospace"
          >
            now
          </text>

          {/* bars */}
          {rows.map((r) => {
            const ry = 28 + r.yOffset + ROW_PAD_TOP;
            return r.bars.map(({ bar, lane }) => {
              const x = xOf(bar.start);
              const w = Math.max(4, xOf(bar.end) - x);
              const y = ry + lane * LANE_H;
              const fill = bar.kind === 'turnaround' ? '#fbbf24' : '#22d3ee';
              const slipLeftDays = -bar.slipP10; // positive number of days
              const slipRightDays = bar.slipP90;
              const haloX = x - (slipLeftDays / 30) * (monthsW / HORIZON_MONTHS);
              const haloW =
                w +
                ((slipLeftDays + slipRightDays) / 30) *
                  (monthsW / HORIZON_MONTHS);
              return (
                <g
                  key={bar.id}
                  onMouseEnter={(e) =>
                    setHover({
                      bar,
                      x: e.clientX,
                      y: e.clientY,
                    })
                  }
                  onMouseMove={(e) =>
                    setHover((h) =>
                      h ? { ...h, x: e.clientX, y: e.clientY } : h,
                    )
                  }
                  className="cursor-pointer"
                >
                  {/* dashed P10/P90 halo */}
                  <rect
                    x={haloX}
                    y={y - 2}
                    width={Math.max(haloW, w + 4)}
                    height={LANE_H - 6}
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth={1}
                    strokeDasharray="3 2"
                    rx={3}
                    opacity={0.6}
                  />
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={LANE_H - 8}
                    fill={fill}
                    opacity={0.85}
                    rx={3}
                  />
                  <text
                    x={x + 4}
                    y={y + LANE_H - 14}
                    fill="#0f172a"
                    fontSize={9}
                    fontFamily="ui-monospace, monospace"
                    pointerEvents="none"
                  >
                    {bar.label.length > 18 ? bar.label.slice(0, 18) + '…' : bar.label}
                  </text>
                </g>
              );
            });
          })}
        </svg>
        {hover && (
          <div
            className="pointer-events-none fixed z-30 max-w-xs rounded-md border border-ink-700 bg-ink-900/95 px-2 py-1.5 text-[10px] text-slate-200 shadow-xl"
            style={{ left: hover.x + 12, top: hover.y + 12 }}
          >
            <div className="font-semibold text-amber-200">{hover.bar.label}</div>
            <div className="text-slate-400">{hover.bar.tooltip}</div>
            <div className="mt-1 font-mono text-[9px] text-rose-300">
              slip: P10 {hover.bar.slipP10}d · P90 +{hover.bar.slipP90}d
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GanttLegend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
      <span className="inline-flex items-center gap-1">
        <span className="inline-block h-2 w-3 rounded-sm bg-amber-400" /> TAR
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="inline-block h-2 w-3 rounded-sm bg-accent-400" /> capex
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="inline-block h-2 w-3 rounded-sm bg-rose-400/40" /> blackout
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="inline-block h-2 w-3 border border-rose-400 border-dashed" /> slip P10/P90
      </span>
    </div>
  );
}

// =============================================================================
// 3. CAPEX PORTFOLIO — NPV vs CapEx scatter
// =============================================================================

function PortfolioPanel({ points }: { points: PortfolioPoint[] }) {
  const w = 600;
  const h = 320;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 36;
  const minCx = 0;
  const maxCx = Math.max(...points.map((p) => p.capex), 100) * 1.05;
  const minNpv = Math.min(...points.map((p) => p.npv), 0);
  const maxNpv = Math.max(...points.map((p) => p.npv), 100);
  const xOf = (cx: number) => padL + ((cx - minCx) / (maxCx - minCx)) * (w - padL - padR);
  const yOf = (npv: number) =>
    padT + (1 - (npv - minNpv) / (maxNpv - minNpv)) * (h - padT - padB);
  const minU = Math.min(...points.map((p) => p.uplift));
  const maxU = Math.max(...points.map((p) => p.uplift));
  const rOf = (u: number) => 5 + ((u - minU) / Math.max(1, maxU - minU)) * 14;

  const frontier = paretoFrontier(points);
  const xTicks = 5;
  const yTicks = 5;

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={BarChart3}
        title="Capex portfolio · NPV vs CapEx"
        subtitle="bubble = uplift $K/d · color = strategic lever · dashed amber Pareto frontier"
        vizId="turnaround-capex:portfolio"
      />
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
        {/* gridlines */}
        {Array.from({ length: xTicks + 1 }).map((_, i) => {
          const cx = minCx + (i / xTicks) * (maxCx - minCx);
          const x = xOf(cx);
          return (
            <g key={`x${i}`}>
              <line x1={x} x2={x} y1={padT} y2={h - padB} stroke="#1e293b" strokeWidth={1} />
              <text x={x} y={h - padB + 14} fill="#64748b" fontSize={9} textAnchor="middle">
                ${cx.toFixed(0)}M
              </text>
            </g>
          );
        })}
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const npv = minNpv + (i / yTicks) * (maxNpv - minNpv);
          const y = yOf(npv);
          return (
            <g key={`y${i}`}>
              <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#1e293b" strokeWidth={1} />
              <text x={padL - 6} y={y + 3} fill="#64748b" fontSize={9} textAnchor="end">
                ${npv.toFixed(0)}M
              </text>
            </g>
          );
        })}
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#334155" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#334155" />
        <text x={w / 2} y={h - 4} fill="#94a3b8" fontSize={10} textAnchor="middle">
          CapEx
        </text>
        <text
          x={12}
          y={h / 2}
          fill="#94a3b8"
          fontSize={10}
          textAnchor="middle"
          transform={`rotate(-90 12 ${h / 2})`}
        >
          NPV
        </text>

        {/* zero NPV line */}
        {minNpv < 0 && (
          <line
            x1={padL}
            x2={w - padR}
            y1={yOf(0)}
            y2={yOf(0)}
            stroke="#475569"
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        )}

        {/* Pareto frontier */}
        <polyline
          points={frontier.map((p) => `${xOf(p.capex).toFixed(1)},${yOf(p.npv).toFixed(1)}`).join(' ')}
          fill="none"
          stroke="#fbbf24"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />

        {/* bubbles */}
        {points.map((p) => (
          <g key={p.id}>
            <circle
              cx={xOf(p.capex)}
              cy={yOf(p.npv)}
              r={rOf(p.uplift)}
              fill={LEVER_COLORS[p.lever]}
              opacity={0.55}
              stroke={LEVER_COLORS[p.lever]}
              strokeWidth={1}
            />
            {p.featured && (
              <text
                x={xOf(p.capex) + rOf(p.uplift) + 4}
                y={yOf(p.npv) + 3}
                fill="#fef3c7"
                fontSize={9}
                fontFamily="ui-monospace, monospace"
              >
                {p.name}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.keys(LEVER_COLORS) as Lever[]).map((lv) => (
          <span key={lv} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: LEVER_COLORS[lv] }}
            />
            {lv}
          </span>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// 4. RESOURCE LEVELING — stacked area
// =============================================================================

const TRADE_ORDER: Trade[] = [
  'turnaround',
  'mechanical',
  'electrical',
  'instrumentation',
  'scaffolding',
  'civil',
];

function ResourcePanel({ rows }: { rows: ResourceDay[] }) {
  const w = 540;
  const h = 320;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const cap = 1.0;
  const xOf = (i: number) => padL + (i / (rows.length - 1)) * (w - padL - padR);
  const totals = rows.map((r) =>
    TRADE_ORDER.reduce((acc, tr) => acc + r.byTrade[tr], 0),
  );
  const yMax = Math.max(1.4, Math.max(...totals));
  const yOf = (v: number) => padT + (1 - v / yMax) * (h - padT - padB);

  // stacked polygons
  const stackPaths: { trade: Trade; d: string }[] = [];
  const stack = TRADE_ORDER.map(() => 0);
  // we'll build top + bottom for each trade by computing running totals along x
  // pre-compute prefix sums
  const prefix: number[][] = []; // [day][trade] -> cumulative up to trade i
  for (let d = 0; d < rows.length; d++) {
    const cum: number[] = [];
    let acc = 0;
    for (let i = 0; i < TRADE_ORDER.length; i++) {
      acc += rows[d].byTrade[TRADE_ORDER[i]];
      cum.push(acc);
    }
    prefix.push(cum);
  }
  for (let i = 0; i < TRADE_ORDER.length; i++) {
    const top: string[] = [];
    const bottom: string[] = [];
    for (let d = 0; d < rows.length; d++) {
      const upper = prefix[d][i];
      const lower = i === 0 ? 0 : prefix[d][i - 1];
      top.push(`${xOf(d).toFixed(1)},${yOf(upper).toFixed(1)}`);
      bottom.unshift(`${xOf(d).toFixed(1)},${yOf(lower).toFixed(1)}`);
    }
    stackPaths.push({ trade: TRADE_ORDER[i], d: `M${top.join(' L')} L${bottom.join(' L')} Z` });
  }
  void stack;

  // Over-allocation overlay: where total > cap, we shade rose
  const overPolyTop: string[] = [];
  const overPolyBot: string[] = [];
  for (let d = 0; d < rows.length; d++) {
    const tot = totals[d];
    if (tot > cap) {
      overPolyTop.push(`${xOf(d).toFixed(1)},${yOf(tot).toFixed(1)}`);
      overPolyBot.unshift(`${xOf(d).toFixed(1)},${yOf(cap).toFixed(1)}`);
    }
  }

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Layers}
        title="Resource leveling · 18-month craft demand"
        subtitle="6 trades stacked · amber cap line · rose over-allocation overlay"
        vizId="turnaround-capex:resources"
      />
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
        {/* y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1.0, 1.25].map((v) => (
          <g key={v}>
            <line x1={padL} x2={w - padR} y1={yOf(v)} y2={yOf(v)} stroke="#1e293b" />
            <text x={padL - 4} y={yOf(v) + 3} fill="#64748b" fontSize={9} textAnchor="end">
              {(v * 100).toFixed(0)}%
            </text>
          </g>
        ))}
        {/* stacked areas */}
        {stackPaths.map((p) => (
          <path key={p.trade} d={p.d} fill={TRADE_COLORS[p.trade]} opacity={0.7} />
        ))}
        {/* over-allocation */}
        {overPolyTop.length > 1 && (
          <path
            d={`M${overPolyTop.join(' L')} L${overPolyBot.join(' L')} Z`}
            fill="#fb7185"
            opacity={0.45}
          />
        )}
        {/* cap line */}
        <line
          x1={padL}
          x2={w - padR}
          y1={yOf(cap)}
          y2={yOf(cap)}
          stroke="#fbbf24"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text x={w - padR - 30} y={yOf(cap) - 3} fill="#fbbf24" fontSize={9}>
          cap 100%
        </text>
        {/* x ticks every 3 months */}
        {Array.from({ length: 7 }).map((_, i) => {
          const dayIdx = Math.floor((i / 6) * (rows.length - 1));
          const month = Math.round(dayIdx / 30);
          return (
            <text
              key={i}
              x={xOf(dayIdx)}
              y={h - padB + 14}
              fill="#64748b"
              fontSize={9}
              textAnchor="middle"
            >
              M{month}
            </text>
          );
        })}
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#334155" />
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#334155" />
      </svg>
      <div className="mt-1 flex flex-wrap gap-2">
        {TRADE_ORDER.map((tr) => (
          <span key={tr} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
            <span
              className="inline-block h-2 w-2 rounded-sm"
              style={{ background: TRADE_COLORS[tr] }}
            />
            {tr}
          </span>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// 5. CRITICAL-PATH DAG — clickable nodes + edges + bound sources
// -----------------------------------------------------------------------------
// Layout constants:
//   - col gap >= 140px, row gap >= 90px
//   - node 180w x 64h, SVG height >= 540px
// =============================================================================

const DAG_COL_GAP = 200;
const DAG_ROW_GAP = 120;
const DAG_NODE_W = 180;
const DAG_NODE_H = 64;
const DAG_PAD_L = 32;
const DAG_PAD_T = 32;
const DAG_HEIGHT = 560;

interface DagSelection {
  kind: 'node' | 'edge';
  node?: DagNode;
  edge?: DagEdge;
}

function DagPanel({ nodes, edges }: { nodes: DagNode[]; edges: DagEdge[] }) {
  const [selected, setSelected] = useState<DagSelection | null>(null);

  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const svgW = DAG_PAD_L * 2 + cols * DAG_NODE_W + (cols - 1) * (DAG_COL_GAP - DAG_NODE_W);

  const nodeXY = (n: DagNode) => ({
    x: DAG_PAD_L + n.col * DAG_COL_GAP,
    y: DAG_PAD_T + n.row * DAG_ROW_GAP,
  });

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={GitBranch}
        title="Critical-path DAG · CAT CDU TAR"
        subtitle="click a node or an edge to see scope, slack, dependency reason, and bound data sources"
        vizId="turnaround-capex:dag"
      />
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${DAG_HEIGHT}`}
          width={svgW}
          height={DAG_HEIGHT}
          className="block"
        >
          <defs>
            <marker
              id="arrow-amber"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#fbbf24" />
            </marker>
            <marker
              id="arrow-slate"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
            </marker>
          </defs>

          {/* edges first */}
          {edges.map((e) => {
            const a = nodes.find((n) => n.id === e.from);
            const b = nodes.find((n) => n.id === e.to);
            if (!a || !b) return null;
            const aXY = nodeXY(a);
            const bXY = nodeXY(b);
            const x1 = aXY.x + DAG_NODE_W;
            const y1 = aXY.y + DAG_NODE_H / 2;
            const x2 = bXY.x;
            const y2 = bXY.y + DAG_NODE_H / 2;
            const isCritical = a.critical && b.critical;
            const stroke = isCritical ? '#fbbf24' : e.saturation > 0.85 ? '#fb7185' : '#64748b';
            const sw = isCritical ? 2 : e.saturation > 0.85 ? 2 : 1.2;
            const cx = (x1 + x2) / 2;
            return (
              <g
                key={`${e.from}-${e.to}`}
                onClick={() => setSelected({ kind: 'edge', edge: e })}
                className="cursor-pointer"
              >
                <path
                  d={`M ${x1} ${y1} C ${cx} ${y1} ${cx} ${y2} ${x2} ${y2}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={sw}
                  markerEnd={isCritical ? 'url(#arrow-amber)' : 'url(#arrow-slate)'}
                  opacity={0.85}
                />
                <text
                  x={cx}
                  y={(y1 + y2) / 2 - 4}
                  fill={e.saturation > 0.85 ? '#fda4af' : '#94a3b8'}
                  fontSize={9}
                  textAnchor="middle"
                  fontFamily="ui-monospace, monospace"
                  pointerEvents="none"
                >
                  {(e.saturation * 100).toFixed(0)}%
                </text>
              </g>
            );
          })}

          {/* nodes */}
          {nodes.map((n) => {
            const { x, y } = nodeXY(n);
            const isSel = selected?.kind === 'node' && selected.node?.id === n.id;
            return (
              <g
                key={n.id}
                onClick={() => setSelected({ kind: 'node', node: n })}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={DAG_NODE_W}
                  height={DAG_NODE_H}
                  rx={8}
                  fill={n.critical ? 'rgba(251, 191, 36, 0.12)' : 'rgba(15, 23, 42, 0.7)'}
                  stroke={isSel ? '#fef3c7' : n.critical ? '#fbbf24' : '#334155'}
                  strokeWidth={isSel ? 2 : 1.2}
                />
                <text
                  x={x + 10}
                  y={y + 18}
                  fill="#e2e8f0"
                  fontSize={11}
                  fontFamily="ui-monospace, monospace"
                >
                  {n.id.toUpperCase()} · {n.label}
                </text>
                <text
                  x={x + 10}
                  y={y + 36}
                  fill="#94a3b8"
                  fontSize={10}
                >
                  {n.durationDays}d · slack {n.slackDays}d
                </text>
                <text
                  x={x + 10}
                  y={y + 54}
                  fill={n.critical ? '#fbbf24' : '#64748b'}
                  fontSize={9}
                  fontFamily="ui-monospace, monospace"
                >
                  {n.critical ? 'CRITICAL PATH' : 'has slack'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <DagDetailPanel
        selection={selected}
        nodes={nodes}
        edges={edges}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

function DagDetailPanel({
  selection,
  nodes,
  edges,
  onClose,
}: {
  selection: DagSelection | null;
  nodes: DagNode[];
  edges: DagEdge[];
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {selection && (
        <motion.div
          initial={{ x: 360, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 360, opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed right-4 top-20 z-40 w-[360px] max-h-[80vh] overflow-auto rounded-xl border border-amber-400/40 bg-ink-900/95 p-4 shadow-2xl backdrop-blur"
          role="dialog"
          aria-label="DAG detail"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs uppercase tracking-[0.18em] text-amber-200">
              {selection.kind === 'node' ? 'Task detail' : 'Dependency detail'}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
              aria-label="Close detail"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {selection.kind === 'node' && selection.node && (
            <DagNodeDetail node={selection.node} nodes={nodes} edges={edges} />
          )}
          {selection.kind === 'edge' && selection.edge && (
            <DagEdgeDetail edge={selection.edge} nodes={nodes} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DagNodeDetail({
  node,
  nodes,
  edges,
}: {
  node: DagNode;
  nodes: DagNode[];
  edges: DagEdge[];
}) {
  const { openNode } = useReference();
  const preds = edges
    .filter((e) => e.to === node.id)
    .map((e) => nodes.find((n) => n.id === e.from)!)
    .filter(Boolean);
  const succs = edges
    .filter((e) => e.from === node.id)
    .map((e) => nodes.find((n) => n.id === e.to)!)
    .filter(Boolean);
  const sources = DAG_NODE_SOURCES[node.id] ?? [];
  return (
    <div className="mt-2 space-y-3">
      <div>
        <div className="text-base font-semibold text-white">{node.label}</div>
        <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          {node.id} · {node.durationDays}d · slack {node.slackDays}d ·{' '}
          {node.critical ? (
            <span className="text-amber-300">critical</span>
          ) : (
            <span className="text-slate-400">non-critical</span>
          )}
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">
        Scope: {scopeForNode(node)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Predecessors
          </div>
          <ul className="mt-1 space-y-0.5 text-[11px]">
            {preds.length === 0 && <li className="text-slate-500">— none</li>}
            {preds.map((p) => (
              <li key={p.id} className="text-slate-300">
                · {p.label}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Successors
          </div>
          <ul className="mt-1 space-y-0.5 text-[11px]">
            {succs.length === 0 && <li className="text-slate-500">— none</li>}
            {succs.map((p) => (
              <li key={p.id} className="text-slate-300">
                · {p.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Bound data sources
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {sources.map((s) => (
            <SourcePill key={s.id} binding={s} />
          ))}
        </div>
        <ul className="mt-2 space-y-0.5 text-[10px] text-slate-500">
          {sources.map((s) => (
            <li key={s.id}>· {s.id}: {s.reason}</li>
          ))}
        </ul>
      </div>
      {sources.length > 0 && (
        <button
          type="button"
          onClick={() => openNode(sources[0].id)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200 transition hover:bg-amber-400/20"
        >
          <Database className="h-3 w-3" /> Open in Reference
        </button>
      )}
    </div>
  );
}

function DagEdgeDetail({ edge, nodes }: { edge: DagEdge; nodes: DagNode[] }) {
  const { openNode } = useReference();
  const a = nodes.find((n) => n.id === edge.from);
  const b = nodes.find((n) => n.id === edge.to);
  if (!a || !b) return null;
  const reason = DAG_EDGE_REASONS[`${edge.from}->${edge.to}`] ?? 'Finish-to-Start with zero lag.';
  const float = Math.min(a.slackDays, b.slackDays);
  // Combine source bindings from both endpoints
  const seen = new Set<string>();
  const merged: SourceBinding[] = [];
  for (const s of [
    ...(DAG_NODE_SOURCES[a.id] ?? []),
    ...(DAG_NODE_SOURCES[b.id] ?? []),
  ]) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    merged.push(s);
  }
  return (
    <div className="mt-2 space-y-3">
      <div>
        <div className="text-base font-semibold text-white">
          {a.label} <span className="text-slate-500">→</span> {b.label}
        </div>
        <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          saturation {(edge.saturation * 100).toFixed(0)}% · float {float}d
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{reason}</p>
      <p className="text-[11px] leading-relaxed text-slate-400">
        Data linkage: predecessor signoff is captured against {a.id} sources, the
        successor consumes those handover artifacts (procedure rev, isolation
        list, materials reservation) before kicking off. Schedule slip risk on
        this dependency is monitored from the same telemetry — saturation above
        85% triggers an automated replan candidate.
      </p>
      <div>
        <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Bound data sources
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {merged.slice(0, 4).map((s) => (
            <SourcePill key={s.id} binding={s} />
          ))}
        </div>
      </div>
      {merged.length > 0 && (
        <button
          type="button"
          onClick={() => openNode(merged[0].id)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200 transition hover:bg-amber-400/20"
        >
          <Database className="h-3 w-3" /> Open in Reference
        </button>
      )}
    </div>
  );
}

function scopeForNode(n: DagNode): string {
  const scopes: Record<string, string> = {
    n1: 'Lock-out-tag-out and permit-to-work for crude tower, gas testing, blanking schedule prep.',
    n2: 'Steam tower, blind isolation valves, drain inventories, cool to ambient.',
    n3: 'Chemical wash, hydroblast trays, internals inspection scaffolding stand-up.',
    n4: 'Pull and replace fired-heater convection coils, weld up, NDE, pressure check.',
    n5: 'Tray-by-tray boroscope and physical inspection, valve seat lapping, replace fouled trays.',
    n6: 'Pump-around mechanical seal swaps, bearing inspection, alignment, motor megger.',
    n7: 'Reactor weld repair on 2 nozzles, post-weld heat treat, UT verification.',
    n8: 'Loop functional check, calibration of new transmitters, control narrative review.',
    n9: 'Hydroblast and chemical clean shell-and-tube exchangers, replace gaskets, hydrotest.',
    n10: 'Reassemble flanges, torque per spec, pull blinds, sign off boxing checklist.',
    n11: 'Hydrotest at 1.3x design, hold and decay test, leak survey on critical joints.',
    n12: 'Steam-up sequence, controlled feed-in, ramp to design rate, hand back to operations.',
  };
  return scopes[n.id] ?? n.label;
}

// =============================================================================
// 6. OPPORTUNITY-COST OVERLAY
// =============================================================================

function OppCostPanel({ rows }: { rows: OppCostMonth[] }) {
  const w = 1100;
  const h = 240;
  const padL = 56;
  const padR = 56;
  const padT = 16;
  const padB = 36;
  const xOf = (m: number) =>
    padL + (m / (HORIZON_MONTHS - 1)) * (w - padL - padR);

  const maxCx = Math.max(...rows.map((r) => r.capexSpendMM));
  const maxOpp = Math.max(...rows.map((r) => r.oppCostMM));
  const maxBack = Math.max(...rows.map((r) => r.unmetBacklogMM));
  const yCx = (v: number) => padT + (1 - v / maxCx) * (h - padT - padB);
  const yOppRange = Math.max(maxOpp, maxBack / 50);
  const yOpp = (v: number) => padT + (1 - v / yOppRange) * (h - padT - padB);
  const yBack = (v: number) => padT + (1 - v / maxBack) * (h - padT - padB);

  const oppLine = rows
    .map((r) => `${xOf(r.month).toFixed(1)},${yOpp(r.oppCostMM).toFixed(1)}`)
    .join(' ');
  const backLine = rows
    .map((r) => `${xOf(r.month).toFixed(1)},${yBack(r.unmetBacklogMM).toFixed(1)}`)
    .join(' ');
  const barW = (w - padL - padR) / HORIZON_MONTHS - 2;

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={TrendingUp}
        title="Opportunity-cost overlay"
        subtitle="amber line = $/d gap · cyan bars = capex spend · dashed rose = unmet backlog"
        vizId="turnaround-capex:oppcost"
      />
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
        {/* gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const y = padT + p * (h - padT - padB);
          return (
            <line key={p} x1={padL} x2={w - padR} y1={y} y2={y} stroke="#1e293b" />
          );
        })}
        {/* capex bars */}
        {rows.map((r) => {
          const top = yCx(r.capexSpendMM);
          return (
            <rect
              key={r.month}
              x={xOf(r.month) - barW / 2}
              y={top}
              width={barW}
              height={h - padB - top}
              fill="#22d3ee"
              opacity={0.45}
            />
          );
        })}
        {/* unmet backlog dashed */}
        <polyline
          points={backLine}
          fill="none"
          stroke="#fb7185"
          strokeWidth={1.4}
          strokeDasharray="4 3"
        />
        {/* opp cost line */}
        <polyline points={oppLine} fill="none" stroke="#fbbf24" strokeWidth={2} />
        {/* annotations */}
        {rows.map(
          (r) =>
            r.annotation && (
              <g key={`a${r.month}`}>
                <circle cx={xOf(r.month)} cy={yOpp(r.oppCostMM)} r={4} fill="#fbbf24" />
                <text
                  x={xOf(r.month)}
                  y={yOpp(r.oppCostMM) - 8}
                  fill="#fde68a"
                  fontSize={9}
                  textAnchor="middle"
                >
                  {r.annotation}
                </text>
              </g>
            ),
        )}
        {/* axes */}
        <line x1={padL} y1={padT} x2={padL} y2={h - padB} stroke="#334155" />
        <line x1={w - padR} y1={padT} x2={w - padR} y2={h - padB} stroke="#334155" />
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#334155" />
        <text x={padL - 6} y={padT + 8} fill="#fbbf24" fontSize={9} textAnchor="end">
          $/d gap
        </text>
        <text x={w - padR + 6} y={padT + 8} fill="#22d3ee" fontSize={9}>
          $M capex
        </text>
        {QUARTERS.map((q) => (
          <text
            key={q.month}
            x={xOf(q.month)}
            y={h - padB + 14}
            fill="#64748b"
            fontSize={9}
            textAnchor="middle"
          >
            {q.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

// =============================================================================
// 7. PERMIT CALENDAR — heatmap with click-to-modal
// =============================================================================

function CalendarPanel({ cells }: { cells: CalendarCell[] }) {
  const [open, setOpen] = useState<CalendarCell | null>(null);

  const colorOf = (st: CalendarCell['state']) =>
    st === 'clear'
      ? '#10b98133'
      : st === 'permit-pending'
        ? '#f59e0bcc'
        : '#ef4444cc';
  const borderOf = (st: CalendarCell['state']) =>
    st === 'clear' ? '#0f3a2c' : st === 'permit-pending' ? '#a16207' : '#7f1d1d';

  // Build site -> cells lookup
  const grid = SITES.map((s) => ({
    site: s,
    cells: Array.from({ length: HORIZON_MONTHS }, (_, m) =>
      cells.find((c) => c.siteId === s.id && c.month === m)!,
    ),
  }));

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={ShieldAlert}
        title="Constraint & permit calendar"
        subtitle="7 sites x 36 months · click any cell for a full agency + source detail"
        vizId="turnaround-capex:calendar"
        right={
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-sm bg-emerald-500/40" /> clear
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-sm bg-warn" /> pending
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-sm bg-danger" /> blackout
            </span>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <table className="text-[10px]" style={{ borderCollapse: 'separate', borderSpacing: 1 }}>
          <thead>
            <tr>
              <th className="sticky left-0 bg-ink-900 px-2 py-1 text-left text-slate-500"> </th>
              {QUARTERS.map((q) => (
                <th
                  key={q.month}
                  colSpan={3}
                  className="px-1 py-1 text-left font-mono text-slate-500"
                >
                  {q.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row) => (
              <tr key={row.site.id}>
                <td className="sticky left-0 bg-ink-900 px-2 py-1 font-mono text-slate-300">
                  {row.site.short}
                </td>
                {row.cells.map((c) => (
                  <td
                    key={`${row.site.id}-${c.month}`}
                    onClick={() => setOpen(c)}
                    className="cursor-pointer"
                    style={{
                      width: 14,
                      height: 18,
                      background: colorOf(c.state),
                      border: `1px solid ${borderOf(c.state)}`,
                    }}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CalendarModal cell={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function CalendarModal({
  cell,
  onClose,
}: {
  cell: CalendarCell | null;
  onClose: () => void;
}) {
  // Escape to close
  useEffect(() => {
    if (!cell) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cell, onClose]);

  if (!cell) return null;
  const site = SITES.find((s) => s.id === cell.siteId)!;
  const monthLabel = (() => {
    const yr = 2026 + Math.floor(cell.month / 12);
    const mo = cell.month % 12;
    const names = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return `${names[mo]} ${yr}`;
  })();
  const sources =
    cell.state === 'blackout'
      ? CALENDAR_BLACKOUT_SOURCES
      : cell.state === 'permit-pending'
        ? CALENDAR_PERMIT_SOURCES
        : CALENDAR_CLEAR_SOURCES;
  const issuingBody = (() => {
    if (cell.state === 'clear') return '— no agency action required';
    const detail = cell.detail ?? '';
    if (detail.startsWith('TX') || detail.startsWith('TCEQ')) return 'TCEQ (Texas Commission on Environmental Quality)';
    if (detail.startsWith('LDEQ')) return 'LDEQ (Louisiana Department of Environmental Quality)';
    if (detail.startsWith('CARB')) return 'CARB (California Air Resources Board)';
    if (detail.startsWith('IEPA')) return 'IEPA (Illinois EPA)';
    if (detail.startsWith('EGLE')) return 'EGLE (Michigan EGLE)';
    if (detail.startsWith('SCAQMD')) return 'SCAQMD (South Coast AQMD)';
    if (detail.startsWith('UT')) return 'UT DAQ (Utah Division of Air Quality)';
    if (detail.startsWith('KY')) return 'KY DEP / DAQ (Kentucky)';
    return 'State environmental agency';
  })();
  const expectedResolution = (() => {
    if (cell.state === 'clear') return 'n/a';
    if (cell.state === 'blackout') return `Until end of M${cell.month + 2}`;
    return `${monthLabel} + 4 weeks`;
  })();
  const statusColor =
    cell.state === 'clear'
      ? 'text-ok'
      : cell.state === 'permit-pending'
        ? 'text-warn'
        : 'text-danger';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Permit cell detail"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="relative w-full max-w-md rounded-xl border border-amber-400/40 bg-ink-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="text-[10px] uppercase tracking-[0.18em] text-amber-200">
          Permit / constraint detail
        </div>
        <div className="mt-1 text-lg font-semibold text-white">
          {site.name} <span className="text-slate-500">·</span>{' '}
          <span className="font-mono">{monthLabel}</span>
        </div>
        <div className={`mt-1 text-xs font-semibold uppercase tracking-[0.16em] ${statusColor}`}>
          status: {cell.state}
        </div>

        <dl className="mt-4 space-y-2 text-[12px]">
          <DefRow label="Permit / event">
            {cell.detail ?? '— no constraint scheduled'}
          </DefRow>
          <DefRow label="Issuing body">{issuingBody}</DefRow>
          <DefRow label="Expected resolution">{expectedResolution}</DefRow>
        </dl>

        <div className="mt-4">
          <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
            Bound data sources
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {sources.map((s) => (
              <SourcePill key={s.id} binding={s} />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function DefRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-2">
      <dt className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
        {label}
      </dt>
      <dd className="text-slate-200">{children}</dd>
    </div>
  );
}

// =============================================================================
// 8. SCENARIO COMPARE
// =============================================================================

function ScenarioCompare({ cards }: { cards: ScenarioCard[] }) {
  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Activity}
        title="Scenario compare"
        subtitle="Current vs Optimized vs Stress (Hurricane +6w) — capex / TA-days / uplift / slip risk"
        vizId="turnaround-capex:scenarios"
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {cards.map((c) => (
          <ScenarioCardView key={c.key} card={c} />
        ))}
      </div>
    </div>
  );
}

function ScenarioCardView({ card }: { card: ScenarioCard }) {
  const tone =
    card.tone === 'optimized'
      ? { border: 'border-ok/40', accent: 'text-ok', icon: TrendingUp }
      : card.tone === 'stress'
        ? { border: 'border-danger/50', accent: 'text-danger', icon: AlertTriangle }
        : { border: 'border-amber-400/40', accent: 'text-amber-300', icon: Wrench };
  const Icon = tone.icon;
  return (
    <div className={`rounded-xl border ${tone.border} bg-ink-900/80 p-3`}>
      <div className="flex items-center gap-2">
        <Icon className={`h-3.5 w-3.5 ${tone.accent}`} />
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-200">
          {card.label}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <Stat label="CapEx" value={`$${(card.capexMM / 1000).toFixed(2)}B`} />
        <Stat label="TA-days" value={`${card.taDays}`} />
        <Stat label="Uplift" value={`$${card.upliftKpd}K/d`} />
        <Stat
          label="Slip risk"
          value={`${card.slipRiskPct.toFixed(1)}%`}
          tone={
            card.slipRiskPct > 20
              ? 'danger'
              : card.slipRiskPct > 12
                ? 'warn'
                : 'ok'
          }
        />
      </div>
      <ul className="mt-3 space-y-1 text-[11px] text-slate-300">
        {card.deltas.map((d, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <span className={`mt-1 inline-block h-1 w-1 rounded-full ${tone.accent.replace('text-', 'bg-')}`} />
            <span>{d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'ok' | 'warn' | 'danger';
}) {
  const cls =
    tone === 'ok'
      ? 'text-ok'
      : tone === 'warn'
        ? 'text-warn'
        : tone === 'danger'
          ? 'text-danger'
          : 'text-slate-100';
  return (
    <div>
      <div className="text-[9px] uppercase tracking-[0.14em] text-slate-500">{label}</div>
      <div className={`text-base font-semibold ${cls}`}>{value}</div>
    </div>
  );
}
