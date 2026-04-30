import { useMemo } from 'react';
import {
  Network,
  Activity,
  Zap,
  Wind,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  GitBranch,
  Table as TableIcon,
  Clock,
  DollarSign,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import {
  buildKpis,
  buildNetwork,
  buildPinch,
  buildFeasibleRegion,
  buildAllocation,
  buildPsaCycle,
  buildCostDecomp,
  purityColor,
  STATUS_COLOR,
  NODE_KIND_COLOR,
  PSA_STATE_COLOR,
  PSA_STATE_LABEL,
  PSA_CYCLE_MINUTES,
  fmtUsd,
  type Kpi,
  type H2Network,
  type PinchCurves,
  type FeasibleRegion,
  type AllocationTable,
  type PsaSegment,
  type CostBar,
  type PsaState,
} from './HydrogenNetwork.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const HYDROGEN_NETWORK_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="hydrogen-network-kpi-strip"]',
    title: 'Hydrogen network KPIs',
    narration:
      "Six headline tiles summarise how the hydrogen network is performing right now: network recovery, average product purity, vent flow, merchant import, total daily hydrogen spend, and the marginal hydrogen dual price. Sparklines compare each metric to the prior shift and the status pip flips amber or red when the value drifts out of its operating band.",
  },
  {
    selector: '[data-voice-tour="hydrogen-network-network-graph"]',
    title: 'Hydrogen network graph',
    narration:
      'A directed flow graph of the producers, the PSA purifier, the consumers, and any sinks. Pipe colour ramps from amber to cyan with rising H2 purity and pipe width scales with flow in MMscfd, so the dominant arteries jump out. Any flow into the sink column is hydrogen the optimiser is venting and is almost always a flag for the operator.',
  },
  {
    selector: '[data-voice-tour="hydrogen-network-pinch-diagram"]',
    title: 'Hydrogen pinch diagram',
    narration:
      'The Alves and Towler composite-curve construction. The amber stair-step is cumulative supply by purity; the violet stair-step is cumulative demand. The dashed cyan line marks the pinch point — the bottleneck purity. Above the pinch you must import merchant hydrogen, below the pinch you have producer surplus.',
  },
  {
    selector: '[data-voice-tour="hydrogen-network-feasible-region"]',
    title: 'Feasible region polytope',
    narration:
      "The hydrocracker makeup operating envelope plotted as purity by pressure. The amber polygon is the feasible region carved out by consumer minimum specs and PSA capacity. The grey dot is the current operating point and the cyan dot is the MINLP optimum, with a dashed arrow showing the recommended move.",
  },
  {
    selector: '[data-voice-tour="hydrogen-network-allocation-table"]',
    title: 'Allocation matrix',
    narration:
      "The MINLP solution rendered as a source-by-consumer matrix. Cell tint deepens with assigned flow and the green bar under each cell shows remaining link slack. The right-hand column reports source utilisation against supply and the bottom row confirms each consumer's demand has been met.",
  },
  {
    selector: '[data-voice-tour="hydrogen-network-psa-cycle-gantt"]',
    title: 'PSA cycle gantt',
    narration:
      'A four-bed Skarstrom-style PSA cycle phased so that one bed is always adsorbing while the others regenerate. Each row tracks one bed across the eight-minute cycle through adsorb, pressurise, equalise, blowdown, purge, and repressure steps. Beds are offset by two minutes so product hydrogen flow stays continuous downstream.',
  },
  {
    selector: '[data-voice-tour="hydrogen-network-cost-decomposition"]',
    title: 'Cost decomposition',
    narration:
      "Daily hydrogen spend broken into SMR variable cost, reformer H2 credit, PSA energy and tail-gas value, merchant import, vent penalty, and compression power. Each line shows baseline versus MINLP-optimised dollars per day with a green delta of the savings. The total at the bottom is the bottom-line hydrogen network savings number.",
  },
];

// =============================================================================
// Page
// =============================================================================
export function HydrogenNetwork() {
  const kpis = useMemo(() => buildKpis(), []);
  const network = useMemo(() => buildNetwork(), []);
  const pinch = useMemo(() => buildPinch(), []);
  const feasible = useMemo(() => buildFeasibleRegion(), []);
  const allocation = useMemo(() => buildAllocation(), []);
  const psa = useMemo(() => buildPsaCycle(), []);
  const cost = useMemo(() => buildCostDecomp(), []);

  return (
    <PageScaffold
      title="Hydrogen Network Optimization"
      subtitle="Pinch-style hydrogen allocation with purity / pressure constraints (MINLP)."
      headerActions={<VoiceTourButton steps={HYDROGEN_NETWORK_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <div data-voice-tour="hydrogen-network-kpi-strip">
          <Panel
            vizId="hydrogen-network:kpi-strip"
            title="Hydrogen network KPIs"
            subtitle="Recovery, purity, vent, cost — sparklines vs last shift"
            icon={<Activity className="h-4 w-4" />}
          >
            <KpiStrip items={kpis} />
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="hydrogen-network-network-graph" className="xl:col-span-2">
            <NetworkPanel data={network} />
          </div>
          <div data-voice-tour="hydrogen-network-pinch-diagram">
            <PinchPanel data={pinch} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="hydrogen-network-feasible-region">
            <FeasiblePanel data={feasible} />
          </div>
          <div data-voice-tour="hydrogen-network-allocation-table" className="xl:col-span-2">
            <AllocationPanel data={allocation} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="hydrogen-network-psa-cycle-gantt" className="xl:col-span-2">
            <PsaCyclePanel segments={psa} />
          </div>
          <div data-voice-tour="hydrogen-network-cost-decomposition">
            <CostPanel rows={cost} />
          </div>
        </div>
      </div>
    </PageScaffold>
  );
}

// ============================================================================
// KPI STRIP
// ============================================================================

function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {items.map((k) => (
        <KpiCard key={k.key} k={k} />
      ))}
    </div>
  );
}

function KpiCard({ k }: { k: Kpi }) {
  const Icon =
    k.icon === 'network' ? Network : k.icon === 'activity' ? Activity : k.icon === 'wind' ? Wind : Zap;

  const tone = STATUS_COLOR[k.status];
  const Trend = k.delta > 0.05 ? ArrowUpRight : k.delta < -0.05 ? ArrowDownRight : Minus;
  const trendColor =
    k.status === 'ok'
      ? 'text-emerald-300'
      : k.status === 'warn'
      ? 'text-amber-300'
      : k.status === 'danger'
      ? 'text-rose-300'
      : 'text-slate-400';

  const W = 100;
  const H = 28;
  const min = Math.min(...k.spark);
  const max = Math.max(...k.spark);
  const px = (i: number) => (i / (k.spark.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / Math.max(1e-6, max - min)) * H;
  const path = k.spark
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');

  return (
    <div className="panel panel-hover p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <Icon className="h-3.5 w-3.5" style={{ color: tone }} />
          {k.label}
        </div>
        <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${trendColor}`}>
          <Trend className="h-3 w-3" />
          {k.delta > 0 ? '+' : ''}
          {k.delta.toFixed(1)}%
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <div className="font-mono text-xl text-white">{k.value}</div>
        {k.unit && <div className="text-[11px] text-slate-400">{k.unit}</div>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 h-7 w-full">
        <path d={path} fill="none" stroke={tone} strokeWidth="1.4" opacity="0.9" />
      </svg>
    </div>
  );
}

// ============================================================================
// NETWORK GRAPH
// ============================================================================

function NetworkPanel({ data }: { data: H2Network }) {
  const W = 980;
  const H = 480;
  const { nodes, edges } = data;

  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const maxFlow = Math.max(...edges.map((e) => e.flow));

  // Curved cubic between nodes
  const edgePath = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = (x2 - x1) * 0.5;
    return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
  };

  return (
    <Panel
      vizId="hydrogen-network:network-graph"
      title="Hydrogen network · directed flow graph"
      subtitle="Sources → purifier → consumers → sinks. Pipe color = mole% H2 purity. Width = MMscfd."
      icon={<Network className="h-4 w-4" />}
      right={
        <span className="font-mono text-[11px] text-slate-400">
          {edges.length} pipes · {nodes.length} nodes
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Column band labels */}
        {[
          { x: 60, label: 'SOURCES' },
          { x: 320, label: 'PURIFY' },
          { x: 600, label: 'CONSUMERS' },
          { x: 880, label: 'SINKS' },
        ].map((b) => (
          <text
            key={b.label}
            x={b.x}
            y={28}
            fill="#475569"
            fontSize="9"
            textAnchor="middle"
            letterSpacing="2"
          >
            {b.label}
          </text>
        ))}

        {/* Edges */}
        {edges.map((e) => {
          const a = nodeById.get(e.from);
          const b = nodeById.get(e.to);
          if (!a || !b) return null;
          const w = 1.5 + (e.flow / maxFlow) * 12;
          const stroke = purityColor(e.purity);
          return (
            <g key={e.id}>
              <path
                d={edgePath(a.x + 22, a.y, b.x - 22, b.y)}
                stroke={stroke}
                strokeWidth={w}
                strokeOpacity="0.55"
                fill="none"
                strokeLinecap="round"
              />
              {/* Flow label at midpoint */}
              <text
                x={(a.x + b.x) / 2}
                y={(a.y + b.y) / 2 - 4}
                fill="#cbd5e1"
                fontSize="9"
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
              >
                {e.flow.toFixed(1)}
              </text>
              <text
                x={(a.x + b.x) / 2}
                y={(a.y + b.y) / 2 + 7}
                fill="#64748b"
                fontSize="8"
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
              >
                {e.purity.toFixed(1)}%
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((n) => {
          const fill = NODE_KIND_COLOR[n.kind];
          const r = n.kind === 'purifier' ? 28 : 22;
          return (
            <g key={n.id}>
              <circle
                cx={n.x}
                cy={n.y}
                r={r}
                fill="rgba(7,11,20,0.85)"
                stroke={fill}
                strokeWidth="2"
              />
              <circle cx={n.x} cy={n.y} r={r - 6} fill={fill} fillOpacity="0.18" />
              <text
                x={n.x}
                y={n.y + 3}
                fill="#e2e8f0"
                fontSize="10"
                textAnchor="middle"
                fontWeight="600"
              >
                {n.label}
              </text>
              <text
                x={n.x}
                y={n.y + r + 12}
                fill="#94a3b8"
                fontSize="9"
                textAnchor="middle"
              >
                {n.sub}
              </text>
              <text
                x={n.x}
                y={n.y + r + 24}
                fill={purityColor(n.purity)}
                fontSize="9"
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
              >
                {n.purity.toFixed(1)}% · {n.pressure} psi
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3 rounded-sm"
            style={{ background: NODE_KIND_COLOR.source }}
          />
          source
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3 rounded-sm"
            style={{ background: NODE_KIND_COLOR.purifier }}
          />
          purifier
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3 rounded-sm"
            style={{ background: NODE_KIND_COLOR.consumer }}
          />
          consumer
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3 rounded-sm"
            style={{ background: NODE_KIND_COLOR.sink }}
          />
          sink
        </span>
        <span className="ml-auto inline-flex items-center gap-2">
          <span className="text-slate-500">purity</span>
          <PurityRamp />
          <span className="font-mono text-slate-400">75 → 99.9%</span>
        </span>
      </div>
    </Panel>
  );
}

function PurityRamp() {
  return (
    <svg width="80" height="8" viewBox="0 0 80 8" preserveAspectRatio="none">
      <defs>
        <linearGradient id="purity-ramp" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgb(180,83,9)" />
          <stop offset="50%" stopColor="rgb(251,191,36)" />
          <stop offset="100%" stopColor="rgb(34,211,238)" />
        </linearGradient>
      </defs>
      <rect width="80" height="8" fill="url(#purity-ramp)" rx="2" />
    </svg>
  );
}

// ============================================================================
// PINCH DIAGRAM
// ============================================================================

function PinchPanel({ data }: { data: PinchCurves }) {
  const W = 480;
  const H = 480;
  const padL = 50;
  const padR = 14;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allFlows = [...data.source, ...data.sink].map((p) => p.flow);
  const xMax = Math.max(...allFlows) * 1.05;
  const allPur = [...data.source, ...data.sink].map((p) => p.purity);
  const yMin = Math.min(...allPur) - 4;
  const yMax = Math.max(...allPur) + 1;

  const x = (v: number) => padL + (v / xMax) * innerW;
  const y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;

  // Stepped path (decreasing purity).
  const stepPath = (pts: { flow: number; purity: number }[]): string => {
    if (pts.length === 0) return '';
    let d = `M${x(pts[0].flow).toFixed(2)} ${y(pts[0].purity).toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
      // horizontal then vertical (purity holds, flow grows; then purity drops at next step)
      d += ` L${x(pts[i].flow).toFixed(2)} ${y(pts[i - 1].purity).toFixed(2)}`;
      d += ` L${x(pts[i].flow).toFixed(2)} ${y(pts[i].purity).toFixed(2)}`;
    }
    return d;
  };

  const sourcePath = stepPath(data.source);
  const sinkPath = stepPath(data.sink);

  return (
    <Panel
      vizId="hydrogen-network:pinch-diagram"
      title="Hydrogen pinch · composite curves"
      subtitle="Source supply vs sink demand · purity vs cumulative flow"
      icon={<Activity className="h-4 w-4" />}
      right={
        <span className="font-mono text-[11px] text-amber-300">
          surplus +{data.surplus} MMscfd
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const yy = padT + g * innerH;
          const v = yMax - g * (yMax - yMin);
          return (
            <g key={`gy${g}`}>
              <line x1={padL} x2={W - padR} y1={yy} y2={yy} stroke="#1a2542" />
              <text
                x={padL - 6}
                y={yy + 3}
                fill="#475569"
                fontSize="9"
                textAnchor="end"
                fontFamily="JetBrains Mono, monospace"
              >
                {v.toFixed(0)}%
              </text>
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const xx = padL + g * innerW;
          const v = g * xMax;
          return (
            <g key={`gx${g}`}>
              <line x1={xx} x2={xx} y1={padT} y2={padT + innerH} stroke="#1a2542" />
              <text
                x={xx}
                y={H - 14}
                fill="#475569"
                fontSize="9"
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
              >
                {v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Sink curve (demand) */}
        <path d={sinkPath} fill="none" stroke="#a78bfa" strokeWidth="1.8" />
        {/* Source curve (supply) */}
        <path d={sourcePath} fill="none" stroke="#fbbf24" strokeWidth="1.8" />

        {/* Pinch point */}
        <line
          x1={x(data.pinch.flow)}
          x2={x(data.pinch.flow)}
          y1={padT}
          y2={padT + innerH}
          stroke="#22d3ee"
          strokeDasharray="3 3"
          strokeOpacity="0.7"
        />
        <circle cx={x(data.pinch.flow)} cy={y(data.pinch.purity)} r="5" fill="#22d3ee" />
        <text
          x={x(data.pinch.flow) + 8}
          y={y(data.pinch.purity) - 6}
          fill="#22d3ee"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          pinch · {data.pinch.flow} MMscfd @ {data.pinch.purity}%
        </text>

        {/* Axis labels */}
        <text
          x={padL + innerW / 2}
          y={H - 2}
          fill="#64748b"
          fontSize="10"
          textAnchor="middle"
        >
          cumulative flow (MMscfd)
        </text>
        <text
          x={14}
          y={padT + innerH / 2}
          fill="#64748b"
          fontSize="10"
          textAnchor="middle"
          transform={`rotate(-90, 14, ${padT + innerH / 2})`}
        >
          purity (mole% H2)
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 bg-amber-400" /> sources (supply)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 bg-violet-400" /> sinks (demand)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t border-dashed border-cyan-400" /> pinch
        </span>
      </div>
    </Panel>
  );
}

// ============================================================================
// FEASIBLE REGION POLYTOPE
// ============================================================================

function FeasiblePanel({ data }: { data: FeasibleRegion }) {
  const W = 460;
  const H = 360;
  const padL = 54;
  const padR = 16;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const [pMin, pMax] = data.envelope.purity;
  const [prMin, prMax] = data.envelope.pressure;

  const x = (v: number) => padL + ((v - pMin) / (pMax - pMin)) * innerW;
  const y = (v: number) => padT + (1 - (v - prMin) / (prMax - prMin)) * innerH;

  const polyPoints = data.vertices
    .map((v) => `${x(v.purity).toFixed(2)},${y(v.pressure).toFixed(2)}`)
    .join(' ');

  // arrow from current to optimum
  const arrow = {
    x1: x(data.current.purity),
    y1: y(data.current.pressure),
    x2: x(data.optimum.purity),
    y2: y(data.optimum.pressure),
  };

  return (
    <Panel
      vizId="hydrogen-network:feasible-region"
      title="Feasible region · purity × pressure"
      subtitle="HCR makeup operating envelope. Optimum vs current op point."
      icon={<GitBranch className="h-4 w-4" />}
      right={<span className="font-mono text-[11px] text-amber-300">MINLP optimum</span>}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Grid */}
        {[85, 90, 95, 100].map((p) => (
          <g key={`gx-${p}`}>
            <line x1={x(p)} x2={x(p)} y1={padT} y2={padT + innerH} stroke="#1a2542" />
            <text
              x={x(p)}
              y={H - 14}
              fill="#475569"
              fontSize="9"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {p}%
            </text>
          </g>
        ))}
        {[1700, 1900, 2100, 2300, 2500].map((p) => (
          <g key={`gy-${p}`}>
            <line x1={padL} x2={padL + innerW} y1={y(p)} y2={y(p)} stroke="#1a2542" />
            <text
              x={padL - 6}
              y={y(p) + 3}
              fill="#475569"
              fontSize="9"
              textAnchor="end"
              fontFamily="JetBrains Mono, monospace"
            >
              {p}
            </text>
          </g>
        ))}

        {/* Polytope */}
        <polygon
          points={polyPoints}
          fill="rgba(251, 191, 36, 0.10)"
          stroke="#fbbf24"
          strokeWidth="1.6"
          strokeOpacity="0.9"
        />
        {/* Constraint labels */}
        <text x={x(88) - 4} y={y(2300)} fill="#fbbf24" fontSize="9" textAnchor="end">
          purity ≥ 88%
        </text>
        <text x={x(94)} y={y(2400) - 4} fill="#fbbf24" fontSize="9" textAnchor="middle">
          P ≤ 2400 psi
        </text>
        <text x={x(99.5) + 4} y={y(2100)} fill="#fbbf24" fontSize="9">
          PSA cap
        </text>

        {/* Current point */}
        <circle cx={x(data.current.purity)} cy={y(data.current.pressure)} r="6" fill="#94a3b8" />
        <text
          x={x(data.current.purity) - 8}
          y={y(data.current.pressure) + 4}
          fill="#cbd5e1"
          fontSize="10"
          textAnchor="end"
          fontFamily="JetBrains Mono, monospace"
        >
          current
        </text>

        {/* Optimum point */}
        <circle
          cx={x(data.optimum.purity)}
          cy={y(data.optimum.pressure)}
          r="7"
          fill="#22d3ee"
          stroke="#0e7490"
          strokeWidth="1.5"
        />
        <circle
          cx={x(data.optimum.purity)}
          cy={y(data.optimum.pressure)}
          r="13"
          fill="none"
          stroke="#22d3ee"
          strokeOpacity="0.4"
        />
        <text
          x={x(data.optimum.purity) + 10}
          y={y(data.optimum.pressure) - 6}
          fill="#22d3ee"
          fontSize="10"
          fontFamily="JetBrains Mono, monospace"
        >
          optimum
        </text>

        {/* Arrow current → optimum */}
        <line
          x1={arrow.x1}
          y1={arrow.y1}
          x2={arrow.x2}
          y2={arrow.y2}
          stroke="#22d3ee"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          strokeOpacity="0.7"
        />

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={H - 2} fill="#64748b" fontSize="10" textAnchor="middle">
          purity (mole% H2)
        </text>
        <text
          x={14}
          y={padT + innerH / 2}
          fill="#64748b"
          fontSize="10"
          textAnchor="middle"
          transform={`rotate(-90, 14, ${padT + innerH / 2})`}
        >
          pressure (psi)
        </text>
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
        <div className="flex items-center justify-between rounded bg-ink-800/50 px-2 py-1">
          <span className="text-slate-400">current</span>
          <span className="font-mono text-slate-200">
            {data.current.purity.toFixed(1)}% · {data.current.pressure} psi
          </span>
        </div>
        <div className="flex items-center justify-between rounded bg-ink-800/50 px-2 py-1">
          <span className="text-cyan-300">optimum</span>
          <span className="font-mono text-cyan-200">
            {data.optimum.purity.toFixed(1)}% · {data.optimum.pressure} psi
          </span>
        </div>
      </div>
    </Panel>
  );
}

// ============================================================================
// ALLOCATION TABLE
// ============================================================================

function AllocationPanel({ data }: { data: AllocationTable }) {
  const cellByKey = new Map<string, { flow: number; slack: number; purity: number }>();
  data.cells.forEach((c) =>
    cellByKey.set(`${c.source}|${c.consumer}`, { flow: c.flow, slack: c.slack, purity: c.purity }),
  );

  const maxFlow = Math.max(...data.cells.map((c) => c.flow), 1);

  const rowTotal = (sid: string) =>
    data.cells.filter((c) => c.source === sid).reduce((s, c) => s + c.flow, 0);
  const colTotal = (cid: string) =>
    data.cells.filter((c) => c.consumer === cid).reduce((s, c) => s + c.flow, 0);

  return (
    <Panel
      vizId="hydrogen-network:allocation-table"
      title="Allocation matrix · MMscfd"
      subtitle="MINLP-assigned flows. Cell intensity = flow; bar = link slack remaining."
      icon={<TableIcon className="h-4 w-4" />}
      right={
        <span className="font-mono text-[11px] text-slate-400">
          {data.sources.length} sources × {data.consumers.length} consumers
        </span>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr>
              <th className="border-b border-ink-700 px-2 py-1.5 text-left text-[10px] uppercase tracking-wider text-slate-500">
                source ↓ / consumer →
              </th>
              {data.consumers.map((c) => (
                <th
                  key={c.id}
                  className="border-b border-ink-700 px-2 py-1.5 text-center text-[10px] font-medium text-slate-300"
                >
                  <div>{c.label}</div>
                  <div className="font-mono text-[9px] text-slate-500">
                    {c.demand} · ≥{c.minPurity}%
                  </div>
                </th>
              ))}
              <th className="border-b border-ink-700 px-2 py-1.5 text-right text-[10px] uppercase tracking-wider text-slate-500">
                supply
              </th>
            </tr>
          </thead>
          <tbody>
            {data.sources.map((s) => {
              const used = rowTotal(s.id);
              return (
                <tr key={s.id} className="hover:bg-ink-800/40">
                  <td className="border-b border-ink-800 px-2 py-1.5">
                    <div className="text-slate-100">{s.label}</div>
                    <div className="font-mono text-[9px] text-slate-500">
                      {s.purity.toFixed(1)}% · {s.supply} MMscfd
                    </div>
                  </td>
                  {data.consumers.map((c) => {
                    const cell = cellByKey.get(`${s.id}|${c.id}`)!;
                    const intensity = cell.flow / maxFlow;
                    const bg =
                      cell.flow === 0
                        ? 'transparent'
                        : `rgba(251, 191, 36, ${(0.12 + intensity * 0.7).toFixed(2)})`;
                    return (
                      <td
                        key={c.id}
                        className="border-b border-ink-800 px-1 py-1.5 text-center"
                        style={{ background: bg }}
                        title={`flow ${cell.flow.toFixed(1)} MMscfd · slack ${cell.slack.toFixed(1)} MMscfd · purity ${cell.purity.toFixed(1)}%`}
                      >
                        <div className="font-mono text-slate-100">
                          {cell.flow > 0 ? cell.flow.toFixed(1) : '–'}
                        </div>
                        {cell.flow > 0 && (
                          <div className="mx-auto mt-0.5 h-0.5 w-10 rounded-sm bg-ink-700">
                            <div
                              className="h-0.5 rounded-sm bg-emerald-400/70"
                              style={{
                                width: `${Math.min(100, (cell.slack / Math.max(1, cell.flow + cell.slack)) * 100)}%`,
                              }}
                            />
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="border-b border-ink-800 px-2 py-1.5 text-right font-mono text-slate-300">
                    {used.toFixed(1)} / {s.supply}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="px-2 py-1.5 text-right text-[10px] uppercase tracking-wider text-slate-500">
                demand met
              </td>
              {data.consumers.map((c) => {
                const got = colTotal(c.id);
                const ok = got >= c.demand - 0.1;
                return (
                  <td
                    key={c.id}
                    className={`px-2 py-1.5 text-center font-mono ${ok ? 'text-emerald-300' : 'text-rose-300'}`}
                  >
                    {got.toFixed(1)} / {c.demand}
                  </td>
                );
              })}
              <td />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3 rounded-sm bg-amber-400/70" /> assigned flow
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1 w-4 rounded-sm bg-emerald-400/70" /> link slack
        </span>
      </div>
    </Panel>
  );
}

// ============================================================================
// PSA CYCLE GANTT
// ============================================================================

function PsaCyclePanel({ segments }: { segments: PsaSegment[] }) {
  const W = 980;
  const H = 240;
  const padL = 70;
  const padR = 14;
  const padT = 26;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const beds = 4;
  const rowH = innerH / beds;

  const x = (t: number) => padL + (t / PSA_CYCLE_MINUTES) * innerW;

  // count of states for legend
  const states: PsaState[] = ['adsorb', 'pressurize', 'equalize', 'blowdown', 'purge', 'repressure'];

  return (
    <Panel
      vizId="hydrogen-network:psa-cycle-gantt"
      title="PSA bed cycle · 4-bed Skarstrom"
      subtitle={`${PSA_CYCLE_MINUTES}-minute total cycle. Each bed offset by 2 min.`}
      icon={<Clock className="h-4 w-4" />}
      right={
        <span className="font-mono text-[11px] text-slate-400">
          recovery 94.8% · cycle {PSA_CYCLE_MINUTES} min
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Time gridlines (every 1 min) */}
        {Array.from({ length: PSA_CYCLE_MINUTES + 1 }).map((_, i) => (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={padT} y2={padT + innerH} stroke="#1a2542" />
            <text
              x={x(i)}
              y={H - 16}
              fill="#475569"
              fontSize="9"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {i}m
            </text>
          </g>
        ))}

        {/* Row labels */}
        {Array.from({ length: beds }).map((_, b) => (
          <g key={`bed-${b}`}>
            <text
              x={padL - 8}
              y={padT + b * rowH + rowH / 2 + 3}
              fill="#cbd5e1"
              fontSize="11"
              textAnchor="end"
            >
              Bed {b + 1}
            </text>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={padT + b * rowH}
              y2={padT + b * rowH}
              stroke="#1a2542"
            />
          </g>
        ))}
        <line
          x1={padL}
          x2={padL + innerW}
          y1={padT + innerH}
          y2={padT + innerH}
          stroke="#1a2542"
        />

        {/* Segments */}
        {segments.map((s, i) => {
          const x1 = x(s.start);
          const x2 = x(s.end);
          const w = Math.max(1, x2 - x1);
          const yy = padT + (s.bed - 1) * rowH + 6;
          const h = rowH - 12;
          return (
            <g key={i}>
              <rect
                x={x1}
                y={yy}
                width={w}
                height={h}
                fill={PSA_STATE_COLOR[s.state]}
                fillOpacity="0.85"
                rx="2"
              />
              {w > 30 && (
                <text
                  x={x1 + w / 2}
                  y={yy + h / 2 + 3}
                  fill="rgba(7,11,20,0.85)"
                  fontSize="9"
                  textAnchor="middle"
                  fontWeight={600}
                >
                  {PSA_STATE_LABEL[s.state]}
                </text>
              )}
            </g>
          );
        })}

        {/* X-axis label */}
        <text x={padL + innerW / 2} y={H - 2} fill="#64748b" fontSize="10" textAnchor="middle">
          cycle time (min)
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        {states.map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-3 rounded-sm"
              style={{ background: PSA_STATE_COLOR[s] }}
            />
            {PSA_STATE_LABEL[s]}
          </span>
        ))}
      </div>
    </Panel>
  );
}

// ============================================================================
// COST DECOMPOSITION
// ============================================================================

function CostPanel({ rows }: { rows: CostBar[] }) {
  // Display absolute baseline & optimized side-by-side; deltas annotated.
  const maxAbs = Math.max(...rows.map((r) => Math.max(Math.abs(r.baseline), Math.abs(r.optimized))));

  const totalBase = rows.reduce((s, r) => s + r.baseline, 0);
  const totalOpt = rows.reduce((s, r) => s + r.optimized, 0);
  const totalDelta = totalOpt - totalBase;

  return (
    <Panel
      vizId="hydrogen-network:cost-decomposition"
      title="Cost decomposition · $/d"
      subtitle="Baseline vs MINLP-optimized run. Negative bars = credits."
      icon={<DollarSign className="h-4 w-4" />}
      right={
        <span className="text-right font-mono text-[11px]">
          <span className="block text-amber-300">{fmtUsd(totalOpt)}/d total</span>
          <span className="block text-emerald-300">
            Δ {totalDelta < 0 ? '−' : '+'}
            {fmtUsd(Math.abs(totalDelta))}/d
          </span>
        </span>
      }
    >
      <div className="space-y-2">
        {rows.map((r) => {
          const basePct = (Math.abs(r.baseline) / maxAbs) * 100;
          const optPct = (Math.abs(r.optimized) / maxAbs) * 100;
          const delta = r.optimized - r.baseline;
          const better = delta < 0; // for cost, lower is better; for credits (negative), more negative is better
          const goodDelta = r.baseline >= 0 ? delta < 0 : delta < 0;
          const dColor = goodDelta ? 'text-emerald-300' : 'text-rose-300';
          const baseColor = r.baseline >= 0 ? 'bg-slate-500/70' : 'bg-emerald-400/60';
          const optColor = r.optimized >= 0 ? 'bg-amber-400' : 'bg-emerald-400';
          return (
            <div key={r.key} className="rounded-md bg-ink-800/35 px-2 py-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-200">{r.label}</span>
                <span className={`font-mono ${dColor}`}>
                  {delta < 0 ? '−' : '+'}
                  {fmtUsd(Math.abs(delta))}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="w-12 text-right text-[10px] uppercase tracking-wider text-slate-500">
                  base
                </span>
                <div className="h-2 flex-1 rounded-sm bg-ink-700">
                  <div className={`h-2 rounded-sm ${baseColor}`} style={{ width: `${basePct}%` }} />
                </div>
                <span className="w-16 text-right font-mono text-slate-300">
                  {fmtUsd(r.baseline)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="w-12 text-right text-[10px] uppercase tracking-wider text-amber-300">
                  opt
                </span>
                <div className="h-2 flex-1 rounded-sm bg-ink-700">
                  <div className={`h-2 rounded-sm ${optColor}`} style={{ width: `${optPct}%` }} />
                </div>
                <span className="w-16 text-right font-mono text-amber-200">
                  {fmtUsd(r.optimized)}
                </span>
              </div>
              {/* unused vars guard */}
              {!better && null}
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-ink-700 pt-2 text-[11px]">
        <span className="text-slate-400">Total operating cost</span>
        <span className="font-mono">
          <span className="text-slate-300">{fmtUsd(totalBase)}</span>
          <span className="mx-2 text-slate-600">→</span>
          <span className="text-amber-200">{fmtUsd(totalOpt)}</span>
        </span>
      </div>

      <div className="mt-2 flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-slate-500/70" /> baseline
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-amber-400" /> optimized
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-emerald-400" /> credit
        </span>
      </div>
    </Panel>
  );
}
