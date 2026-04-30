import { useMemo } from 'react';
import { Box, Network, GitMerge, Activity, Layers, Gauge } from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  RESOURCE_COLOR,
  SANKEY_COL_X,
  buildFlows,
  buildIterates,
  buildKpis,
  buildMultipliers,
  buildSankey,
  buildSchematic,
  buildSiteSolutions,
  buildSites,
  type FlowEdge,
  type IterationPoint,
  type KpiSpark,
  type MasterSchematic,
  type MultiplierSeries,
  type SankeyModel,
  type Site,
  type SiteSolution,
} from './MultiSiteDecomp.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const MULTI_SITE_DECOMP_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="multi-site-decomp-kpi-strip"]',
    title: 'Decomposition KPI strip',
    narration:
      'Six headline tiles summarise where the coordinator stands across the seven-refinery footprint. Footprint margin in dollars per day, the duality gap between master upper bound and Lagrangian lower bound, and the iteration counter and step size let you see at a glance how converged the solve is.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-site-footprint"]',
    title: 'Site footprint map',
    narration:
      'Seven refineries plotted on a CONUS map. The outer purple ring is constrained capacity and the inner amber ring is the current flow. Curved arcs between sites are inter-site exchanges of crude, hydrogen, products, and jet, with thickness encoding barrels per day.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-master-sub-schematic"]',
    title: 'Master and subproblem schematic',
    narration:
      'A hub-and-spoke view of the decomposition. The master sits in the centre and each spoke is one of the seven site subproblems, with amber arrows carrying transfer prices down and cyan arrows carrying dual responses up. A green pip means a site has converged at the current multipliers.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-coordination-iterates"]',
    title: 'Coordination iterates',
    narration:
      'The master upper bound and the best feasible primal solution plotted iteration by iteration. The shaded amber strip between them is the duality gap, which closes monotonically until the stop tolerance is hit or the iteration cap is reached.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-site-solution-table"]',
    title: 'Per-site solution table',
    narration:
      'A row per refinery showing slate dollars per barrel, throughput, the volume sent and received across inter-site links, the dual price on shared resources, and the iteration each subproblem stabilised at. Sent versus received flags net suppliers and net consumers.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-multiplier-evolution"]',
    title: 'Lagrangian multiplier evolution',
    narration:
      'One line per shared-resource multiplier — crude, hydrogen, products, and jet — plotted against iteration. The lines settling out is the economic signal that the per-site solutions are mutually consistent at the converged transfer prices.',
  },
  {
    selector: '[data-voice-tour="multi-site-decomp-allocation-sankey"]',
    title: 'Allocation flow Sankey',
    narration:
      'Source refineries on the left, shared resource pools in the middle, and receiving refineries on the right. Strip width is barrels per day and colour is the resource. The header tiles report total reallocated volume and the cross-site margin uplift versus a siloed solve.',
  },
];

// =============================================================================
// Page
// =============================================================================

export function MultiSiteDecomp() {
  const kpis = useMemo(() => buildKpis(), []);
  const sites = useMemo(() => buildSites(), []);
  const flows = useMemo(() => buildFlows(), []);
  const schematic = useMemo(() => buildSchematic(), []);
  const iterates = useMemo(() => buildIterates(), []);
  const siteSolutions = useMemo(() => buildSiteSolutions(), []);
  const multipliers = useMemo(() => buildMultipliers(), []);
  const sankey = useMemo(() => buildSankey(), []);

  return (
    <PageScaffold
      title="Multi-Site Lagrangian Decomposition"
      subtitle="Seven-refinery footprint as one master with site-level subproblems."
      headerActions={<VoiceTourButton steps={MULTI_SITE_DECOMP_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <div data-voice-tour="multi-site-decomp-kpi-strip">
          <KpiStrip kpis={kpis} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="multi-site-decomp-site-footprint" className="xl:col-span-2">
            <SiteFootprintMap sites={sites} flows={flows} />
          </div>
          <div data-voice-tour="multi-site-decomp-master-sub-schematic">
            <MasterSchematicPanel schematic={schematic} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="multi-site-decomp-coordination-iterates" className="xl:col-span-2">
            <CoordinationIteratesPanel iterates={iterates} />
          </div>
          <div data-voice-tour="multi-site-decomp-site-solution-table">
            <PerSiteTablePanel rows={siteSolutions} sites={sites} />
          </div>
        </div>

        <div data-voice-tour="multi-site-decomp-multiplier-evolution">
          <MultiplierEvolutionPanel series={multipliers} />
        </div>

        <div data-voice-tour="multi-site-decomp-allocation-sankey">
          <AllocationSankeyPanel model={sankey} />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// 1. KPI strip
// =============================================================================

function KpiStrip({ kpis }: { kpis: KpiSpark[] }) {
  return (
    <Panel
      vizId="multi-site-decomp:kpi-strip"
      title="Decomposition KPI Strip"
      subtitle="Footprint margin, duality gap, iteration progress"
      icon={<Gauge className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <KpiCard key={k.key} kpi={k} />
        ))}
      </div>
    </Panel>
  );
}

function KpiCard({ kpi }: { kpi: KpiSpark }) {
  const tone =
    kpi.status === 'ok'
      ? 'text-emerald-300 border-emerald-400/30'
      : kpi.status === 'warn'
        ? 'text-amber-300 border-amber-400/30'
        : kpi.status === 'danger'
          ? 'text-rose-300 border-rose-400/30'
          : 'text-slate-300 border-ink-700';

  const deltaTone = kpi.delta > 0 ? 'text-emerald-300' : kpi.delta < 0 ? 'text-rose-300' : 'text-slate-400';
  const arrow = kpi.delta > 0 ? '▲' : kpi.delta < 0 ? '▼' : '·';

  const W = 120;
  const H = 28;
  const min = Math.min(...kpi.spark);
  const max = Math.max(...kpi.spark);
  const span = Math.max(1e-6, max - min);
  const path = kpi.spark
    .map((v, i) => {
      const x = (i / (kpi.spark.length - 1)) * W;
      const y = H - ((v - min) / span) * H;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <div className={`panel p-3 border ${tone}`}>
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{kpi.label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-mono text-xl text-white">{kpi.value}</span>
        {kpi.unit && <span className="text-[11px] text-slate-400">{kpi.unit}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className={`text-[11px] font-mono ${deltaTone}`}>
          {arrow} {Math.abs(kpi.delta).toFixed(1)}%
        </span>
        <svg width={W} height={H} className="opacity-90">
          <path d={path} fill="none" stroke="#fbbf24" strokeWidth="1.4" />
        </svg>
      </div>
    </div>
  );
}

// =============================================================================
// 2. Site footprint map
//    Simple equirectangular projection of a CONUS bounding box.
// =============================================================================

function SiteFootprintMap({ sites, flows }: { sites: Site[]; flows: FlowEdge[] }) {
  const W = 720;
  const H = 360;

  // CONUS bounding box (lat, lng).
  const latMin = 25;
  const latMax = 50;
  const lngMin = -125;
  const lngMax = -75;
  const padX = 28;
  const padY = 22;

  const project = (lat: number, lng: number) => {
    const x = padX + ((lng - lngMin) / (lngMax - lngMin)) * (W - padX * 2);
    const y = padY + (1 - (lat - latMin) / (latMax - latMin)) * (H - padY * 2);
    return { x, y };
  };

  const projected = sites.map((s) => ({ ...s, ...project(s.lat, s.lng) }));
  const byId = new Map(projected.map((p) => [p.id, p]));

  return (
    <Panel
      vizId="multi-site-decomp:site-footprint"
      title="Site Footprint · Cross-System Flows"
      subtitle="Seven refineries · ring shows current vs constrained capacity · color encodes resource"
      icon={<Layers className="h-4 w-4" />}
      className="xl:col-span-2"
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          {(['crude', 'h2', 'products', 'jet'] as const).map((k) => (
            <span key={k} className="flex items-center gap-1">
              <span className="h-1.5 w-5 rounded" style={{ background: RESOURCE_COLOR[k] }} />
              <span className="capitalize">{k}</span>
            </span>
          ))}
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" width="100%" className="rounded-md bg-ink-950/60">
        {/* very rough CONUS outline */}
        <path
          d="M50 80 L130 30 L260 22 L450 22 L640 38 L690 90 L670 170 L630 240 L520 290 L380 300 L260 290 L170 270 L100 220 L60 160 Z"
          fill="rgba(34,211,238,0.04)"
          stroke="#1a2542"
          strokeWidth={1.5}
        />
        {/* lat-long grid */}
        {[80, 160, 240].map((y) => (
          <line key={`la-${y}`} x1={padX} x2={W - padX} y1={y} y2={y} stroke="#121b2e" strokeDasharray="2 4" />
        ))}
        {[180, 300, 420, 540].map((x) => (
          <line key={`lo-${x}`} x1={x} x2={x} y1={padY} y2={H - padY} stroke="#121b2e" strokeDasharray="2 4" />
        ))}

        {/* flow edges */}
        {flows.map((f, i) => {
          const a = byId.get(f.from);
          const b = byId.get(f.to);
          if (!a || !b) return null;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 14;
          const c = RESOURCE_COLOR[f.kind];
          const sw = 1 + Math.min(4, f.kbpd / 14);
          return (
            <g key={`f-${i}`}>
              <path
                d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
                fill="none"
                stroke={c}
                strokeOpacity={0.55}
                strokeWidth={sw + 3}
              />
              <path
                d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
                fill="none"
                stroke={c}
                strokeWidth={sw}
              />
              {/* directional pip */}
              <circle cx={mx} cy={my + 6} r={2.4} fill={c} />
            </g>
          );
        })}

        {/* nodes — outer ring (constrained), inner ring (current flow) */}
        {projected.map((s) => {
          const ringOuter = 16;
          const ringInner = 11;
          const utilCurr = s.flowKbpd / s.capKbpd;
          const utilCons = s.constrainedKbpd / s.capKbpd;
          const arc = (r: number, frac: number, color: string) => {
            const a0 = -Math.PI / 2;
            const a1 = a0 + frac * Math.PI * 2;
            const large = a1 - a0 > Math.PI ? 1 : 0;
            const x0 = s.x + r * Math.cos(a0);
            const y0 = s.y + r * Math.sin(a0);
            const x1 = s.x + r * Math.cos(a1);
            const y1 = s.y + r * Math.sin(a1);
            return (
              <path
                d={`M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}`}
                fill="none"
                stroke={color}
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            );
          };
          return (
            <g key={s.id}>
              {/* base rings */}
              <circle cx={s.x} cy={s.y} r={ringOuter} fill="#0e1626" stroke="#33416d" strokeWidth={1} />
              <circle cx={s.x} cy={s.y} r={ringInner} fill="#1a2542" stroke="#33416d" strokeWidth={0.8} />
              {/* constrained capacity arc (outer) */}
              {arc(ringOuter, utilCons, '#a78bfa')}
              {/* current flow arc (inner) */}
              {arc(ringInner, utilCurr, '#fbbf24')}
              {/* hub dot */}
              <circle cx={s.x} cy={s.y} r={3} fill="#fbbf24" />
              {/* label below */}
              <text x={s.x} y={s.y + 30} textAnchor="middle" fontSize="10" fontWeight={600} fill="#e2e8f0">
                {s.short}
              </text>
              <text
                x={s.x}
                y={s.y + 41}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {s.flowKbpd}/{s.capKbpd}
              </text>
            </g>
          );
        })}

        {/* tiny ring legend */}
        <g transform={`translate(${W - 168} ${H - 50})`}>
          <rect x={-8} y={-8} width={170} height={48} rx={4} fill="rgba(7,11,20,0.7)" stroke="#1a2542" />
          <circle cx={10} cy={10} r={9} fill="none" stroke="#a78bfa" strokeWidth={2} />
          <circle cx={10} cy={10} r={5.5} fill="none" stroke="#fbbf24" strokeWidth={2} />
          <text x={26} y={6} fontSize="9" fill="#cbd5e1">outer · constrained</text>
          <text x={26} y={18} fontSize="9" fill="#cbd5e1">inner · current</text>
          <text x={26} y={30} fontSize="9" fill="#64748b">vs nameplate kbpd</text>
        </g>
      </svg>
    </Panel>
  );
}

// =============================================================================
// 3. Master ↔ subproblem schematic
// =============================================================================

function MasterSchematicPanel({ schematic }: { schematic: MasterSchematic }) {
  const { width, height, master, subs } = schematic;

  return (
    <Panel
      vizId="multi-site-decomp:master-sub-schematic"
      title="Master ↔ Site Subproblems"
      subtitle={`Prices ↓ · dual responses ↑ · iteration ${master.iter}/${master.cap}`}
      icon={<GitMerge className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-5 rounded" style={{ background: '#fbbf24' }} />
            price ↓
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-5 rounded" style={{ background: '#22d3ee' }} />
            dual ↑
          </span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" width="100%" className="rounded-md bg-ink-950/60">
        {/* arrows */}
        {subs.map((s) => {
          // two channels: outgoing prices and incoming duals
          // angle from master to sub
          const dx = s.x - master.x;
          const dy = s.y - master.y;
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          // perpendicular offset
          const px = -uy;
          const py = ux;
          const off = 6;
          // line trim
          const ax = master.x + ux * (master.r + 4);
          const ay = master.y + uy * (master.r + 4);
          const bx = s.x - ux * 22;
          const by = s.y - uy * 22;
          // price line (master -> sub) offset +off
          const aPx = ax + px * off;
          const aPy = ay + py * off;
          const bPx = bx + px * off;
          const bPy = by + py * off;
          // dual line (sub -> master) offset -off
          const aDx = ax - px * off;
          const aDy = ay - py * off;
          const bDx = bx - px * off;
          const bDy = by - py * off;
          return (
            <g key={`a-${s.id}`}>
              {/* price down */}
              <line x1={aPx} y1={aPy} x2={bPx} y2={bPy} stroke="#fbbf24" strokeOpacity={0.85} strokeWidth={1.4} />
              <polygon
                points={`${bPx},${bPy} ${bPx - ux * 7 - px * 3.5},${bPy - uy * 7 - py * 3.5} ${bPx - ux * 7 + px * 3.5},${bPy - uy * 7 + py * 3.5}`}
                fill="#fbbf24"
              />
              {/* dual up (reverse direction) */}
              <line x1={bDx} y1={bDy} x2={aDx} y2={aDy} stroke="#22d3ee" strokeOpacity={0.85} strokeWidth={1.4} />
              <polygon
                points={`${aDx},${aDy} ${aDx + ux * 7 - px * 3.5},${aDy + uy * 7 - py * 3.5} ${aDx + ux * 7 + px * 3.5},${aDy + uy * 7 + py * 3.5}`}
                fill="#22d3ee"
              />

              {/* numerical labels mid-arrow */}
              <text
                x={(aPx + bPx) / 2 + px * 6}
                y={(aPy + bPy) / 2 + py * 6}
                fontSize="9"
                fill="#fbbf24"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                ${s.priceDown}
              </text>
              <text
                x={(aDx + bDx) / 2 - px * 6}
                y={(aDy + bDy) / 2 - py * 6}
                fontSize="9"
                fill="#22d3ee"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {s.qtyUp}kb
              </text>
            </g>
          );
        })}

        {/* sub nodes */}
        {subs.map((s) => (
          <g key={`n-${s.id}`}>
            <circle
              cx={s.x}
              cy={s.y}
              r={20}
              fill="#0e1626"
              stroke={s.converged ? '#10b981' : '#f59e0b'}
              strokeWidth={1.6}
            />
            <circle cx={s.x} cy={s.y} r={14} fill="#1a2542" />
            <text x={s.x} y={s.y + 4} textAnchor="middle" fontSize="11" fontWeight={700} fill="#e2e8f0">
              {s.label}
            </text>
            {s.converged && <circle cx={s.x + 14} cy={s.y - 14} r={3} fill="#10b981" />}
          </g>
        ))}

        {/* master node */}
        <g>
          <circle cx={master.x} cy={master.y} r={master.r + 6} fill="rgba(251,191,36,0.06)" />
          <circle cx={master.x} cy={master.y} r={master.r} fill="#1a2542" stroke="#fbbf24" strokeWidth={2} />
          <text x={master.x} y={master.y - 14} textAnchor="middle" fontSize="10" fill="#fbbf24" fontWeight={700}>
            MASTER
          </text>
          <text
            x={master.x}
            y={master.y + 4}
            textAnchor="middle"
            fontSize="13"
            fill="#fbbf24"
            fontWeight={700}
            style={{ fontFamily: 'JetBrains Mono, monospace' }}
          >
            iter {master.iter}/{master.cap}
          </text>
          <text x={master.x} y={master.y + 22} textAnchor="middle" fontSize="9" fill="#64748b">
            relaxes inter-site coupling
          </text>
        </g>
      </svg>
    </Panel>
  );
}

// =============================================================================
// 4. Coordination iterates — bound chart
// =============================================================================

function CoordinationIteratesPanel({ iterates }: { iterates: IterationPoint[] }) {
  const W = 760;
  const H = 280;
  const padL = 48;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const trackW = W - padL - padR;
  const trackH = H - padT - padB;

  const N = iterates.length;
  const allVals = iterates.flatMap((p) => [p.masterBound, p.bestFeasible]);
  const yMin = Math.floor(Math.min(...allVals) * 10) / 10 - 0.1;
  const yMax = Math.ceil(Math.max(...allVals) * 10) / 10 + 0.1;
  const xScale = (i: number) => padL + (i / (N - 1)) * trackW;
  const yScale = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * trackH;

  const masterPath = iterates
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)} ${yScale(p.masterBound).toFixed(1)}`)
    .join(' ');
  const bestPath = iterates
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)} ${yScale(p.bestFeasible).toFixed(1)}`)
    .join(' ');

  // gap area between master and best
  const gapPath =
    iterates.map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)} ${yScale(p.masterBound).toFixed(1)}`).join(' ') +
    ' ' +
    iterates
      .slice()
      .reverse()
      .map((p, i) => `L${xScale(N - 1 - i).toFixed(1)} ${yScale(p.bestFeasible).toFixed(1)}`)
      .join(' ') +
    ' Z';

  const finalGap = iterates[N - 1].gapPct;

  return (
    <Panel
      vizId="multi-site-decomp:coordination-iterates"
      title="Coordination Iterates · Bound Closure"
      subtitle="Master-bound (relaxation) and best-feasible solution converge over iterations"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-3 rounded" style={{ background: '#fbbf24' }} />
            master ↓
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-3 rounded" style={{ background: '#22d3ee' }} />
            best feasible ↑
          </span>
          <span className="font-mono text-emerald-300">final gap {finalGap.toFixed(2)}%</span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect x={padL} y={padT} width={trackW} height={trackH} fill="rgba(7,11,20,0.4)" />
        {/* y gridlines */}
        {Array.from({ length: 6 }).map((_, i) => {
          const v = yMin + (i / 5) * (yMax - yMin);
          return (
            <g key={`yg-${i}`}>
              <line x1={padL} x2={W - padR} y1={yScale(v)} y2={yScale(v)} stroke="#1a2542" />
              <text x={padL - 6} y={yScale(v) + 3} fontSize="9" fill="#64748b" textAnchor="end" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                ${v.toFixed(2)}M
              </text>
            </g>
          );
        })}
        {/* x ticks */}
        {[0, 10, 20, 30, 40, N - 1].map((i) => (
          <g key={`xt-${i}`}>
            <line x1={xScale(i)} x2={xScale(i)} y1={H - padB} y2={H - padB + 4} stroke="#33416d" />
            <text x={xScale(i)} y={H - padB + 14} textAnchor="middle" fontSize="9" fill="#64748b" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
              k={i}
            </text>
          </g>
        ))}

        {/* gap area */}
        <path d={gapPath} fill="#fbbf24" fillOpacity={0.07} />

        {/* lines */}
        <path d={masterPath} fill="none" stroke="#fbbf24" strokeWidth={1.8} />
        <path d={bestPath} fill="none" stroke="#22d3ee" strokeWidth={1.8} />

        {/* end caps */}
        <circle cx={xScale(N - 1)} cy={yScale(iterates[N - 1].masterBound)} r={3} fill="#fbbf24" />
        <circle cx={xScale(N - 1)} cy={yScale(iterates[N - 1].bestFeasible)} r={3} fill="#22d3ee" />
        <text
          x={xScale(N - 1) - 6}
          y={yScale(iterates[N - 1].masterBound) - 8}
          textAnchor="end"
          fontSize="9"
          fill="#fbbf24"
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          ${iterates[N - 1].masterBound.toFixed(2)}M
        </text>
        <text
          x={xScale(N - 1) - 6}
          y={yScale(iterates[N - 1].bestFeasible) + 14}
          textAnchor="end"
          fontSize="9"
          fill="#22d3ee"
          style={{ fontFamily: 'JetBrains Mono, monospace' }}
        >
          ${iterates[N - 1].bestFeasible.toFixed(2)}M
        </text>
      </svg>
    </Panel>
  );
}

// =============================================================================
// 5. Per-site solution table
// =============================================================================

function PerSiteTablePanel({ rows, sites }: { rows: SiteSolution[]; sites: Site[] }) {
  const siteName = (id: string) => sites.find((s) => s.id === id)?.short ?? id;
  const stateOf = (id: string) => sites.find((s) => s.id === id)?.state ?? '';

  // mini-bar scales
  const maxThroughput = Math.max(...rows.map((r) => r.throughputKbpd));
  const maxDual = Math.max(...rows.map((r) => r.dualPriceUsd));

  return (
    <Panel
      vizId="multi-site-decomp:site-solution-table"
      title="Per-Site Solution"
      subtitle="Slate, throughput, transfers, duals & convergence"
      icon={<Box className="h-4 w-4" />}
    >
      <div className="overflow-auto rounded-md border border-ink-700">
        <table className="w-full text-[11px]">
          <thead className="sticky top-0 bg-ink-900/90 text-slate-400">
            <tr className="text-left">
              <th className="px-2 py-1.5 font-medium">Site</th>
              <th className="px-2 py-1.5 font-medium text-right">Slate $/bbl</th>
              <th className="px-2 py-1.5 font-medium text-right">Throughput kbpd</th>
              <th className="px-2 py-1.5 font-medium text-right">Sent / Recv kbbl</th>
              <th className="px-2 py-1.5 font-medium text-right">Dual $/bbl</th>
              <th className="px-2 py-1.5 font-medium text-right">Conv. iter</th>
            </tr>
          </thead>
          <tbody className="font-mono text-slate-200">
            {rows.map((r) => {
              const tw = (r.throughputKbpd / maxThroughput) * 60;
              const dw = (r.dualPriceUsd / maxDual) * 50;
              return (
                <tr key={r.site} className="border-t border-ink-800">
                  <td className="px-2 py-1.5">
                    <span className="text-slate-200">{siteName(r.site)}</span>{' '}
                    <span className="text-slate-500">{stateOf(r.site)}</span>
                  </td>
                  <td className="px-2 py-1.5 text-right text-emerald-300">${r.slateUsd.toFixed(2)}</td>
                  <td className="px-2 py-1.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <svg width={60} height={8} className="opacity-90">
                        <rect x={0} y={2} width={60} height={4} fill="#0e1626" rx={1} />
                        <rect x={0} y={2} width={tw} height={4} fill="#fbbf24" rx={1} />
                      </svg>
                      <span>{r.throughputKbpd}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <span className="text-emerald-300">{r.sentKbbl}</span>{' '}
                    <span className="text-slate-500">/</span>{' '}
                    <span className="text-cyan-300">{r.receivedKbbl}</span>
                  </td>
                  <td className="px-2 py-1.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <svg width={50} height={8} className="opacity-90">
                        <rect x={0} y={2} width={50} height={4} fill="#0e1626" rx={1} />
                        <rect x={0} y={2} width={dw} height={4} fill="#a78bfa" rx={1} />
                      </svg>
                      <span>${r.dualPriceUsd.toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-right text-slate-300">k={r.convergedAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// =============================================================================
// 6. Lagrangian-multiplier evolution (multi-line)
// =============================================================================

function MultiplierEvolutionPanel({ series }: { series: MultiplierSeries[] }) {
  const W = 1100;
  const H = 260;
  const padL = 48;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const trackW = W - padL - padR;
  const trackH = H - padT - padB;

  const allVals = series.flatMap((s) => s.series);
  const yMin = 0;
  const yMax = Math.ceil(Math.max(...allVals) / 5) * 5 + 5;
  const N = series[0]?.series.length ?? 1;
  const xScale = (i: number) => padL + (i / (N - 1)) * trackW;
  const yScale = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * trackH;

  return (
    <Panel
      vizId="multi-site-decomp:multiplier-evolution"
      title="Lagrangian Multiplier Evolution · Shared Constraints"
      subtitle="Dual prices on cross-site crude, hydrogen, products and jet over master iterations"
      icon={<Network className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          {series.map((s) => (
            <span key={s.resource} className="flex items-center gap-1.5 text-slate-300">
              <span className="h-2 w-3 rounded" style={{ background: RESOURCE_COLOR[s.resource] }} />
              <span className="capitalize">{s.resource}</span>
              <span className="font-mono text-slate-400">→ ${s.final.toFixed(1)}</span>
            </span>
          ))}
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect x={padL} y={padT} width={trackW} height={trackH} fill="rgba(7,11,20,0.4)" />

        {/* y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const v = yMin + t * (yMax - yMin);
          return (
            <g key={`g-${i}`}>
              <line x1={padL} x2={W - padR} y1={yScale(v)} y2={yScale(v)} stroke="#1a2542" />
              <text
                x={padL - 6}
                y={yScale(v) + 3}
                fontSize="9"
                fill="#64748b"
                textAnchor="end"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                ${v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* x ticks */}
        {[0, 10, 20, 30, 40, N - 1].map((i) => (
          <g key={`xt-${i}`}>
            <line x1={xScale(i)} x2={xScale(i)} y1={H - padB} y2={H - padB + 4} stroke="#33416d" />
            <text
              x={xScale(i)}
              y={H - padB + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              k={i}
            </text>
          </g>
        ))}

        {/* lines */}
        {series.map((s) => {
          const path = s.series
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(1)} ${yScale(v).toFixed(1)}`)
            .join(' ');
          const last = s.series[s.series.length - 1];
          const c = RESOURCE_COLOR[s.resource];
          return (
            <g key={s.resource}>
              <path d={path} fill="none" stroke={c} strokeWidth={1.6} />
              <circle cx={xScale(N - 1)} cy={yScale(last)} r={3} fill={c} />
              <text
                x={xScale(N - 1) - 4}
                y={yScale(last) - 6}
                textAnchor="end"
                fontSize="9"
                fill={c}
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                ${last.toFixed(1)}
              </text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 7. Allocation flow Sankey (3-column: site → pool → site)
// =============================================================================

function AllocationSankeyPanel({ model }: { model: SankeyModel }) {
  const { nodes, links, width: W, height: H, totalLeft, upliftUsdPerBbl } = model;
  const nodeW = 14;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const colX = (col: 0 | 1 | 2) => SANKEY_COL_X[col];

  // Compute per-link offsets per node-side
  const offOut = new Map<string, number>();
  const offIn = new Map<string, number>();
  const cursor = (id: string, kind: 'in' | 'out') => {
    const map = kind === 'in' ? offIn : offOut;
    const v = map.get(id) ?? 0;
    return { v, set: (next: number) => map.set(id, next) };
  };

  // Stable order so layout is deterministic
  const orderedLinks = [...links].sort((a, b) =>
    a.from === b.from ? a.to.localeCompare(b.to) : a.from.localeCompare(b.from),
  );

  type Drawn = {
    key: string;
    path: string;
    stroke: string;
    thickness: number;
    kbpd: number;
    upliftKbpd: number;
    resource: 'crude' | 'h2' | 'jet' | 'products';
  };

  const drawn: Drawn[] = orderedLinks
    .map((l, idx): Drawn | null => {
      const a = nodeMap.get(l.from);
      const b = nodeMap.get(l.to);
      if (!a || !b) return null;
      const fromTotal = a.totalKbpd || 1;
      const toTotal = b.totalKbpd || 1;
      const tFrom = (l.kbpd / fromTotal) * a.height;
      const tTo = (l.kbpd / toTotal) * b.height;

      const cFrom = cursor(l.from, 'out');
      const cTo = cursor(l.to, 'in');
      const yFrom = a.y + cFrom.v + tFrom / 2;
      const yTo = b.y + cTo.v + tTo / 2;
      cFrom.set(cFrom.v + tFrom);
      cTo.set(cTo.v + tTo);

      const x1 = colX(a.col) + nodeW;
      const x2 = colX(b.col);
      const cx1 = x1 + (x2 - x1) * 0.5;
      const cx2 = cx1;
      const path = `M${x1},${yFrom} C${cx1},${yFrom} ${cx2},${yTo} ${x2},${yTo}`;
      return {
        key: `${l.from}->${l.to}-${idx}`,
        path,
        stroke: RESOURCE_COLOR[l.resource],
        thickness: Math.max(1, (tFrom + tTo) / 2),
        kbpd: l.kbpd,
        upliftKbpd: l.upliftKbpd,
        resource: l.resource,
      };
    })
    .filter((x): x is Drawn => x !== null);

  const totalUplift = links.reduce((s, l) => s + l.upliftKbpd, 0);

  return (
    <Panel
      vizId="multi-site-decomp:allocation-sankey"
      title="Allocation Flow · Decomposed vs Siloed"
      subtitle="Refineries → shared crude / H2 / product pools → refineries · width = kbpd"
      icon={<GitMerge className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1.5 text-slate-300">
            total reallocated <span className="font-mono text-amber-300">{Math.round(totalLeft)} kbpd</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            cross-site uplift{' '}
            <span className="font-mono text-emerald-300">+${upliftUsdPerBbl.toFixed(2)}/bbl</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-300">
            ΔKbpd vs silo <span className="font-mono text-cyan-300">+{totalUplift}</span>
          </span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" width="100%" className="rounded-md bg-ink-950/60">
        <rect width={W} height={H} fill="rgba(7,11,20,0.3)" />

        {/* column headers */}
        <text x={SANKEY_COL_X[0]} y={20} fontSize="10" fill="#64748b" textAnchor="middle">
          source refinery
        </text>
        <text x={SANKEY_COL_X[1]} y={20} fontSize="10" fill="#64748b" textAnchor="middle">
          shared pool
        </text>
        <text x={SANKEY_COL_X[2]} y={20} fontSize="10" fill="#64748b" textAnchor="middle">
          receiving refinery
        </text>

        {/* strips */}
        {drawn.map((l) => (
          <path
            key={l.key}
            d={l.path}
            stroke={l.stroke}
            strokeWidth={l.thickness}
            strokeOpacity={0.32}
            fill="none"
          />
        ))}

        {/* nodes */}
        {nodes.map((n) => {
          const x = colX(n.col);
          const fill = n.kind === 'pool' ? '#1a2542' : '#0e1626';
          const stroke = n.kind === 'pool' ? '#fbbf24' : '#33416d';
          return (
            <g key={n.id}>
              <rect
                x={x}
                y={n.y}
                width={nodeW}
                height={Math.max(2, n.height)}
                fill={fill}
                stroke={stroke}
                strokeWidth={1.2}
                rx={2}
              />
              <text
                x={n.col === 0 ? x - 6 : n.col === 2 ? x + nodeW + 6 : x + nodeW / 2}
                y={n.y + n.height / 2 - 2}
                textAnchor={n.col === 0 ? 'end' : n.col === 2 ? 'start' : 'middle'}
                fontSize="11"
                fill="#e2e8f0"
                fontWeight={600}
              >
                {n.label}
              </text>
              <text
                x={n.col === 0 ? x - 6 : n.col === 2 ? x + nodeW + 6 : x + nodeW / 2}
                y={n.y + n.height / 2 + 10}
                textAnchor={n.col === 0 ? 'end' : n.col === 2 ? 'start' : 'middle'}
                fontSize="9"
                fill="#64748b"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {Math.round(n.totalKbpd)} kbpd
              </text>
            </g>
          );
        })}
      </svg>

      {/* tiny legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
        {(['crude', 'h2', 'jet', 'products'] as const).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded" style={{ background: RESOURCE_COLOR[k] }} />
            <span className="capitalize">{k}</span>
          </span>
        ))}
        <span className="ml-auto text-slate-500">
          shaded pools highlight uplift vs siloed solve · total{' '}
          <span className="text-emerald-300">+${(upliftUsdPerBbl * 1000).toFixed(0)}/Mbbl</span>
        </span>
      </div>
    </Panel>
  );
}
