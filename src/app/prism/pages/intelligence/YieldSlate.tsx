import { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Crosshair,
  Flame,
  GitCompareArrows,
  Layers,
  LineChart,
  Minus,
  Radar,
  TrendingUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  CRUDE_COLORS,
  PRODUCT_COLORS,
  PRODUCT_LABELS,
  RADAR_AXES,
  SLATE_PRODUCT_ORDER,
  buildHeatmap,
  buildKpis,
  buildPareto,
  buildRadarCrudes,
  buildScenarios,
  buildSlateBars,
  buildSpreads,
  type HeatmapModel,
  type KpiSpark,
  type ParetoBar,
  type Product,
  type RadarCrude,
  type ScenarioCol,
  type SlateBar,
  type SpreadSeries,
} from './YieldSlate.data';

// =============================================================================
// Page entry
// =============================================================================
export function YieldSlate() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(19)), [seedFor]);
  const slate = useMemo(() => buildSlateBars(), []);
  const radar = useMemo(() => buildRadarCrudes(), []);
  const pareto = useMemo(() => buildPareto(), []);
  const heatmap = useMemo(() => buildHeatmap(seedFor(41)), [seedFor]);
  const spreads = useMemo(() => buildSpreads(seedFor(73)), [seedFor]);
  const scenarios = useMemo(() => buildScenarios(), []);

  return (
    <PageScaffold
      title="Yield & Product Slate Maximizer"
      subtitle="Live attribution of cut-by-cut yield versus the economically optimal slate, with marginal-value-of-cut economics."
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
          <KpiStrip kpis={kpis} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <SlatePanel slate={slate} />
            </div>
            <YieldRadarPanel crudes={radar} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ParetoPanel bars={pareto} />
            <div className="xl:col-span-2">
              <HeatmapPanel data={heatmap} />
            </div>
          </div>

          <SpreadPanel spreads={spreads} />

          <ScenarioPanel scenarios={scenarios} />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// =============================================================================
// Building blocks
// =============================================================================

function Panel({
  title,
  subtitle,
  icon,
  right,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-ink-700 bg-ink-900/60 p-4 ${className}`}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          {icon && <div className="mt-0.5 text-amber-400">{icon}</div>}
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">{title}</div>
            {subtitle && <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>}
          </div>
        </div>
        {right && <div className="text-[11px] text-slate-400">{right}</div>}
      </header>
      {children}
    </section>
  );
}

function Sparkline({
  data,
  color = '#f59e0b',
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
// 2. Optimal vs Actual stacked bars + delta arrows
// =============================================================================

function SlatePanel({ slate }: { slate: SlateBar[] }) {
  const W = 760;
  const H = 360;
  const padL = 60;
  const padR = 220;
  const padT = 18;
  const padB = 40;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const barW = 110;
  const colGap = innerW - 2 * barW;

  const yFor = (frac: number) => padT + innerH * (1 - frac);

  const optimal = slate.find((s) => s.label === 'Optimal')!;
  const actual = slate.find((s) => s.label === 'Actual')!;

  // Build segment positions per bar
  type Seg = { product: Product; y0: number; y1: number; height: number; pct: number };
  const buildSegs = (parts: Record<Product, number>): Seg[] => {
    const out: Seg[] = [];
    let cum = 0;
    SLATE_PRODUCT_ORDER.forEach((p) => {
      const v = parts[p] ?? 0;
      if (v <= 0) return;
      const y0 = yFor(cum + v);
      const y1 = yFor(cum);
      out.push({ product: p, y0, y1, height: y1 - y0, pct: v });
      cum += v;
    });
    return out;
  };
  const optSegs = buildSegs(optimal.parts);
  const actSegs = buildSegs(actual.parts);

  // Map by product so we can draw delta arrows between centres.
  const optCenter = new Map(optSegs.map((s) => [s.product, (s.y0 + s.y1) / 2]));
  const actCenter = new Map(actSegs.map((s) => [s.product, (s.y0 + s.y1) / 2]));

  const xOpt = padL;
  const xAct = padL + barW + colGap;

  return (
    <Panel
      title="Optimal vs Actual slate"
      subtitle="Stacked product mix (% of total run) with cut-by-cut delta arrows"
      icon={<Layers className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={360} className="rounded-lg bg-ink-950/40">
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <g key={p}>
            <line x1={padL} x2={W - padR + 12} y1={yFor(p)} y2={yFor(p)} stroke="#1a2542" />
            <text x={padL - 6} y={yFor(p) + 3} fontSize={9} fill="#64748b" textAnchor="end">
              {(p * 100).toFixed(0)}%
            </text>
          </g>
        ))}

        {/* Optimal column */}
        {optSegs.map((s) => (
          <g key={`opt-${s.product}`}>
            <rect
              x={xOpt}
              y={s.y0}
              width={barW}
              height={s.height}
              fill={PRODUCT_COLORS[s.product]}
              fillOpacity={0.72}
              stroke={PRODUCT_COLORS[s.product]}
            />
            {s.height > 14 && (
              <text
                x={xOpt + barW / 2}
                y={(s.y0 + s.y1) / 2 + 3}
                textAnchor="middle"
                fontSize={9.5}
                fill="#0b1220"
                fontWeight={600}
                fontFamily="monospace"
              >
                {(s.pct * 100).toFixed(1)}%
              </text>
            )}
          </g>
        ))}
        <text x={xOpt + barW / 2} y={H - padB + 18} textAnchor="middle" fontSize={11} fill="#34d399" fontWeight={600}>
          Optimal
        </text>

        {/* Actual column */}
        {actSegs.map((s) => (
          <g key={`act-${s.product}`}>
            <rect
              x={xAct}
              y={s.y0}
              width={barW}
              height={s.height}
              fill={PRODUCT_COLORS[s.product]}
              fillOpacity={0.45}
              stroke={PRODUCT_COLORS[s.product]}
              strokeDasharray="3 2"
            />
            {s.height > 14 && (
              <text
                x={xAct + barW / 2}
                y={(s.y0 + s.y1) / 2 + 3}
                textAnchor="middle"
                fontSize={9.5}
                fill="#e2e8f0"
                fontFamily="monospace"
              >
                {(s.pct * 100).toFixed(1)}%
              </text>
            )}
          </g>
        ))}
        <text x={xAct + barW / 2} y={H - padB + 18} textAnchor="middle" fontSize={11} fill="#fbbf24" fontWeight={600}>
          Actual
        </text>

        {/* Delta arrows between bars (Actual minus Optimal) */}
        {SLATE_PRODUCT_ORDER.map((p) => {
          const oc = optCenter.get(p);
          const ac = actCenter.get(p);
          if (oc === undefined || ac === undefined) return null;
          const delta = (actual.parts[p] ?? 0) - (optimal.parts[p] ?? 0);
          if (Math.abs(delta) < 0.002) return null;
          const x1 = xOpt + barW + 4;
          const x2 = xAct - 4;
          const yMid = (oc + ac) / 2;
          const colorUp = '#f59e0b';
          const colorDn = '#22d3ee';
          const stroke = delta > 0 ? colorUp : colorDn;
          // arrow head
          const tipX = delta > 0 ? x2 : x1;
          const tipY = delta > 0 ? ac : oc;
          const tailX = delta > 0 ? x1 : x2;
          const tailY = delta > 0 ? oc : ac;
          return (
            <g key={`d-${p}`}>
              <line x1={tailX} x2={tipX} y1={tailY} y2={tipY} stroke={stroke} strokeWidth={1.4} strokeOpacity={0.85} />
              <polygon
                points={
                  delta > 0
                    ? `${tipX},${tipY} ${tipX - 6},${tipY - 4} ${tipX - 6},${tipY + 4}`
                    : `${tipX},${tipY} ${tipX + 6},${tipY - 4} ${tipX + 6},${tipY + 4}`
                }
                fill={stroke}
              />
              <text
                x={(x1 + x2) / 2}
                y={yMid - 4}
                textAnchor="middle"
                fontSize={9}
                fill={stroke}
                fontFamily="monospace"
              >
                {delta > 0 ? '+' : ''}
                {(delta * 100).toFixed(1)} pp
              </text>
            </g>
          );
        })}

        {/* Right-side legend */}
        <g transform={`translate(${W - padR + 24}, ${padT})`}>
          <text x={0} y={0} fontSize={10} fill="#94a3b8" fontWeight={600}>
            Products
          </text>
          {SLATE_PRODUCT_ORDER.map((p, i) => (
            <g key={p} transform={`translate(0, ${14 + i * 18})`}>
              <rect x={0} y={-9} width={14} height={10} fill={PRODUCT_COLORS[p]} fillOpacity={0.85} rx={1} />
              <text x={20} y={0} fontSize={10} fill="#cbd5e1">
                {PRODUCT_LABELS[p]}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-3 rounded-sm bg-emerald-400/70" /> Optimal
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-3 rounded-sm border border-amber-400/80 bg-amber-400/40" /> Actual
        </span>
        <span className="ml-auto inline-flex items-center gap-1">
          <span className="h-1 w-3 rounded-sm bg-amber-400" /> over-yield
          <span className="ml-3 h-1 w-3 rounded-sm bg-accent-400" /> under-yield
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 3. Yield-by-crude radar
// =============================================================================

function YieldRadarPanel({ crudes }: { crudes: RadarCrude[] }) {
  const W = 360;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2 + 6;
  const R = 130;
  const axes = RADAR_AXES;
  const N = axes.length;
  const maxYield = 36; // % cap so polygons fit

  const angle = (i: number) => -Math.PI / 2 + (i / N) * Math.PI * 2;
  const point = (i: number, v: number) => {
    const r = (v / maxYield) * R;
    return { x: cx + r * Math.cos(angle(i)), y: cy + r * Math.sin(angle(i)) };
  };

  return (
    <Panel
      title="Yield by candidate crude"
      subtitle="Cut-yield % across LPG, naphtha, distillate, VGO, residue"
      icon={<Radar className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={360} className="rounded-lg bg-ink-950/40">
        {/* Concentric grid rings */}
        {[0.25, 0.5, 0.75, 1].map((s) => {
          const path = axes
            .map((_, i) => {
              const x = cx + R * s * Math.cos(angle(i));
              const y = cy + R * s * Math.sin(angle(i));
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
            })
            .join(' ') + ' Z';
          return <path key={s} d={path} fill="none" stroke="#1a2542" strokeWidth={1} />;
        })}
        {/* Axes lines + labels */}
        {axes.map((axis, i) => {
          const ox = cx + R * Math.cos(angle(i));
          const oy = cy + R * Math.sin(angle(i));
          const lx = cx + (R + 16) * Math.cos(angle(i));
          const ly = cy + (R + 16) * Math.sin(angle(i));
          return (
            <g key={axis}>
              <line x1={cx} y1={cy} x2={ox} y2={oy} stroke="#1a2542" />
              <text
                x={lx}
                y={ly + 3}
                textAnchor="middle"
                fontSize={10}
                fill="#94a3b8"
                fontFamily="monospace"
              >
                {axis.toUpperCase()}
              </text>
            </g>
          );
        })}
        {/* Crude polygons */}
        {crudes.map((c) => {
          const pts = axes.map((a, i) => point(i, c.yields[a]));
          const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
          const color = CRUDE_COLORS[c.crude];
          return (
            <g key={c.crude}>
              <path d={path} fill={color} fillOpacity={0.10} stroke={color} strokeWidth={1.6} />
              {pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={2.5} fill={color} />
              ))}
            </g>
          );
        })}

        {/* Ring labels */}
        {[0.25, 0.5, 0.75, 1].map((s) => (
          <text
            key={`r-${s}`}
            x={cx + 4}
            y={cy - R * s + 3}
            fontSize={8}
            fill="#475569"
            fontFamily="monospace"
          >
            {(maxYield * s).toFixed(0)}%
          </text>
        ))}
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {crudes.map((c) => (
          <div key={c.crude} className="flex items-center justify-between rounded-md border border-ink-700/70 bg-ink-950/40 px-2 py-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-3 rounded-sm" style={{ background: CRUDE_COLORS[c.crude] }} />
              <span className="text-[11px] text-slate-200">{c.crude}</span>
            </div>
            <div className="text-right font-mono text-[10px] text-slate-400">
              <div>API {c.apiGravity.toFixed(1)} · S {c.sulfurPct.toFixed(2)}%</div>
              <div className="text-slate-300">${c.netbackPerBbl.toFixed(2)}/bbl</div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
// 4. Margin Pareto
// =============================================================================

function ParetoPanel({ bars }: { bars: ParetoBar[] }) {
  const W = 460;
  const H = 280;
  const padL = 80;
  const padR = 80;
  const padT = 14;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const rowH = innerH / bars.length;

  const minV = Math.min(0, ...bars.map((b) => b.contribution));
  const maxV = Math.max(...bars.map((b) => b.contribution));
  const span = maxV - minV || 1;
  const xZero = padL + ((0 - minV) / span) * innerW;

  // Cumulative line for pareto curve (positive contributions only).
  const positiveTotal = bars.filter((b) => b.contribution > 0).reduce((s, b) => s + b.contribution, 0) || 1;
  let cum = 0;
  const cumulative = bars.map((b) => {
    if (b.contribution > 0) cum += b.contribution;
    return cum / positiveTotal;
  });

  return (
    <Panel
      title="Margin contribution Pareto"
      subtitle="$/bbl realized margin attribution by product (sorted)"
      icon={<BarChart3 className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={280} className="rounded-lg bg-ink-950/40">
        {/* Vertical grid */}
        {[0.25, 0.5, 0.75, 1].map((p) => {
          const v = minV + p * span;
          const x = padL + p * innerW;
          return (
            <g key={p}>
              <line x1={x} x2={x} y1={padT} y2={H - padB} stroke="#1a2542" />
              <text x={x} y={H - padB + 14} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}
        {/* Zero line */}
        <line x1={xZero} x2={xZero} y1={padT} y2={H - padB} stroke="#475569" strokeDasharray="3 3" />

        {bars.map((b, i) => {
          const y = padT + i * rowH + 4;
          const h = rowH - 8;
          const c = b.contribution;
          const x0 = c >= 0 ? xZero : padL + ((c - minV) / span) * innerW;
          const x1 = c >= 0 ? padL + ((c - minV) / span) * innerW : xZero;
          const w = Math.max(1, x1 - x0);
          const color = c >= 0 ? PRODUCT_COLORS[b.product] : '#ef4444';
          return (
            <g key={b.product}>
              <text
                x={padL - 6}
                y={y + h / 2 + 3}
                textAnchor="end"
                fontSize={10.5}
                fill="#cbd5e1"
              >
                {PRODUCT_LABELS[b.product]}
              </text>
              <rect x={x0} y={y} width={w} height={h} fill={color} fillOpacity={0.7} stroke={color} />
              <text
                x={c >= 0 ? x1 + 6 : x0 - 6}
                y={y + h / 2 + 3}
                textAnchor={c >= 0 ? 'start' : 'end'}
                fontSize={10}
                fill={c >= 0 ? '#fbbf24' : '#fca5a5'}
                fontFamily="monospace"
              >
                {c >= 0 ? '+' : ''}${c.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Cumulative pareto line on right axis */}
        {(() => {
          const points = cumulative.map((c, i) => {
            const y = padT + i * rowH + rowH / 2;
            const x2 = padL + innerW; // anchor cumulative line to right edge using value
            return { x: x2, y, c };
          });
          // simple cumulative dots aligned to right edge
          const path = points
            .map((p, i) => {
              const x = padL + innerW * p.c;
              return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <g>
              <path d={path} fill="none" stroke="#22d3ee" strokeWidth={1.4} strokeDasharray="4 3" />
              {points.map((p, i) => {
                const x = padL + innerW * p.c;
                return (
                  <g key={i}>
                    <circle cx={x} cy={p.y} r={2.5} fill="#22d3ee" />
                    <text
                      x={W - padR + 6}
                      y={p.y + 3}
                      fontSize={9}
                      fill="#22d3ee"
                      fontFamily="monospace"
                    >
                      {(p.c * 100).toFixed(0)}%
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })()}
      </svg>

      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-3 rounded-sm bg-amber-400" /> $/bbl contribution
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-1 w-3 rounded-sm bg-accent-400" /> cumulative %
        </span>
      </div>
    </Panel>
  );
}

// =============================================================================
// 5. Yield-surface heatmap
// =============================================================================

function HeatmapPanel({ data }: { data: HeatmapModel }) {
  const W = 760;
  const H = 320;
  const padL = 70;
  const padR = 80;
  const padT = 24;
  const padB = 50;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const cols = data.apiBins.length;
  const rows = data.cutBins.length;
  const cellW = innerW / cols;
  const cellH = innerH / rows;

  const allM = data.cells.map((c) => c.margin);
  const minM = Math.min(...allM);
  const maxM = Math.max(...allM);
  const span = maxM - minM || 1;

  const colorFor = (m: number) => {
    // Interpolate cool -> amber -> hot.
    const t = (m - minM) / span;
    if (t < 0.5) {
      const k = t / 0.5;
      // ink/blue (#1a2542) -> amber-400 (#f59e0b)
      const r = Math.round(0x1a + k * (0xf5 - 0x1a));
      const g = Math.round(0x25 + k * (0x9e - 0x25));
      const b = Math.round(0x42 + k * (0x0b - 0x42));
      return `rgb(${r},${g},${b})`;
    }
    const k = (t - 0.5) / 0.5;
    // amber -> rose
    const r = Math.round(0xf5 + k * (0xfb - 0xf5));
    const g = Math.round(0x9e + k * (0x71 - 0x9e));
    const b = Math.round(0x0b + k * (0x85 - 0x0b));
    return `rgb(${r},${g},${b})`;
  };

  const xForApi = (api: number) => {
    const idx = data.apiBins.indexOf(api);
    return padL + idx * cellW + cellW / 2;
  };
  const yForCut = (cut: number) => {
    const idx = data.cutBins.indexOf(cut);
    // top row = highest cut so flip
    const flipped = rows - 1 - idx;
    return padT + flipped * cellH + cellH / 2;
  };

  return (
    <Panel
      title="Yield-surface margin heatmap"
      subtitle="Crude API (X) × CDU heavy-naphtha cut point (Y) → $/bbl margin"
      icon={<Flame className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-slate-500">
          opt ${data.optimal.margin.toFixed(2)} · cur ${data.current.margin.toFixed(2)}
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320} className="rounded-lg bg-ink-950/40">
        {/* Cells */}
        {data.cells.map((c, i) => {
          const idxX = data.apiBins.indexOf(c.api);
          const idxY = data.cutBins.indexOf(c.cutF);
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
                ${c.margin.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* X-axis labels */}
        {data.apiBins.map((api, i) => (
          <text
            key={api}
            x={padL + i * cellW + cellW / 2}
            y={H - padB + 16}
            textAnchor="middle"
            fontSize={10}
            fill="#94a3b8"
            fontFamily="monospace"
          >
            {api}°
          </text>
        ))}
        <text
          x={padL + innerW / 2}
          y={H - 6}
          textAnchor="middle"
          fontSize={10}
          fill="#64748b"
        >
          Crude API gravity
        </text>

        {/* Y-axis labels (cut points), top = highest */}
        {data.cutBins.map((cut, i) => {
          const flipped = rows - 1 - i;
          return (
            <text
              key={cut}
              x={padL - 6}
              y={padT + flipped * cellH + cellH / 2 + 3}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {cut}°F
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
          CDU cut point
        </text>

        {/* Current operating point */}
        {(() => {
          const x = xForApi(data.current.api);
          const y = yForCut(data.current.cutF);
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
        {/* Optimal point */}
        {(() => {
          const x = xForApi(data.optimal.api);
          const y = yForCut(data.optimal.cutF);
          return (
            <g>
              <polygon
                points={`${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`}
                fill="#fbbf24"
                stroke="#0b1220"
                strokeWidth={1.4}
              />
              <text x={x + 12} y={y + 3} fontSize={10} fill="#fbbf24" fontFamily="monospace">
                OPTIMAL
              </text>
            </g>
          );
        })()}

        {/* Color scale (right side) */}
        {(() => {
          const sx = W - padR + 16;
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
                ${maxM.toFixed(1)}
              </text>
              <text x={sx + sw + 4} y={sy + sh + 2} fontSize={9} fill="#94a3b8" fontFamily="monospace">
                ${minM.toFixed(1)}
              </text>
              <text x={sx + sw / 2} y={sy - 6} textAnchor="middle" fontSize={9} fill="#64748b">
                $/bbl
              </text>
            </g>
          );
        })()}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 6. Spread to market — multi-line chart
// =============================================================================

function SpreadPanel({ spreads }: { spreads: SpreadSeries[] }) {
  const W = 1100;
  const H = 260;
  const padL = 50;
  const padR = 130;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const nDays = spreads[0]?.series.length ?? 60;
  const allVals = spreads.flatMap((s) => s.series);
  const minV = Math.min(...allVals);
  const maxV = Math.max(...allVals);
  const span = maxV - minV || 1;
  const yFor = (v: number) => padT + innerH * (1 - (v - minV) / span);
  const xFor = (i: number) => padL + (i / (nDays - 1)) * innerW;

  return (
    <Panel
      title="Spread to market"
      subtitle="60-day crack spreads & product premia ($/bbl)"
      icon={<LineChart className="h-4 w-4" />}
      right={
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300">
          <TrendingUp className="h-3 w-3" />
          gasoline–WTI re-widened $1.20 last week
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={260} className="rounded-lg bg-ink-950/40">
        {/* Y grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = minV + p * span;
          return (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end" fontFamily="monospace">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* X tick labels */}
        {[0, 15, 30, 45, 59].map((d) => (
          <text key={d} x={xFor(d)} y={H - padB + 16} textAnchor="middle" fontSize={9} fill="#64748b" fontFamily="monospace">
            D-{59 - d}
          </text>
        ))}

        {/* Lines */}
        {spreads.map((s) => {
          const path = s.series
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`)
            .join(' ');
          const lastX = xFor(s.series.length - 1);
          const lastY = yFor(s.current);
          return (
            <g key={s.pair}>
              <path d={path} fill="none" stroke={s.color} strokeWidth={1.6} />
              <circle cx={lastX} cy={lastY} r={3} fill={s.color} stroke="#0b1220" strokeWidth={1.2} />
              <text
                x={W - padR + 8}
                y={lastY + 3}
                fontSize={10}
                fill={s.color}
                fontFamily="monospace"
                fontWeight={600}
              >
                {s.pair}
              </text>
              <text
                x={W - padR + 8}
                y={lastY + 16}
                fontSize={9}
                fill="#94a3b8"
                fontFamily="monospace"
              >
                ${s.current.toFixed(2)} <tspan fill="#475569">μ {s.mean60.toFixed(2)}</tspan>
              </text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 7. Slate scenario comparison
// =============================================================================

function ScenarioPanel({ scenarios }: { scenarios: ScenarioCol[] }) {
  return (
    <Panel
      title="Slate scenario comparison"
      subtitle="Current vs Optimized vs Stress (high-distillate winter)"
      icon={<GitCompareArrows className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {scenarios.map((s) => {
          const accent =
            s.tone === 'optimized' ? 'border-emerald-500/40 bg-emerald-500/5' :
            s.tone === 'stress' ? 'border-rose-500/40 bg-rose-500/5' :
            'border-amber-500/40 bg-amber-500/5';
          const badge =
            s.tone === 'optimized' ? 'bg-emerald-500/20 text-emerald-300' :
            s.tone === 'stress' ? 'bg-rose-500/20 text-rose-300' :
            'bg-amber-500/20 text-amber-300';
          // Build mini stacked bar for parts
          const totalH = 18;
          let cum = 0;
          const segs = SLATE_PRODUCT_ORDER.map((p) => {
            const v = s.parts[p] ?? 0;
            const seg = { product: p, x: cum, w: v, color: PRODUCT_COLORS[p] };
            cum += v;
            return seg;
          });

          return (
            <div key={s.key} className={`rounded-xl border p-3 ${accent}`}>
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">{s.label}</div>
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${badge}`}>
                  {s.tone}
                </span>
              </div>

              {/* Mini stacked bar */}
              <div className="mt-3">
                <svg viewBox={`0 0 100 ${totalH}`} width="100%" height={totalH} preserveAspectRatio="none">
                  {segs.map((g) => (
                    <rect
                      key={g.product}
                      x={g.x * 100}
                      y={0}
                      width={g.w * 100}
                      height={totalH}
                      fill={g.color}
                      fillOpacity={0.78}
                    />
                  ))}
                </svg>
                <div className="mt-1 flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>gasoline {(s.parts.gasoline * 100).toFixed(0)}%</span>
                  <span>distillate {(s.parts.distillate * 100).toFixed(0)}%</span>
                  <span>jet {(s.parts.jet * 100).toFixed(0)}%</span>
                </div>
              </div>

              {/* KPI deltas */}
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <ScenarioMetric icon={<TrendingUp className="h-3 w-3" />} label="Margin" value={`$${s.marginPerBbl.toFixed(2)}/bbl`} />
                <ScenarioMetric icon={<Crosshair className="h-3 w-3" />} label="Gap to opt" value={`$${s.gapPerBbl.toFixed(2)}/bbl`} />
                <ScenarioMetric icon={<GitCompareArrows className="h-3 w-3" />} label="Switches" value={`${s.switches} /mo`} />
                <ScenarioMetric icon={<BarChart3 className="h-3 w-3" />} label="Octane give" value={`$${s.octaneGiveaway.toFixed(2)}/bbl`} />
              </div>

              {/* Notes */}
              <ul className="mt-3 space-y-1">
                {s.notes.map((n) => (
                  <li key={n} className="flex items-start gap-1.5 text-[10.5px] text-slate-400">
                    <span className="mt-1 h-1 w-1 flex-none rounded-full bg-slate-500" />
                    {n}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function ScenarioMetric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
      <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-slate-500">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 font-mono text-[12px] text-slate-100">{value}</div>
    </div>
  );
}

