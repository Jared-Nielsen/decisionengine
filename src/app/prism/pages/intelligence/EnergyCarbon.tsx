import { useMemo } from 'react';
import {
  Battery,
  Flame,
  Leaf,
  ThermometerSun,
  Zap,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import {
  buildKpis,
  buildSankey,
  buildFuelMix,
  buildHeatmap,
  buildCarbon,
  buildLevers,
  buildFurnaces,
  FUEL_COLORS,
  FUEL_LABELS,
  STATUS_COLOR,
  HEATMAP_UNITS,
  HEATMAP_DAYS,
  fmtUsd,
  fmtTons,
  type Kpi,
  type FuelType,
  type FuelMixPoint,
  type HeatmapCell,
  type CarbonPoint,
  type LeverRow,
  type FurnacePoint,
} from './EnergyCarbon.data';

const FUEL_ORDER: FuelType[] = ['RFG', 'NG', 'FuelOil', 'Electricity'];

// =============================================================================
// Voice tour steps
// -----------------------------------------------------------------------------
// See MarginIntelligence.tsx for the canonical pattern. To extend tour
// coverage to another lens, copy this block, retag the viz containers with
// `data-voice-tour="<id>"`, and drop a <VoiceTourButton/> next to the title.
// =============================================================================
const ENERGY_CARBON_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="energy-kpis"]',
    title: 'Site energy + carbon KPIs',
    narration:
      'Six headline metrics roll up the site energy footprint: total firing rate, electricity draw, scope-one and scope-two emissions, fuel-mix shift, and the cost-of-carbon shadow price. Each card plots a thirty-day spark for trend.',
  },
  {
    selector: '[data-voice-tour="energy-sankey"]',
    title: 'Site energy flow Sankey',
    narration:
      'A four-fuel left column flows into right-side consumers. Strip width represents MMBTU per hour, so the thickest streams are where energy and carbon actually concentrate. Use this to spot which units dominate firing.',
  },
  {
    selector: '[data-voice-tour="energy-fuelmix"]',
    title: 'Fuel mix · 30-day stacked',
    narration:
      'Stacked area of percent share by fuel type over the last thirty days. Refinery fuel-gas substitution against natural gas, fuel oil, and grid power is visible as the bands swap dominance day to day.',
  },
  {
    selector: '[data-voice-tour="energy-heatmap"]',
    title: 'Energy intensity heatmap',
    narration:
      'Per-unit deviation from target energy intensity, in kilo-BTU per barrel, by twelve-hour shift. Green cells are running below target; amber and red flag shifts that wasted energy and need root-cause review.',
  },
  {
    selector: '[data-voice-tour="energy-carbon"]',
    title: 'Carbon trajectory · Scope 1+2',
    narration:
      'Ninety-day daily emissions totals against the dashed target line and an uncertainty band. The readout in the corner tells you whether the site is currently ahead of or behind the carbon plan in tonnes per day.',
  },
  {
    selector: '[data-voice-tour="energy-levers"]',
    title: 'Top efficiency levers',
    narration:
      'Tornado of dollar savings per year from each identified energy lever, with the carbon-equivalent reduction shown in green. Difficulty pills and payback periods help triage which projects to launch first.',
  },
  {
    selector: '[data-voice-tour="energy-furnaces"]',
    title: 'Furnace efficiency vs firing rate',
    narration:
      'Bubble plot of every fired heater. Firing rate on the x-axis, thermal efficiency on the y, bubble size proportional to duty. Anything below the eighty-percent line lands in the danger zone and is a candidate for cleaning or retubing.',
  },
];

export function EnergyCarbon() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(11)), [seedFor]);
  const sankey = useMemo(() => buildSankey(seedFor(23)), [seedFor]);
  const fuelMix = useMemo(() => buildFuelMix(seedFor(41)), [seedFor]);
  const heatmap = useMemo(() => buildHeatmap(seedFor(59)), [seedFor]);
  const carbon = useMemo(() => buildCarbon(seedFor(73)), [seedFor]);
  const levers = useMemo(() => buildLevers(), []);
  const furnaces = useMemo(() => buildFurnaces(seedFor(89)), [seedFor]);

  return (
    <PageScaffold
      title="Energy & Carbon Intelligence"
      subtitle="Live energy balance, carbon attribution, and dollar-valued efficiency levers."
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
            <VoiceTourButton steps={ENERGY_CARBON_TOUR_STEPS} />
          </div>

          <div data-voice-tour="energy-kpis">
            <KpiStrip items={kpis} />
          </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="energy-sankey" className="xl:col-span-2">
            <SankeyPanel nodes={sankey.nodes} links={sankey.links} />
          </div>
          <div data-voice-tour="energy-fuelmix">
            <FuelMixPanel data={fuelMix} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="energy-heatmap" className="xl:col-span-2">
            <HeatmapPanel cells={heatmap} />
          </div>
          <div data-voice-tour="energy-carbon">
            <CarbonPanel data={carbon} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="energy-levers" className="xl:col-span-2">
            <LeversPanel rows={levers} />
          </div>
          <div data-voice-tour="energy-furnaces">
            <FurnacePanel rows={furnaces} />
          </div>
        </div>
        </motion.div>
      </AnimatePresence>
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
    k.icon === 'zap'
      ? Zap
      : k.icon === 'battery'
      ? Battery
      : k.icon === 'leaf'
      ? Leaf
      : k.icon === 'flame'
      ? Flame
      : ThermometerSun;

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

  // Sparkline path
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
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${trendColor}`}
        >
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
// SANKEY (energy flow)
// ============================================================================

interface SankeyProps {
  nodes: ReturnType<typeof buildSankey>['nodes'];
  links: ReturnType<typeof buildSankey>['links'];
}

function SankeyPanel({ nodes, links }: SankeyProps) {
  const W = 1000;
  const H = 480;
  const colX = [120, 880]; // x of node start
  const nodeW = 14;

  const left = nodes.filter((n) => n.col === 0);
  const right = nodes.filter((n) => n.col === 1);

  const totalLeft = left.reduce((s, n) => s + n.totalMmbtuHr, 0) || 1;

  // Compute strip offsets per node so links stack neatly.
  const offsetsOut = new Map<string, number>();
  const offsetsIn = new Map<string, number>();
  // Node-side total (we already have it on the node but store mutable counters).
  const cursor = (id: string, kind: 'in' | 'out') => {
    const map = kind === 'in' ? offsetsIn : offsetsOut;
    const v = map.get(id) ?? 0;
    return { v, set: (next: number) => map.set(id, next) };
  };

  // Build a render-ready link list with x/y positions.
  const sortedLinks = [...links].sort((a, b) => {
    if (a.from === b.from) {
      return a.to.localeCompare(b.to);
    }
    return a.from.localeCompare(b.from);
  });

  const drawnLinks = sortedLinks.map((l, i) => {
    const fromNode = nodes.find((n) => n.id === l.from)!;
    const toNode = nodes.find((n) => n.id === l.to)!;
    const fromTotal = fromNode.totalMmbtuHr || 1;
    const toTotal = toNode.totalMmbtuHr || 1;
    const thicknessFrom = (l.mmbtuHr / fromTotal) * fromNode.height;
    const thicknessTo = (l.mmbtuHr / toTotal) * toNode.height;

    const cFrom = cursor(l.from, 'out');
    const cTo = cursor(l.to, 'in');
    const yFrom = fromNode.y + cFrom.v + thicknessFrom / 2;
    const yTo = toNode.y + cTo.v + thicknessTo / 2;
    cFrom.set(cFrom.v + thicknessFrom);
    cTo.set(cTo.v + thicknessTo);

    const x1 = colX[0] + nodeW;
    const x2 = colX[1];
    const cx1 = x1 + (x2 - x1) * 0.5;
    const cx2 = x1 + (x2 - x1) * 0.5;
    const path = `M${x1},${yFrom} C${cx1},${yFrom} ${cx2},${yTo} ${x2},${yTo}`;
    const thickness = (thicknessFrom + thicknessTo) / 2;
    return {
      key: `${l.from}->${l.to}-${i}`,
      path,
      stroke: FUEL_COLORS[l.fuel],
      thickness: Math.max(1, thickness),
      mmbtuHr: l.mmbtuHr,
      fuel: l.fuel,
    };
  });

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Site energy flow · MMBTU/hr
          </div>
          <div className="text-[11px] text-slate-500">
            Fuels (left) → consumers (right). Strip width is energy throughput.
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          total {Math.round(totalLeft).toLocaleString()} MMBTU/hr
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Strips */}
        {drawnLinks.map((l) => (
          <path
            key={l.key}
            d={l.path}
            stroke={l.stroke}
            strokeWidth={l.thickness}
            strokeOpacity="0.32"
            fill="none"
          />
        ))}

        {/* Left nodes (fuels) */}
        {left.map((n) => (
          <g key={n.id}>
            <rect
              x={colX[0]}
              y={n.y}
              width={nodeW}
              height={n.height}
              fill={FUEL_COLORS[fuelKindFromId(n.id)]}
              opacity="0.9"
              rx={2}
            />
            <text
              x={colX[0] - 8}
              y={n.y + n.height / 2 - 4}
              textAnchor="end"
              fill="#e2e8f0"
              fontSize="12"
              fontWeight={600}
            >
              {n.label}
            </text>
            <text
              x={colX[0] - 8}
              y={n.y + n.height / 2 + 10}
              textAnchor="end"
              fill="#64748b"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.round(n.totalMmbtuHr)} MMBTU/hr
            </text>
          </g>
        ))}

        {/* Right nodes (consumers) */}
        {right.map((n) => (
          <g key={n.id}>
            <rect
              x={colX[1]}
              y={n.y}
              width={nodeW}
              height={n.height}
              fill="#475569"
              opacity="0.85"
              rx={2}
            />
            <text x={colX[1] + nodeW + 8} y={n.y + n.height / 2 - 4} fill="#e2e8f0" fontSize="12">
              {n.label}
            </text>
            <text
              x={colX[1] + nodeW + 8}
              y={n.y + n.height / 2 + 10}
              fill="#64748b"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.round(n.totalMmbtuHr)} MMBTU/hr · {n.sub ?? ''}
            </text>
          </g>
        ))}
      </svg>

      <FuelLegend />
    </div>
  );
}

function fuelKindFromId(id: string): FuelType {
  if (id === 'f-rfg') return 'RFG';
  if (id === 'f-ng') return 'NG';
  if (id === 'f-oil') return 'FuelOil';
  return 'Electricity';
}

function FuelLegend() {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
      {FUEL_ORDER.map((f) => (
        <span key={f} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3 rounded-sm"
            style={{ background: FUEL_COLORS[f] }}
          />
          {FUEL_LABELS[f]}
        </span>
      ))}
    </div>
  );
}

// ============================================================================
// FUEL MIX (stacked area, 30 days)
// ============================================================================

function FuelMixPanel({ data }: { data: FuelMixPoint[] }) {
  const W = 600;
  const H = 320;
  const padL = 36;
  const padR = 8;
  const padT = 12;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = data.length;
  const x = (i: number) => padL + (i / (n - 1)) * innerW;
  const y = (frac: number) => padT + (1 - frac) * innerH; // 0..1 from bottom

  // Build cumulative points per fuel (bottom→top order: RFG, NG, FuelOil, Electricity)
  const cum: number[][] = data.map(() => [0]);
  data.forEach((p, i) => {
    let acc = 0;
    FUEL_ORDER.forEach((f) => {
      acc += p.parts[f];
      cum[i].push(acc);
    });
  });

  const layerPath = (idx: number): string => {
    // top boundary is cum[i][idx+1], bottom is cum[i][idx]
    let top = '';
    for (let i = 0; i < n; i++) {
      top += `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(cum[i][idx + 1]).toFixed(2)} `;
    }
    let bot = '';
    for (let i = n - 1; i >= 0; i--) {
      bot += `L${x(i).toFixed(2)} ${y(cum[i][idx]).toFixed(2)} `;
    }
    return `${top}${bot}Z`;
  };

  const last = data[data.length - 1].parts;

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Fuel mix · 30-day stacked
          </div>
          <div className="text-[11px] text-slate-500">% of total firing energy by fuel type</div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          today RFG {(last.RFG * 100).toFixed(0)}%
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-72 w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line
              x1={padL}
              x2={W - padR}
              y1={y(g)}
              y2={y(g)}
              stroke="#1a2542"
              strokeWidth="1"
            />
            <text
              x={padL - 6}
              y={y(g) + 3}
              fill="#475569"
              fontSize="9"
              textAnchor="end"
              fontFamily="JetBrains Mono, monospace"
            >
              {(g * 100).toFixed(0)}%
            </text>
          </g>
        ))}
        {FUEL_ORDER.map((f, idx) => (
          <path key={f} d={layerPath(idx)} fill={FUEL_COLORS[f]} fillOpacity="0.78" />
        ))}
        {/* X axis ticks */}
        {[0, 7, 14, 21, 29].map((d) => (
          <text
            key={d}
            x={x(d)}
            y={H - 8}
            fill="#475569"
            fontSize="9"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            d-{29 - d}
          </text>
        ))}
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
        {FUEL_ORDER.map((f) => (
          <div key={f} className="flex items-center justify-between rounded bg-ink-800/50 px-2 py-1">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="inline-block h-2.5 w-3 rounded-sm" style={{ background: FUEL_COLORS[f] }} />
              {FUEL_LABELS[f]}
            </span>
            <span className="font-mono text-slate-200">
              {(last[f] * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// HEATMAP (energy intensity deviation)
// ============================================================================

function HeatmapPanel({ cells }: { cells: HeatmapCell[] }) {
  const cellW = 30;
  const cellH = 28;
  const padL = 90;
  const padT = 30;
  const padB = 28;
  const padR = 12;
  const W = padL + cellW * HEATMAP_DAYS + padR;
  const H = padT + cellH * HEATMAP_UNITS.length + padB;

  // Color scale: -4 (good, emerald) ... 0 (slate) ... +4 (danger amber→rose)
  const color = (dev: number) => {
    const clamp = Math.max(-4, Math.min(4, dev));
    if (clamp <= 0) {
      const t = (clamp + 4) / 4; // 0..1 from -4 to 0
      // emerald (#10b981) → slate (#33416d)
      const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);
      const r = lerp(0x10, 0x33);
      const g = lerp(0xb9, 0x41);
      const b = lerp(0x81, 0x6d);
      return `rgb(${r},${g},${b})`;
    }
    const t = clamp / 4;
    // slate → amber (#f59e0b) → rose (#ef4444)
    if (t < 0.5) {
      const tt = t / 0.5;
      const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
      return `rgb(${lerp(0x33, 0xf5)},${lerp(0x41, 0x9e)},${lerp(0x6d, 0x0b)})`;
    } else {
      const tt = (t - 0.5) / 0.5;
      const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
      return `rgb(${lerp(0xf5, 0xef)},${lerp(0x9e, 0x44)},${lerp(0x0b, 0x44)})`;
    }
  };

  const cellByKey = new Map<string, HeatmapCell>();
  cells.forEach((c) => cellByKey.set(`${c.unit}|${c.shift}`, c));

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Energy intensity heatmap
          </div>
          <div className="text-[11px] text-slate-500">
            Deviation from target kBTU/bbl · last {HEATMAP_DAYS} shifts (12-hr)
          </div>
        </div>
        <Legend />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMid meet" className="w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Column headers */}
        {Array.from({ length: HEATMAP_DAYS }).map((_, s) => (
          <text
            key={s}
            x={padL + s * cellW + cellW / 2}
            y={padT - 8}
            fill="#64748b"
            fontSize="9"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            S{s + 1}
          </text>
        ))}

        {/* Rows */}
        {HEATMAP_UNITS.map((u, r) => (
          <g key={u}>
            <text
              x={padL - 8}
              y={padT + r * cellH + cellH / 2 + 4}
              fill="#cbd5e1"
              fontSize="11"
              textAnchor="end"
            >
              {u}
            </text>
            {Array.from({ length: HEATMAP_DAYS }).map((_, s) => {
              const c = cellByKey.get(`${u}|${s}`);
              if (!c) return null;
              return (
                <g key={s}>
                  <rect
                    x={padL + s * cellW + 1}
                    y={padT + r * cellH + 1}
                    width={cellW - 2}
                    height={cellH - 2}
                    fill={color(c.deviation)}
                    rx={3}
                  >
                    <title>{`${u} · S${s + 1}: ${c.deviation > 0 ? '+' : ''}${c.deviation.toFixed(1)} kBTU/bbl`}</title>
                  </rect>
                  <text
                    x={padL + s * cellW + cellW / 2}
                    y={padT + r * cellH + cellH / 2 + 3}
                    fill="rgba(7,11,20,0.7)"
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {c.deviation > 0 ? '+' : ''}
                    {c.deviation.toFixed(1)}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex items-center gap-2 text-[10px] text-slate-500">
      <span>under</span>
      <span className="inline-block h-3 w-4 rounded" style={{ background: '#10b981' }} />
      <span className="inline-block h-3 w-4" style={{ background: '#33416d' }} />
      <span className="inline-block h-3 w-4" style={{ background: '#f59e0b' }} />
      <span className="inline-block h-3 w-4 rounded" style={{ background: '#ef4444' }} />
      <span>over</span>
    </div>
  );
}

// ============================================================================
// CARBON TRAJECTORY
// ============================================================================

function CarbonPanel({ data }: { data: CarbonPoint[] }) {
  const W = 600;
  const H = 320;
  const padL = 44;
  const padR = 10;
  const padT = 12;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = data.length;

  const totals = data.map((d) => d.scope1 + d.scope2);
  const targets = data.map((d) => d.target);
  const upper = data.map((d, i) => targets[i] + d.band);
  const lower = data.map((d, i) => targets[i] - d.band);

  const yMin = Math.min(...lower, ...totals) * 0.97;
  const yMax = Math.max(...upper, ...totals) * 1.03;

  const x = (i: number) => padL + (i / (n - 1)) * innerW;
  const y = (v: number) => padT + (1 - (v - yMin) / Math.max(1, yMax - yMin)) * innerH;

  const totalPath = totals
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(' ');
  const scope1Path = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(d.scope1).toFixed(2)}`)
    .join(' ');
  const targetPath = targets
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(' ');
  const bandTop = upper
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(' ');
  const bandBot = lower
    .map((v, i) => `L${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .reverse()
    .join(' ');
  const bandPath = `${bandTop} ${bandBot} Z`;

  const last = data[data.length - 1];
  const lastTotal = last.scope1 + last.scope2;
  const lastDelta = lastTotal - last.target;
  const ahead = lastDelta < 0;

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Carbon trajectory · Scope 1+2
          </div>
          <div className="text-[11px] text-slate-500">90-day daily emissions vs target</div>
        </div>
        <div className="text-right font-mono text-[11px]">
          <div className={ahead ? 'text-emerald-300' : 'text-rose-300'}>
            {ahead ? '−' : '+'}
            {Math.abs(lastDelta).toLocaleString()} t/d vs target
          </div>
          <div className="text-slate-500">today {lastTotal.toLocaleString()} t/d</div>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-72 w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Gridlines */}
        {[0.25, 0.5, 0.75].map((g) => {
          const yy = padT + g * innerH;
          return (
            <line key={g} x1={padL} x2={W - padR} y1={yy} y2={yy} stroke="#1a2542" />
          );
        })}
        {/* Y-axis ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const v = yMin + (1 - g) * (yMax - yMin);
          return (
            <text
              key={g}
              x={padL - 6}
              y={padT + g * innerH + 3}
              fill="#475569"
              fontSize="9"
              textAnchor="end"
              fontFamily="JetBrains Mono, monospace"
            >
              {Math.round(v / 100) / 10}k
            </text>
          );
        })}
        {/* X axis */}
        {[0, 30, 60, 89].map((d) => (
          <text
            key={d}
            x={x(d)}
            y={H - 8}
            fill="#475569"
            fontSize="9"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            d-{89 - d}
          </text>
        ))}
        {/* Uncertainty band */}
        <path d={bandPath} fill="rgba(251, 191, 36, 0.10)" />
        {/* Target dashed */}
        <path d={targetPath} fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.85" />
        {/* Scope 1 underlay */}
        <path d={scope1Path} fill="none" stroke="rgba(34, 211, 238, 0.55)" strokeWidth="1.2" />
        {/* Total */}
        <path d={totalPath} fill="none" stroke="#22d3ee" strokeWidth="1.8" />
        {/* Last point */}
        <circle cx={x(n - 1)} cy={y(lastTotal)} r="3.5" fill="#22d3ee" />
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 bg-accent-400" /> Scope 1+2 actual
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 bg-accent-400 opacity-50" /> Scope 1
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-5 border-t border-dashed border-amber-400" />
          Target
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-amber-400/20" /> Uncertainty
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// LEVERS TORNADO
// ============================================================================

function LeversPanel({ rows }: { rows: LeverRow[] }) {
  const sorted = [...rows].sort((a, b) => b.savingsUsdPerYr - a.savingsUsdPerYr);
  const maxUsd = Math.max(...sorted.map((r) => r.savingsUsdPerYr));
  const maxT = Math.max(...sorted.map((r) => r.savingsTPerYr));
  const totalUsd = sorted.reduce((s, r) => s + r.savingsUsdPerYr, 0);
  const totalT = sorted.reduce((s, r) => s + r.savingsTPerYr, 0);

  return (
    <div className="panel p-3">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Top efficiency levers
          </div>
          <div className="text-[11px] text-slate-500">
            Ranked by annualized $ savings · CO2-equivalent on right
          </div>
        </div>
        <div className="text-right font-mono text-[11px]">
          <div className="text-amber-300">{fmtUsd(totalUsd)}/yr</div>
          <div className="text-slate-500">{fmtTons(totalT)}/yr CO2e</div>
        </div>
      </div>
      <div className="space-y-1.5">
        {sorted.map((r) => (
          <LeverRowItem key={r.key} row={r} maxUsd={maxUsd} maxT={maxT} />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-4 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-amber-400" /> $ saved /yr
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-3 rounded-sm bg-emerald-400" /> CO2 t /yr
        </span>
      </div>
    </div>
  );
}

function LeverRowItem({
  row,
  maxUsd,
  maxT,
}: {
  row: LeverRow;
  maxUsd: number;
  maxT: number;
}) {
  const usdPct = (row.savingsUsdPerYr / maxUsd) * 100;
  const tPct = (row.savingsTPerYr / maxT) * 100;
  const diffPill =
    row.difficulty === 'low'
      ? 'border-emerald-400/30 text-emerald-300'
      : row.difficulty === 'med'
      ? 'border-amber-400/30 text-amber-300'
      : 'border-rose-400/30 text-rose-300';

  return (
    <div className="grid grid-cols-12 items-center gap-2 rounded-md bg-ink-800/35 px-2 py-1.5 text-[11px]">
      <div className="col-span-3 flex flex-col">
        <span className="truncate text-slate-100">{row.label}</span>
        <span className="truncate text-[10px] text-slate-500">{row.unit}</span>
      </div>
      <div className="col-span-4 flex items-center gap-2">
        <div className="h-2 flex-1 rounded-sm bg-ink-700">
          <div className="h-2 rounded-sm bg-amber-400" style={{ width: `${usdPct}%` }} />
        </div>
        <span className="w-16 text-right font-mono text-amber-200">
          {fmtUsd(row.savingsUsdPerYr)}
        </span>
      </div>
      <div className="col-span-3 flex items-center gap-2">
        <div className="h-2 flex-1 rounded-sm bg-ink-700">
          <div className="h-2 rounded-sm bg-emerald-400/80" style={{ width: `${tPct}%` }} />
        </div>
        <span className="w-12 text-right font-mono text-emerald-200">
          {fmtTons(row.savingsTPerYr)}
        </span>
      </div>
      <div className="col-span-2 flex items-center justify-end gap-1.5">
        <span
          className={`inline-flex rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${diffPill}`}
        >
          {row.difficulty}
        </span>
        <span className="font-mono text-[10px] text-slate-400">{row.payback}</span>
      </div>
    </div>
  );
}

// ============================================================================
// FURNACE EFFICIENCY SCATTER
// ============================================================================

function FurnacePanel({ rows }: { rows: FurnacePoint[] }) {
  const W = 600;
  const H = 320;
  const padL = 44;
  const padR = 12;
  const padT = 16;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xMin = 40;
  const xMax = 100;
  const yMin = 70;
  const yMax = 92;

  const x = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * innerW;
  const y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;

  const maxDuty = Math.max(...rows.map((r) => r.duty));
  const radius = (duty: number) => 6 + (duty / maxDuty) * 14;

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">
            Furnace efficiency vs firing rate
          </div>
          <div className="text-[11px] text-slate-500">
            Bubble size = duty (MMBTU/hr). Below 80% efficiency flagged.
          </div>
        </div>
        <div className="font-mono text-[11px] text-slate-400">{rows.length} fired heaters</div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-72 w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Danger zone < 80% efficiency */}
        <rect
          x={padL}
          y={y(80)}
          width={innerW}
          height={Math.max(0, padT + innerH - y(80))}
          fill="rgba(239, 68, 68, 0.06)"
        />
        {/* Target line at 85% */}
        <line
          x1={padL}
          x2={padL + innerW}
          y1={y(85)}
          y2={y(85)}
          stroke="#10b981"
          strokeOpacity="0.6"
          strokeDasharray="4 4"
        />
        <text x={padL + innerW - 4} y={y(85) - 4} fill="#10b981" fontSize="9" textAnchor="end">
          target 85%
        </text>
        {/* Gridlines */}
        {[75, 80, 85, 90].map((v) => (
          <g key={v}>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={y(v)}
              y2={y(v)}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <text
              x={padL - 6}
              y={y(v) + 3}
              fill="#475569"
              fontSize="9"
              textAnchor="end"
              fontFamily="JetBrains Mono, monospace"
            >
              {v}%
            </text>
          </g>
        ))}
        {[50, 70, 90].map((v) => (
          <g key={v}>
            <line
              x1={x(v)}
              x2={x(v)}
              y1={padT}
              y2={padT + innerH}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <text
              x={x(v)}
              y={H - 14}
              fill="#475569"
              fontSize="9"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {v}%
            </text>
          </g>
        ))}
        <text
          x={padL + innerW / 2}
          y={H - 2}
          fill="#64748b"
          fontSize="10"
          textAnchor="middle"
        >
          firing rate (% capacity)
        </text>
        <text
          x={12}
          y={padT + innerH / 2}
          fill="#64748b"
          fontSize="10"
          textAnchor="middle"
          transform={`rotate(-90, 12, ${padT + innerH / 2})`}
        >
          efficiency (%)
        </text>

        {/* Bubbles */}
        {rows.map((r) => (
          <g key={r.id}>
            <circle
              cx={x(r.firingRate)}
              cy={y(r.efficiency)}
              r={radius(r.duty)}
              fill={STATUS_COLOR[r.status]}
              fillOpacity="0.22"
              stroke={STATUS_COLOR[r.status]}
              strokeWidth="1.4"
            />
            <text
              x={x(r.firingRate)}
              y={y(r.efficiency) + 3}
              fill="#e2e8f0"
              fontSize="9"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {r.id}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px]">
        {rows.slice(0, 3).map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded bg-ink-800/50 px-2 py-1">
            <span className="text-slate-300">{r.id} · {r.unit}</span>
            <span className="font-mono" style={{ color: STATUS_COLOR[r.status] }}>
              {r.efficiency}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
