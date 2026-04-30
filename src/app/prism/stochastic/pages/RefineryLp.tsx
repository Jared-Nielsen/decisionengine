import { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  GitCompareArrows,
  Layers,
  Sigma,
  Thermometer,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  buildConstraints,
  buildContour,
  buildDecisionVars,
  buildDualPrices,
  buildPareto,
  buildRecursive,
  buildSolveSummary,
  type ConstraintRow,
  type ContourModel,
  type DecisionVar,
  type DualPrice,
  type ParetoModel,
  type RecursiveIteration,
  type SolveSummary,
} from './RefineryLp.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const REFINERY_LP_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="refinery-lp-summary"]',
    title: 'LP solve summary',
    narration:
      "This banner is the headline scoreboard for the LP solve. The big amber number is the optimum daily contribution in dollars per day, with a status pill showing whether the solver hit optimal, near-optimal, or ran out of time. The optimality gap confirms how close to provably optimal the solution is, and solve time confirms we landed under the SLA. The two count tiles tell you the size of the problem and how many constraints are pinned tight at the optimum.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-contour"]',
    title: 'Objective contour',
    narration:
      "This is a heatmap of the daily margin landscape across two key levers — typically CDU charge rate on the horizontal and a cut-point on the vertical. Cool blue cells are low-margin, amber is mid, and warm rose is the rich corner of the envelope. The amber diamond is where the LP wants to be, the cyan crosshair is where we are right now, and the dashed isolines connect equal-margin points so you can see how flat or steep the surface is around the optimum.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-constraints"]',
    title: 'Constraint pressure heatmap',
    narration:
      "Every refinery LP runs into limits, and this list ranks them by how tight they are. Binding rows show up first in rose, then amber rows under one percent slack, emerald rows with under ten percent, and cyan headroom rows below. The mini-bar visualises current value against limit, and the slack column gives the percentage cushion. The top of this list is where margin is being left on the table.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-decision-vars"]',
    title: 'Active decision variables',
    narration:
      "The levers the LP is actually pulling — crude lifts, unit charges, cut-points, blend recipes, utilities. Each row shows the optimum value with a saturation bar against its bounds. Amber bars are pinned at a bound and cyan bars are operating in the interior. Reduced cost shows what moving off a bound would cost, and the B and N pills tell you whether a variable is in the simplex basis.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-pareto"]',
    title: 'Pareto frontier',
    narration:
      "The amber curve shows the best margin per barrel achievable at every throughput level the LP can feasibly hit. The cyan ring marks where we are now, and the green diamond marks a what-if move the optimiser is suggesting. The dashed green line connects the two so the proposed displacement is obvious — up and to the right is a win on both dimensions.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-recursive"]',
    title: 'Recursive quality convergence',
    narration:
      "Pooling and blending qualities are nonlinear in flow, so the LP iterates and re-solves until the qualities stop changing. The amber, cyan, and emerald lines are octane, RVP, and sulfur residuals across iterations. The dashed green tolerance line is one in a thousand; once all three drop below it, the green guideline marks the iteration where convergence happened.",
  },
  {
    selector: '[data-voice-tour="refinery-lp-duals"]',
    title: 'Dual prices',
    narration:
      "Dual prices tell you what one extra unit of relaxation on a constraint would be worth in dollars per day. The ten largest by absolute value are ranked here, with positive bars pointing right for pay-to-relax and negative bars pointing left for revenue from tightening. Bar colour tags the constraint family — capacity, quality, balance, or permit. Read it as a shopping list of the most valuable debottlenecks.",
  },
];

// =============================================================================
// Page entry
// =============================================================================
export function RefineryLp() {
  const summary = useMemo(() => buildSolveSummary(), []);
  const contour = useMemo(() => buildContour(), []);
  const decisionVars = useMemo(() => buildDecisionVars(), []);
  const constraints = useMemo(() => buildConstraints(), []);
  const pareto = useMemo(() => buildPareto(), []);
  const recursive = useMemo(() => buildRecursive(), []);
  const duals = useMemo(() => buildDualPrices(), []);

  return (
    <PageScaffold
      title="Refinery LP — Slate & Cut-point Optimizer"
      subtitle="Daily slate, charge tuning, and cut-point economics. The classical refinery LP exposed end-to-end."
      highlight
      headerActions={<VoiceTourButton steps={REFINERY_LP_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <div data-voice-tour="refinery-lp-summary">
          <SolveSummaryBanner summary={summary} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="refinery-lp-contour" className="xl:col-span-2">
            <ContourPanel data={contour} />
          </div>
          <div data-voice-tour="refinery-lp-constraints">
            <ConstraintHeatmapPanel rows={constraints} />
          </div>
        </div>

        <div data-voice-tour="refinery-lp-decision-vars">
          <DecisionVarTable vars={decisionVars} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="refinery-lp-pareto" className="xl:col-span-2">
            <ParetoPanel model={pareto} />
          </div>
          <div data-voice-tour="refinery-lp-recursive">
            <RecursivePanel data={recursive} />
          </div>
        </div>

        <div data-voice-tour="refinery-lp-duals">
          <DualPricePanel duals={duals} />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// 1. Solve summary banner
// =============================================================================

function SolveSummaryBanner({ summary }: { summary: SolveSummary }) {
  const objM = summary.objectiveUsdPerDay / 1_000_000;
  const items: Array<{ label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'danger' | 'neutral' }> = [
    { label: 'Objective', value: `$${objM.toFixed(2)}M`, sub: '/d', tone: 'ok' },
    { label: 'Optimality gap', value: `${summary.gapPct.toFixed(2)}%`, sub: 'rel.', tone: summary.gapPct < 1 ? 'ok' : 'warn' },
    { label: 'Solve time', value: `${summary.solveTimeSec.toFixed(1)}s`, sub: '<60 SLA', tone: 'ok' },
    { label: 'Vars / constraints', value: `${(summary.numVars / 1000).toFixed(1)}k / ${(summary.numConstraints / 1000).toFixed(1)}k`, sub: 'LP', tone: 'neutral' },
    { label: 'Basic vars', value: `${(summary.numBasicVars / 1000).toFixed(2)}k`, sub: 'simplex', tone: 'neutral' },
    { label: 'Binding', value: `${summary.numBindingConstraints}`, sub: 'constraints', tone: 'warn' },
  ];
  const toneColor = (t?: 'ok' | 'warn' | 'danger' | 'neutral') => {
    switch (t) {
      case 'ok': return { ring: 'ring-emerald-400/40', text: 'text-emerald-300', dot: '#10b981' };
      case 'warn': return { ring: 'ring-amber-400/40', text: 'text-amber-300', dot: '#f59e0b' };
      case 'danger': return { ring: 'ring-rose-400/40', text: 'text-rose-300', dot: '#ef4444' };
      default: return { ring: 'ring-ink-600', text: 'text-slate-200', dot: '#94a3b8' };
    }
  };
  const statusTone = summary.status === 'optimal'
    ? { bg: 'bg-emerald-500/15', text: 'text-emerald-300', dot: '#10b981', label: 'OPTIMAL' }
    : summary.status === 'near-optimal'
      ? { bg: 'bg-amber-500/15', text: 'text-amber-300', dot: '#f59e0b', label: 'NEAR-OPT' }
      : summary.status === 'time-limit'
        ? { bg: 'bg-amber-500/15', text: 'text-amber-300', dot: '#f59e0b', label: 'TIME-LIMIT' }
        : { bg: 'bg-rose-500/15', text: 'text-rose-300', dot: '#ef4444', label: 'INFEAS' };

  return (
    <section className="rounded-xl border border-amber-400/30 bg-gradient-to-br from-ink-900 via-ink-900/80 to-amber-950/20 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sigma className="h-4 w-4 text-amber-400" />
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-200">
            LP solve summary
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${statusTone.bg} ${statusTone.text}`}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: statusTone.dot }} />
            {statusTone.label}
          </span>
        </div>
        <div className="font-mono text-[10px] text-slate-500">
          {summary.formulationHash} · {summary.objectiveDeltaPctVsPrior >= 0 ? '+' : ''}{summary.objectiveDeltaPctVsPrior.toFixed(2)}% vs prior
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {items.map((it) => {
          const c = toneColor(it.tone);
          return (
            <div key={it.label} className={`rounded-lg border border-ink-700 bg-ink-950/40 p-3 ring-1 ${c.ring}`}>
              <div className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} />
                {it.label}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className={`font-mono text-xl ${c.text}`}>{it.value}</span>
                {it.sub && <span className="text-[10px] uppercase tracking-wide text-slate-500">{it.sub}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// =============================================================================
// 2. Objective contour 2D
// =============================================================================

function ContourPanel({ data }: { data: ContourModel }) {
  const W = 760;
  const H = 420;
  const padL = 70;
  const padR = 70;
  const padT = 22;
  const padB = 50;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const cols = data.xBins.length;
  const rows = data.yBins.length;
  const cellW = innerW / cols;
  const cellH = innerH / rows;

  const allZ = data.cells.map((c) => c.z);
  const minZ = Math.min(...allZ);
  const maxZ = Math.max(...allZ);
  const span = maxZ - minZ || 1;

  const colorFor = (z: number) => {
    const t = (z - minZ) / span;
    // Cool-ink -> amber -> warm-rose
    if (t < 0.5) {
      const k = t / 0.5;
      const r = Math.round(0x14 + k * (0xf5 - 0x14));
      const g = Math.round(0x1f + k * (0x9e - 0x1f));
      const b = Math.round(0x3a + k * (0x0b - 0x3a));
      return `rgb(${r},${g},${b})`;
    }
    const k = (t - 0.5) / 0.5;
    const r = Math.round(0xf5 + k * (0xfb - 0xf5));
    const g = Math.round(0x9e + k * (0x71 - 0x9e));
    const b = Math.round(0x0b + k * (0x85 - 0x0b));
    return `rgb(${r},${g},${b})`;
  };

  const xFor = (x: number) => {
    const idx = data.xBins.indexOf(x);
    return padL + idx * cellW + cellW / 2;
  };
  const yFor = (y: number) => {
    const idx = data.yBins.indexOf(y);
    const flipped = rows - 1 - idx;
    return padT + flipped * cellH + cellH / 2;
  };

  // Approximate isoline drawing: emit a dashed polyline along cells whose
  // bilinear value crosses the level. We use a coarse contour by stepping
  // across X and finding the Y where the level is met (linear interp on Y).
  const interpYAtLevel = (level: number, ix: number): number | null => {
    // Collect (y, z) for this column
    const col: Array<{ y: number; z: number }> = [];
    for (let iy = 0; iy < rows; iy++) {
      const c = data.cells.find((cc) => cc.ix === ix && cc.iy === iy);
      if (c) col.push({ y: c.y, z: c.z });
    }
    if (col.length < 2) return null;
    for (let i = 0; i < col.length - 1; i++) {
      const a = col[i];
      const b = col[i + 1];
      if ((a.z - level) * (b.z - level) <= 0 && a.z !== b.z) {
        const t = (level - a.z) / (b.z - a.z);
        return a.y + t * (b.y - a.y);
      }
    }
    return null;
  };

  return (
    <Panel
      vizId="refinery-lp:objective-contour"
      title="Objective contour (2D slice)"
      subtitle="Objective $/d across two key decision vars; LP optimum + neighbouring extreme points"
      icon={<Thermometer className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-slate-500">
          opt ${(data.optimum.z / 1_000_000).toFixed(2)}M · cur ${(data.current.z / 1_000_000).toFixed(2)}M
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={420} className="rounded-lg bg-ink-950/40">
        {/* Cells */}
        {data.cells.map((c) => {
          const x = padL + c.ix * cellW;
          const flipped = rows - 1 - c.iy;
          const y = padT + flipped * cellH;
          return (
            <rect
              key={`${c.ix}-${c.iy}`}
              x={x + 0.5}
              y={y + 0.5}
              width={cellW - 1}
              height={cellH - 1}
              fill={colorFor(c.z)}
              fillOpacity={0.85}
              stroke="#0b1220"
              strokeWidth={0.4}
            />
          );
        })}

        {/* Isolines */}
        {data.isolines.map((level, li) => {
          const pts: Array<{ x: number; y: number }> = [];
          for (let ix = 0; ix < cols; ix++) {
            const yVal = interpYAtLevel(level, ix);
            if (yVal !== null) {
              const xPx = padL + ix * cellW + cellW / 2;
              // Map yVal (in y-units) to pixel, accounting for flipped axis
              const yMin = data.yBins[0];
              const yMax = data.yBins[data.yBins.length - 1];
              const t = (yVal - yMin) / (yMax - yMin);
              const yPx = padT + (1 - t) * innerH;
              pts.push({ x: xPx, y: yPx });
            }
          }
          if (pts.length < 2) return null;
          const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
          const dashOpacity = 0.35 + (li / data.isolines.length) * 0.45;
          return (
            <path
              key={`iso-${level}`}
              d={path}
              fill="none"
              stroke="#0b1220"
              strokeOpacity={dashOpacity}
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          );
        })}

        {/* X labels */}
        {data.xBins.map((x, i) => (
          i % 2 === 0 ? (
            <text
              key={x}
              x={padL + i * cellW + cellW / 2}
              y={H - padB + 14}
              textAnchor="middle"
              fontSize={10}
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {(x / 1000).toFixed(0)}k
            </text>
          ) : null
        ))}
        <text x={padL + innerW / 2} y={H - padB + 32} textAnchor="middle" fontSize={11} fill="#64748b">
          {data.xLabel}
        </text>

        {/* Y labels */}
        {data.yBins.map((y, i) => {
          const flipped = rows - 1 - i;
          return (
            <text
              key={y}
              x={padL - 6}
              y={padT + flipped * cellH + cellH / 2 + 3}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {y}°F
            </text>
          );
        })}
        <text
          x={18}
          y={padT + innerH / 2}
          textAnchor="middle"
          fontSize={11}
          fill="#64748b"
          transform={`rotate(-90 18 ${padT + innerH / 2})`}
        >
          {data.yLabel}
        </text>

        {/* Extreme points */}
        {data.extremes.map((e, i) => {
          const x = xFor(e.x);
          const y = yFor(e.y);
          if (!isFinite(x) || !isFinite(y)) return null;
          return (
            <g key={`ext-${i}`}>
              <circle cx={x} cy={y} r={5} fill="#0b1220" stroke="#94a3b8" strokeWidth={1.4} />
              <circle cx={x} cy={y} r={2} fill="#94a3b8" />
            </g>
          );
        })}

        {/* Current operating point */}
        {(() => {
          const x = xFor(data.current.x);
          const y = yFor(data.current.y);
          return (
            <g>
              <circle cx={x} cy={y} r={11} fill="none" stroke="#22d3ee" strokeWidth={2} />
              <line x1={x - 16} x2={x + 16} y1={y} y2={y} stroke="#22d3ee" strokeWidth={1.2} />
              <line x1={x} x2={x} y1={y - 16} y2={y + 16} stroke="#22d3ee" strokeWidth={1.2} />
              <text x={x + 14} y={y - 14} fontSize={10} fill="#22d3ee" fontFamily="monospace">CURRENT</text>
            </g>
          );
        })()}
        {/* Optimum */}
        {(() => {
          const x = xFor(data.optimum.x);
          const y = yFor(data.optimum.y);
          return (
            <g>
              <polygon
                points={`${x},${y - 10} ${x + 10},${y} ${x},${y + 10} ${x - 10},${y}`}
                fill="#fbbf24"
                stroke="#0b1220"
                strokeWidth={1.4}
              />
              <text x={x + 13} y={y + 3} fontSize={10} fill="#fbbf24" fontFamily="monospace">LP OPTIMUM</text>
            </g>
          );
        })()}

        {/* Color scale */}
        {(() => {
          const sx = W - padR + 14;
          const sy = padT;
          const sh = innerH;
          const sw = 12;
          const stops = 24;
          const step = sh / stops;
          return (
            <g>
              {Array.from({ length: stops }, (_, i) => {
                const t = 1 - i / (stops - 1);
                const z = minZ + t * span;
                return (
                  <rect
                    key={i}
                    x={sx}
                    y={sy + i * step}
                    width={sw}
                    height={step + 0.5}
                    fill={colorFor(z)}
                  />
                );
              })}
              <rect x={sx} y={sy} width={sw} height={sh} fill="none" stroke="#243155" />
              <text x={sx + sw + 4} y={sy + 8} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                ${(maxZ / 1_000_000).toFixed(1)}M
              </text>
              <text x={sx + sw + 4} y={sy + sh + 2} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                ${(minZ / 1_000_000).toFixed(1)}M
              </text>
              <text x={sx + sw / 2} y={sy - 6} textAnchor="middle" fontSize={9} fill="#64748b">
                $/d
              </text>
            </g>
          );
        })()}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <svg width="14" height="10"><polygon points="7,1 13,5 7,9 1,5" fill="#fbbf24" /></svg>
          LP optimum
        </span>
        <span className="inline-flex items-center gap-1">
          <svg width="14" height="10"><circle cx="7" cy="5" r="4" fill="none" stroke="#22d3ee" strokeWidth="1.5" /></svg>
          current
        </span>
        <span className="inline-flex items-center gap-1">
          <svg width="14" height="10"><circle cx="7" cy="5" r="3" fill="#0b1220" stroke="#94a3b8" strokeWidth="1.2" /></svg>
          neighbouring vertex
        </span>
        <span className="ml-auto inline-flex items-center gap-1">
          <span className="h-1 w-3 rounded-sm bg-slate-700" /> isoline ({data.isolines.length} levels)
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 3. Decision-variable solution table
// =============================================================================

function DecisionVarTable({ vars }: { vars: DecisionVar[] }) {
  const groupColor: Record<DecisionVar['group'], string> = {
    crude: '#f59e0b',
    unit: '#22d3ee',
    cut: '#fb7185',
    blend: '#34d399',
    utility: '#a78bfa',
  };
  const groupLabel: Record<DecisionVar['group'], string> = {
    crude: 'CRUDE',
    unit: 'UNIT',
    cut: 'CUT',
    blend: 'BLEND',
    utility: 'UTIL',
  };
  return (
    <Panel
      vizId="refinery-lp:decision-vars"
      title="Active decision variables"
      subtitle="Top 20 by magnitude · saturation, reduced cost, basic flag"
      icon={<Layers className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-slate-500">{vars.length} of {vars.length} shown</span>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[940px] text-left text-[11px]">
          <thead className="border-b border-ink-700 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-2 py-1.5">Var</th>
              <th className="px-2 py-1.5">Grp</th>
              <th className="px-2 py-1.5 text-right">Current</th>
              <th className="px-2 py-1.5 text-right">Lower</th>
              <th className="px-2 py-1.5 text-right">Upper</th>
              <th className="px-2 py-1.5">Saturation</th>
              <th className="px-2 py-1.5 text-right">Reduced cost</th>
              <th className="px-2 py-1.5 text-center">Basic</th>
            </tr>
          </thead>
          <tbody>
            {vars.map((v) => {
              const span = v.upper - v.lower || 1;
              const sat = (v.current - v.lower) / span;
              const atUpper = sat >= 0.999;
              const atLower = sat <= 0.001;
              const barColor = atUpper || atLower ? '#f59e0b' : '#22d3ee';
              const fmt = (n: number) =>
                Math.abs(n) >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
                  : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
              const rcText = (v.reducedCost > 0 ? '+' : '') + v.reducedCost.toFixed(2);
              const rcTone = Math.abs(v.reducedCost) < 0.1 ? 'text-slate-400'
                : v.reducedCost > 0 ? 'text-amber-300' : 'text-rose-300';
              return (
                <tr key={v.name} className="border-b border-ink-800/60 text-slate-300 hover:bg-ink-800/40">
                  <td className="px-2 py-1.5 font-mono text-slate-200">{v.name}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider"
                      style={{
                        background: `${groupColor[v.group]}22`,
                        color: groupColor[v.group],
                      }}
                    >
                      {groupLabel[v.group]}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    {fmt(v.current)}
                    <span className="ml-1 text-[9px] text-slate-500">{v.unit}</span>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-500">{fmt(v.lower)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-500">{fmt(v.upper)}</td>
                  <td className="px-2 py-1.5">
                    <div className="relative h-3 w-full max-w-[200px] rounded-sm bg-ink-800">
                      <div
                        className="absolute left-0 top-0 h-3 rounded-sm"
                        style={{
                          width: `${Math.max(2, sat * 100)}%`,
                          background: `linear-gradient(90deg, ${barColor}AA, ${barColor})`,
                        }}
                      />
                      <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-center text-[9px] font-mono text-slate-300">
                        {(sat * 100).toFixed(0)}%
                      </div>
                    </div>
                  </td>
                  <td className={`px-2 py-1.5 text-right font-mono ${rcTone}`}>
                    {Math.abs(v.reducedCost) < 0.005 ? '~0' : rcText}
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    {v.basic ? (
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/20 text-[9px] font-bold text-emerald-300">B</span>
                    ) : (
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-700/40 text-[9px] font-bold text-slate-400">N</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-emerald-500/20 text-[8px] font-bold text-emerald-300">B</span> basic
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-slate-700/40 text-[8px] font-bold text-slate-400">N</span> non-basic (at bound)
        </span>
        <span className="inline-flex items-center gap-1 ml-auto">
          <span className="h-2 w-3 rounded-sm bg-amber-400" /> at-bound saturation
          <span className="ml-3 h-2 w-3 rounded-sm bg-accent-400" /> interior
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 4. Constraint heatmap
// =============================================================================

function ConstraintHeatmapPanel({ rows }: { rows: ConstraintRow[] }) {
  // Sort: binding first, then by smallest slack%.
  const sorted = [...rows].sort((a, b) => {
    if (a.binding !== b.binding) return a.binding ? -1 : 1;
    return a.slackPct - b.slackPct;
  });
  const colorForSlack = (slack: number, binding: boolean) => {
    if (binding) return '#ef4444';
    if (slack < 1) return '#f59e0b';
    if (slack < 4) return '#fbbf24';
    if (slack < 10) return '#34d399';
    return '#22d3ee';
  };

  return (
    <Panel
      vizId="refinery-lp:constraint-heatmap"
      title="Constraint pressure heatmap"
      subtitle="Slack % per constraint group; binding rows highlighted"
      icon={<Activity className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-rose-300">
          {sorted.filter((r) => r.binding).length} binding
        </span>
      }
    >
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 gap-y-1 text-[10.5px]">
        <div className="border-b border-ink-700 pb-1 text-[9px] uppercase tracking-wider text-slate-500">Constraint</div>
        <div className="border-b border-ink-700 pb-1 pr-2 text-right text-[9px] uppercase tracking-wider text-slate-500">Current</div>
        <div className="border-b border-ink-700 pb-1 pr-2 text-right text-[9px] uppercase tracking-wider text-slate-500">Limit</div>
        <div className="border-b border-ink-700 pb-1 text-right text-[9px] uppercase tracking-wider text-slate-500">Slack</div>

        {sorted.map((r) => {
          const color = colorForSlack(r.slackPct, r.binding);
          // Visualize current vs limit as an inline bar (capped at 1.0).
          const ratio = Math.min(1.05, r.current / r.limit);
          const fmt = (n: number) =>
            Math.abs(n) >= 1000 ? n.toLocaleString(undefined, { maximumFractionDigits: 0 })
              : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
          return (
            <div key={r.group} className="contents">
              <div className={`flex items-center gap-2 py-1 ${r.binding ? 'text-rose-200' : 'text-slate-200'}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                <span className="truncate" title={r.group}>{r.group}</span>
                {r.binding && <span className="rounded-full bg-rose-500/20 px-1 text-[8px] font-bold uppercase tracking-wider text-rose-300">bind</span>}
              </div>
              <div className="py-1 pr-2 text-right font-mono text-slate-300">
                <div className="relative h-3 w-20 overflow-hidden rounded-sm bg-ink-800">
                  <div
                    className="absolute left-0 top-0 h-3"
                    style={{
                      width: `${Math.max(2, ratio * 100)}%`,
                      background: `${color}DD`,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-[9px] text-slate-200">
                    {fmt(r.current)}
                  </div>
                </div>
              </div>
              <div className="py-1 pr-2 text-right font-mono text-slate-500">
                {fmt(r.limit)}<span className="ml-1 text-[8px]">{r.unit}</span>
              </div>
              <div className="py-1 text-right font-mono" style={{ color }}>
                {r.binding ? '0.0%' : `${r.slackPct.toFixed(1)}%`}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[9px] text-slate-500">
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> binding</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> &lt;1%</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-300" /> &lt;4%</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" /> &lt;10%</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-accent-400" /> headroom</span>
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 5. Pareto frontier
// =============================================================================

function ParetoPanel({ model }: { model: ParetoModel }) {
  const W = 760;
  const H = 320;
  const padL = 60;
  const padR = 30;
  const padT = 18;
  const padB = 42;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allPts = [...model.points, model.current, model.whatIf];
  const xs = allPts.map((p) => p.throughput);
  const ys = allPts.map((p) => p.margin);
  const xMin = Math.min(...xs) - 5_000;
  const xMax = Math.max(...xs) + 5_000;
  const yMin = Math.min(...ys) - 0.5;
  const yMax = Math.max(...ys) + 0.5;

  const xFor = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * innerW;
  const yFor = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * innerH;

  const sorted = [...model.points].sort((a, b) => a.throughput - b.throughput);
  const path = sorted
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xFor(p.throughput).toFixed(1)} ${yFor(p.margin).toFixed(1)}`)
    .join(' ');

  return (
    <Panel
      vizId="refinery-lp:pareto-frontier"
      title="Pareto frontier — margin vs throughput"
      subtitle="Frontier of feasible LP solutions; current op + projected what-if"
      icon={<BarChart3 className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-amber-300">{model.whatIfNote}</span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320} className="rounded-lg bg-ink-950/40">
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = yMin + p * (yMax - yMin);
          return (
            <g key={`y-${p}`}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end" fontFamily="monospace">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}
        {/* X grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = xMin + p * (xMax - xMin);
          return (
            <g key={`x-${p}`}>
              <line x1={xFor(v)} x2={xFor(v)} y1={padT} y2={H - padB} stroke="#1a2542" />
              <text x={xFor(v)} y={H - padB + 14} fontSize={9} fill="#64748b" textAnchor="middle" fontFamily="monospace">
                {(v / 1000).toFixed(0)}k
              </text>
            </g>
          );
        })}
        <text x={padL + innerW / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#64748b">Throughput bbl/d</text>
        <text x={14} y={padT + innerH / 2} textAnchor="middle" fontSize={11} fill="#64748b" transform={`rotate(-90 14 ${padT + innerH / 2})`}>
          Margin $/bbl
        </text>

        {/* Frontier shaded area beneath the line */}
        <path
          d={`${path} L ${xFor(sorted[sorted.length - 1].throughput).toFixed(1)} ${yFor(yMin).toFixed(1)} L ${xFor(sorted[0].throughput).toFixed(1)} ${yFor(yMin).toFixed(1)} Z`}
          fill="#f59e0b"
          fillOpacity={0.08}
        />
        <path d={path} fill="none" stroke="#f59e0b" strokeWidth={1.8} />

        {/* Frontier dots */}
        {sorted.map((p, i) => (
          <circle key={i} cx={xFor(p.throughput)} cy={yFor(p.margin)} r={2.5} fill="#fbbf24" />
        ))}

        {/* Current point */}
        {(() => {
          const x = xFor(model.current.throughput);
          const y = yFor(model.current.margin);
          return (
            <g>
              <circle cx={x} cy={y} r={11} fill="none" stroke="#22d3ee" strokeWidth={2} />
              <circle cx={x} cy={y} r={4} fill="#22d3ee" />
              <text x={x + 14} y={y - 8} fontSize={10} fill="#22d3ee" fontFamily="monospace">
                CURRENT  ${model.current.margin.toFixed(2)}/bbl @ {(model.current.throughput / 1000).toFixed(0)}k
              </text>
            </g>
          );
        })()}

        {/* What-if projected point */}
        {(() => {
          const x = xFor(model.whatIf.throughput);
          const y = yFor(model.whatIf.margin);
          const cx = xFor(model.current.throughput);
          const cy = yFor(model.current.margin);
          return (
            <g>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#34d399" strokeWidth={1.4} strokeDasharray="4 3" />
              <polygon points={`${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`} fill="#34d399" stroke="#0b1220" strokeWidth={1.2} />
              <text x={x + 14} y={y - 8} fontSize={10} fill="#34d399" fontFamily="monospace">
                WHAT-IF  +${(model.whatIf.margin - model.current.margin).toFixed(2)} / +{((model.whatIf.throughput - model.current.throughput) / 1000).toFixed(1)}k bbl
              </text>
            </g>
          );
        })()}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 6. Recursive convergence
// =============================================================================

function RecursivePanel({ data }: { data: RecursiveIteration[] }) {
  const W = 360;
  const H = 320;
  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allRes = data.flatMap((d) => [d.octaneRes, d.rvpRes, d.sulfurRes]);
  const minR = Math.min(...allRes);
  const maxR = Math.max(...allRes);
  // Use log-ish scale: residuals decay geometrically.
  const yFor = (r: number) => {
    const t = (r - minR) / (maxR - minR || 1);
    return padT + (1 - t) * innerH;
  };
  const xFor = (i: number) => padL + (i / (data.length - 1)) * innerW;

  const buildPath = (key: 'octaneRes' | 'rvpRes' | 'sulfurRes') =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)} ${yFor(d[key]).toFixed(1)}`).join(' ');

  const series = [
    { key: 'octaneRes' as const, label: 'octane', color: '#fbbf24' },
    { key: 'rvpRes' as const, label: 'RVP', color: '#22d3ee' },
    { key: 'sulfurRes' as const, label: 'sulfur', color: '#34d399' },
  ];

  // Find first iter where all residuals are below 1e-3 -> "converged".
  const TOL = 1e-3;
  const convergedAt = data.find(
    (d) => d.octaneRes < TOL && d.rvpRes < TOL && d.sulfurRes < TOL,
  );

  return (
    <Panel
      vizId="refinery-lp:recursive-convergence"
      title="Recursive quality convergence"
      subtitle="LP iterations on octane / RVP / sulfur recursion"
      icon={<GitCompareArrows className="h-4 w-4" />}
      right={
        convergedAt ? (
          <span className="font-mono text-[10px] text-emerald-300">converged @ iter {convergedAt.iter}</span>
        ) : (
          <span className="font-mono text-[10px] text-amber-300">running…</span>
        )
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320} className="rounded-lg bg-ink-950/40">
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = minR + p * (maxR - minR);
          return (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 4} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end" fontFamily="monospace">
                {v.toFixed(2)}
              </text>
            </g>
          );
        })}
        {/* tolerance band */}
        <line x1={padL} x2={W - padR} y1={yFor(TOL)} y2={yFor(TOL)} stroke="#10b981" strokeOpacity={0.6} strokeDasharray="3 3" />
        <text x={W - padR - 2} y={yFor(TOL) - 4} fontSize={9} fill="#10b981" textAnchor="end" fontFamily="monospace">
          tol 1e-3
        </text>

        {/* X labels */}
        {data.map((d) => (
          <text
            key={d.iter}
            x={xFor(d.iter - 1)}
            y={H - padB + 14}
            textAnchor="middle"
            fontSize={9}
            fill="#64748b"
            fontFamily="monospace"
          >
            {d.iter}
          </text>
        ))}
        <text x={padL + innerW / 2} y={H - 4} textAnchor="middle" fontSize={10} fill="#64748b">
          recursion iter
        </text>

        {/* Series */}
        {series.map((s) => (
          <g key={s.key}>
            <path d={buildPath(s.key)} fill="none" stroke={s.color} strokeWidth={1.6} />
            {data.map((d, i) => (
              <circle key={i} cx={xFor(i)} cy={yFor(d[s.key])} r={2.4} fill={s.color} />
            ))}
          </g>
        ))}

        {/* Convergence vertical line */}
        {convergedAt && (
          <g>
            <line
              x1={xFor(convergedAt.iter - 1)}
              x2={xFor(convergedAt.iter - 1)}
              y1={padT}
              y2={H - padB}
              stroke="#10b981"
              strokeDasharray="2 4"
              strokeOpacity={0.7}
            />
          </g>
        )}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[10px]">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-3 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
// 7. Dual prices
// =============================================================================

function DualPricePanel({ duals }: { duals: DualPrice[] }) {
  const W = 1100;
  const rowH = 32;
  const padL = 200;
  const padR = 60;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const H = padT + padB + duals.length * rowH;

  const minV = Math.min(...duals.map((d) => d.value), 0);
  const maxV = Math.max(...duals.map((d) => d.value), 0);
  const span = maxV - minV || 1;
  const xFor = (v: number) => padL + ((v - minV) / span) * innerW;
  const xZero = xFor(0);

  const catColor: Record<DualPrice['category'], string> = {
    capacity: '#f59e0b',
    quality: '#fb7185',
    balance: '#22d3ee',
    permit: '#a78bfa',
  };

  return (
    <Panel
      vizId="refinery-lp:dual-prices"
      title="Dual prices — top 10 by |value|"
      subtitle="Marginal $/unit relaxation. Positive = pay-to-relax; negative = revenue from tightening."
      icon={<Sigma className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-3 text-[10px]">
          {(Object.keys(catColor) as DualPrice['category'][]).map((c) => (
            <span key={c} className="inline-flex items-center gap-1 text-slate-400">
              <span className="h-2 w-3 rounded-sm" style={{ background: catColor[c] }} />
              {c}
            </span>
          ))}
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H * 0.72} className="rounded-lg bg-ink-950/40">
        {/* Vertical grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = minV + p * span;
          return (
            <g key={p}>
              <line x1={xFor(v)} x2={xFor(v)} y1={padT} y2={H - padB} stroke="#1a2542" />
              <text x={xFor(v)} y={H - padB + 14} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}
        {/* Zero line */}
        <line x1={xZero} x2={xZero} y1={padT} y2={H - padB} stroke="#475569" strokeWidth={1.2} />

        {duals.map((d, i) => {
          const y = padT + i * rowH + 6;
          const h = rowH - 12;
          const x0 = d.value >= 0 ? xZero : xFor(d.value);
          const x1 = d.value >= 0 ? xFor(d.value) : xZero;
          const w = Math.max(1, x1 - x0);
          const color = catColor[d.category];
          return (
            <g key={d.name}>
              <text
                x={padL - 8}
                y={y + h / 2 + 3.5}
                textAnchor="end"
                fontSize={11}
                fill="#cbd5e1"
              >
                {d.name}
              </text>
              <rect x={x0} y={y} width={w} height={h} fill={color} fillOpacity={0.7} stroke={color} />
              <text
                x={d.value >= 0 ? x1 + 6 : x0 - 6}
                y={y + h / 2 + 3.5}
                textAnchor={d.value >= 0 ? 'start' : 'end'}
                fontSize={10.5}
                fill={d.value >= 0 ? '#fbbf24' : '#fca5a5'}
                fontFamily="monospace"
                fontWeight={600}
              >
                {d.value >= 0 ? '+' : ''}${d.value.toFixed(2)}
              </text>
              <text
                x={padL - 8}
                y={y + h + 10}
                textAnchor="end"
                fontSize={9}
                fill="#64748b"
                fontFamily="monospace"
              >
                {d.unit}
              </text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}
