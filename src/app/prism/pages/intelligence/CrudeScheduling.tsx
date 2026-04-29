import { useMemo, useState } from 'react';
import {
  Anchor,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Droplet,
  Gauge,
  Layers,
  LineChart,
  Minus,
  Ship,
  Train,
  TrendingUp,
  Waves,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  GRADE_COLORS,
  STATUS_COLORS,
  buildFlow,
  buildKpis,
  buildRail,
  buildScenarios,
  buildSlate,
  buildSpreads,
  buildVessels,
  buildWaterfall,
  type CrudeGrade,
  type FlowGraph,
  type FlowLink,
  type FlowNode,
  type KpiSpark,
  type RailTrain,
  type ScenarioCol,
  type SlatePoint,
  type SpreadSeries,
  type VesselArrival,
  type WaterfallStep,
} from './CrudeScheduling.data';

// =============================================================================
// Page
// =============================================================================
export function CrudeScheduling() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(7)), [seedFor]);
  const flow = useMemo(() => buildFlow(seedFor(17)), [seedFor]);
  const vessels = useMemo(() => buildVessels(seedFor(31)), [seedFor]);
  const slate = useMemo(() => buildSlate(seedFor(53)), [seedFor]);
  const waterfall = useMemo(() => buildWaterfall(), []);
  const rail = useMemo(() => buildRail(seedFor(71)), [seedFor]);
  const spreads = useMemo(() => buildSpreads(seedFor(97)), [seedFor]);
  const scenarios = useMemo(() => buildScenarios(), []);

  return (
    <PageScaffold
      title="Crude Scheduling & Trading Integration"
      subtitle="Tank-to-unit scheduling tightly coupled to trading exposure, vessel logistics, and cargo economics."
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
              <TankFlowPanel flow={flow} />
            </div>
            <SlatePanel slate={slate} />
          </div>

          <VesselGanttPanel vessels={vessels} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <WaterfallPanel steps={waterfall} />
            </div>
            <SpreadGridPanel spreads={spreads} />
          </div>

          <RailPanel trains={rail} />

          <ScenarioPanel scenarios={scenarios} />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// =============================================================================
// Reusable building blocks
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
          {icon && <div className="mt-0.5 text-accent-400">{icon}</div>}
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

function Sparkline({ data, color = '#22d3ee', height = 28, width = 100 }: { data: number[]; color?: string; height?: number; width?: number }) {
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

function KpiStrip({ kpis }: { kpis: KpiSpark[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => {
        const tone = statusTone(k.status);
        const arrow =
          k.delta > 0 ? <ArrowUpRight className="h-3 w-3" /> :
          k.delta < 0 ? <ArrowDownRight className="h-3 w-3" /> :
          <Minus className="h-3 w-3" />;
        const deltaText = `${k.delta > 0 ? '+' : ''}${k.delta.toFixed(1)}${k.unit === '%' ? 'pp' : '%'}`;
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
// 2. Tank-to-unit flow (Sankey-style)
// =============================================================================

function TankFlowPanel({ flow }: { flow: FlowGraph }) {
  const W = 980;
  const H = 500;
  const colX: Record<number, number> = { 0: 60, 1: 360, 2: 640, 3: 880 };
  const colW = 80;
  const [hover, setHover] = useState<FlowLink | null>(null);

  const findNode = (id: string): FlowNode | undefined => flow.nodes.find((n) => n.id === id);

  const linkPaths = useMemo(() => {
    type LP = { link: FlowLink; d: string; thickness: number; color: string };
    const out: LP[] = [];

    const outOffsets = new Map<string, number>();
    const inOffsets = new Map<string, number>();
    const totalsOut = new Map<string, number>();
    const totalsIn = new Map<string, number>();
    flow.links.forEach((l) => {
      totalsOut.set(l.from, (totalsOut.get(l.from) ?? 0) + l.bpd);
      totalsIn.set(l.to, (totalsIn.get(l.to) ?? 0) + l.bpd);
    });

    const maxThickness = (n: FlowNode) => Math.min(n.height, 90);

    const sorted = [...flow.links].sort((a, b) => a.bpd - b.bpd);

    sorted.forEach((l) => {
      const fromN = findNode(l.from);
      const toN = findNode(l.to);
      if (!fromN || !toN) return;
      const fromTotal = totalsOut.get(l.from) ?? 1;
      const toTotal = totalsIn.get(l.to) ?? 1;
      const t1 = (l.bpd / fromTotal) * maxThickness(fromN);
      const t2 = (l.bpd / toTotal) * maxThickness(toN);
      const thickness = Math.max(2, Math.min(t1, t2));

      const offFrom = outOffsets.get(l.from) ?? 0;
      const offTo = inOffsets.get(l.to) ?? 0;
      const x1 = colX[fromN.col] + colW;
      const x2 = colX[toN.col];
      const y1 = fromN.y + offFrom + thickness / 2;
      const y2 = toN.y + offTo + thickness / 2;
      const cx1 = x1 + (x2 - x1) * 0.45;
      const cx2 = x1 + (x2 - x1) * 0.55;

      const d = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
      outOffsets.set(l.from, offFrom + thickness);
      inOffsets.set(l.to, offTo + thickness);

      out.push({
        link: l,
        d,
        thickness,
        color: GRADE_COLORS[l.grade],
      });
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow]);

  return (
    <Panel
      title="Tank-to-unit flow"
      subtitle="Crude sources -> storage tanks -> CDU charge banks -> CDU"
      icon={<Droplet className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(GRADE_COLORS) as CrudeGrade[]).map((g) => (
            <span key={g} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <span className="h-2 w-3 rounded-sm" style={{ background: GRADE_COLORS[g] }} />
              {g}
            </span>
          ))}
        </div>
      }
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={460} className="rounded-lg bg-ink-950/40">
          {(['Source', 'Tank farm', 'Charge bank', 'CDU'] as const).map((label, i) => (
            <text
              key={label}
              x={colX[i as 0 | 1 | 2 | 3] + colW / 2}
              y={20}
              textAnchor="middle"
              fontSize={11}
              fill="#64748b"
              style={{ letterSpacing: '0.15em', textTransform: 'uppercase' }}
            >
              {label}
            </text>
          ))}

          {linkPaths.map((lp, i) => {
            const isHover = hover && hover.from === lp.link.from && hover.to === lp.link.to && hover.grade === lp.link.grade;
            return (
              <path
                key={i}
                d={lp.d}
                stroke={lp.color}
                strokeOpacity={isHover ? 0.95 : 0.45}
                strokeWidth={lp.thickness}
                fill="none"
                onMouseEnter={() => setHover(lp.link)}
                onMouseLeave={() => setHover(null)}
              />
            );
          })}

          {flow.nodes.map((n) => (
            <g key={n.id}>
              <rect
                x={colX[n.col]}
                y={n.y}
                width={colW}
                height={n.height}
                rx={4}
                fill="#0e1626"
                stroke="#243155"
              />
              <text
                x={colX[n.col] + colW / 2}
                y={n.y + n.height / 2 - 4}
                textAnchor="middle"
                fontSize={11}
                fill="#e2e8f0"
                fontWeight={600}
              >
                {n.label}
              </text>
              {n.sub && (
                <text x={colX[n.col] + colW / 2} y={n.y + n.height / 2 + 9} textAnchor="middle" fontSize={9} fill="#64748b">
                  {n.sub}
                </text>
              )}
              <text x={colX[n.col] + colW / 2} y={n.y + n.height - 6} textAnchor="middle" fontSize={9} fill="#22d3ee" fontFamily="monospace">
                {(n.totalBpd / 1000).toFixed(0)}k bpd
              </text>
            </g>
          ))}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-ink-700 bg-ink-950/95 p-2 text-[11px] text-slate-200 shadow-lg">
            <div className="flex items-center gap-2">
              <span className="h-2 w-3 rounded-sm" style={{ background: GRADE_COLORS[hover.grade] }} />
              <span className="font-semibold">{hover.grade}</span>
            </div>
            <div className="mt-1 font-mono text-slate-300">{(hover.bpd / 1000).toFixed(0)}k bpd</div>
            <div className="text-[10px] text-slate-500">
              {findNode(hover.from)?.label} -&gt; {findNode(hover.to)?.label}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

// =============================================================================
// 3. Marine arrival Gantt
// =============================================================================

function VesselGanttPanel({ vessels }: { vessels: VesselArrival[] }) {
  const berths = ['Dock A', 'Dock B', 'Dock C', 'Lightering'];
  const days = 14;
  const W = 1200;
  const rowH = 46;
  const padTop = 28;
  const labelW = 110;
  const usableW = W - labelW - 12;
  const dayW = usableW / days;
  const H = padTop + berths.length * rowH + 18;

  const [hover, setHover] = useState<VesselArrival | null>(null);

  return (
    <Panel
      title="Marine arrival schedule"
      subtitle="Vessel lineup across berths over the next 14 days"
      icon={<Ship className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3">
          {(['on-time', 'delayed', 'at-risk', 'discharging'] as const).map((s) => (
            <span key={s} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <span className="h-2 w-3 rounded-sm" style={{ background: STATUS_COLORS[s] }} />
              {s}
            </span>
          ))}
        </div>
      }
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H * 0.75} className="rounded-lg bg-ink-950/40">
          {Array.from({ length: days + 1 }).map((_, d) => (
            <g key={d}>
              <line
                x1={labelW + d * dayW}
                x2={labelW + d * dayW}
                y1={padTop - 6}
                y2={H - 4}
                stroke={d % 7 === 0 ? '#243155' : '#1a2542'}
                strokeDasharray={d % 7 === 0 ? '0' : '2 4'}
              />
              {d < days && (
                <text x={labelW + d * dayW + 4} y={padTop - 12} fontSize={9} fill="#64748b">
                  D+{d}
                </text>
              )}
            </g>
          ))}

          {berths.map((b, idx) => (
            <g key={b}>
              <text x={6} y={padTop + idx * rowH + rowH / 2 + 4} fontSize={11} fill="#cbd5e1" fontWeight={600}>
                {b}
              </text>
              <line x1={labelW} x2={W - 4} y1={padTop + (idx + 1) * rowH} y2={padTop + (idx + 1) * rowH} stroke="#1a2542" />
            </g>
          ))}

          <line x1={labelW} x2={labelW} y1={padTop - 6} y2={H - 4} stroke="#22d3ee" strokeDasharray="3 3" />
          <text x={labelW + 4} y={H - 6} fontSize={9} fill="#22d3ee">now</text>

          {vessels.map((v) => {
            const berthIdx = berths.indexOf(v.berth);
            if (berthIdx < 0) return null;
            const x = labelW + v.etaDay * dayW;
            const w = Math.max(36, v.durationDays * dayW);
            const y = padTop + berthIdx * rowH + 6;
            const bh = rowH - 14;
            const color = STATUS_COLORS[v.status];
            return (
              <g key={v.id} onMouseEnter={() => setHover(v)} onMouseLeave={() => setHover(null)}>
                <rect x={x} y={y} width={w} height={bh} rx={3} fill={color} fillOpacity={0.18} stroke={color} />
                <rect x={x} y={y} width={4} height={bh} rx={2} fill={GRADE_COLORS[v.grade]} />
                <text x={x + 9} y={y + 13} fontSize={10} fill="#f1f5f9" fontWeight={600}>
                  {v.vessel}
                </text>
                <text x={x + 9} y={y + 25} fontSize={9} fill="#94a3b8">
                  {v.grade} - {v.parcelKbbl}k bbl
                </text>
                <g transform={`translate(${x + w - 22}, ${y + bh / 2})`}>
                  <circle r={9} fill="#0b1220" stroke="#243155" />
                  <circle
                    r={9}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray={`${(v.laytimeUsedPct / 100) * 56.5} 200`}
                    transform="rotate(-90)"
                  />
                </g>
                <title>
                  {`${v.vessel} - ${v.grade} - ${v.parcelKbbl}k bbl - ETA D+${v.etaDay} - ${v.status} - demurrage $${v.demurrageRate.toLocaleString()}/d (${v.laytimeUsedPct}% laytime)`}
                </title>
              </g>
            );
          })}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-3 top-3 rounded-md border border-ink-700 bg-ink-950/95 p-2 text-[11px] text-slate-200 shadow-lg">
            <div className="flex items-center gap-2 font-semibold">
              <Anchor className="h-3 w-3 text-accent-400" />
              {hover.vessel}
            </div>
            <div className="mt-1 font-mono text-slate-300">
              {hover.grade} - {hover.parcelKbbl}k bbl - ETA D+{hover.etaDay}
            </div>
            <div className="text-[10px] text-slate-500">
              {hover.berth} - {hover.durationDays.toFixed(1)}d at dock
            </div>
            <div className="text-[10px] text-amber-400">
              demurrage ${hover.demurrageRate.toLocaleString()}/d - laytime {hover.laytimeUsedPct}%
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

// =============================================================================
// 4. Slate composition (100% stacked area)
// =============================================================================

function SlatePanel({ slate }: { slate: SlatePoint[] }) {
  const grades: CrudeGrade[] = ['WCS', 'Bakken', 'WTI', 'Mars', 'ANS', 'Saharan'];
  const W = 480;
  const H = 320;
  const padL = 36;
  const padR = 8;
  const padT = 16;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xFor = (d: number) => padL + (d / (slate.length - 1)) * innerW;
  const yFor = (cum: number) => padT + (1 - cum) * innerH;

  const cumByGrade: Record<CrudeGrade, number[]> = {
    WTI: [], WCS: [], Bakken: [], Mars: [], ANS: [], Saharan: [],
  };
  slate.forEach((pt) => {
    let running = 0;
    grades.forEach((g) => {
      running += pt.parts[g];
      cumByGrade[g].push(running);
    });
  });

  const dominantPerDay = slate.map((pt) => {
    let best: CrudeGrade = 'WTI';
    let bestVal = -1;
    grades.forEach((g) => {
      if (pt.parts[g] > bestVal) {
        bestVal = pt.parts[g];
        best = g;
      }
    });
    return best;
  });
  const switches: number[] = [];
  for (let i = 1; i < dominantPerDay.length; i++) {
    if (dominantPerDay[i] !== dominantPerDay[i - 1]) switches.push(i);
  }

  const buildArea = (g: CrudeGrade, idx: number): string => {
    const lower = idx === 0 ? slate.map(() => 0) : cumByGrade[grades[idx - 1]];
    const upper = cumByGrade[g];
    let path = '';
    upper.forEach((u, i) => {
      const x = xFor(i);
      const y = yFor(u);
      path += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
    });
    for (let i = lower.length - 1; i >= 0; i--) {
      const x = xFor(i);
      const y = yFor(lower[i]);
      path += ` L ${x} ${y}`;
    }
    path += ' Z';
    return path;
  };

  return (
    <Panel
      title="Slate composition"
      subtitle="Planned CDU blend, next 14 days"
      icon={<Layers className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={300} className="rounded-lg bg-ink-950/40">
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <g key={p}>
            <line x1={padL} x2={W - padR} y1={yFor(p)} y2={yFor(p)} stroke="#1a2542" />
            <text x={padL - 6} y={yFor(p) + 3} fontSize={9} fill="#64748b" textAnchor="end">
              {(p * 100).toFixed(0)}%
            </text>
          </g>
        ))}

        {grades.map((g, idx) => (
          <path key={g} d={buildArea(g, idx)} fill={GRADE_COLORS[g]} fillOpacity={0.7} stroke={GRADE_COLORS[g]} strokeOpacity={0.4} />
        ))}

        {switches.map((d) => (
          <g key={d}>
            <line x1={xFor(d)} x2={xFor(d)} y1={padT} y2={H - padB} stroke="#f59e0b" strokeDasharray="3 3" strokeWidth={1.2} />
            <text x={xFor(d) + 3} y={padT + 10} fontSize={9} fill="#fbbf24">
              switch
            </text>
          </g>
        ))}

        {[0, 4, 8, 13].map((d) => (
          <text key={d} x={xFor(d)} y={H - 6} textAnchor="middle" fontSize={9} fill="#64748b">
            D+{d}
          </text>
        ))}
      </svg>

      <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1">
        {grades.map((g) => {
          const last = slate[slate.length - 1].parts[g];
          return (
            <div key={g} className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-3 rounded-sm" style={{ background: GRADE_COLORS[g] }} />
                {g}
              </span>
              <span className="font-mono text-slate-400">{(last * 100).toFixed(0)}%</span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
// 5. Trading P&L attribution waterfall
// =============================================================================

function WaterfallPanel({ steps }: { steps: WaterfallStep[] }) {
  const W = 880;
  const H = 290;
  const padL = 50;
  const padR = 18;
  const padT = 18;
  const padB = 56;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const barW = innerW / steps.length - 12;

  const cumValues: number[] = [];
  let running = 0;
  steps.forEach((s) => {
    if (s.kind === 'total') {
      running = s.value;
      cumValues.push(running);
    } else {
      const next = running + s.value;
      cumValues.push(running, next);
      running = next;
    }
  });
  const minV = Math.min(0, ...cumValues);
  const maxV = Math.max(...cumValues) + 1;
  const yFor = (v: number) => padT + innerH * (1 - (v - minV) / Math.max(1e-6, maxV - minV));

  type Bar = { step: WaterfallStep; x: number; yTop: number; yBottom: number; color: string; topLabelY: number; topAcc: number };
  const bars: Bar[] = (() => {
    const out: Bar[] = [];
    let acc = 0;
    steps.forEach((s, i) => {
      const x = padL + i * (innerW / steps.length) + 6;
      let bottom: number;
      let top: number;
      let color: string;
      if (s.kind === 'total') {
        bottom = 0;
        top = s.value;
        acc = s.value;
        color = '#22d3ee';
      } else if (s.value >= 0) {
        bottom = acc;
        top = acc + s.value;
        acc = top;
        color = '#10b981';
      } else {
        bottom = acc + s.value;
        top = acc;
        acc = bottom;
        color = '#ef4444';
      }
      out.push({
        step: s,
        x,
        yTop: yFor(top),
        yBottom: yFor(bottom),
        color,
        topLabelY: yFor(top) - 6,
        topAcc: acc,
      });
    });
    return out;
  })();

  return (
    <Panel
      title="Trading P&L attribution"
      subtitle="Plan baseline -> realized $/bbl on integrated crude flow"
      icon={<TrendingUp className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={290} className="rounded-lg bg-ink-950/40">
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = minV + p * (maxV - minV);
          return (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end">
                ${v.toFixed(1)}
              </text>
            </g>
          );
        })}

        {bars.map((b, i) => {
          const prev = bars[i - 1];
          const connector = prev ? (
            <line
              x1={prev.x + barW}
              x2={b.x}
              y1={yFor(prev.topAcc)}
              y2={yFor(b.step.kind === 'total' ? b.step.value : (b.step.value >= 0 ? b.topAcc - b.step.value : b.topAcc - b.step.value))}
              stroke="#475569"
              strokeDasharray="3 3"
            />
          ) : null;
          const h = Math.max(2, b.yBottom - b.yTop);
          const labelText =
            b.step.kind === 'total'
              ? `$${b.step.value.toFixed(2)}`
              : `${b.step.value > 0 ? '+' : ''}${b.step.value.toFixed(2)}`;
          return (
            <g key={b.step.label}>
              {connector}
              <rect x={b.x} y={b.yTop} width={barW} height={h} fill={b.color} fillOpacity={0.35} stroke={b.color} />
              <text x={b.x + barW / 2} y={b.topLabelY} textAnchor="middle" fontSize={10} fill="#e2e8f0" fontFamily="monospace">
                {labelText}
              </text>
              <text x={b.x + barW / 2} y={H - padB + 16} textAnchor="middle" fontSize={10} fill="#94a3b8">
                {b.step.label}
              </text>
              <text x={b.x + barW / 2} y={H - padB + 30} textAnchor="middle" fontSize={9} fill="#475569">
                $/bbl
              </text>
            </g>
          );
        })}
      </svg>
    </Panel>
  );
}

// =============================================================================
// 6. Crude-by-rail unit-train schedule
// =============================================================================

function RailPanel({ trains }: { trains: RailTrain[] }) {
  const W = 980;
  const H = 220;
  const refX = W - 80;
  const refY = H / 2;
  const origins: Record<RailTrain['routeKey'], { label: string; x: number; y: number; color: string }> = {
    bakken: { label: 'Bakken', x: 200, y: 50, color: GRADE_COLORS.Bakken },
    wcs: { label: 'WCS / AB', x: 90, y: 110, color: GRADE_COLORS.WCS },
    permian: { label: 'Permian', x: 280, y: 175, color: GRADE_COLORS.WTI },
  };

  return (
    <Panel
      title="Crude-by-rail unit-trains"
      subtitle="Origin -> refinery yard, with geographic schematic"
      icon={<Train className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={220} className="rounded-lg bg-ink-950/40">
          {Object.entries(origins).map(([k, o]) => (
            <g key={k}>
              <path
                d={`M ${o.x} ${o.y} Q ${(o.x + refX) / 2} ${(o.y + refY) / 2 - 30} ${refX} ${refY}`}
                fill="none"
                stroke={o.color}
                strokeOpacity={0.5}
                strokeWidth={2}
                strokeDasharray="4 4"
              />
            </g>
          ))}

          {Object.entries(origins).map(([k, o]) => (
            <g key={`n-${k}`}>
              <circle cx={o.x} cy={o.y} r={14} fill="#0e1626" stroke={o.color} strokeWidth={2} />
              <text x={o.x} y={o.y + 4} textAnchor="middle" fontSize={10} fill="#e2e8f0">
                {o.label}
              </text>
            </g>
          ))}

          {trains.map((t, i) => {
            const o = origins[t.routeKey];
            const progress = Math.max(0, Math.min(1, 1 - t.etaDay / 9));
            const ctrlX = (o.x + refX) / 2;
            const ctrlY = (o.y + refY) / 2 - 30;
            const u = progress;
            const x = (1 - u) * (1 - u) * o.x + 2 * (1 - u) * u * ctrlX + u * u * refX;
            const y = (1 - u) * (1 - u) * o.y + 2 * (1 - u) * u * ctrlY + u * u * refY;
            return (
              <g key={t.id}>
                <circle cx={x} cy={y} r={5} fill={GRADE_COLORS[t.grade]} stroke="#0b1220" strokeWidth={1.5}>
                  <title>{`${t.origin} - ${t.grade} - ${t.volumeKbbl}k bbl - ETA D+${t.etaDay} - ${t.status}`}</title>
                </circle>
                {i % 2 === 0 && (
                  <text x={x + 7} y={y - 5} fontSize={9} fill="#94a3b8">
                    {t.grade} {t.volumeKbbl}k
                  </text>
                )}
              </g>
            );
          })}

          <rect x={refX - 24} y={refY - 18} width={50} height={36} rx={4} fill="#0e1626" stroke="#22d3ee" strokeWidth={2} />
          <text x={refX + 1} y={refY + 4} textAnchor="middle" fontSize={10} fill="#22d3ee" fontWeight={700}>
            REF
          </text>
        </svg>

        <div className="overflow-hidden rounded-lg border border-ink-700">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-2 py-1.5">Train</th>
                <th className="px-2 py-1.5">Origin</th>
                <th className="px-2 py-1.5">Grade</th>
                <th className="px-2 py-1.5 text-right">Vol</th>
                <th className="px-2 py-1.5 text-right">ETA</th>
                <th className="px-2 py-1.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {trains.map((t) => (
                <tr key={t.id} className="border-t border-ink-800 text-slate-300">
                  <td className="px-2 py-1.5 font-mono text-slate-400">{t.id.toUpperCase()}</td>
                  <td className="px-2 py-1.5">{t.origin}</td>
                  <td className="px-2 py-1.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-3 rounded-sm" style={{ background: GRADE_COLORS[t.grade] }} />
                      {t.grade}
                    </span>
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">{t.volumeKbbl}k</td>
                  <td className="px-2 py-1.5 text-right font-mono">D+{t.etaDay}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                      style={{
                        background: `${STATUS_COLORS[t.status]}22`,
                        color: STATUS_COLORS[t.status],
                      }}
                    >
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// 7. Spread monitor grid
// =============================================================================

function SpreadGridPanel({ spreads }: { spreads: SpreadSeries[] }) {
  return (
    <Panel
      title="Crude spread monitor"
      subtitle="60-day history, current vs trailing mean"
      icon={<LineChart className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-2">
        {spreads.map((s) => {
          const diff = s.current - s.mean60;
          const tone =
            diff > 0.4 ? { bg: 'rgba(16,185,129,0.18)', stroke: '#10b981', text: 'text-emerald-300' } :
            diff < -0.4 ? { bg: 'rgba(239,68,68,0.18)', stroke: '#ef4444', text: 'text-red-300' } :
            { bg: 'rgba(34,211,238,0.12)', stroke: '#22d3ee', text: 'text-slate-300' };
          return (
            <div
              key={s.pair}
              className="rounded-lg border border-ink-700 p-2"
              style={{ background: tone.bg }}
            >
              <div className="flex items-baseline justify-between">
                <div className="text-[11px] font-semibold text-slate-200">{s.pair}</div>
                <div className={`font-mono text-[11px] ${tone.text}`}>
                  ${s.current.toFixed(2)}
                  <span className="ml-1 text-[9px] text-slate-500">mu {s.mean60.toFixed(2)}</span>
                </div>
              </div>
              <div className="mt-1">
                <Sparkline data={s.series} color={tone.stroke} height={32} width={260} />
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
// 8. Scenario comparison
// =============================================================================

function ScenarioPanel({ scenarios }: { scenarios: ScenarioCol[] }) {
  return (
    <Panel
      title="Scenario comparison"
      subtitle="Current plan vs optimizer recommendation vs hurricane stress"
      icon={<Gauge className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {scenarios.map((s) => {
          const accent =
            s.tone === 'optimized' ? 'border-emerald-500/40 bg-emerald-500/5' :
            s.tone === 'stress' ? 'border-red-500/40 bg-red-500/5' :
            'border-ink-700 bg-ink-950/40';
          const badge =
            s.tone === 'optimized' ? 'bg-emerald-500/20 text-emerald-300' :
            s.tone === 'stress' ? 'bg-red-500/20 text-red-300' :
            'bg-ink-700 text-slate-300';
          return (
            <div key={s.key} className={`rounded-xl border p-3 ${accent}`}>
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">{s.label}</div>
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${badge}`}>
                  {s.tone}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <ScenarioMetric icon={<Droplet className="h-3 w-3" />} label="Slate cost" value={`$${s.slateCostPerBbl.toFixed(2)}/bbl`} />
                <ScenarioMetric icon={<TrendingUp className="h-3 w-3" />} label="Margin" value={`$${s.marginPerBbl.toFixed(2)}/bbl`} />
                <ScenarioMetric icon={<Waves className="h-3 w-3" />} label="Demurrage" value={`$${s.demurrageMUsd.toFixed(2)}M`} />
                <ScenarioMetric icon={<Clock3 className="h-3 w-3" />} label="Days cover" value={`${s.daysOfCover.toFixed(1)} d`} />
              </div>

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
