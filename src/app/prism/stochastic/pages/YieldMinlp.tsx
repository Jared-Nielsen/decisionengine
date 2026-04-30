import { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Flame,
  GitBranch,
  Minus,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  THEME,
  buildBinaries,
  buildBnbBoundTrail,
  buildBnbTree,
  buildHcr,
  buildKpis,
  buildReformer,
  buildSurface,
  buildTornado,
  type BinaryDecision,
  type BnbBoundPoint,
  type BnbNode,
  type HcrPoint,
  type KpiSpark,
  type ReformerPoint,
  type SurfaceModel,
  type TornadoVar,
} from './YieldMinlp.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const YIELD_MINLP_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="yield-minlp-kpi-strip"]',
    title: 'MINLP KPI strip',
    narration:
      "Six tiles summarise the optimiser run at a glance: the dollar-per-day margin objective, the optimality gap the solver reached, the branch-and-bound node count, wall-clock solve time, the count of active integer decisions, and the dollar uplift over the linear relaxation. Sparklines and status pips show whether each metric is on target.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-fcc-surface"]',
    title: 'FCC severity and cat-to-oil margin surface',
    narration:
      "A heatmap of dollars-per-barrel margin across riser severity and cat-to-oil ratio, with dashed amber lines marking piecewise yield regime boundaries. The cyan crosshair is the current operating point, the violet square is the linear-relaxation answer, and the amber diamond is the MINLP optimum. The gap between cyan and amber is the available margin lift.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-hcr-pareto"]',
    title: 'HCR conversion versus hydrogen consumption',
    narration:
      "A scatter of hydrocracker operating points trading conversion against hydrogen burn. Bubble size is dollar margin and the dashed amber curve traces the Pareto frontier. The cyan crosshair is current and the amber diamond is the MINLP optimum, typically sitting on the frontier where marginal hydrogen cost equals marginal product value.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-reformer-ternary"]',
    title: 'Reformer ternary',
    narration:
      "A triangle showing the reformer's three-way trade-off between severity, octane, and hydrogen yield. Bubble size is dollar-per-barrel margin. The cyan dot is the current operating point and the amber dot is the MINLP optimum, with the table beneath listing severity, octane, hydrogen mix, and margin for each candidate.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-branch-bound"]',
    title: 'Branch-and-bound tree and bound trail',
    narration:
      "On the left, the solver's branch-and-bound tree with circles coloured by node state — incumbent, open, fathomed, or pruned. On the right, the bound trail showing the incumbent margin in amber and the best lower bound in cyan dashed, closing toward each other until the optimality gap drops below tolerance.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-integer-decisions"]',
    title: 'Active integer decisions',
    narration:
      "Every yes-or-no choice the MINLP committed to, listed with its on-or-off pill and a one-line reason. This is the executable shortlist of discrete moves — yield regime selections, recycle on-off, catalyst grade — that the rest of the optimisation is conditioned on.",
  },
  {
    selector: '[data-voice-tour="yield-minlp-tornado"]',
    title: 'Sensitivity tornado',
    narration:
      "The top eight nonlinear coefficients ranked by how much the optimal margin moves when each is perturbed within its fit uncertainty. Amber bars increase margin when the coefficient moves up, cyan bars decrease it. The longer the bar, the more attention that coefficient deserves in the next model retraining cycle.",
  },
];

// =============================================================================
// Page entry
// =============================================================================

interface YieldMinlpProps {
  highlight?: boolean;
}

export function YieldMinlp({ highlight }: YieldMinlpProps) {
  const kpis = useMemo(() => buildKpis(), []);
  const surface = useMemo(() => buildSurface(), []);
  const hcr = useMemo(() => buildHcr(), []);
  const reformer = useMemo(() => buildReformer(), []);
  const tree = useMemo(() => buildBnbTree(), []);
  const trail = useMemo(() => buildBnbBoundTrail(), []);
  const binaries = useMemo(() => buildBinaries(), []);
  const tornado = useMemo(() => buildTornado(), []);

  return (
    <PageScaffold
      title="Nonlinear Yield Optimization (MINLP)"
      subtitle="FCC / HCR / Reformer yield as nonlinear functions of severity, recycle, and feed — solved with SCIP / BARON to a 1% gap."
      highlight={highlight}
      headerActions={<VoiceTourButton steps={YIELD_MINLP_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <div data-voice-tour="yield-minlp-kpi-strip">
          <KpiStrip kpis={kpis} />
        </div>

        <div data-voice-tour="yield-minlp-fcc-surface">
          <SurfacePanel data={surface} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="yield-minlp-hcr-pareto" className="xl:col-span-2">
            <HcrPanel points={hcr} />
          </div>
          <div data-voice-tour="yield-minlp-reformer-ternary">
            <ReformerPanel points={reformer} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="yield-minlp-branch-bound" className="xl:col-span-2">
            <BnbPanel nodes={tree} trail={trail} />
          </div>
          <div data-voice-tour="yield-minlp-integer-decisions">
            <BinariesPanel decisions={binaries} />
          </div>
        </div>

        <div data-voice-tour="yield-minlp-tornado">
          <TornadoPanel vars={tornado} />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// Building blocks
// =============================================================================

function Sparkline({
  data,
  color = THEME.primary,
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
      <path d={`${path} L${width} ${height} L0 ${height} Z`} fill={color} fillOpacity="0.14" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.4" />
      <circle cx={lx} cy={ly} r="2" fill={color} />
    </svg>
  );
}

function statusTone(s: KpiSpark['status']) {
  switch (s) {
    case 'ok':
      return { color: '#10b981', text: 'text-emerald-400' };
    case 'warn':
      return { color: '#f59e0b', text: 'text-amber-400' };
    case 'danger':
      return { color: '#ef4444', text: 'text-red-400' };
    default:
      return { color: '#94a3b8', text: 'text-slate-400' };
  }
}

// =============================================================================
// 1. KPI strip
// =============================================================================

function KpiStrip({ kpis }: { kpis: KpiSpark[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => {
        const tone = statusTone(k.status);
        const arrow =
          k.delta > 0 ? <ArrowUpRight className="h-3 w-3" /> :
          k.delta < 0 ? <ArrowDownRight className="h-3 w-3" /> :
          <Minus className="h-3 w-3" />;
        const deltaText = `${k.delta > 0 ? '+' : ''}${k.delta.toFixed(1)}${k.unitIsPp ? 'pp' : '%'}`;
        return (
          <div key={k.key} className="rounded-xl border border-ink-700 bg-ink-900/60 p-3">
            <div className="flex items-start justify-between">
              <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-slate-400">{k.label}</div>
              <div className={`flex items-center gap-0.5 text-[10px] ${tone.text}`}>{arrow}{deltaText}</div>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className="font-mono text-xl text-white">
                {k.value}
                {k.unit && <span className="ml-1 text-[10px] uppercase tracking-wide text-slate-500">{k.unit}</span>}
              </div>
              <div className="w-20">
                <Sparkline data={k.spark} color={tone.color} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =============================================================================
// 2. FCC severity-vs-yield surface heatmap
// =============================================================================

function SurfacePanel({ data }: { data: SurfaceModel }) {
  const W = 1100;
  const H = 360;
  const padL = 70;
  const padR = 110;
  const padT = 22;
  const padB = 50;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const cols = data.severityBins.length;
  const rows = data.cToBins.length;
  const cellW = innerW / cols;
  const cellH = innerH / rows;

  const all = data.cells.map((c) => c.margin);
  const minM = Math.min(...all);
  const maxM = Math.max(...all);
  const span = maxM - minM || 1;

  const colorFor = (m: number) => {
    const t = (m - minM) / span;
    if (t < 0.5) {
      const k = t / 0.5;
      const r = Math.round(0x1a + k * (0xf5 - 0x1a));
      const g = Math.round(0x25 + k * (0x9e - 0x25));
      const b = Math.round(0x42 + k * (0x0b - 0x42));
      return `rgb(${r},${g},${b})`;
    }
    const k = (t - 0.5) / 0.5;
    const r = Math.round(0xf5 + k * (0xfb - 0xf5));
    const g = Math.round(0x9e + k * (0x71 - 0x9e));
    const b = Math.round(0x0b + k * (0x85 - 0x0b));
    return `rgb(${r},${g},${b})`;
  };

  const xForSeverity = (s: number) => {
    const idx = data.severityBins.indexOf(s);
    return padL + idx * cellW + cellW / 2;
  };
  const yForCto = (c: number) => {
    const idx = data.cToBins.indexOf(c);
    const flipped = rows - 1 - idx;
    return padT + flipped * cellH + cellH / 2;
  };

  return (
    <Panel
      vizId="yield-minlp:fcc-surface"
      title="FCC severity × cat-to-oil — $/bbl margin surface"
      subtitle="Piecewise SQL polynomial regimes; MINLP optimum vs. LP relaxation vs. current operating point."
      icon={<Flame className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-slate-500">
          MINLP ${data.optimal.margin.toFixed(2)} · LP ${data.lpRelax.margin.toFixed(2)} · cur ${data.current.margin.toFixed(2)}
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={360} className="rounded-lg bg-ink-950/40">
        {/* Cells */}
        {data.cells.map((c, i) => {
          const idxX = data.severityBins.indexOf(c.severity);
          const idxY = data.cToBins.indexOf(c.cTo);
          const flipped = rows - 1 - idxY;
          const x = padL + idxX * cellW;
          const y = padT + flipped * cellH;
          return (
            <g key={i}>
              <rect
                x={x + 1}
                y={y + 1}
                width={cellW - 2}
                height={cellH - 2}
                fill={colorFor(c.margin)}
                stroke="#0b1220"
                strokeWidth={0.5}
              />
              <text
                x={x + cellW / 2}
                y={y + cellH / 2 + 3}
                textAnchor="middle"
                fontSize={9.5}
                fill="#0b1220"
                fontFamily="monospace"
                fontWeight={600}
              >
                ${c.margin.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Piecewise boundaries (dashed verticals between severity columns) */}
        {data.pieceBoundaries.map((sev) => {
          // Boundary lies between sev and the next bin centre.
          const idx = data.severityBins.indexOf(sev);
          if (idx < 0) return null;
          const x = padL + (idx + 0.5) * cellW;
          return (
            <g key={`pb-${sev}`}>
              <line
                x1={x}
                x2={x}
                y1={padT}
                y2={padT + innerH}
                stroke="#fbbf24"
                strokeWidth={1.4}
                strokeDasharray="6 4"
                strokeOpacity={0.85}
              />
              <text
                x={x}
                y={padT - 6}
                textAnchor="middle"
                fontSize={9}
                fill="#fbbf24"
                fontFamily="monospace"
              >
                piece {sev.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* X-axis labels */}
        {data.severityBins.map((s, i) => (
          <text
            key={s}
            x={padL + i * cellW + cellW / 2}
            y={H - padB + 16}
            textAnchor="middle"
            fontSize={10}
            fill="#94a3b8"
            fontFamily="monospace"
          >
            {s.toFixed(2)}
          </text>
        ))}
        <text
          x={padL + innerW / 2}
          y={H - 6}
          textAnchor="middle"
          fontSize={10}
          fill="#64748b"
        >
          FCC severity (riser outlet T proxy)
        </text>

        {/* Y-axis labels */}
        {data.cToBins.map((c, i) => {
          const flipped = rows - 1 - i;
          return (
            <text
              key={c}
              x={padL - 6}
              y={padT + flipped * cellH + cellH / 2 + 3}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
              fontFamily="monospace"
            >
              C/O {c}
            </text>
          );
        })}
        <text
          x={16}
          y={padT + innerH / 2}
          textAnchor="middle"
          fontSize={10}
          fill="#64748b"
          transform={`rotate(-90 16 ${padT + innerH / 2})`}
        >
          Cat-to-oil ratio
        </text>

        {/* Current operating point */}
        {(() => {
          const x = xForSeverity(data.current.severity);
          const y = yForCto(data.current.cTo);
          return (
            <g>
              <circle cx={x} cy={y} r={11} fill="none" stroke="#22d3ee" strokeWidth={2} />
              <line x1={x - 16} x2={x + 16} y1={y} y2={y} stroke="#22d3ee" strokeWidth={1.2} />
              <line x1={x} x2={x} y1={y - 16} y2={y + 16} stroke="#22d3ee" strokeWidth={1.2} />
              <text x={x + 14} y={y - 14} fontSize={10} fill="#22d3ee" fontFamily="monospace">
                CURRENT
              </text>
            </g>
          );
        })()}

        {/* LP relaxation point */}
        {(() => {
          const x = xForSeverity(data.lpRelax.severity);
          const y = yForCto(data.lpRelax.cTo);
          return (
            <g>
              <rect
                x={x - 8}
                y={y - 8}
                width={16}
                height={16}
                fill="none"
                stroke="#a78bfa"
                strokeWidth={1.6}
                strokeDasharray="3 2"
              />
              <text x={x + 12} y={y - 10} fontSize={10} fill="#a78bfa" fontFamily="monospace">
                LP RELAX
              </text>
            </g>
          );
        })()}

        {/* Optimal point */}
        {(() => {
          const x = xForSeverity(data.optimal.severity);
          const y = yForCto(data.optimal.cTo);
          return (
            <g>
              <polygon
                points={`${x},${y - 10} ${x + 10},${y} ${x},${y + 10} ${x - 10},${y}`}
                fill="#fbbf24"
                stroke="#0b1220"
                strokeWidth={1.4}
              />
              <text x={x + 13} y={y + 3} fontSize={10} fill="#fbbf24" fontFamily="monospace">
                MINLP OPT
              </text>
            </g>
          );
        })()}

        {/* Color scale */}
        {(() => {
          const sx = W - padR + 30;
          const sy = padT;
          const sh = innerH;
          const sw = 14;
          const stops = 24;
          const step = sh / stops;
          return (
            <g>
              {Array.from({ length: stops }, (_, i) => {
                const t = 1 - i / (stops - 1);
                const m = minM + t * span;
                return (
                  <rect
                    key={i}
                    x={sx}
                    y={sy + i * step}
                    width={sw}
                    height={step + 0.5}
                    fill={colorFor(m)}
                  />
                );
              })}
              <rect x={sx} y={sy} width={sw} height={sh} fill="none" stroke="#243155" />
              <text x={sx + sw + 4} y={sy + 8} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                ${maxM.toFixed(2)}
              </text>
              <text x={sx + sw + 4} y={sy + sh + 2} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                ${minM.toFixed(2)}
              </text>
              <text x={sx + sw / 2} y={sy - 6} textAnchor="middle" fontSize={9} fill="#64748b">
                $/bbl
              </text>
            </g>
          );
        })()}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-cyan-400" /> current
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rotate-45 border-[1.5px] border-dashed border-violet-400" /> LP relaxation
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rotate-45 bg-amber-300" /> MINLP optimum
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-300" /> piecewise polynomial boundary
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 3. HCR conversion vs H2 scatter with Pareto frontier
// =============================================================================

function HcrPanel({ points }: { points: HcrPoint[] }) {
  const W = 720;
  const H = 320;
  const padL = 56;
  const padR = 30;
  const padT = 16;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const minX = 60;
  const maxX = 80;
  const minY = 800;
  const maxY = 1500;
  const xFor = (v: number) => padL + ((v - minX) / (maxX - minX)) * innerW;
  const yFor = (v: number) => padT + (1 - (v - minY) / (maxY - minY)) * innerH;

  const margins = points.map((p) => p.margin);
  const minM = Math.min(...margins);
  const maxM = Math.max(...margins);
  const radiusFor = (m: number) => 3 + 5 * ((m - minM) / Math.max(1e-6, maxM - minM));

  const pareto = points.filter((p) => p.pareto).sort((a, b) => a.conversion - b.conversion);

  const opt = points.find((p) => p.optimum);
  const cur = points.find((p) => p.current);

  return (
    <Panel
      vizId="yield-minlp:hcr-pareto"
      title="HCR conversion vs hydrogen consumption"
      subtitle="Bubble = $/bbl margin. Pareto frontier traced; MINLP optimum tagged."
      icon={<Sigma className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320} className="rounded-lg bg-ink-950/40">
        {/* Y grid */}
        {[800, 950, 1100, 1250, 1400, 1500].map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
            <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end" fontFamily="monospace">
              {v}
            </text>
          </g>
        ))}
        {/* X grid */}
        {[60, 65, 70, 75, 80].map((v) => (
          <g key={v}>
            <line x1={xFor(v)} x2={xFor(v)} y1={padT} y2={H - padB} stroke="#1a2542" />
            <text x={xFor(v)} y={H - padB + 14} fontSize={9} fill="#64748b" textAnchor="middle" fontFamily="monospace">
              {v}%
            </text>
          </g>
        ))}

        {/* Axes labels */}
        <text x={padL + innerW / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="#64748b">
          HCR conversion (%)
        </text>
        <text
          x={14}
          y={padT + innerH / 2}
          textAnchor="middle"
          fontSize={10}
          fill="#64748b"
          transform={`rotate(-90 14 ${padT + innerH / 2})`}
        >
          H₂ consumption (scfb)
        </text>

        {/* Pareto frontier path */}
        {pareto.length > 1 && (
          <path
            d={pareto.map((p, i) => `${i === 0 ? 'M' : 'L'}${xFor(p.conversion).toFixed(1)} ${yFor(p.h2).toFixed(1)}`).join(' ')}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
        )}

        {/* Bubbles */}
        {points.map((p, i) => {
          const x = xFor(p.conversion);
          const y = yFor(p.h2);
          const r = radiusFor(p.margin);
          const isPareto = p.pareto;
          const fill = isPareto ? '#f59e0b' : '#22d3ee';
          return (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={fill}
                fillOpacity={isPareto ? 0.85 : 0.32}
                stroke={fill}
                strokeWidth={isPareto ? 1.2 : 0.5}
              />
            </g>
          );
        })}

        {/* Current marker */}
        {cur && (() => {
          const x = xFor(cur.conversion);
          const y = yFor(cur.h2);
          return (
            <g>
              <circle cx={x} cy={y} r={11} fill="none" stroke="#22d3ee" strokeWidth={2} />
              <text x={x + 14} y={y - 10} fontSize={10} fill="#22d3ee" fontFamily="monospace">
                CURRENT
              </text>
              <text x={x + 14} y={y + 4} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                {cur.conversion.toFixed(1)}% · {cur.h2}sc
              </text>
            </g>
          );
        })()}

        {/* Optimum marker */}
        {opt && (() => {
          const x = xFor(opt.conversion);
          const y = yFor(opt.h2);
          return (
            <g>
              <polygon
                points={`${x},${y - 10} ${x + 10},${y} ${x},${y + 10} ${x - 10},${y}`}
                fill="#fbbf24"
                stroke="#0b1220"
                strokeWidth={1.4}
              />
              <text x={x + 13} y={y - 10} fontSize={10} fill="#fbbf24" fontFamily="monospace">
                MINLP OPT
              </text>
              <text x={x + 13} y={y + 4} fontSize={9} fill="#fbbf24" fontFamily="monospace">
                {opt.conversion.toFixed(1)}% · {opt.h2}sc
              </text>
            </g>
          );
        })()}
      </svg>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-cyan-400/40" /> sample
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Pareto-efficient
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-300" /> frontier
        </span>
        <span className="ml-auto inline-flex items-center gap-1 font-mono">
          bubble area ∝ $/bbl margin
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 4. Reformer ternary plot (severity / octane / H2)
// =============================================================================

function ReformerPanel({ points }: { points: ReformerPoint[] }) {
  const W = 360;
  const H = 360;
  // Triangle vertices: top = severity, bottom-left = octane, bottom-right = H2
  const cx = W / 2;
  const cy = H / 2 + 18;
  const R = 130;
  const vSev = { x: cx, y: cy - R };
  const vOct = { x: cx - R * Math.cos(Math.PI / 6), y: cy + R * Math.sin(Math.PI / 6) };
  const vH2  = { x: cx + R * Math.cos(Math.PI / 6), y: cy + R * Math.sin(Math.PI / 6) };

  // Convert (sev, oct, h2) barycentric to cartesian.
  const xy = (p: ReformerPoint) => ({
    x: p.severity * vSev.x + p.octane * vOct.x + p.h2 * vH2.x,
    y: p.severity * vSev.y + p.octane * vOct.y + p.h2 * vH2.y,
  });

  // Grid lines (10/30/50/70/90% iso-severity etc).
  const isoLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  [0.25, 0.50, 0.75].forEach((t) => {
    // Iso-severity (parallel to the bottom edge)
    isoLines.push({
      x1: vSev.x + (vOct.x - vSev.x) * t,
      y1: vSev.y + (vOct.y - vSev.y) * t,
      x2: vSev.x + (vH2.x - vSev.x) * t,
      y2: vSev.y + (vH2.y - vSev.y) * t,
    });
    // Iso-octane
    isoLines.push({
      x1: vOct.x + (vSev.x - vOct.x) * t,
      y1: vOct.y + (vSev.y - vOct.y) * t,
      x2: vOct.x + (vH2.x - vOct.x) * t,
      y2: vOct.y + (vH2.y - vOct.y) * t,
    });
    // Iso-H2
    isoLines.push({
      x1: vH2.x + (vSev.x - vH2.x) * t,
      y1: vH2.y + (vSev.y - vH2.y) * t,
      x2: vH2.x + (vOct.x - vH2.x) * t,
      y2: vH2.y + (vOct.y - vH2.y) * t,
    });
  });

  return (
    <Panel
      vizId="yield-minlp:reformer-ternary"
      title="Reformer ternary"
      subtitle="Severity (WAIT) ↔ octane ↔ H₂ trade-off; bubble = $/bbl margin."
      icon={<Sparkles className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={360} className="rounded-lg bg-ink-950/40">
        {/* Iso lines */}
        {isoLines.map((l, i) => (
          <line key={i} {...l} stroke="#1a2542" strokeWidth={0.8} />
        ))}
        {/* Triangle */}
        <polygon
          points={`${vSev.x},${vSev.y} ${vOct.x},${vOct.y} ${vH2.x},${vH2.y}`}
          fill="none"
          stroke="#243155"
          strokeWidth={1.4}
        />
        {/* Vertex labels */}
        <text x={vSev.x} y={vSev.y - 10} textAnchor="middle" fontSize={11} fill="#fbbf24" fontWeight={600}>
          SEVERITY
        </text>
        <text x={vSev.x} y={vSev.y - 22} textAnchor="middle" fontSize={9} fill="#64748b">
          (high WAIT)
        </text>
        <text x={vOct.x - 6} y={vOct.y + 14} textAnchor="end" fontSize={11} fill="#22d3ee" fontWeight={600}>
          OCTANE
        </text>
        <text x={vOct.x - 6} y={vOct.y + 26} textAnchor="end" fontSize={9} fill="#64748b">
          (RON)
        </text>
        <text x={vH2.x + 6} y={vH2.y + 14} textAnchor="start" fontSize={11} fill="#a78bfa" fontWeight={600}>
          H₂ YIELD
        </text>
        <text x={vH2.x + 6} y={vH2.y + 26} textAnchor="start" fontSize={9} fill="#64748b">
          (scfb)
        </text>

        {/* Points */}
        {points.map((p, i) => {
          const { x, y } = xy(p);
          const fill = p.optimal ? '#fbbf24' : p.current ? '#22d3ee' : '#94a3b8';
          const r = 5 + (p.margin - 0.4) * 4;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={r} fill={fill} fillOpacity={0.85} stroke="#0b1220" strokeWidth={1.2} />
              {p.optimal && (
                <circle cx={x} cy={y} r={r + 4} fill="none" stroke="#fbbf24" strokeOpacity={0.5} strokeWidth={1.2} />
              )}
            </g>
          );
        })}
      </svg>

      <div className="mt-2 space-y-1">
        {points.map((p) => (
          <div
            key={p.label}
            className={`flex items-center justify-between rounded-md border px-2 py-1 text-[10.5px] ${
              p.optimal ? 'border-amber-400/40 bg-amber-500/10' :
              p.current ? 'border-cyan-400/40 bg-cyan-500/10' :
              'border-ink-700/70 bg-ink-950/40'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: p.optimal ? '#fbbf24' : p.current ? '#22d3ee' : '#94a3b8' }}
              />
              <span className="text-slate-200">{p.label}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-slate-400">
              <span>S {(p.severity * 100).toFixed(0)} · O {(p.octane * 100).toFixed(0)} · H {(p.h2 * 100).toFixed(0)}</span>
              <span className="text-amber-300">${p.margin.toFixed(2)}</span>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
// 5. Branch-and-bound tree + bound trail
// =============================================================================

function BnbPanel({ nodes, trail }: { nodes: BnbNode[]; trail: BnbBoundPoint[] }) {
  const W = 720;
  const H = 360;
  // Tree on left (480 wide), bound trail on right (240 wide).
  const treeW = 460;
  const trailX0 = 480;
  const padL = 24;
  const padT = 36;
  const padB = 26;

  const maxDepth = Math.max(...nodes.map((n) => n.depth));
  const slotsByDepth: Record<number, number> = {};
  nodes.forEach((n) => {
    slotsByDepth[n.depth] = Math.max(slotsByDepth[n.depth] ?? 0, n.slot + 1);
  });
  const xForNode = (n: BnbNode) => {
    const s = slotsByDepth[n.depth] ?? 1;
    const cellW = (treeW - padL - 8) / s;
    return padL + n.slot * cellW + cellW / 2;
  };
  const yForNode = (n: BnbNode) => padT + (n.depth / Math.max(1, maxDepth)) * (H - padT - padB);

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const colorForState = (s: BnbNode['state']) => {
    switch (s) {
      case 'incumbent': return '#fbbf24';
      case 'open':      return '#22d3ee';
      case 'fathomed':  return '#475569';
      case 'pruned':    return '#ef4444';
    }
  };

  // Bound trail right panel.
  const trailW = W - trailX0 - 16;
  const trailH = H - padT - padB - 12;
  const tx0 = trailX0;
  const ty0 = padT;
  const allBounds = trail.flatMap((p) => [p.lower, p.upper]);
  const minB = Math.min(...allBounds);
  const maxB = Math.max(...allBounds);
  const spanB = maxB - minB || 1;
  const xT = (i: number) => tx0 + (i / (trail.length - 1)) * trailW;
  const yT = (v: number) => ty0 + (1 - (v - minB) / spanB) * trailH;
  const lowerPath = trail.map((p, i) => `${i === 0 ? 'M' : 'L'}${xT(i).toFixed(1)} ${yT(p.lower).toFixed(1)}`).join(' ');
  const upperPath = trail.map((p, i) => `${i === 0 ? 'M' : 'L'}${xT(i).toFixed(1)} ${yT(p.upper).toFixed(1)}`).join(' ');
  // Gap fill
  const gapPath = [
    ...trail.map((p, i) => `${i === 0 ? 'M' : 'L'}${xT(i).toFixed(1)} ${yT(p.upper).toFixed(1)}`),
    ...trail.slice().reverse().map((p, i, arr) => {
      const realIdx = trail.length - 1 - i;
      void arr;
      return `L${xT(realIdx).toFixed(1)} ${yT(p.lower).toFixed(1)}`;
    }),
    'Z',
  ].join(' ');

  const lastTrail = trail[trail.length - 1];

  return (
    <Panel
      vizId="yield-minlp:branch-bound"
      title="Branch-and-bound"
      subtitle="Open / fathomed / pruned / incumbent nodes; lower-vs-upper bound trail closing to gap."
      icon={<GitBranch className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-amber-300">
          gap {lastTrail.gap.toFixed(2)}% · incumbent ${lastTrail.upper.toFixed(2)}
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={360} className="rounded-lg bg-ink-950/40">
        {/* Edges */}
        {nodes.map((n) => {
          if (!n.parent) return null;
          const parent = nodeById.get(n.parent);
          if (!parent) return null;
          const x1 = xForNode(parent);
          const y1 = yForNode(parent);
          const x2 = xForNode(n);
          const y2 = yForNode(n);
          return (
            <line
              key={`e-${n.id}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#1a2542"
              strokeWidth={1.2}
            />
          );
        })}
        {/* Nodes */}
        {nodes.map((n) => {
          const x = xForNode(n);
          const y = yForNode(n);
          const c = colorForState(n.state);
          return (
            <g key={n.id}>
              <circle
                cx={x}
                cy={y}
                r={n.state === 'incumbent' ? 10 : 7}
                fill={c}
                fillOpacity={n.state === 'pruned' || n.state === 'fathomed' ? 0.4 : 0.85}
                stroke={c}
                strokeWidth={n.state === 'incumbent' ? 2 : 1.2}
              />
              {n.state === 'incumbent' && (
                <circle cx={x} cy={y} r={14} fill="none" stroke={c} strokeOpacity={0.5} strokeWidth={1.2} />
              )}
              <text
                x={x}
                y={y - 12}
                textAnchor="middle"
                fontSize={8}
                fill="#94a3b8"
                fontFamily="monospace"
              >
                {n.branch}
              </text>
              <text
                x={x}
                y={y + 18}
                textAnchor="middle"
                fontSize={8}
                fill={c}
                fontFamily="monospace"
              >
                [{n.lower.toFixed(2)}, {n.upper.toFixed(2)}]
              </text>
            </g>
          );
        })}

        {/* Tree legend */}
        <g transform={`translate(${padL}, ${H - 14})`}>
          {([
            ['incumbent', '#fbbf24'],
            ['open',      '#22d3ee'],
            ['fathomed',  '#475569'],
            ['pruned',    '#ef4444'],
          ] as const).map(([label, color], i) => (
            <g key={label} transform={`translate(${i * 92}, 0)`}>
              <circle cx={0} cy={0} r={4} fill={color} />
              <text x={8} y={3} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                {label}
              </text>
            </g>
          ))}
        </g>

        {/* Vertical separator */}
        <line x1={trailX0 - 6} x2={trailX0 - 6} y1={padT - 16} y2={H - padB} stroke="#1a2542" strokeDasharray="2 2" />

        {/* Bound trail header */}
        <text x={trailX0} y={padT - 18} fontSize={10} fill="#cbd5e1" fontWeight={600}>
          Bound trail
        </text>
        <text x={trailX0} y={padT - 6} fontSize={9} fill="#64748b" fontFamily="monospace">
          incumbent vs best bound · gap closing
        </text>

        {/* Bound trail axes */}
        {[0, 0.5, 1].map((t) => {
          const v = minB + (1 - t) * spanB;
          return (
            <g key={t}>
              <line
                x1={tx0}
                x2={tx0 + trailW}
                y1={ty0 + t * trailH}
                y2={ty0 + t * trailH}
                stroke="#1a2542"
                strokeWidth={0.7}
              />
              <text
                x={tx0 + trailW + 4}
                y={ty0 + t * trailH + 3}
                fontSize={9}
                fill="#64748b"
                fontFamily="monospace"
              >
                ${v.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Gap fill */}
        <path d={gapPath} fill="#f59e0b" fillOpacity={0.10} stroke="none" />
        {/* Upper (incumbent) */}
        <path d={upperPath} fill="none" stroke="#fbbf24" strokeWidth={1.6} />
        {/* Lower (best bound) */}
        <path d={lowerPath} fill="none" stroke="#22d3ee" strokeWidth={1.6} strokeDasharray="3 3" />

        {/* End markers */}
        {(() => {
          const last = trail[trail.length - 1];
          const xL = xT(trail.length - 1);
          return (
            <g>
              <circle cx={xL} cy={yT(last.upper)} r={3} fill="#fbbf24" />
              <circle cx={xL} cy={yT(last.lower)} r={3} fill="#22d3ee" />
            </g>
          );
        })()}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 6. Active integer decisions
// =============================================================================

function BinariesPanel({ decisions }: { decisions: BinaryDecision[] }) {
  return (
    <Panel
      vizId="yield-minlp:integer-decisions"
      title="Active integer decisions"
      subtitle="Binary / categorical variables fixed by the MINLP optimum."
      icon={<Sigma className="h-4 w-4" />}
    >
      <ul className="space-y-1.5">
        {decisions.map((d) => {
          const onColor = d.on ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-slate-500/30 bg-slate-700/10';
          const valueColor = d.on ? 'text-emerald-300' : 'text-slate-400';
          return (
            <li
              key={d.key}
              className={`rounded-md border px-2 py-1.5 ${onColor}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[11.5px] font-medium text-slate-200">{d.label}</div>
                  <div className="text-[9px] uppercase tracking-wider text-slate-500">{d.unit}</div>
                </div>
                <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${valueColor}`}>
                  {d.value}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-400">{d.reason}</div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

// =============================================================================
// 7. Sensitivity tornado
// =============================================================================

function TornadoPanel({ vars }: { vars: TornadoVar[] }) {
  const W = 1100;
  const rowH = 30;
  const H = 32 + vars.length * rowH;
  const padL = 220;
  const padR = 70;
  const padT = 18;
  const innerW = W - padL - padR;

  const maxAbs = Math.max(...vars.map((v) => Math.abs(v.influence)));
  const xZero = padL + innerW / 2;
  const halfW = innerW / 2;
  const xFor = (v: number) => xZero + (v / maxAbs) * halfW;

  return (
    <Panel
      vizId="yield-minlp:tornado"
      title="Sensitivity tornado"
      subtitle="Top 8 nonlinear coefficients — signed influence on objective ($/bbl)."
      icon={<BarChart3 className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="rounded-lg bg-ink-950/40">
        {/* Vertical zero axis */}
        <line x1={xZero} x2={xZero} y1={padT - 6} y2={H - 8} stroke="#475569" />

        {/* Scale ticks */}
        {[-1, -0.5, 0.5, 1].map((t) => {
          const v = t * maxAbs;
          const x = xFor(v);
          return (
            <g key={t}>
              <line x1={x} x2={x} y1={padT - 6} y2={H - 8} stroke="#1a2542" strokeDasharray="2 3" />
              <text x={x} y={H - 1} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace">
                {v >= 0 ? '+' : ''}${v.toFixed(2)}
              </text>
            </g>
          );
        })}

        {vars.map((v, i) => {
          const y = padT + i * rowH;
          const c = v.influence;
          const x0 = c >= 0 ? xZero : xFor(c);
          const x1 = c >= 0 ? xFor(c) : xZero;
          const w = Math.max(1, x1 - x0);
          const color = c >= 0 ? '#f59e0b' : '#22d3ee';
          return (
            <g key={v.key}>
              <text
                x={padL - 8}
                y={y + rowH / 2 + 3}
                textAnchor="end"
                fontSize={11}
                fill="#cbd5e1"
              >
                {v.label}
              </text>
              <rect
                x={x0}
                y={y + 4}
                width={w}
                height={rowH - 12}
                fill={color}
                fillOpacity={0.7}
                stroke={color}
              />
              <text
                x={c >= 0 ? x1 + 6 : x0 - 6}
                y={y + rowH / 2 + 3}
                textAnchor={c >= 0 ? 'start' : 'end'}
                fontSize={10}
                fill={color}
                fontFamily="monospace"
              >
                {c >= 0 ? '+' : ''}${c.toFixed(2)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-3 rounded-sm bg-amber-400" /> increases margin
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-3 rounded-sm bg-cyan-400" /> decreases margin
        </span>
        <span className="ml-auto inline-flex items-center gap-1 font-mono">
          ranked by |∂margin/∂coef|
        </span>
      </div>
    </Panel>
  );
}
