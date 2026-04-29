import { useMemo, useState } from 'react';
import {
  Leaf,
  TrendingDown,
  Zap,
  Recycle,
  Factory,
  Target,
  Wallet,
  Activity,
  ArrowRight,
  Wind,
  Droplets,
  Flame,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  buildKpis,
  buildMacc,
  buildTrajectory,
  leverColors,
  leverLabel,
  radarAxes,
  radarPathways,
  sankeyNodes,
  sankeyLinks,
  tornado,
  statusColor,
  statusLabel,
  fmtMoney,
  fmtSignedMoney,
  macColor,
  type KpiCard,
  type MaccBar,
  type SankeyLink,
  type SankeyNode,
} from './Decarbonization.data';

// ---------------------------------------------------------------------------
// Top-level page
// ---------------------------------------------------------------------------
export function Decarbonization() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Decarbonization & Transition Simulator"
      subtitle="CCS, hydrogen, biofeed, and electrification pathways under uncertainty."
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
          <KpiStrip />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <MaccCurve />
            </div>
            <PathwayRadar />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <EmissionsSankey />
            </div>
            <CO2Trajectory />
          </div>
          <ProjectTable />
          <SensitivityTornado />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Section: KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0xdeca7b)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} kpi={k} />
      ))}
    </div>
  );
}

const KPI_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  scope1: Factory,
  scope2: Zap,
  target: Target,
  mac: Wallet,
  flight: Activity,
  residual: Leaf,
};

function KpiTile({ kpi }: { kpi: KpiCard }) {
  const Icon = KPI_ICON[kpi.id] ?? TrendingDown;
  const toneText =
    kpi.tone === 'ok'
      ? 'text-ok'
      : kpi.tone === 'warn'
        ? 'text-warn'
        : kpi.tone === 'danger'
          ? 'text-danger'
          : 'text-slate-300';
  const deltaPos = kpi.delta >= 0;
  // For emissions metrics, "down" is good. We show raw signed delta but tint
  // by tone above.
  return (
    <div className="panel panel-hover p-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-400">
          <Icon className="h-3.5 w-3.5 text-amber-400" />
          {kpi.label}
        </div>
        <div className={`text-[10px] font-semibold ${toneText}`}>
          {deltaPos ? '+' : ''}
          {kpi.delta.toFixed(1)}%
        </div>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5 font-mono">
        <span className="text-xl text-white">{kpi.value}</span>
        {kpi.unit && <span className="text-[11px] text-slate-400">{kpi.unit}</span>}
      </div>
      <Sparkline data={kpi.spark} tone={kpi.tone} />
      {kpi.hint && <div className="mt-1 text-[10px] text-slate-500">{kpi.hint}</div>}
    </div>
  );
}

function Sparkline({ data, tone }: { data: number[]; tone: KpiCard['tone'] }) {
  const W = 200;
  const H = 36;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const px = (i: number) => (i / (data.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / span) * (H - 4) - 2;
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
  const area = `${path} L${W} ${H} L0 ${H} Z`;
  const color =
    tone === 'ok' ? '#10b981' : tone === 'warn' ? '#f59e0b' : tone === 'danger' ? '#ef4444' : '#22d3ee';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 h-9 w-full">
      <defs>
        <linearGradient id={`spk-${tone}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spk-${tone})`} />
      <path d={path} stroke={color} strokeWidth="1.4" fill="none" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Section: MACC
// ---------------------------------------------------------------------------
function MaccCurve() {
  const { seedFor } = useQuarter();
  const { bars: maccBars, totals: maccTotals } = useMemo(
    () => buildMacc(seedFor(0xdeca7c)),
    [seedFor],
  );
  const [hover, setHover] = useState<MaccBar | null>(null);
  const W = 1100;
  const H = 360;
  const padL = 60;
  const padR = 16;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xMax = maccBars[maccBars.length - 1].xEnd;
  const yMin = -60;
  const yMax = 320;
  const px = (v: number) => padL + (v / xMax) * innerW;
  const py = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;
  const zeroY = py(0);

  const yTicks = [-50, 0, 50, 100, 150, 200, 250, 300];
  const xTicks = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];

  return (
    <div className="panel p-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold tracking-tight text-white">
              Marginal Abatement Cost Curve
            </h2>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Project order = $/tCO2 ascending · width = abatement potential · height = unit cost
          </div>
        </div>
        <div className="flex gap-4 font-mono text-[11px] text-slate-300">
          <span>
            <span className="text-slate-500">Σ abate </span>
            {maccTotals.abatement.toFixed(2)} <span className="text-slate-500">MtCO2e/yr</span>
          </span>
          <span>
            <span className="text-slate-500">Σ capex </span>
            {fmtMoney(maccTotals.capexMm)}
          </span>
          <span>
            <span className="text-slate-500">w-MAC </span>
            ${maccTotals.weightedMac}
            <span className="text-slate-500">/t</span>
          </span>
        </div>
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Marginal abatement cost curve">
          <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />
          {/* Negative-cost band */}
          <rect
            x={padL}
            y={py(0)}
            width={innerW}
            height={Math.max(0, py(yMin) - py(0))}
            fill="rgba(16,185,129,0.06)"
          />

          {/* Y gridlines */}
          {yTicks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={padL + innerW} y1={py(t)} y2={py(t)} stroke="#1a2542" strokeWidth="1" />
              <text x={padL - 6} y={py(t) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
                {t === 0 ? '0' : t > 0 ? `+${t}` : t}
              </text>
            </g>
          ))}

          {/* X gridlines */}
          {xTicks.map((t) => (
            <g key={t}>
              <line x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#101a31" strokeDasharray="2 4" />
              <text x={px(t)} y={H - 18} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
                {t.toFixed(1)}
              </text>
            </g>
          ))}

          {/* Zero line */}
          <line x1={padL} x2={padL + innerW} y1={zeroY} y2={zeroY} stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.6" />
          <text x={padL + innerW - 4} y={zeroY - 3} textAnchor="end" fontSize="9" fill="#22d3ee" opacity="0.8">
            net-savings ↑ / cost ↓
          </text>

          {/* Bars */}
          {maccBars.map((b) => {
            const x = px(b.xStart);
            const w = Math.max(1.5, px(b.xEnd) - px(b.xStart) - 0.5);
            const top = b.mac >= 0 ? py(b.mac) : zeroY;
            const bot = b.mac >= 0 ? zeroY : py(b.mac);
            const h = Math.max(1, bot - top);
            const c = leverColors[b.lever];
            const isHover = hover?.id === b.id;
            return (
              <g key={b.id} onMouseEnter={() => setHover(b)} onMouseLeave={() => setHover(null)}>
                <rect
                  x={x}
                  y={top}
                  width={w}
                  height={h}
                  fill={c}
                  fillOpacity={isHover ? 0.95 : 0.78}
                  stroke={isHover ? '#fff' : c}
                  strokeOpacity={isHover ? 0.7 : 0.3}
                  strokeWidth={isHover ? 1.2 : 0.6}
                />
                {w > 32 && (
                  <text
                    x={x + w / 2}
                    y={Math.min(top, zeroY) - 4}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#cbd5e1"
                    fontFamily="ui-monospace"
                  >
                    {b.id}
                  </text>
                )}
              </g>
            );
          })}

          {/* Axis labels */}
          <text x={padL + innerW / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="#94a3b8">
            Cumulative abatement (MtCO2e / yr)
          </text>
          <text x={14} y={padT + innerH / 2} textAnchor="middle" fontSize="10" fill="#94a3b8" transform={`rotate(-90 14 ${padT + innerH / 2})`}>
            Marginal cost ($/tCO2)
          </text>
        </svg>

        {hover && <MaccTooltip bar={hover} />}
      </div>

      <MaccLegend />
    </div>
  );
}

function MaccTooltip({ bar }: { bar: MaccBar }) {
  return (
    <div className="pointer-events-none absolute right-4 top-2 w-64 rounded-lg border border-ink-700 bg-ink-950/95 p-3 shadow-glow">
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2.5 w-2.5 rounded-sm"
          style={{ background: leverColors[bar.lever] }}
        />
        <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400">
          {leverLabel[bar.lever]}
        </span>
      </div>
      <div className="mt-1 text-sm font-semibold text-white">{bar.name}</div>
      <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px] text-slate-300">
        <div className="text-slate-500">Abatement</div>
        <div className="text-right">{bar.abatement.toFixed(2)} Mt</div>
        <div className="text-slate-500">MAC</div>
        <div className="text-right" style={{ color: macColor(bar.mac) }}>
          ${bar.mac}/t
        </div>
        <div className="text-slate-500">CapEx</div>
        <div className="text-right">{fmtMoney(bar.capexMm)}</div>
        <div className="text-slate-500">NPV</div>
        <div className="text-right">{fmtSignedMoney(bar.npvMm)}</div>
        <div className="text-slate-500">EIRR</div>
        <div className="text-right">{bar.eirr}%</div>
        <div className="text-slate-500">Status</div>
        <div className="text-right" style={{ color: statusColor[bar.status] }}>
          {statusLabel[bar.status]}
        </div>
      </div>
    </div>
  );
}

function MaccLegend() {
  const levers = Object.keys(leverColors) as Array<keyof typeof leverColors>;
  return (
    <div className="mt-2 flex flex-wrap gap-3">
      {levers.map((lv) => (
        <span key={lv} className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
          <span className="inline-block h-2 w-3 rounded-sm" style={{ background: leverColors[lv] }} />
          {leverLabel[lv]}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Pathway radar
// ---------------------------------------------------------------------------
function PathwayRadar() {
  const [active, setActive] = useState<string[]>(radarPathways.map((p) => p.id));
  const W = 420;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2 + 6;
  const R = 130;
  const N = radarAxes.length;

  const axisAngle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const ringValues = [0.25, 0.5, 0.75, 1.0];

  const polyFor = (scores: number[]) =>
    scores
      .map((s, i) => {
        const a = axisAngle(i);
        return `${(cx + Math.cos(a) * R * s).toFixed(1)},${(cy + Math.sin(a) * R * s).toFixed(1)}`;
      })
      .join(' ');

  const toggle = (id: string) =>
    setActive((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id]));

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center gap-2">
        <Recycle className="h-4 w-4 text-amber-400" />
        <h2 className="text-sm font-semibold tracking-tight text-white">Pathway Profile Radar</h2>
      </div>
      <div className="text-[11px] text-slate-500">
        Outer = better. CapEx and Risk are inverted (lower-cost / lower-risk push outward).
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" aria-label="Pathway radar">
        {/* Concentric rings */}
        {ringValues.map((r) => (
          <polygon
            key={r}
            points={Array.from({ length: N }, (_, i) => {
              const a = axisAngle(i);
              return `${cx + Math.cos(a) * R * r},${cy + Math.sin(a) * R * r}`;
            }).join(' ')}
            fill="none"
            stroke="#1a2542"
            strokeDasharray={r === 1 ? '0' : '2 3'}
          />
        ))}
        {/* Axis lines */}
        {radarAxes.map((axis, i) => {
          const a = axisAngle(i);
          const x = cx + Math.cos(a) * R;
          const y = cy + Math.sin(a) * R;
          const lx = cx + Math.cos(a) * (R + 18);
          const ly = cy + Math.sin(a) * (R + 18);
          return (
            <g key={axis}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#1a2542" />
              <text x={lx} y={ly} fontSize="10" fill="#94a3b8" textAnchor="middle" dominantBaseline="middle">
                {axis}
              </text>
            </g>
          );
        })}
        {/* Pathway polygons */}
        {radarPathways
          .filter((p) => active.includes(p.id))
          .map((p) => (
            <g key={p.id}>
              <polygon
                points={polyFor(p.scores)}
                fill={p.color}
                fillOpacity="0.12"
                stroke={p.color}
                strokeWidth="1.6"
              />
              {p.scores.map((s, i) => {
                const a = axisAngle(i);
                return (
                  <circle
                    key={i}
                    cx={cx + Math.cos(a) * R * s}
                    cy={cy + Math.sin(a) * R * s}
                    r="2.2"
                    fill={p.color}
                  />
                );
              })}
            </g>
          ))}
      </svg>

      <div className="mt-2 flex flex-wrap gap-2">
        {radarPathways.map((p) => {
          const on = active.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(p.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                on
                  ? 'border-ink-600 bg-ink-800/70 text-white'
                  : 'border-ink-700 bg-ink-900/40 text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
              {p.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Emissions Sankey
// ---------------------------------------------------------------------------
function EmissionsSankey() {
  const W = 1000;
  const H = 360;
  const padL = 12;
  const padR = 12;
  const padT = 12;
  const padB = 12;
  const colXs: Record<0 | 1 | 2, number> = {
    0: padL + 100,
    1: W / 2,
    2: W - padR - 100,
  };
  const nodeW = 14;

  // Compute per-column totals to scale node heights
  const layout = useMemo(() => {
    const innerH = H - padT - padB;
    // Group nodes by column, calc each node value from incoming/outgoing
    const colNodes: Record<number, SankeyNode[]> = { 0: [], 1: [], 2: [] };
    sankeyNodes.forEach((n) => colNodes[n.col].push(n));

    // For col 1 and 2 derive value from incoming links
    const valueFor = (id: string) => {
      const node = sankeyNodes.find((n) => n.id === id)!;
      if (node.col === 0) return node.value;
      const incoming = sankeyLinks.filter((l) => l.target === id).reduce((s, l) => s + l.value, 0);
      return incoming;
    };

    const positions: Record<string, { x: number; y: number; h: number; node: SankeyNode }> = {};
    ([0, 1, 2] as const).forEach((col) => {
      const nodes = colNodes[col];
      const total = nodes.reduce((s, n) => s + valueFor(n.id), 0);
      const gap = 10;
      const usable = innerH - gap * (nodes.length - 1);
      let y = padT;
      nodes.forEach((n) => {
        const v = valueFor(n.id);
        const h = Math.max(8, (v / Math.max(1e-6, total)) * usable);
        positions[n.id] = { x: colXs[col] - nodeW / 2, y, h, node: n };
        y += h + gap;
      });
    });

    // For each node compute outgoing/incoming ribbon offsets
    const outOffsets: Record<string, number> = {};
    const inOffsets: Record<string, number> = {};
    const ribbons = sankeyLinks.map((link) => {
      const src = positions[link.source];
      const tgt = positions[link.target];
      const srcVal = valueFor(link.source);
      const tgtVal = valueFor(link.target);
      const outScale = src.h / Math.max(1e-6, srcVal);
      const inScale = tgt.h / Math.max(1e-6, tgtVal);
      const sH = link.value * outScale;
      const tH = link.value * inScale;

      const sy = src.y + (outOffsets[link.source] ?? 0);
      const ty = tgt.y + (inOffsets[link.target] ?? 0);
      outOffsets[link.source] = (outOffsets[link.source] ?? 0) + sH;
      inOffsets[link.target] = (inOffsets[link.target] ?? 0) + tH;

      const x0 = src.x + nodeW;
      const x1 = tgt.x;
      const cx0 = x0 + (x1 - x0) * 0.5;
      const cx1 = x1 - (x1 - x0) * 0.5;
      const path = `M${x0} ${sy}
        C${cx0} ${sy} ${cx1} ${ty} ${x1} ${ty}
        L${x1} ${ty + tH}
        C${cx1} ${ty + tH} ${cx0} ${sy + sH} ${x0} ${sy + sH} Z`;
      return { ...link, path, color: src.node.color };
    });

    return { positions, ribbons };
  }, []);

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wind className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold tracking-tight text-white">Emissions Sankey</h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
          <span>Sources</span>
          <ArrowRight className="h-3 w-3 text-slate-500" />
          <span>Levers</span>
          <ArrowRight className="h-3 w-3 text-slate-500" />
          <span>Outcome</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Emissions Sankey">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" rx="10" />
        {/* Ribbons */}
        {layout.ribbons.map((rb: SankeyLink & { path: string; color: string }, i) => (
          <path key={i} d={rb.path} fill={rb.color} fillOpacity="0.25" stroke={rb.color} strokeOpacity="0.05" />
        ))}
        {/* Nodes */}
        {Object.values(layout.positions).map((p) => {
          const labelX = p.node.col === 2 ? p.x - 8 : p.x + nodeW + 8;
          const anchor = p.node.col === 2 ? 'end' : 'start';
          return (
            <g key={p.node.id}>
              <rect x={p.x} y={p.y} width={nodeW} height={p.h} fill={p.node.color} rx="2" />
              <text
                x={labelX}
                y={p.y + p.h / 2 + 3}
                textAnchor={anchor}
                fontSize="11"
                fill="#cbd5e1"
              >
                {p.node.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-500">
        <span>Total Scope 1 + 2 in 2024 baseline · 3.45 MtCO2e/yr</span>
        <span>Residual + offsets sum · 0.74 MtCO2e/yr by 2050</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: CO2e trajectory
// ---------------------------------------------------------------------------
function CO2Trajectory() {
  const { seedFor } = useQuarter();
  const trajectory = useMemo(
    () => buildTrajectory(seedFor(0xdeca7d)),
    [seedFor],
  );
  const W = 520;
  const H = 360;
  const padL = 40;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const yMax = 5.0;
  const yMin = 0;
  const tMin = trajectory[0].year;
  const tMax = trajectory[trajectory.length - 1].year;
  const px = (y: number) => padL + ((y - tMin) / (tMax - tMin)) * innerW;
  const py = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;

  const linePath = (key: 'bau' | 'base' | 'accel' | 'sbtLine') =>
    trajectory
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.year).toFixed(1)} ${py(p[key]).toFixed(1)}`)
      .join(' ');

  const bandPath = (() => {
    const upper = trajectory.map((p) => `${px(p.year).toFixed(1)} ${py(p.baseHi).toFixed(1)}`);
    const lower = trajectory
      .slice()
      .reverse()
      .map((p) => `${px(p.year).toFixed(1)} ${py(p.baseLo).toFixed(1)}`);
    return `M${upper.join(' L')} L${lower.join(' L')} Z`;
  })();

  const yTicks = [0, 1, 2, 3, 4, 5];
  const xTicks = [2020, 2025, 2030, 2035, 2040, 2045, 2050];

  // Highlight 2030 and 2050 milestones
  const milestone2030 = trajectory.find((p) => p.year === 2030)!;
  const milestone2050 = trajectory.find((p) => p.year === 2050)!;

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold tracking-tight text-white">CO2e Trajectory 2020 – 2050</h2>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Emissions trajectory">
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={padL + innerW} y1={py(t)} y2={py(t)} stroke="#1a2542" />
            <text x={padL - 6} y={py(t) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#0f1729" />
            <text x={px(t)} y={H - 12} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t}
            </text>
          </g>
        ))}

        {/* Uncertainty band on base plan */}
        <path d={bandPath} fill="#22d3ee" fillOpacity="0.08" />

        {/* SBT */}
        <path d={linePath('sbtLine')} stroke="#10b981" strokeWidth="1.4" strokeDasharray="5 4" fill="none" />
        {/* BAU */}
        <path d={linePath('bau')} stroke="#ef4444" strokeWidth="1.6" fill="none" opacity="0.9" />
        {/* Base plan */}
        <path d={linePath('base')} stroke="#22d3ee" strokeWidth="1.8" fill="none" />
        {/* Accelerated */}
        <path d={linePath('accel')} stroke="#f59e0b" strokeWidth="1.8" fill="none" />

        {/* Milestone markers */}
        {[milestone2030, milestone2050].map((m) => (
          <g key={m.year}>
            <line x1={px(m.year)} x2={px(m.year)} y1={padT} y2={padT + innerH} stroke="#a78bfa" strokeDasharray="3 3" opacity="0.45" />
            <circle cx={px(m.year)} cy={py(m.base)} r="3.2" fill="#22d3ee" stroke="#0b1220" strokeWidth="1" />
            <text x={px(m.year) + 6} y={py(m.base) - 6} fontSize="10" fill="#cbd5e1" fontFamily="ui-monospace">
              {m.year} · {m.base.toFixed(1)} Mt
            </text>
          </g>
        ))}

        {/* Y axis label */}
        <text
          x={14}
          y={padT + innerH / 2}
          textAnchor="middle"
          fontSize="10"
          fill="#94a3b8"
          transform={`rotate(-90 14 ${padT + innerH / 2})`}
        >
          MtCO2e / yr
        </text>
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
        <LegendSwatch color="#ef4444" label="Business-as-usual" />
        <LegendSwatch color="#22d3ee" label="Base plan (with band)" />
        <LegendSwatch color="#f59e0b" label="Accelerated plan" />
        <LegendSwatch color="#10b981" label="Science-based target" dashed />
      </div>
    </div>
  );
}

function LegendSwatch({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-slate-400">
      <svg width="22" height="6" className="shrink-0">
        <line x1="0" y1="3" x2="22" y2="3" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '4 3' : ''} />
      </svg>
      {label}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Section: Project portfolio table
// ---------------------------------------------------------------------------
function ProjectTable() {
  const { seedFor } = useQuarter();
  const { projects: maccProjects } = useMemo(
    () => buildMacc(seedFor(0xdeca7c)),
    [seedFor],
  );
  type SortKey = 'name' | 'lever' | 'abatement' | 'capexMm' | 'mac' | 'npvMm' | 'eirr' | 'fid' | 'status';
  const [sortKey, setSortKey] = useState<SortKey>('mac');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sorted = useMemo(() => {
    const sign = sortDir === 'asc' ? 1 : -1;
    return [...maccProjects].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sign;
      return String(av).localeCompare(String(bv)) * sign;
    });
  }, [sortKey, sortDir, maccProjects]);

  const click = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir('asc');
    }
  };

  const Header = ({ k, children, align }: { k: SortKey; children: React.ReactNode; align?: 'right' }) => (
    <th
      onClick={() => click(k)}
      className={`cursor-pointer select-none px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400 hover:text-amber-300 ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      {children}
      {sortKey === k && <span className="ml-1 text-amber-400">{sortDir === 'asc' ? '▲' : '▼'}</span>}
    </th>
  );

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center gap-2">
        <Droplets className="h-4 w-4 text-amber-400" />
        <h2 className="text-sm font-semibold tracking-tight text-white">Transition Project Portfolio</h2>
        <span className="ml-2 text-[11px] text-slate-500">{sorted.length} projects</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-ink-700">
              <Header k="name">Project</Header>
              <Header k="lever">Lever</Header>
              <Header k="abatement" align="right">Abate (Mt)</Header>
              <Header k="capexMm" align="right">CapEx</Header>
              <Header k="mac" align="right">MAC ($/t)</Header>
              <Header k="npvMm" align="right">NPV</Header>
              <Header k="eirr" align="right">EIRR</Header>
              <Header k="fid">FID</Header>
              <Header k="status">Status</Header>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.id} className="border-b border-ink-800 transition hover:bg-ink-800/30">
                <td className="px-3 py-2 text-sm text-white">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-500">{p.id}</span>
                    <span>{p.name}</span>
                  </div>
                </td>
                <td className="px-3 py-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5"
                    style={{
                      background: `${leverColors[p.lever]}22`,
                      color: leverColors[p.lever],
                    }}
                  >
                    <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: leverColors[p.lever] }} />
                    {leverLabel[p.lever]}
                  </span>
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-slate-200">
                  {p.abatement.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-slate-200">
                  {fmtMoney(p.capexMm)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm" style={{ color: macColor(p.mac) }}>
                  {p.mac >= 0 ? `$${p.mac}` : `−$${Math.abs(p.mac)}`}
                </td>
                <td className={`px-3 py-2 text-right font-mono text-sm ${p.npvMm >= 0 ? 'text-ok' : 'text-danger'}`}>
                  {fmtSignedMoney(p.npvMm)}
                </td>
                <td className="px-3 py-2 text-right font-mono text-sm text-slate-200">
                  {p.eirr.toFixed(1)}%
                </td>
                <td className="px-3 py-2 font-mono text-xs text-slate-400">{p.fid}</td>
                <td className="px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: statusColor[p.status], boxShadow: `0 0 6px ${statusColor[p.status]}` }}
                    />
                    <span style={{ color: statusColor[p.status] }}>{statusLabel[p.status]}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Sensitivity tornado
// ---------------------------------------------------------------------------
function SensitivityTornado() {
  const W = 1100;
  const rowH = 28;
  const gap = 6;
  const padT = 28;
  const padB = 24;
  const padL = 200;
  const padR = 80;
  const innerW = W - padL - padR;

  const maxAbs = Math.max(...tornado.map((t) => Math.max(Math.abs(t.low), Math.abs(t.high))));
  const xMid = padL + innerW / 2;
  const xScale = innerW / 2 / maxAbs;

  const H = padT + tornado.length * (rowH + gap) + padB;

  return (
    <div className="panel p-4">
      <div className="mb-2 flex items-center gap-2">
        <Flame className="h-4 w-4 text-amber-400" />
        <h2 className="text-sm font-semibold tracking-tight text-white">
          Sensitivity Tornado · Portfolio NPV
        </h2>
        <span className="ml-2 text-[11px] text-slate-500">$MM impact at low / high case</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Sensitivity tornado">
        <rect x={padL} y={padT - 4} width={innerW} height={H - padT - padB + 4} fill="rgba(7,11,20,0.4)" />
        {/* Mid axis */}
        <line x1={xMid} x2={xMid} y1={padT - 4} y2={H - padB + 2} stroke="#22d3ee" strokeOpacity="0.5" strokeDasharray="4 3" />
        {/* X grid */}
        {[-400, -200, 0, 200, 400].map((g) => {
          if (Math.abs(g) > maxAbs) return null;
          const x = xMid + g * xScale;
          return (
            <g key={g}>
              <line x1={x} x2={x} y1={padT - 4} y2={H - padB + 2} stroke="#101a31" strokeDasharray="2 4" />
              <text x={x} y={padT - 8} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
                {g === 0 ? '0' : g > 0 ? `+$${g}M` : `−$${Math.abs(g)}M`}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {tornado.map((t, i) => {
          const y = padT + i * (rowH + gap);
          const xLow = xMid + t.low * xScale;
          const xHigh = xMid + t.high * xScale;
          return (
            <g key={t.id}>
              {/* Label */}
              <text x={padL - 10} y={y + rowH / 2 + 4} textAnchor="end" fontSize="11" fill="#cbd5e1">
                {t.label}
              </text>
              <text x={padL - 10} y={y + rowH / 2 + 16} textAnchor="end" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
                {t.range}
              </text>
              {/* Low (negative) bar */}
              <rect x={Math.min(xMid, xLow)} y={y} width={Math.abs(xMid - xLow)} height={rowH} fill="#ef4444" fillOpacity="0.65" />
              <text x={xLow - 4} y={y + rowH / 2 + 4} textAnchor="end" fontSize="10" fill="#fecaca" fontFamily="ui-monospace">
                {`−$${Math.abs(t.low)}M`}
              </text>
              {/* High (positive) bar */}
              <rect x={xMid} y={y} width={Math.max(0, xHigh - xMid)} height={rowH} fill="#10b981" fillOpacity="0.7" />
              <text x={xHigh + 4} y={y + rowH / 2 + 4} fontSize="10" fill="#bbf7d0" fontFamily="ui-monospace">
                {`+$${t.high}M`}
              </text>
            </g>
          );
        })}

        <text x={xMid} y={H - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
          NPV deviation from base case ($MM)
        </text>
      </svg>
    </div>
  );
}
