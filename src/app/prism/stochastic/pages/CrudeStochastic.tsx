import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, GitBranch, Sigma } from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  GRADE_COLORS,
  RECOURSE_COLORS,
  RECOURSE_COLS,
  RECOURSE_LABELS,
  buildCargoDecisions,
  buildFrontier,
  buildHeatmap,
  buildKpis,
  buildPriceDistributions,
  buildScenarioTree,
  buildStressCallouts,
  type CargoDecision,
  type FrontierPoint,
  type HeatRow,
  type PriceDist,
  type RecourseAction,
  type ScenarioLeaf,
  type ScenarioTree,
  type StochKpi,
  type StressCard,
} from './CrudeStochastic.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const CRUDE_STOCHASTIC_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="crude-stochastic-kpi-strip"]',
    title: 'Stochastic KPI strip',
    narration:
      "Six headline metrics summarise the stochastic plan: expected slate cost, CVaR at the ninety-five percent tail, the value of perfect information, the value of the stochastic solution, the count of scenarios in the tree, and the chosen risk-aversion level. Sparklines trace each metric across recent solves so you can spot drift at a glance.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-scenario-tree"]',
    title: 'Scenario tree',
    narration:
      "The single root on the left is today. The eight amber rectangles in the middle are the stage-one cargo decisions you commit to before uncertainty resolves. Each leaf on the right is a realised combination of price, assay, and outage. Bubble size is probability weight and colour grades from red tail-risk through amber to green upside.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-cvar-frontier"]',
    title: 'CVaR vs cost frontier',
    narration:
      "Each cyan dot is one candidate plan, traded off between expected slate cost on the horizontal axis and tail risk on the vertical. The amber dot is the recommended plan at the ninety-five percent confidence level. Moving along the curve in either direction is a real risk-policy decision, not a free lunch.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-cargo-decisions"]',
    title: 'First-stage cargo commitments',
    narration:
      "These are the eight cargoes the optimiser is asking you to lock in today. The stacked bar on the right shows how each is expected to be used across all scenarios — green for run through the slate, rose for sold back to market, violet for swapped with a peer. Heavy rose or violet means the optimiser is hedging that cargo as an option.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-price-distributions"]',
    title: 'Price distribution per crude grade',
    narration:
      "Each tile is the scenario price distribution for one crude grade. The amber line is the probability-weighted mean, the dashed grey lines are plus and minus one standard deviation, and the cyan tick is the current spot mark. Use these to sanity-check whether the optimiser is reacting to a single grade's tail or a coordinated move.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-recourse-heatmap"]',
    title: 'Recourse decisions heatmap',
    narration:
      "Each row is one of the twelve scenarios that move the plan farthest from expectation. Each column is a cargo and each coloured cell is the stage-two recourse action — sell-back, swap grades, divert, cut rate, or spot-buy. Rows full of bright cells are the scenarios where the optimiser is heavily reshuffling.",
  },
  {
    selector: '[data-voice-tour="crude-stochastic-stress-callouts"]',
    title: 'Stress scenario callouts',
    narration:
      "Three named tail-risk events from the risk-committee scenario library, applied as deterministic shocks on top of the stochastic plan. Each card shows realised margin, delta versus expected, and the bullet list of recourse moves. Use these as the briefing for concrete plays on concrete bad days.",
  },
];

// =============================================================================
// Page
// =============================================================================

export function CrudeStochastic() {
  const kpis = useMemo(() => buildKpis(), []);
  const tree = useMemo(() => buildScenarioTree(), []);
  const frontier = useMemo(() => buildFrontier(), []);
  const cargoes = useMemo(() => buildCargoDecisions(), []);
  const dists = useMemo(() => buildPriceDistributions(), []);
  const heat = useMemo(() => buildHeatmap(tree), [tree]);
  const stress = useMemo(() => buildStressCallouts(), []);

  return (
    <PageScaffold
      title="2-Stage Stochastic Crude Purchase"
      subtitle="First-stage cargo nominations under price + assay + outage uncertainty, with CVaR-aware recourse."
      highlight
      headerActions={<VoiceTourButton steps={CRUDE_STOCHASTIC_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <div data-voice-tour="crude-stochastic-kpi-strip">
          <KpiStrip kpis={kpis} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2" data-voice-tour="crude-stochastic-scenario-tree">
            <ScenarioTreePanel tree={tree} />
          </div>
          <div data-voice-tour="crude-stochastic-cvar-frontier">
            <FrontierPanel points={frontier} />
          </div>
        </div>

        <div data-voice-tour="crude-stochastic-cargo-decisions">
          <CargoDecisionsPanel cargoes={cargoes} />
        </div>

        <div data-voice-tour="crude-stochastic-price-distributions">
          <PriceDistributionPanel dists={dists} />
        </div>

        <div data-voice-tour="crude-stochastic-recourse-heatmap">
          <RecourseHeatmapPanel heat={heat} expected={tree.expected} />
        </div>

        <div data-voice-tour="crude-stochastic-stress-callouts">
          <StressPanel stress={stress} expected={tree.expected} />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// Reusable building blocks
// =============================================================================

function Sparkline({
  data,
  color = '#fbbf24',
  height = 28,
  width = 100,
}: {
  data: number[];
  color?: string;
  height?: number;
  width?: number;
}) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const path = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const last = data[data.length - 1];
  const lx = width;
  const ly = height - ((last - min) / span) * (height - 4) - 2;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width="100%" height={height}>
      <path d={`${path} L${width} ${height} L0 ${height} Z`} fill={color} fillOpacity="0.12" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.4" />
      <circle cx={lx} cy={ly} r="2" fill={color} />
    </svg>
  );
}

// =============================================================================
// 1. KPI strip
// =============================================================================

function KpiStrip({ kpis }: { kpis: StochKpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => {
        const tone = kpiTone(k.tone);
        return (
          <div key={k.key} className="rounded-xl border border-ink-700 bg-ink-900/60 p-3">
            <div className="flex items-start justify-between">
              <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-slate-400">{k.label}</div>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className={`font-mono text-xl ${tone.text}`}>
                {k.value}
                {k.unit && <span className="ml-1 text-[10px] uppercase tracking-wide text-slate-500">{k.unit}</span>}
              </div>
              <div className="w-20">
                <Sparkline data={k.spark} color={tone.color} />
              </div>
            </div>
            <div className="mt-1.5 text-[10px] text-slate-500">{k.hint}</div>
          </div>
        );
      })}
    </div>
  );
}

function kpiTone(tone: StochKpi['tone']) {
  switch (tone) {
    case 'amber':
      return { color: '#fbbf24', text: 'text-amber-300' };
    case 'accent':
      return { color: '#22d3ee', text: 'text-accent-400' };
    case 'emerald':
      return { color: '#34d399', text: 'text-emerald-300' };
    case 'rose':
      return { color: '#fb7185', text: 'text-rose-300' };
    default:
      return { color: '#94a3b8', text: 'text-slate-200' };
  }
}

// =============================================================================
// 2. Scenario tree
// =============================================================================

function ScenarioTreePanel({ tree }: { tree: ScenarioTree }) {
  const W = 980;
  const H = 480;
  const padL = 28;
  const padR = 110;
  const padT = 24;
  const padB = 24;
  const innerH = H - padT - padB;
  const innerW = W - padL - padR;

  const rootX = padL + 30;
  const rootY = padT + innerH / 2;
  const stage1X = padL + innerW * 0.25;
  const leafX = padL + innerW * 0.95;

  const [hover, setHover] = useState<ScenarioLeaf | null>(null);

  // first-stage hub points (visual only — represent 8 cargo decisions feeding 1 root scenario set)
  const stage1Hubs = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    y: padT + ((i + 0.5) / 8) * innerH,
  }));

  const margMin = tree.marginMin;
  const margMax = tree.marginMax;
  const colorFor = (m: number) => {
    const t = (m - margMin) / Math.max(1e-6, margMax - margMin);
    // red -> amber -> emerald
    if (t < 0.5) {
      const k = t / 0.5;
      const r = Math.round(239 + (251 - 239) * k);
      const g = Math.round(68 + (191 - 68) * k);
      const b = Math.round(68 + (36 - 68) * k);
      return `rgb(${r},${g},${b})`;
    }
    const k = (t - 0.5) / 0.5;
    const r = Math.round(251 + (52 - 251) * k);
    const g = Math.round(191 + (211 - 191) * k);
    const b = Math.round(36 + (153 - 36) * k);
    return `rgb(${r},${g},${b})`;
  };

  const probMax = Math.max(...tree.leaves.map((l) => l.prob));
  const radiusFor = (p: number) => 2.5 + Math.sqrt(p / probMax) * 6;

  return (
    <Panel
      vizId="crude-stochastic:scenario-tree"
      title="Scenario tree"
      subtitle={`Stage-1 cargo nominations -> ${tree.leaves.length} leaves of price / assay / outage realisations`}
      icon={<GitBranch className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm" style={{ background: '#ef4444' }} /> tail
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm" style={{ background: '#fbbf24' }} /> mid
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm" style={{ background: '#34d399' }} /> upside
          </span>
          <span className="text-slate-500">| bubble = probability</span>
        </div>
      }
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={460} className="rounded-lg bg-ink-950/40">
          {/* stage labels */}
          <text x={rootX} y={padT - 8} fontSize={10} fill="#64748b" textAnchor="middle" style={{ letterSpacing: '0.15em' }}>
            ROOT
          </text>
          <text x={stage1X} y={padT - 8} fontSize={10} fill="#fbbf24" textAnchor="middle" style={{ letterSpacing: '0.15em' }}>
            STAGE 1 — CARGOES
          </text>
          <text x={leafX} y={padT - 8} fontSize={10} fill="#22d3ee" textAnchor="middle" style={{ letterSpacing: '0.15em' }}>
            STAGE 2 — REALISATIONS
          </text>

          {/* axis hints on right side */}
          <line x1={leafX + 22} x2={leafX + 22} y1={padT} y2={H - padB} stroke="#243155" />
          <text x={leafX + 28} y={padT + 8} fontSize={9} fill="#94a3b8">
            ${margMax.toFixed(1)}M
          </text>
          <text x={leafX + 28} y={H - padB - 2} fontSize={9} fill="#94a3b8">
            ${margMin.toFixed(1)}M
          </text>
          {(() => {
            const t = (tree.expected - margMin) / Math.max(1e-6, margMax - margMin);
            const ey = padT + (1 - t) * innerH;
            return (
              <text x={leafX + 28} y={ey + 3} fontSize={9} fill="#fbbf24">
                E[π] ${tree.expected.toFixed(1)}M
              </text>
            );
          })()}

          {/* root bubble */}
          <circle cx={rootX} cy={rootY} r={14} fill="#0e1626" stroke="#fbbf24" strokeWidth={2} />
          <text x={rootX} y={rootY + 4} fontSize={10} fill="#fbbf24" textAnchor="middle" fontWeight={700}>
            π0
          </text>

          {/* root -> stage1 hub edges */}
          {stage1Hubs.map((h) => (
            <line
              key={`r-${h.id}`}
              x1={rootX + 14}
              x2={stage1X - 8}
              y1={rootY}
              y2={h.y}
              stroke="#fbbf24"
              strokeOpacity={0.35}
              strokeWidth={1.2}
            />
          ))}

          {/* stage1 hubs (8 cargo decisions) */}
          {stage1Hubs.map((h) => (
            <g key={`h-${h.id}`}>
              <rect x={stage1X - 8} y={h.y - 7} width={26} height={14} rx={3} fill="#0e1626" stroke="#f59e0b" strokeWidth={1.2} />
              <text x={stage1X + 5} y={h.y + 3} fontSize={8} fill="#fcd34d" textAnchor="middle" fontFamily="monospace">
                C-{(h.id + 1).toString().padStart(2, '0')}
              </text>
            </g>
          ))}

          {/* stage1 -> leaf edges (each hub fans to a slice of leaves) */}
          {tree.leaves.map((l, i) => {
            const hub = stage1Hubs[i % stage1Hubs.length];
            const ly = padT + (1 - l.y01) * innerH;
            const c = colorFor(l.margin);
            return (
              <path
                key={`e-${l.id}`}
                d={`M ${stage1X + 18} ${hub.y} C ${stage1X + 80} ${hub.y}, ${leafX - 80} ${ly}, ${leafX} ${ly}`}
                stroke={c}
                strokeOpacity={0.35}
                strokeWidth={Math.max(0.5, l.prob * 70)}
                fill="none"
              />
            );
          })}

          {/* leaves */}
          {tree.leaves.map((l) => {
            const ly = padT + (1 - l.y01) * innerH;
            const c = colorFor(l.margin);
            const isHover = hover?.id === l.id;
            return (
              <g key={`l-${l.id}`} onMouseEnter={() => setHover(l)} onMouseLeave={() => setHover(null)}>
                <circle
                  cx={leafX}
                  cy={ly}
                  r={radiusFor(l.prob) + (isHover ? 2 : 0)}
                  fill={c}
                  fillOpacity={isHover ? 0.95 : 0.7}
                  stroke={c}
                  strokeWidth={isHover ? 2 : 1}
                />
              </g>
            );
          })}

          {/* expected line marker */}
          {(() => {
            const t = (tree.expected - margMin) / Math.max(1e-6, margMax - margMin);
            const ey = padT + (1 - t) * innerH;
            return (
              <g>
                <line x1={leafX - 14} x2={leafX + 22} y1={ey} y2={ey} stroke="#fbbf24" strokeDasharray="3 3" strokeWidth={1} />
              </g>
            );
          })()}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-ink-700 bg-ink-950/95 p-2 text-[11px] text-slate-200 shadow-lg">
            <div className="font-mono font-semibold text-amber-300">
              S-{hover.id.toString().padStart(2, '0')} — ${hover.margin.toFixed(2)}M
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              prob {(hover.prob * 100).toFixed(2)}%
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              price shock {hover.priceShock >= 0 ? '+' : ''}
              {hover.priceShock.toFixed(2)} $/bbl
            </div>
            <div className="text-[10px] text-slate-400">assay Δs {hover.assayDelta.toFixed(2)}pp</div>
            <div className="text-[10px] text-slate-400">outage: {hover.outage}</div>
          </div>
        )}
      </div>
    </Panel>
  );
}

// =============================================================================
// 3. CVaR vs cost frontier
// =============================================================================

function FrontierPanel({ points }: { points: FrontierPoint[] }) {
  const W = 460;
  const H = 360;
  const padL = 44;
  const padR = 14;
  const padT = 18;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xs = points.map((p) => p.cost);
  const ys = points.map((p) => p.cvar);
  const xMin = Math.min(...xs) - 0.3;
  const xMax = Math.max(...xs) + 0.3;
  const yMin = Math.min(...ys) - 1;
  const yMax = Math.max(...ys) + 1;

  const xFor = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * innerW;
  const yFor = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;

  const sorted = [...points].sort((a, b) => a.cost - b.cost);
  const path = sorted.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.cost).toFixed(1)} ${yFor(p.cvar).toFixed(1)}`).join(' ');

  const chosen = points.find((p) => p.isChosen);

  return (
    <Panel
      vizId="crude-stochastic:cvar-frontier"
      title="CVaR vs cost frontier"
      subtitle="Pareto efficient set; chosen α = 0.95"
      icon={<Sigma className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={300} className="rounded-lg bg-ink-950/40">
        {/* gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = yMin + p * (yMax - yMin);
          return (
            <g key={`gy-${p}`}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 4} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end">
                ${v.toFixed(0)}M
              </text>
            </g>
          );
        })}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = xMin + p * (xMax - xMin);
          return (
            <g key={`gx-${p}`}>
              <line x1={xFor(v)} x2={xFor(v)} y1={padT} y2={H - padB} stroke="#1a2542" />
              <text x={xFor(v)} y={H - padB + 14} fontSize={9} fill="#64748b" textAnchor="middle">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* axis labels */}
        <text x={W / 2} y={H - 4} fontSize={10} fill="#94a3b8" textAnchor="middle">
          Expected slate cost ($/bbl)
        </text>
        <text x={12} y={padT + innerH / 2} fontSize={10} fill="#94a3b8" textAnchor="middle" transform={`rotate(-90, 12, ${padT + innerH / 2})`}>
          CVaR (margin tail, $M)
        </text>

        {/* frontier line */}
        <path d={path} fill="none" stroke="#fbbf24" strokeWidth={1.5} strokeOpacity={0.7} />

        {/* points */}
        {points.map((p) => (
          <g key={p.alpha}>
            <circle
              cx={xFor(p.cost)}
              cy={yFor(p.cvar)}
              r={p.isChosen ? 7 : 4}
              fill={p.isChosen ? '#fbbf24' : '#22d3ee'}
              fillOpacity={p.isChosen ? 1 : 0.55}
              stroke={p.isChosen ? '#fff' : '#22d3ee'}
              strokeWidth={p.isChosen ? 2 : 1}
            />
            {p.isChosen && (
              <g>
                <line x1={xFor(p.cost)} x2={xFor(p.cost)} y1={yFor(p.cvar) - 14} y2={padT} stroke="#fbbf24" strokeDasharray="2 3" />
                <text x={xFor(p.cost)} y={yFor(p.cvar) - 16} fontSize={10} fill="#fcd34d" fontWeight={700} textAnchor="middle">
                  α = 0.95
                </text>
              </g>
            )}
          </g>
        ))}

        {/* alpha label per point */}
        {points.map((p) => (
          <text
            key={`t-${p.alpha}`}
            x={xFor(p.cost) + 6}
            y={yFor(p.cvar) - 4}
            fontSize={8}
            fill="#475569"
          >
            {p.alpha.toFixed(2)}
          </text>
        ))}
      </svg>

      {chosen && (
        <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
          <Pip label="α" value={chosen.alpha.toFixed(2)} tone="amber" />
          <Pip label="Cost" value={`$${chosen.cost.toFixed(2)}`} tone="accent" />
          <Pip label="CVaR" value={`$${chosen.cvar.toFixed(1)}M`} tone="emerald" />
        </div>
      )}
    </Panel>
  );
}

function Pip({ label, value, tone }: { label: string; value: string; tone: 'amber' | 'accent' | 'emerald' }) {
  const cls =
    tone === 'amber'
      ? 'border-amber-400/30 bg-amber-400/10 text-amber-200'
      : tone === 'accent'
        ? 'border-accent-400/30 bg-accent-400/10 text-accent-400'
        : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200';
  return (
    <div className={`rounded-md border px-2 py-1.5 ${cls}`}>
      <div className="text-[9px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="mt-0.5 font-mono">{value}</div>
    </div>
  );
}

// =============================================================================
// 4. Cargo decisions per scenario
// =============================================================================

function CargoDecisionsPanel({ cargoes }: { cargoes: CargoDecision[] }) {
  return (
    <Panel
      vizId="crude-stochastic:cargo-decisions"
      title="First-stage cargo commitments"
      subtitle="Locked-in lifts under uncertainty; usage / offload / swap fractions across scenarios"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm bg-emerald-400/70" /> use
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm bg-rose-400/70" /> sell-back
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm bg-violet-400/70" /> swap
          </span>
        </div>
      }
    >
      <div className="overflow-hidden rounded-lg border border-ink-700">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-3 py-2">Cargo</th>
              <th className="px-3 py-2">Grade</th>
              <th className="px-3 py-2 text-right">Parcel</th>
              <th className="px-3 py-2">Dock</th>
              <th className="px-3 py-2 text-right">ETA</th>
              <th className="px-3 py-2 text-right">Locked $/bbl</th>
              <th className="px-3 py-2 text-right">Commit</th>
              <th className="px-3 py-2">Scenario usage</th>
            </tr>
          </thead>
          <tbody>
            {cargoes.map((c) => {
              const usePct = Math.round(c.useFrac * 100);
              const offPct = Math.round(c.offloadFrac * 100);
              const swapPct = Math.max(0, 100 - usePct - offPct);
              return (
                <tr key={c.id} className="border-t border-ink-800 text-slate-300">
                  <td className="px-3 py-2 font-mono text-amber-300">{c.id}</td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-3 rounded-sm" style={{ background: GRADE_COLORS[c.grade] }} />
                      {c.grade}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-slate-200">{c.parcelKbbl}k</td>
                  <td className="px-3 py-2 text-slate-400">{c.dock}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-400">D+{c.etaDay.toFixed(1)}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-200">${c.lockedInPrice.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-300">${c.commitMUsd.toFixed(2)}M</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-2 w-40 overflow-hidden rounded-full bg-ink-800">
                        <div className="h-full bg-emerald-400/80" style={{ width: `${usePct}%` }} />
                        <div className="h-full bg-rose-400/80" style={{ width: `${offPct}%` }} />
                        <div className="h-full bg-violet-400/80" style={{ width: `${swapPct}%` }} />
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        {usePct}/{offPct}/{swapPct}
                      </span>
                    </div>
                  </td>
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
// 5. Price distributions per grade
// =============================================================================

function PriceDistributionPanel({ dists }: { dists: PriceDist[] }) {
  return (
    <Panel
      vizId="crude-stochastic:price-distributions"
      title="Price distribution per crude grade"
      subtitle="Scenario draws per grade; current vs expected with ±1σ markers"
      icon={<Sigma className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {dists.map((d) => (
          <DistTile key={d.grade} d={d} />
        ))}
      </div>
    </Panel>
  );
}

function DistTile({ d }: { d: PriceDist }) {
  const W = 220;
  const H = 110;
  const padL = 6;
  const padR = 6;
  const padT = 18;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxBin = Math.max(...d.bins);
  const lo = d.binEdges[0];
  const hi = d.binEdges[d.binEdges.length - 1];
  const xFor = (v: number) => padL + ((v - lo) / (hi - lo)) * innerW;
  const color = (GRADE_COLORS as Record<string, string>)[d.grade] ?? '#fbbf24';
  const sigmaLow = d.mean - d.sigma;
  const sigmaHigh = d.mean + d.sigma;
  const currentDelta = d.current - d.mean;

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950/40 p-2">
      <div className="flex items-center justify-between text-[11px]">
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
          <span className="h-2 w-3 rounded-sm" style={{ background: color }} />
          {d.grade}
        </div>
        <div className="font-mono text-[10px] text-slate-400">σ {d.sigma.toFixed(2)}</div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="mt-1">
        {/* histogram bars */}
        {d.bins.map((b, i) => {
          const x1 = xFor(d.binEdges[i]);
          const x2 = xFor(d.binEdges[i + 1]);
          const h = (b / maxBin) * innerH;
          return (
            <rect
              key={i}
              x={x1 + 0.5}
              y={padT + innerH - h}
              width={Math.max(1, x2 - x1 - 1)}
              height={h}
              fill={color}
              fillOpacity={0.55}
            />
          );
        })}
        {/* sigma markers */}
        <line x1={xFor(sigmaLow)} x2={xFor(sigmaLow)} y1={padT} y2={H - padB} stroke="#475569" strokeDasharray="2 3" />
        <line x1={xFor(sigmaHigh)} x2={xFor(sigmaHigh)} y1={padT} y2={H - padB} stroke="#475569" strokeDasharray="2 3" />
        {/* mean line */}
        <line x1={xFor(d.mean)} x2={xFor(d.mean)} y1={padT - 6} y2={H - padB} stroke="#fbbf24" strokeWidth={1.5} />
        <text x={xFor(d.mean)} y={padT - 8} fontSize={8} fill="#fbbf24" textAnchor="middle">
          μ {d.mean.toFixed(1)}
        </text>
        {/* current marker */}
        <line x1={xFor(d.current)} x2={xFor(d.current)} y1={padT} y2={H - padB} stroke="#22d3ee" strokeWidth={1.5} />
        <circle cx={xFor(d.current)} cy={H - padB} r={2.5} fill="#22d3ee" />
        {/* x labels */}
        <text x={padL} y={H - 4} fontSize={8} fill="#475569">
          {lo.toFixed(0)}
        </text>
        <text x={W - padR} y={H - 4} fontSize={8} fill="#475569" textAnchor="end">
          {hi.toFixed(0)}
        </text>
      </svg>
      <div className="mt-1 flex items-center justify-between text-[10px]">
        <span className="text-accent-400">cur ${d.current.toFixed(2)}</span>
        <span className={currentDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
          {currentDelta >= 0 ? '+' : ''}
          {currentDelta.toFixed(2)} vs μ
        </span>
      </div>
    </div>
  );
}

// =============================================================================
// 6. Recourse heatmap
// =============================================================================

function RecourseHeatmapPanel({ heat, expected }: { heat: HeatRow[]; expected: number }) {
  const cellW = 84;
  const cellH = 30;
  const labelW = 130;
  const colsW = RECOURSE_COLS.length * cellW;
  const W = labelW + colsW + 8;
  const headerH = 28;
  const H = headerH + heat.length * cellH + 10;

  const [hover, setHover] = useState<{ row: HeatRow; col: number } | null>(null);

  return (
    <Panel
      vizId="crude-stochastic:recourse-heatmap"
      title="Recourse decisions heatmap"
      subtitle="Top 12 scenarios by deviation from expectation; per-cargo recourse action"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
          {(['none', 'sell-back', 'swap-grade', 'divert-terminal', 'rate-cut', 'spot-buy'] as RecourseAction[]).map((a) => (
            <span key={a} className="inline-flex items-center gap-1">
              <span className="h-2 w-3 rounded-sm" style={{ background: RECOURSE_COLORS[a] }} />
              {RECOURSE_LABELS[a]}
            </span>
          ))}
        </div>
      }
    >
      <div className="relative overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="rounded-lg bg-ink-950/40">
          {/* column headers */}
          {RECOURSE_COLS.map((c, i) => (
            <text
              key={c.key}
              x={labelW + i * cellW + cellW / 2}
              y={headerH - 10}
              fontSize={10}
              fill="#94a3b8"
              textAnchor="middle"
              fontFamily="monospace"
            >
              {c.label}
            </text>
          ))}
          <line x1={labelW} x2={W} y1={headerH - 4} y2={headerH - 4} stroke="#243155" />

          {/* rows */}
          {heat.map((row, r) => {
            const y = headerH + r * cellH;
            const dev = row.deviation;
            const devTone =
              dev < -10 ? '#ef4444' : dev < -3 ? '#fbbf24' : dev > 6 ? '#34d399' : '#94a3b8';
            return (
              <g key={row.scenarioId}>
                {/* label cell */}
                <text x={6} y={y + cellH / 2 + 4} fontSize={10} fill="#cbd5e1" fontFamily="monospace" fontWeight={600}>
                  {row.label}
                </text>
                <text x={56} y={y + cellH / 2 + 4} fontSize={10} fill="#94a3b8" fontFamily="monospace">
                  ${row.margin.toFixed(1)}M
                </text>
                <text x={labelW - 6} y={y + cellH / 2 + 4} fontSize={9} fill={devTone} fontFamily="monospace" textAnchor="end">
                  {dev >= 0 ? '+' : ''}
                  {dev.toFixed(1)}
                </text>

                {row.actions.map((a, i) => (
                  <g key={i} onMouseEnter={() => setHover({ row, col: i })} onMouseLeave={() => setHover(null)}>
                    <rect
                      x={labelW + i * cellW + 2}
                      y={y + 2}
                      width={cellW - 4}
                      height={cellH - 4}
                      rx={3}
                      fill={RECOURSE_COLORS[a]}
                      fillOpacity={a === 'none' ? 0.6 : 0.78}
                      stroke={RECOURSE_COLORS[a]}
                      strokeOpacity={0.9}
                    />
                    {a !== 'none' && (
                      <text
                        x={labelW + i * cellW + cellW / 2}
                        y={y + cellH / 2 + 3}
                        fontSize={9}
                        fill="#0b1220"
                        textAnchor="middle"
                        fontWeight={700}
                      >
                        {RECOURSE_LABELS[a].split(' ')[0]}
                      </text>
                    )}
                  </g>
                ))}
              </g>
            );
          })}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-ink-700 bg-ink-950/95 p-2 text-[11px] text-slate-200 shadow-lg">
            <div className="font-mono font-semibold text-amber-300">
              {hover.row.label} · {RECOURSE_COLS[hover.col].label}
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              action: {RECOURSE_LABELS[hover.row.actions[hover.col]]}
            </div>
            <div className="text-[10px] text-slate-400">
              margin ${hover.row.margin.toFixed(2)}M (E[π] ${expected.toFixed(2)}M, Δ {hover.row.deviation >= 0 ? '+' : ''}
              {hover.row.deviation.toFixed(2)})
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

// =============================================================================
// 7. Stress callouts
// =============================================================================

function StressPanel({ stress, expected }: { stress: StressCard[]; expected: number }) {
  return (
    <Panel
      vizId="crude-stochastic:stress-callouts"
      title="Stress scenario callouts"
      subtitle="Decisions and margin under tail-risk events"
      icon={<AlertTriangle className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {stress.map((s) => {
          const tone =
            s.tone === 'rose'
              ? { border: 'border-rose-500/40', bg: 'bg-rose-500/5', badge: 'bg-rose-500/20 text-rose-200', text: 'text-rose-300' }
              : s.tone === 'amber'
                ? { border: 'border-amber-400/40', bg: 'bg-amber-400/5', badge: 'bg-amber-400/20 text-amber-200', text: 'text-amber-300' }
                : { border: 'border-accent-400/40', bg: 'bg-accent-400/5', badge: 'bg-accent-400/20 text-accent-400', text: 'text-accent-400' };
          const deltaText = s.marginDelta >= 0 ? `+$${s.marginDelta.toFixed(1)}M` : `-$${Math.abs(s.marginDelta).toFixed(1)}M`;
          return (
            <div key={s.key} className={`rounded-xl border ${tone.border} ${tone.bg} p-3`}>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">{s.title}</div>
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${tone.badge}`}>
                  p={(s.prob * 100).toFixed(1)}%
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
                  <div className="text-[9px] uppercase tracking-wider text-slate-500">Margin</div>
                  <div className={`mt-0.5 font-mono text-[13px] ${tone.text}`}>${s.margin.toFixed(1)}M</div>
                </div>
                <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
                  <div className="text-[9px] uppercase tracking-wider text-slate-500">Δ vs E[π]</div>
                  <div className={`mt-0.5 font-mono text-[13px] ${s.marginDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {deltaText}
                  </div>
                </div>
              </div>

              <div className="mt-3 text-[10px] uppercase tracking-wider text-slate-500">Recourse decisions</div>
              <ul className="mt-1 space-y-1">
                {s.decisions.map((d) => (
                  <li key={d} className="flex items-start gap-1.5 text-[10.5px] text-slate-300">
                    <span className="mt-1 h-1 w-1 flex-none rounded-full bg-amber-400" />
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="mt-3 text-[10px] text-slate-500">
        Reference E[π] = ${expected.toFixed(2)}M · stress decisions taken from stage-2 recourse policy
      </div>
    </Panel>
  );
}
