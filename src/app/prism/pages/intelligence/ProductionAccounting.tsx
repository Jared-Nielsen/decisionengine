import { useMemo } from 'react';
import {
  Scale,
  FileText,
  Calculator,
  Layers,
  GitMerge,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  buildKpis,
  buildVarianceHeatmap,
  buildClosureTrend,
  buildCustodyTickets,
  type KpiCard,
  sankeyNodes,
  sankeyLinks,
  sankeyImbalanceBbl,
  sankeyTotalIn,
  sankeyTotalOut,
  type SankeyNode,
  waterfall,
  type WaterfallStep,
  varianceThresholdPct,
  heatStreams,
  closureTargetLow,
  closureTargetHigh,
  unitYields,
  type CustodyStatus,
  toneAccent,
  statusColor,
  varianceColor,
  nodeColor,
  fmtBbl,
  fmtSigned,
} from './ProductionAccounting.data';

// ---------------------------------------------------------------------------
// Page entry
// ---------------------------------------------------------------------------
export function ProductionAccounting() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Production Accounting & Reconciliation"
      subtitle="Mass balance closure, custody allocation, and certified yield reporting."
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
              <SankeyPanel />
            </div>
            <WaterfallPanel />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <VarianceHeatmapPanel />
            </div>
            <ClosureTrendPanel />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <UnitYieldPanel />
            <div className="xl:col-span-2">
              <CustodyTicketsPanel />
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
const kpiIconFor = (id: string) => {
  switch (id) {
    case 'closure':   return Scale;
    case 'gap':       return GitMerge;
    case 'certified': return CheckCircle2;
    case 'days':      return Clock;
    case 'custody':   return FileText;
    case 'auditor':   return AlertTriangle;
    default:          return Calculator;
  }
};

function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0xb411a)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} card={k} />
      ))}
    </div>
  );
}

function KpiTile({ card }: { card: KpiCard }) {
  const Icon = kpiIconFor(card.id);
  const accent = toneAccent(card.tone);
  const sparkPath = useMemo(() => makeSparkPath(card.spark), [card.spark]);
  const positive = card.delta >= 0;
  const TrendIcon = positive ? TrendingUp : TrendingDown;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-slate-400">
          <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
          {card.label}
        </div>
        <div
          className="flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium"
          style={{
            borderColor: positive ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)',
            color: positive ? '#34d399' : '#fca5a5',
          }}
        >
          <TrendIcon className="h-3 w-3" />
          {fmtSigned(card.delta)}%
        </div>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <div className="font-mono text-2xl font-semibold text-white">{card.value}</div>
        {card.unit && <div className="text-xs text-slate-400">{card.unit}</div>}
      </div>
      <svg viewBox="0 0 120 28" preserveAspectRatio="none" className="mt-1.5 h-7 w-full">
        <path d={sparkPath} fill="none" stroke={accent} strokeWidth="1.4" />
      </svg>
    </div>
  );
}

function makeSparkPath(values: number[]): string {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const W = 120;
  const H = 28;
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = H - ((v - min) / span) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
}

// ---------------------------------------------------------------------------
// 2. Mass balance Sankey
// ---------------------------------------------------------------------------
function SankeyPanel() {
  const W = 1100;
  const H = 380;
  const layout = useMemo(() => layoutSankey(W, H), []);

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            Refinery mass balance
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Feeds → unit allocation → certified products. Imbalance band shown in amber.
          </div>
        </div>
        <div className="flex gap-4 font-mono text-[11px] text-slate-400">
          <span>in <span className="text-cyan-300">{fmtBbl(sankeyTotalIn)}</span> bbl/d</span>
          <span>out <span className="text-violet-300">{fmtBbl(sankeyTotalOut)}</span> bbl/d</span>
          <span>
            Δ <span className="text-amber-400">{fmtBbl(sankeyImbalanceBbl)}</span> bbl/d
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[380px] w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Imbalance highlight band */}
        <rect
          x={W - 130}
          y={H - 38}
          width={120}
          height={28}
          fill="rgba(245,158,11,0.12)"
          stroke="rgba(245,158,11,0.5)"
          strokeDasharray="4 3"
        />
        <text x={W - 70} y={H - 20} textAnchor="middle" fontSize="10" fill="#fbbf24">
          imbalance {fmtBbl(sankeyImbalanceBbl)} bbl/d
        </text>

        {/* Links */}
        {layout.links.map((l, i) => (
          <path
            key={i}
            d={l.path}
            fill="none"
            stroke={l.color}
            strokeOpacity={l.opacity}
            strokeWidth={l.width}
          />
        ))}
        {/* Nodes */}
        {layout.nodes.map((n) => (
          <g key={n.id}>
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              fill={nodeColor(n.tone)}
              opacity="0.85"
              rx="2"
            />
            <text
              x={n.layer === 2 ? n.x - 6 : n.x + n.w + 6}
              y={n.y + n.h / 2 + 3}
              textAnchor={n.layer === 2 ? 'end' : 'start'}
              fontSize="11"
              fill="#e2e8f0"
            >
              {n.label}
            </text>
            <text
              x={n.layer === 2 ? n.x - 6 : n.x + n.w + 6}
              y={n.y + n.h / 2 + 16}
              textAnchor={n.layer === 2 ? 'end' : 'start'}
              fontSize="9"
              fill="#64748b"
              fontFamily="JetBrains Mono, monospace"
            >
              {fmtBbl(n.value)}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <LegendDot color="#22d3ee" label="feed" />
        <LegendDot color="#fbbf24" label="unit" />
        <LegendDot color="#a78bfa" label="product" />
        <LegendDot color="#ef4444" label="losses" />
      </div>
    </div>
  );
}

interface LaidNode extends SankeyNode {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LaidLink {
  path: string;
  color: string;
  opacity: number;
  width: number;
}

function layoutSankey(W: number, H: number) {
  const padTop = 18;
  const padBottom = 50;
  const innerH = H - padTop - padBottom;
  const layerX = [80, W / 2 - 40, W - 200];
  const nodeW = 12;
  const nodeGap = 10;

  // group nodes by layer in fixed order
  const layers: SankeyNode[][] = [[], [], []];
  sankeyNodes.forEach((n) => layers[n.layer].push(n));

  const laid: Record<string, LaidNode> = {};
  layers.forEach((nodes, li) => {
    const total = nodes.reduce((a, n) => a + n.value, 0);
    const totalGap = nodeGap * (nodes.length - 1);
    const scale = (innerH - totalGap) / Math.max(1, total);
    let y = padTop;
    nodes.forEach((n) => {
      const h = Math.max(8, n.value * scale);
      laid[n.id] = {
        ...n,
        x: layerX[li],
        y,
        w: nodeW,
        h,
      };
      y += h + nodeGap;
    });
  });

  // Track per-node consumed offsets for outgoing/incoming
  const outOff: Record<string, number> = {};
  const inOff: Record<string, number> = {};
  Object.keys(laid).forEach((k) => {
    outOff[k] = 0;
    inOff[k] = 0;
  });

  // Compute scale for link widths per layer (use node scale)
  const links: LaidLink[] = [];
  sankeyLinks
    .filter((l) => l.value > 0)
    .forEach((l) => {
      const s = laid[l.source];
      const t = laid[l.target];
      if (!s || !t) return;
      const sScale = s.h / Math.max(1, s.value);
      const tScale = t.h / Math.max(1, t.value);
      const w0 = l.value * sScale;
      const w1 = l.value * tScale;
      const y0 = s.y + outOff[s.id] + w0 / 2;
      const y1 = t.y + inOff[t.id] + w1 / 2;
      outOff[s.id] += w0;
      inOff[t.id] += w1;
      const x0 = s.x + s.w;
      const x1 = t.x;
      const cx = (x0 + x1) / 2;
      const path = `M${x0},${y0} C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
      const isLoss = l.target === 'loss';
      const color = isLoss ? '#ef4444' : t.tone === 'unit' ? '#fbbf24' : '#a78bfa';
      links.push({
        path,
        color,
        opacity: isLoss ? 0.55 : 0.32,
        width: Math.max(1, (w0 + w1) / 2),
      });
    });

  return { nodes: Object.values(laid), links };
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-block h-2 w-2 rounded-full" style={{ background: color }} />
      <span>{label}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Allocation waterfall
// ---------------------------------------------------------------------------
function WaterfallPanel() {
  const W = 520;
  const H = 380;
  const padL = 46;
  const padR = 14;
  const padT = 30;
  const padB = 70;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const start = waterfall[0].delta;
  const end = waterfall[waterfall.length - 1].delta;

  // Build cumulative path
  const positions: { step: WaterfallStep; y0: number; y1: number; cumStart: number }[] = [];
  let cum = 0;
  const allValues: number[] = [];
  waterfall.forEach((s, i) => {
    if (s.kind === 'start') {
      cum = s.delta;
      positions.push({ step: s, y0: 0, y1: cum, cumStart: 0 });
    } else if (s.kind === 'end') {
      positions.push({ step: s, y0: 0, y1: s.delta, cumStart: 0 });
    } else {
      const start = cum;
      cum += s.delta;
      positions.push({ step: s, y0: start, y1: cum, cumStart: start });
    }
    allValues.push(cum);
    if (i === 0) allValues.push(0);
  });

  const vMax = Math.max(start, end, ...allValues) * 1.04;
  const vMin = 0;
  const py = (v: number) => padT + innerH - ((v - vMin) / (vMax - vMin)) * innerH;
  const barW = innerW / waterfall.length - 8;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <Calculator className="h-3.5 w-3.5 text-amber-400" />
            Allocation waterfall
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Gross production → adjustments → certified net (kbbl).
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          net <span className="text-emerald-300">{(end / 1000).toFixed(1)}</span> kbbl
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[380px] w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* gridlines */}
        {[0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + innerH * (1 - g);
          return (
            <g key={g}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#1a2542" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#475569">
                {((vMax * g) / 1000).toFixed(0)}k
              </text>
            </g>
          );
        })}

        {positions.map((p, i) => {
          const x = padL + i * (innerW / waterfall.length) + 6;
          const y0 = py(p.y0);
          const y1 = py(p.y1);
          const barY = Math.min(y0, y1);
          const barH = Math.abs(y1 - y0);
          const fill =
            p.step.kind === 'start' || p.step.kind === 'end'
              ? '#fbbf24'
              : p.step.kind === 'pos'
              ? '#22d3ee'
              : '#ef4444';
          const totalRefVal =
            p.step.kind === 'start' || p.step.kind === 'end' ? p.step.delta : Math.abs(p.step.delta);
          const pctOfStart = (totalRefVal / start) * 100;
          // connector line to next bar's baseline
          const nextX = padL + (i + 1) * (innerW / waterfall.length) + 6;
          const isMid = p.step.kind !== 'start' && p.step.kind !== 'end';
          return (
            <g key={p.step.id}>
              {i < positions.length - 1 && (
                <line
                  x1={x + barW}
                  x2={nextX}
                  y1={py(p.y1)}
                  y2={py(p.y1)}
                  stroke="#334155"
                  strokeDasharray="3 3"
                />
              )}
              <rect x={x} y={barY} width={barW} height={Math.max(2, barH)} fill={fill} opacity="0.85" rx="1" />
              <text
                x={x + barW / 2}
                y={barY - 6}
                textAnchor="middle"
                fontSize="9"
                fill="#e2e8f0"
                fontFamily="JetBrains Mono, monospace"
              >
                {isMid ? fmtSigned(p.step.delta / 1000) + 'k' : (p.step.delta / 1000).toFixed(1) + 'k'}
              </text>
              <text
                x={x + barW / 2}
                y={barY - 18}
                textAnchor="middle"
                fontSize="8"
                fill="#64748b"
              >
                {pctOfStart < 100 && isMid ? `${(p.step.delta < 0 ? '-' : '+')}${pctOfStart.toFixed(2)}%` : ''}
              </text>
              <text
                x={x + barW / 2}
                y={H - padB + 14}
                textAnchor="middle"
                fontSize="9"
                fill="#94a3b8"
              >
                {wrapLabel(p.step.label)[0]}
              </text>
              <text
                x={x + barW / 2}
                y={H - padB + 26}
                textAnchor="middle"
                fontSize="9"
                fill="#94a3b8"
              >
                {wrapLabel(p.step.label)[1] ?? ''}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <LegendDot color="#fbbf24" label="anchor" />
        <LegendDot color="#22d3ee" label="positive adj" />
        <LegendDot color="#ef4444" label="deduction" />
      </div>
    </div>
  );
}

function wrapLabel(s: string): string[] {
  // simple split into 2 lines around middle space
  if (s.length <= 12) return [s];
  const mid = Math.floor(s.length / 2);
  let split = s.indexOf(' ', mid - 4);
  if (split < 0) split = s.indexOf(' ');
  if (split < 0) return [s];
  return [s.slice(0, split), s.slice(split + 1)];
}

// ---------------------------------------------------------------------------
// 4. Reconciliation variance heatmap
// ---------------------------------------------------------------------------
function VarianceHeatmapPanel() {
  const { seedFor } = useQuarter();
  const varianceHeatmap = useMemo(
    () => buildVarianceHeatmap(seedFor(0xb411b)),
    [seedFor],
  );
  const W = 760;
  const cols = 14;
  const rows = heatStreams.length;
  const cellW = 44;
  const cellH = 26;
  const padL = 92;
  const padT = 28;
  const H = padT + rows * cellH + 70;
  const overThreshold = varianceHeatmap.filter(
    (c) => Math.abs(c.variancePct) > varianceThresholdPct,
  ).length;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <GitMerge className="h-3.5 w-3.5 text-amber-400" />
            Reconciliation variance · last 14 days
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Cell color = |variance %|; threshold {varianceThresholdPct.toFixed(2)}% (amber band).
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          {overThreshold} cells over threshold
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height: H }}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* row labels */}
        {heatStreams.map((s, ri) => (
          <text
            key={s}
            x={padL - 8}
            y={padT + ri * cellH + cellH / 2 + 3}
            textAnchor="end"
            fontSize="11"
            fill="#cbd5e1"
          >
            {s}
          </text>
        ))}

        {/* column labels (day index, recent on right) */}
        {Array.from({ length: cols }).map((_, ci) => (
          <text
            key={ci}
            x={padL + ci * cellW + cellW / 2}
            y={padT - 8}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
          >
            d-{cols - 1 - ci}
          </text>
        ))}

        {/* cells */}
        {varianceHeatmap.map((c) => {
          const ri = heatStreams.indexOf(c.stream);
          const ci = c.day;
          const x = padL + ci * cellW;
          const y = padT + ri * cellH;
          const abs = Math.abs(c.variancePct);
          const fill = varianceColor(abs);
          const stroke = abs > varianceThresholdPct ? 'rgba(245,158,11,0.9)' : 'rgba(15,23,42,0.4)';
          return (
            <g key={`${c.stream}-${c.day}`}>
              <rect x={x + 1} y={y + 1} width={cellW - 2} height={cellH - 2} fill={fill} stroke={stroke} />
              <text
                x={x + cellW / 2}
                y={y + cellH / 2 + 3}
                textAnchor="middle"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fill={abs > 0.45 ? '#0b1220' : '#cbd5e1'}
              >
                {fmtSigned(c.variancePct)}
              </text>
            </g>
          );
        })}

        {/* threshold legend */}
        <g transform={`translate(${padL}, ${padT + rows * cellH + 18})`}>
          <text x="0" y="10" fontSize="10" fill="#94a3b8">
            |Δ%|
          </text>
          {[0.1, 0.3, 0.5, 0.7, 0.9, 1.2].map((v, i) => (
            <g key={v} transform={`translate(${40 + i * 56}, 0)`}>
              <rect width="40" height="14" fill={varianceColor(v)} stroke="rgba(15,23,42,0.4)" />
              <text x="20" y="26" textAnchor="middle" fontSize="9" fill="#64748b">
                {v.toFixed(2)}
              </text>
            </g>
          ))}
          <g transform={`translate(${40 + 6 * 56 + 16}, 0)`}>
            <rect width="14" height="14" fill="transparent" stroke="rgba(245,158,11,0.9)" />
            <text x="22" y="11" fontSize="10" fill="#94a3b8">
              over threshold
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}


// ---------------------------------------------------------------------------
// 5. Daily closure trend
// ---------------------------------------------------------------------------
function ClosureTrendPanel() {
  const { seedFor } = useQuarter();
  const closureTrend = useMemo(
    () => buildClosureTrend(seedFor(0xb411c)),
    [seedFor],
  );
  const W = 520;
  const H = 380;
  const padL = 44;
  const padR = 14;
  const padT = 26;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const data = closureTrend;
  const xs = data.map((_, i) => padL + (i / (data.length - 1)) * innerW);
  const vMin = 99.0;
  const vMax = 99.92;
  const py = (v: number) => padT + innerH - ((v - vMin) / (vMax - vMin)) * innerH;
  const ys = data.map((d) => py(d.closurePct));
  const path = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${ys[i].toFixed(2)}`).join(' ');
  const areaPath = `${path} L${xs[xs.length - 1].toFixed(2)} ${padT + innerH} L${xs[0].toFixed(2)} ${padT + innerH} Z`;

  const last = data[data.length - 1];
  const targetTopY = py(closureTargetHigh);
  const targetBotY = py(closureTargetLow);

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <Scale className="h-3.5 w-3.5 text-amber-400" />
            Daily balance closure
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            60-day trend vs target band {closureTargetLow.toFixed(1)}–{closureTargetHigh.toFixed(1)}%.
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          today <span className="text-emerald-300">{last.closurePct.toFixed(2)}%</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[340px] w-full">
        <defs>
          <linearGradient id="closure-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* y gridlines */}
        {[99.1, 99.3, 99.5, 99.7, 99.9].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={py(g)} y2={py(g)} stroke="#1a2542" />
            <text x={padL - 6} y={py(g) + 3} textAnchor="end" fontSize="9" fill="#475569">
              {g.toFixed(1)}
            </text>
          </g>
        ))}

        {/* target band */}
        <rect
          x={padL}
          y={targetTopY}
          width={innerW}
          height={Math.max(0, targetBotY - targetTopY)}
          fill="rgba(16,185,129,0.08)"
          stroke="rgba(16,185,129,0.35)"
          strokeDasharray="3 3"
        />
        <text x={W - padR - 4} y={targetTopY - 4} textAnchor="end" fontSize="9" fill="#34d399">
          target band
        </text>

        {/* area + line */}
        <path d={areaPath} fill="url(#closure-grad)" />
        <path d={path} fill="none" stroke="#fbbf24" strokeWidth="1.6" />
        <circle cx={xs[xs.length - 1]} cy={ys[ys.length - 1]} r="3.2" fill="#fbbf24" />

        {/* x labels */}
        {[0, 14, 29, 44, 59].map((i) => (
          <text
            key={i}
            x={padL + (i / (data.length - 1)) * innerW}
            y={H - padB + 14}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
          >
            d-{59 - i}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Net yield by unit
// ---------------------------------------------------------------------------
function UnitYieldPanel() {
  const W = 380;
  const rows = unitYields;
  const rowH = 40;
  const padL = 70;
  const padR = 20;
  const padT = 30;
  const padB = 24;
  const H = padT + rows.length * rowH + padB;
  const innerW = W - padL - padR;
  const vMin = 50;
  const vMax = 100;
  const px = (v: number) => padL + ((v - vMin) / (vMax - vMin)) * innerW;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            Net yield by unit
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Bars = actual %, marker = target.
          </div>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height: H }}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* x gridlines */}
        {[60, 70, 80, 90, 100].map((g) => (
          <g key={g}>
            <line x1={px(g)} x2={px(g)} y1={padT - 4} y2={H - padB} stroke="#1a2542" />
            <text x={px(g)} y={H - padB + 12} textAnchor="middle" fontSize="9" fill="#64748b">
              {g}
            </text>
          </g>
        ))}

        {rows.map((r, i) => {
          const yMid = padT + i * rowH + rowH / 2;
          const barTop = yMid - 9;
          const x0 = px(vMin);
          const x1 = px(r.yieldPct);
          const tx = px(r.targetPct);
          const delta = r.yieldPct - r.targetPct;
          const meet = delta >= 0;
          return (
            <g key={r.unit}>
              <text x={padL - 8} y={yMid + 3} textAnchor="end" fontSize="11" fill="#cbd5e1">
                {r.unit}
              </text>
              <rect x={x0} y={barTop} width={Math.max(0, x1 - x0)} height={18} fill={meet ? '#fbbf24' : '#f97316'} opacity="0.85" rx="1" />
              {/* target marker */}
              <line x1={tx} x2={tx} y1={barTop - 4} y2={barTop + 22} stroke="#22d3ee" strokeWidth="2" />
              <text x={tx} y={barTop - 6} textAnchor="middle" fontSize="9" fill="#22d3ee">
                t {r.targetPct.toFixed(1)}
              </text>
              <text
                x={x1 + 6}
                y={yMid + 3}
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={meet ? '#34d399' : '#fca5a5'}
              >
                {r.yieldPct.toFixed(1)}% ({fmtSigned(delta)})
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <LegendDot color="#fbbf24" label="meets target" />
        <LegendDot color="#f97316" label="under target" />
        <LegendDot color="#22d3ee" label="target line" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. Custody-transfer table
// ---------------------------------------------------------------------------
function CustodyTicketsPanel() {
  const { seedFor } = useQuarter();
  const custodyTickets = useMemo(
    () => buildCustodyTickets(seedFor(0xb411d)),
    [seedFor],
  );
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-400">
            <FileText className="h-3.5 w-3.5 text-amber-400" />
            Custody-transfer tickets
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Recent meter tickets with BS&W, temperature corrections, and clearance status.
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          {custodyTickets.filter((t) => t.status === 'flagged').length} flagged ·{' '}
          {custodyTickets.filter((t) => t.status === 'pending').length} pending
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11px]">
          <thead>
            <tr className="border-b border-ink-700 text-[10px] uppercase tracking-[0.15em] text-slate-500">
              <th className="px-2 py-1.5">Ticket</th>
              <th className="px-2 py-1.5">Stream</th>
              <th className="px-2 py-1.5">Partner</th>
              <th className="px-2 py-1.5 text-right">Gross (bbl)</th>
              <th className="px-2 py-1.5 text-right">BS&W %</th>
              <th className="px-2 py-1.5 text-right">Temp Δ</th>
              <th className="px-2 py-1.5 text-right">Net (bbl)</th>
              <th className="px-2 py-1.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {custodyTickets.map((t, i) => (
              <tr
                key={t.id}
                className={`border-b border-ink-800 ${i % 2 === 0 ? 'bg-ink-900/30' : ''}`}
              >
                <td className="px-2 py-1.5 font-mono text-slate-200">{t.id}</td>
                <td className="px-2 py-1.5 text-slate-300">{t.stream}</td>
                <td className="px-2 py-1.5 text-slate-400">{t.partner}</td>
                <td className="px-2 py-1.5 text-right font-mono text-slate-200">
                  {t.grossBbl.toLocaleString()}
                </td>
                <td className="px-2 py-1.5 text-right font-mono text-slate-300">
                  {t.bswPct.toFixed(2)}
                </td>
                <td className="px-2 py-1.5 text-right font-mono text-amber-300">
                  {t.tempCorrBbl.toLocaleString()}
                </td>
                <td className="px-2 py-1.5 text-right font-mono text-emerald-300">
                  {t.netBbl.toLocaleString()}
                </td>
                <td className="px-2 py-1.5">
                  <StatusPip status={t.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusPip({ status }: { status: CustodyStatus }) {
  const color = statusColor(status);
  const label = status === 'cleared' ? 'Cleared' : status === 'pending' ? 'Pending' : 'Flagged';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium"
      style={{
        borderColor: `${color}66`,
        background: `${color}1a`,
        color,
      }}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
