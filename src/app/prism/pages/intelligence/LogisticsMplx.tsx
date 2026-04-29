import { useMemo } from 'react';
import { Truck, Ship, Anchor, Train, Network } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  buildHeat,
  buildKpis,
  buildModeMix,
  buildOnTime,
  buildPipelineSchematic,
  buildRail,
  buildVessels,
  MODE_COLORS,
  STATUS_COLORS,
  utilizationColor,
  type HeatRow,
  type KpiSpark,
  type Mode,
  type ModeCostStack,
  type ModeSlice,
  type OnTimeSeries,
  type PipelineSchematic,
  type RailTrain,
  type Vessel,
} from './LogisticsMplx.data';

// ----------------------------------------------------------------------------
// Page
// ----------------------------------------------------------------------------

export function LogisticsMplx() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(11)), [seedFor]);
  const schematic = useMemo(() => buildPipelineSchematic(seedFor(23)), [seedFor]);
  const vessels = useMemo(() => buildVessels(seedFor(41)), [seedFor]);
  const rail = useMemo(() => buildRail(seedFor(53)), [seedFor]);
  const modeMix = useMemo(() => buildModeMix(), []);
  const heat = useMemo(() => buildHeat(seedFor(67)), [seedFor]);
  const onTime = useMemo(() => buildOnTime(seedFor(89)), [seedFor]);

  return (
    <PageScaffold
      title="Integrated Logistics & MPLX"
      subtitle="Pipeline, marine, rail, and truck flows aligned to refinery economics."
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

          <PipelineSchematicPanel schematic={schematic} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <VesselGanttPanel vessels={vessels} />
            </div>
            <RailTrackerPanel trains={rail.trains} mapW={rail.mapW} mapH={rail.mapH} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <ModeMixPanel slices={modeMix.slices} cost={modeMix.cost} />
            <div className="xl:col-span-2">
              <ConstraintHeatmapPanel rows={heat} />
            </div>
          </div>

          <OnTimeTrendPanel series={onTime} />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ----------------------------------------------------------------------------
// 1. KPI Strip
// ----------------------------------------------------------------------------

function KpiStrip({ kpis }: { kpis: KpiSpark[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiCard key={k.key} kpi={k} />
      ))}
    </div>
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

  // Sparkline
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

// ----------------------------------------------------------------------------
// 2. Pipeline Schematic
// ----------------------------------------------------------------------------

function PipelineSchematicPanel({ schematic }: { schematic: PipelineSchematic }) {
  const { width, height, nodes, edges } = schematic;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const kindStyle = (kind: string) => {
    switch (kind) {
      case 'refinery':
        return { fill: '#1a2542', stroke: '#fbbf24', textColor: '#fbbf24' };
      case 'export':
        return { fill: '#1a2542', stroke: '#22d3ee', textColor: '#22d3ee' };
      case 'terminal':
        return { fill: '#121b2e', stroke: '#a78bfa', textColor: '#c4b5fd' };
      case 'hub':
        return { fill: '#0e1626', stroke: '#33416d', textColor: '#cbd5e1' };
      default:
        return { fill: '#0e1626', stroke: '#33416d', textColor: '#cbd5e1' };
    }
  };

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-amber-300" />
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">MPLX Pipeline Network</div>
            <div className="text-[11px] text-slate-500">
              Major systems · live flow vs nameplate · edge color encodes utilization
            </div>
          </div>
        </div>
        <UtilLegend />
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
        width="100%"
        className="rounded-md bg-ink-950/60"
      >
        {/* subtle background grid */}
        {Array.from({ length: 11 }).map((_, i) => (
          <line
            key={`gv-${i}`}
            x1={(i / 10) * width}
            x2={(i / 10) * width}
            y1={0}
            y2={height}
            stroke="#121b2e"
            strokeWidth={1}
          />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <line
            key={`gh-${i}`}
            x1={0}
            x2={width}
            y1={(i / 5) * height}
            y2={(i / 5) * height}
            stroke="#121b2e"
            strokeWidth={1}
          />
        ))}

        {/* Edges */}
        {edges.map((e) => {
          const a = nodeMap.get(e.from);
          const b = nodeMap.get(e.to);
          if (!a || !b) return null;
          const util = e.flowKbpd / e.capacityKbpd;
          const color = utilizationColor(util);
          const strokeW = 1.5 + util * 4;
          // gentle curve via mid offset
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2 - 12;
          const labelX = mx;
          const labelY = my - 3;
          return (
            <g key={e.id}>
              <path
                d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
                fill="none"
                stroke={color}
                strokeOpacity={0.55}
                strokeWidth={strokeW + 4}
              />
              <path
                d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
                fill="none"
                stroke={color}
                strokeWidth={strokeW}
              />
              {/* flow direction marker */}
              <circle cx={mx} cy={my + 6} r={2.4} fill={color} />
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                fontSize="9"
                fill="#cbd5e1"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {e.label} · {e.flowKbpd}/{e.capacityKbpd} kbd · {(util * 100).toFixed(0)}%
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {nodes.map((n) => {
          const s = kindStyle(n.kind);
          const w = n.kind === 'refinery' ? 96 : n.kind === 'export' ? 92 : 78;
          const h = 32;
          return (
            <g key={n.id}>
              <rect
                x={n.x - w / 2}
                y={n.y - h / 2}
                width={w}
                height={h}
                rx={6}
                fill={s.fill}
                stroke={s.stroke}
                strokeWidth={1.4}
              />
              <text
                x={n.x}
                y={n.y - 2}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={600}
                fill={s.textColor}
              >
                {n.label}
              </text>
              {n.sub && (
                <text x={n.x} y={n.y + 10} textAnchor="middle" fontSize="8.5" fill="#64748b">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function UtilLegend() {
  const stops = [
    { color: '#22d3ee', label: '< 60%' },
    { color: '#fbbf24', label: '60-85%' },
    { color: '#f59e0b', label: '85-98%' },
    { color: '#ef4444', label: '> 98%' },
  ];
  return (
    <div className="flex items-center gap-3 text-[10px] text-slate-400">
      {stops.map((s) => (
        <span key={s.label} className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-5 rounded" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

// ----------------------------------------------------------------------------
// 3. Marine Vessel Schedule (Gantt)
// ----------------------------------------------------------------------------

function VesselGanttPanel({ vessels }: { vessels: Vessel[] }) {
  const days = 14;
  const W = 1100;
  const rowH = 30;
  const labelW = 230;
  const trackW = W - labelW;
  const dayPx = trackW / days;

  // group by berth, preserving order
  const berths: string[] = [];
  vessels.forEach((v) => {
    if (!berths.includes(v.berth)) berths.push(v.berth);
  });

  const H = berths.length * rowH + 36;

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Ship className="h-4 w-4 text-cyan-300" />
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Marine Vessel Schedule</div>
            <div className="text-[11px] text-slate-500">14-day berth window · demurrage clock per parcel</div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          {(['on-time', 'delayed', 'at-risk', 'discharging'] as Vessel['status'][]).map((s) => (
            <span key={s} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s] }} />
              {s}
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%">
        {/* day grid + headers */}
        {Array.from({ length: days + 1 }).map((_, i) => (
          <g key={`d-${i}`}>
            <line
              x1={labelW + i * dayPx}
              x2={labelW + i * dayPx}
              y1={28}
              y2={H}
              stroke="#121b2e"
              strokeWidth={1}
            />
            {i < days && (
              <text
                x={labelW + i * dayPx + 4}
                y={20}
                fontSize="10"
                fill="#64748b"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                D+{i}
              </text>
            )}
          </g>
        ))}

        {/* "now" line */}
        <line x1={labelW} x2={labelW} y1={28} y2={H} stroke="#fbbf24" strokeWidth={1.5} strokeDasharray="3 3" />
        <text x={labelW + 4} y={H - 4} fontSize="9" fill="#fbbf24">
          now
        </text>

        {berths.map((berth, ri) => {
          const y = 36 + ri * rowH;
          const rowVessels = vessels.filter((v) => v.berth === berth);
          return (
            <g key={berth}>
              <rect
                x={0}
                y={y}
                width={W}
                height={rowH - 4}
                fill={ri % 2 === 0 ? 'rgba(11,18,32,0.6)' : 'rgba(14,22,38,0.5)'}
              />
              <text x={10} y={y + 18} fontSize="11" fill="#cbd5e1" fontWeight={500}>
                {berth}
              </text>

              {rowVessels.map((v) => {
                const startDay = Math.max(0, v.etaDay);
                const endDay = Math.min(days, v.etaDay + v.durationDays);
                const x = labelW + startDay * dayPx;
                const w = Math.max(8, (endDay - startDay) * dayPx);
                const color = STATUS_COLORS[v.status] ?? '#22d3ee';
                const dem = v.demurrageRate * Math.max(0, v.laytimeUsedPct - 100) / 100;
                return (
                  <g key={v.id}>
                    <rect
                      x={x}
                      y={y + 4}
                      width={w}
                      height={rowH - 12}
                      rx={4}
                      fill={color}
                      fillOpacity={0.18}
                      stroke={color}
                      strokeWidth={1.2}
                    />
                    {/* status pip */}
                    <circle cx={x + 7} cy={y + rowH / 2} r={3} fill={color} />
                    <text
                      x={x + 14}
                      y={y + rowH / 2 + 3}
                      fontSize="10"
                      fill="#e2e8f0"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    >
                      {v.vessel} · {v.parcelKbbl}kb · {v.grade}
                    </text>
                    {/* demurrage clock pip when overdue */}
                    {v.laytimeUsedPct > 80 && (
                      <text
                        x={x + w - 4}
                        y={y + rowH / 2 + 3}
                        textAnchor="end"
                        fontSize="9"
                        fill={v.laytimeUsedPct > 100 ? '#ef4444' : '#f59e0b'}
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        ⏱ {v.laytimeUsedPct}%{dem > 0 ? ` · $${(dem / 1000).toFixed(0)}k/d` : ''}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 4. Rail Unit Train Tracker
// ----------------------------------------------------------------------------

function RailTrackerPanel({ trains, mapW, mapH }: { trains: RailTrain[]; mapW: number; mapH: number }) {
  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center gap-2">
        <Train className="h-4 w-4 text-violet-300" />
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Rail Unit Trains in Motion</div>
          <div className="text-[11px] text-slate-500">Origin → destination · ETA · crude grade</div>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${mapW} ${mapH}`}
        preserveAspectRatio="xMidYMid meet"
        width="100%"
        className="rounded-md bg-ink-950/60"
      >
        {/* very rough US outline as decorative path */}
        <path
          d="M40 80 L120 28 L260 18 L460 18 L660 30 L720 80 L700 160 L660 230 L580 280 L420 290 L320 290 L220 270 L150 240 L70 180 Z"
          fill="rgba(34,211,238,0.04)"
          stroke="#1a2542"
          strokeWidth={1.5}
        />
        {/* lat-long-ish gridlines */}
        {[80, 160, 240].map((y) => (
          <line key={`la-${y}`} x1={40} x2={720} y1={y} y2={y} stroke="#121b2e" strokeWidth={1} strokeDasharray="2 4" />
        ))}
        {[160, 280, 400, 540, 660].map((x) => (
          <line key={`lo-${x}`} x1={x} x2={x} y1={20} y2={290} stroke="#121b2e" strokeWidth={1} strokeDasharray="2 4" />
        ))}

        {/* routes */}
        {trains.map((t) => {
          const [x1, y1] = t.originXY;
          const [x2, y2] = t.destXY;
          return (
            <line
              key={`r-${t.id}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#a78bfa"
              strokeOpacity={0.35}
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          );
        })}

        {/* origins / destinations */}
        {trains.map((t) => (
          <g key={`pts-${t.id}`}>
            <circle cx={t.originXY[0]} cy={t.originXY[1]} r={3} fill="#475569" />
            <circle cx={t.destXY[0]} cy={t.destXY[1]} r={3} fill="#fbbf24" />
          </g>
        ))}

        {/* moving train pip */}
        {trains.map((t) => {
          const [x1, y1] = t.originXY;
          const [x2, y2] = t.destXY;
          const x = x1 + (x2 - x1) * t.progress;
          const y = y1 + (y2 - y1) * t.progress;
          const c = STATUS_COLORS[t.status] ?? '#a78bfa';
          return (
            <g key={`p-${t.id}`}>
              <circle cx={x} cy={y} r={6} fill={c} fillOpacity={0.25} />
              <circle cx={x} cy={y} r={3} fill={c} />
            </g>
          );
        })}

        {/* labels for destinations */}
        {Array.from(new Map(trains.map((t) => [t.destination, t.destXY])).entries()).map(([name, [x, y]]) => (
          <text
            key={`lbl-${name}`}
            x={x + 6}
            y={y + 3}
            fontSize="9"
            fill="#94a3b8"
            style={{ fontFamily: 'JetBrains Mono, monospace' }}
          >
            {name}
          </text>
        ))}
      </svg>

      <div className="mt-3 max-h-56 overflow-auto rounded-md border border-ink-700">
        <table className="w-full text-[11px]">
          <thead className="sticky top-0 bg-ink-900/90 text-slate-400">
            <tr className="text-left">
              <th className="px-2 py-1.5 font-medium">Train</th>
              <th className="px-2 py-1.5 font-medium">Origin → Dest</th>
              <th className="px-2 py-1.5 font-medium">Grade</th>
              <th className="px-2 py-1.5 font-medium">Cars</th>
              <th className="px-2 py-1.5 font-medium">ETA</th>
              <th className="px-2 py-1.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="font-mono text-slate-200">
            {trains.map((t) => (
              <tr key={t.id} className="border-t border-ink-800">
                <td className="px-2 py-1.5">UT-{t.id.replace('r-', '')}</td>
                <td className="px-2 py-1.5 text-slate-300">
                  {t.origin} <span className="text-slate-500">→</span> {t.destination}
                </td>
                <td className="px-2 py-1.5">{t.grade}</td>
                <td className="px-2 py-1.5">{t.carloads}</td>
                <td className="px-2 py-1.5">{t.etaHours.toFixed(1)}h</td>
                <td className="px-2 py-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px]"
                    style={{
                      color: STATUS_COLORS[t.status] ?? '#94a3b8',
                      borderColor: STATUS_COLORS[t.status] ?? '#94a3b8',
                      borderWidth: 1,
                      borderStyle: 'solid',
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: STATUS_COLORS[t.status] ?? '#94a3b8' }}
                    />
                    {t.status}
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

// ----------------------------------------------------------------------------
// 5. Mode Mix Donut + Cost Stack
// ----------------------------------------------------------------------------

function ModeMixPanel({ slices, cost }: { slices: ModeSlice[]; cost: ModeCostStack[] }) {
  const totalKbbl = slices.reduce((s, x) => s + x.totalKbbl, 0);
  const totalCost = slices.reduce((s, x) => s + x.totalKbbl * x.costPerBbl, 0);

  // Donut geometry
  const cx = 96;
  const cy = 96;
  const R = 72;
  const r = 44;
  let cursor = -Math.PI / 2;
  const arcs = slices.map((s) => {
    const a0 = cursor;
    const a1 = cursor + s.bblShare * Math.PI * 2;
    cursor = a1;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const x0 = cx + R * Math.cos(a0);
    const y0 = cy + R * Math.sin(a0);
    const x1 = cx + R * Math.cos(a1);
    const y1 = cy + R * Math.sin(a1);
    const xi0 = cx + r * Math.cos(a0);
    const yi0 = cy + r * Math.sin(a0);
    const xi1 = cx + r * Math.cos(a1);
    const yi1 = cy + r * Math.sin(a1);
    const d = `M${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1} L${xi1} ${yi1} A${r} ${r} 0 ${large} 0 ${xi0} ${yi0} Z`;
    return { mode: s.mode, d, share: s.bblShare };
  });

  // Cost stack — horizontal bars, one per mode, segmented by parts
  const stackW = 280;
  const stackH = 18;
  const maxStack = Math.max(...cost.map((c) => c.parts.reduce((s, p) => s + p.value, 0)));

  const ModeIcon = ({ mode }: { mode: Mode }) => {
    const c = MODE_COLORS[mode];
    const cls = 'h-3.5 w-3.5';
    if (mode === 'pipeline') return <Network className={cls} style={{ color: c }} />;
    if (mode === 'marine') return <Ship className={cls} style={{ color: c }} />;
    if (mode === 'rail') return <Train className={cls} style={{ color: c }} />;
    return <Truck className={cls} style={{ color: c }} />;
  };

  // Each stacked bar uses a palette derived from the mode color (steps of opacity).
  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center gap-2">
        <Anchor className="h-4 w-4 text-amber-300" />
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Mode Mix · Cost Decomposition</div>
          <div className="text-[11px] text-slate-500">Share of bbl moved · stacked $/bbl by component</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[200px,1fr]">
        <div>
          <svg viewBox="0 0 192 192" width="100%">
            {arcs.map((a) => (
              <path key={a.mode} d={a.d} fill={MODE_COLORS[a.mode]} fillOpacity={0.85} />
            ))}
            <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fill="#94a3b8">
              Total moved
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              fontSize="16"
              fill="#fbbf24"
              fontWeight={600}
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              {(totalKbbl / 1000).toFixed(2)} MMbbl
            </text>
          </svg>
          <div className="mt-2 grid grid-cols-2 gap-1 text-[11px]">
            {slices.map((s) => (
              <div key={s.mode} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ background: MODE_COLORS[s.mode] }} />
                <span className="capitalize text-slate-300">{s.mode}</span>
                <span className="ml-auto font-mono text-slate-400">{(s.bblShare * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between text-[11px] text-slate-400">
            <span>Cost stack ($/bbl, by component)</span>
            <span className="font-mono">total ${(totalCost / totalKbbl).toFixed(2)}/bbl</span>
          </div>
          <div className="space-y-2">
            {cost.map((row) => {
              const total = row.parts.reduce((s, p) => s + p.value, 0);
              let xCursor = 0;
              const palette = (i: number) => {
                const base = MODE_COLORS[row.mode];
                const ops = [0.95, 0.7, 0.5, 0.35];
                return { fill: base, opacity: ops[i % ops.length] };
              };
              return (
                <div key={row.mode} className="flex items-center gap-2">
                  <div className="flex w-16 items-center gap-1.5">
                    <ModeIcon mode={row.mode} />
                    <span className="text-[10px] capitalize text-slate-400">{row.mode}</span>
                  </div>
                  <svg viewBox={`0 0 ${stackW} ${stackH}`} width={stackW} height={stackH}>
                    <rect width={stackW} height={stackH} rx={3} fill="#0e1626" />
                    {row.parts.map((p, i) => {
                      const w = (p.value / maxStack) * stackW;
                      const { fill, opacity } = palette(i);
                      const r = (
                        <rect
                          key={p.label}
                          x={xCursor}
                          y={0}
                          width={w}
                          height={stackH}
                          fill={fill}
                          fillOpacity={opacity}
                        />
                      );
                      xCursor += w;
                      return r;
                    })}
                  </svg>
                  <div className="w-20 text-right font-mono text-[11px] text-slate-300">
                    ${total.toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500">
            {cost[0].parts.map((p, i) => (
              <span key={p.label} className="flex items-center gap-1">
                <span
                  className="h-1.5 w-3 rounded"
                  style={{ background: '#94a3b8', opacity: [0.95, 0.7, 0.5, 0.35][i] }}
                />
                {p.label} (slot {i + 1})
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 6. Constraint Heatmap
// ----------------------------------------------------------------------------

function ConstraintHeatmapPanel({ rows }: { rows: HeatRow[] }) {
  const W = 720;
  const labelW = 220;
  const cellW = (W - labelW) / 24;
  const rowH = 22;
  const H = rows.length * rowH + 28;

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Network className="h-4 w-4 text-amber-300" />
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Constraint Heatmap · Next 24h</div>
            <div className="text-[11px] text-slate-500">Utilization vs nameplate per pipeline / asset</div>
          </div>
        </div>
        <UtilLegend />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%">
        {/* hour headers */}
        {Array.from({ length: 24 }).map((_, h) => (
          <text
            key={`hh-${h}`}
            x={labelW + h * cellW + cellW / 2}
            y={14}
            textAnchor="middle"
            fontSize="9"
            fill="#64748b"
            style={{ fontFamily: 'JetBrains Mono, monospace' }}
          >
            {h.toString().padStart(2, '0')}
          </text>
        ))}

        {rows.map((r, ri) => {
          const y = 22 + ri * rowH;
          return (
            <g key={r.asset}>
              <text x={labelW - 8} y={y + 14} textAnchor="end" fontSize="10.5" fill="#cbd5e1">
                {r.asset}
              </text>
              <text
                x={labelW - 8}
                y={y + 14 + 1}
                textAnchor="end"
                fontSize="9"
                fill="#475569"
                dy={-0}
              >
                {/* No-op secondary, kept for layout symmetry */}
              </text>
              {r.hours.map((u, hi) => {
                const c = utilizationColor(u);
                const opacity = Math.max(0.18, Math.min(1, u));
                return (
                  <rect
                    key={`${r.asset}-${hi}`}
                    x={labelW + hi * cellW + 1}
                    y={y + 1}
                    width={cellW - 2}
                    height={rowH - 4}
                    fill={c}
                    fillOpacity={opacity}
                    rx={2}
                  >
                    <title>
                      {r.asset} h{hi} · util {(u * 100).toFixed(0)}% · cap {r.capacityKbpd} kbd
                    </title>
                  </rect>
                );
              })}
              {/* capacity tag */}
              <text
                x={W - 4}
                y={y + 14}
                textAnchor="end"
                fontSize="9"
                fill="#475569"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {r.capacityKbpd} kbd
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ----------------------------------------------------------------------------
// 7. On-Time Performance Trend
// ----------------------------------------------------------------------------

function OnTimeTrendPanel({ series }: { series: OnTimeSeries[] }) {
  const W = 1100;
  const H = 220;
  const padL = 36;
  const padB = 24;
  const padT = 12;
  const trackW = W - padL - 8;
  const trackH = H - padT - padB;

  const yMin = 70;
  const yMax = 100;
  const yScale = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * trackH;
  const xScale = (i: number) => padL + (i / 59) * trackW;

  const target = series[0]?.target ?? 95;

  const ModeIcon = ({ mode }: { mode: Mode }) => {
    const cls = 'h-3 w-3';
    const c = MODE_COLORS[mode];
    if (mode === 'pipeline') return <Network className={cls} style={{ color: c }} />;
    if (mode === 'marine') return <Ship className={cls} style={{ color: c }} />;
    if (mode === 'rail') return <Train className={cls} style={{ color: c }} />;
    return <Truck className={cls} style={{ color: c }} />;
  };

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-amber-300" />
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">On-Time Performance · 60d</div>
            <div className="text-[11px] text-slate-500">Daily on-time % by mode vs target band</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          {series.map((s) => (
            <span key={s.mode} className="flex items-center gap-1.5 text-slate-300">
              <ModeIcon mode={s.mode} />
              <span className="capitalize">{s.mode}</span>
              <span className="font-mono text-slate-400">
                {s.current.toFixed(1)}% / tgt {s.target}%
              </span>
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect x={padL} y={padT} width={trackW} height={trackH} fill="rgba(7,11,20,0.4)" />

        {/* gridlines */}
        {[75, 80, 85, 90, 95, 100].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - 8} y1={yScale(g)} y2={yScale(g)} stroke="#1a2542" strokeWidth={1} />
            <text x={padL - 4} y={yScale(g) + 3} textAnchor="end" fontSize="9" fill="#64748b">
              {g}%
            </text>
          </g>
        ))}

        {/* target band */}
        <rect
          x={padL}
          y={yScale(target + 2)}
          width={trackW}
          height={Math.max(0, yScale(target - 2) - yScale(target + 2))}
          fill="#10b981"
          fillOpacity={0.06}
        />
        <line
          x1={padL}
          x2={W - 8}
          y1={yScale(target)}
          y2={yScale(target)}
          stroke="#10b981"
          strokeOpacity={0.6}
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        {/* x ticks */}
        {[0, 15, 30, 45, 59].map((i) => (
          <g key={`t-${i}`}>
            <line x1={xScale(i)} x2={xScale(i)} y1={H - padB} y2={H - padB + 4} stroke="#33416d" />
            <text
              x={xScale(i)}
              y={H - padB + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#64748b"
              style={{ fontFamily: 'JetBrains Mono, monospace' }}
            >
              D-{59 - i}
            </text>
          </g>
        ))}

        {/* lines */}
        {series.map((s) => {
          const path = s.series
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${xScale(i).toFixed(2)} ${yScale(v).toFixed(2)}`)
            .join(' ');
          const last = s.series[s.series.length - 1];
          return (
            <g key={s.mode}>
              <path d={path} fill="none" stroke={MODE_COLORS[s.mode]} strokeWidth={1.6} />
              <circle cx={xScale(59)} cy={yScale(last)} r={3} fill={MODE_COLORS[s.mode]} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
