import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  ShieldAlert,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  type Barrier,
  type Bypass,
  type KpiCard,
  type RiskCell,
  benchmarkT1,
  benchmarkT2,
  barrierColor,
  bowtie,
  buildBypasses,
  buildIncidentPareto,
  buildKpis,
  buildPseTrend,
  buildRiskMatrix,
  buildRoundsHeatmap,
  bypassRiskColor,
  consequenceLabels,
  likelihoodLabels,
  riskColor,
  roundsColor,
  roundsUnits,
  toneBgClass,
  toneTextClass,
} from './ProcessSafety.data';

export function ProcessSafety() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Process Safety & Operational Risk Management"
      subtitle="Barrier health, leading indicators, and risk register aligned to API 754 and OSHA PSM."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="space-y-5"
        >
          <KpiStrip />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <BowtiePanel />
            </div>
            <RiskMatrixPanel />
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <RoundsHeatmapPanel />
            <IncidentParetoPanel />
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <PseTrendPanel />
            </div>
            <BypassesPanel />
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Shared shell
// ---------------------------------------------------------------------------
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
    <section
      className={`rounded-xl border border-ink-700 bg-ink-900/60 p-4 shadow-[0_1px_0_0_rgba(255,255,255,0.02)_inset] ${className}`}
    >
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          {icon && <span className="mt-0.5 text-amber-400">{icon}</span>}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-200">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0x5af3a1)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiTile({ kpi }: { kpi: KpiCard }) {
  const arrow =
    kpi.delta > 0.5 ? (
      <ArrowUpRight className="h-3 w-3" />
    ) : kpi.delta < -0.5 ? (
      <ArrowDownRight className="h-3 w-3" />
    ) : null;
  // For most safety KPIs, lower is better
  const lowerIsBetter = ['tier1', 'nearmiss', 'lopa', 'moc', 'drill', 'bypass'].includes(kpi.id);
  const deltaPositive = lowerIsBetter ? kpi.delta < 0 : kpi.delta > 0;
  const deltaClass =
    Math.abs(kpi.delta) < 0.5
      ? 'text-slate-500'
      : deltaPositive
        ? 'text-ok'
        : 'text-danger';

  return (
    <div className={`rounded-xl border p-3 ${toneBgClass(kpi.tone)}`}>
      <div className="flex items-baseline justify-between">
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-400">{kpi.label}</div>
        <div className={`flex items-center gap-0.5 text-[10px] font-medium ${deltaClass}`}>
          {arrow}
          <span>
            {kpi.delta > 0 ? '+' : ''}
            {kpi.delta.toFixed(1)}%
          </span>
        </div>
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className={`font-mono text-2xl font-semibold ${toneTextClass(kpi.tone)}`}>
          {kpi.value}
        </span>
        {kpi.unit && <span className="text-[11px] text-slate-500">{kpi.unit}</span>}
      </div>
      <Sparkline values={kpi.spark} tone={kpi.tone} />
      <div className="mt-1 text-[10px] text-slate-500">{kpi.hint}</div>
    </div>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: KpiCard['tone'] }) {
  const W = 120;
  const H = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stroke =
    tone === 'ok'
      ? '#10b981'
      : tone === 'warn'
        ? '#f59e0b'
        : tone === 'danger'
          ? '#ef4444'
          : '#94a3b8';
  const path = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * W;
      const y = H - ((v - min) / span) * (H - 2) - 1;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 h-6 w-full">
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" opacity="0.85" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 2. Bowtie diagram
// ---------------------------------------------------------------------------
function BowtiePanel() {
  const W = 1100;
  const H = 460;
  const cx = W / 2;
  const cy = H / 2;

  // Layout columns
  const xHazards = 60;
  const xPrev = 300;
  const xMit = 800;
  const xCons = W - 60;

  const hazardYs = layoutY(bowtie.hazards.length, H, 60);
  const consYs = layoutY(bowtie.consequences.length, H, 60);
  const prevYs = layoutY(bowtie.preventive.length, H, 50);
  const mitYs = layoutY(bowtie.mitigative.length, H, 50);

  const counts = {
    green: [...bowtie.preventive, ...bowtie.mitigative].filter((b) => b.health === 'green').length,
    yellow: [...bowtie.preventive, ...bowtie.mitigative].filter((b) => b.health === 'yellow').length,
    red: [...bowtie.preventive, ...bowtie.mitigative].filter((b) => b.health === 'red').length,
  };

  return (
    <Panel
      title="Barrier Bowtie · Loss of Containment"
      subtitle="Featured top scenario · CDU overhead system"
      icon={<ShieldAlert className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider">
          <Legend swatch="#10b981" label={`healthy ${counts.green}`} />
          <Legend swatch="#f59e0b" label={`degraded ${counts.yellow}`} />
          <Legend swatch="#ef4444" label={`failed ${counts.red}`} />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minWidth: 760 }}>
          <defs>
            <radialGradient id="topEventGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.05" />
            </radialGradient>
          </defs>

          {/* Connector lines */}
          {bowtie.hazards.map((_, i) =>
            bowtie.preventive.map((_b, j) => (
              <path
                key={`hp-${i}-${j}`}
                d={`M${xHazards + 80} ${hazardYs[i]} C ${xHazards + 160} ${hazardYs[i]}, ${xPrev - 40} ${prevYs[j]}, ${xPrev - 6} ${prevYs[j]}`}
                fill="none"
                stroke="#1a2542"
                strokeWidth="1"
              />
            )),
          )}
          {bowtie.preventive.map((_b, j) => (
            <path
              key={`pe-${j}`}
              d={`M${xPrev + 110} ${prevYs[j]} C ${xPrev + 200} ${prevYs[j]}, ${cx - 60} ${cy}, ${cx - 30} ${cy}`}
              fill="none"
              stroke="#243155"
              strokeWidth="1"
            />
          ))}
          {bowtie.mitigative.map((_b, j) => (
            <path
              key={`em-${j}`}
              d={`M${cx + 30} ${cy} C ${cx + 60} ${cy}, ${xMit - 200} ${mitYs[j]}, ${xMit - 6} ${mitYs[j]}`}
              fill="none"
              stroke="#243155"
              strokeWidth="1"
            />
          ))}
          {bowtie.consequences.map((_c, i) =>
            bowtie.mitigative.map((_b, j) => (
              <path
                key={`mc-${i}-${j}`}
                d={`M${xMit + 110} ${mitYs[j]} C ${xMit + 160} ${mitYs[j]}, ${xCons - 80} ${consYs[i]}, ${xCons - 80} ${consYs[i]}`}
                fill="none"
                stroke="#1a2542"
                strokeWidth="1"
              />
            )),
          )}

          {/* Top event */}
          <circle cx={cx} cy={cy} r="58" fill="url(#topEventGrad)" />
          <circle cx={cx} cy={cy} r="40" fill="#1a1208" stroke="#f59e0b" strokeWidth="1.5" />
          <text x={cx} y={cy - 6} textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="700">
            TOP EVENT
          </text>
          <text x={cx} y={cy + 8} textAnchor="middle" fill="#fde68a" fontSize="11">
            Loss of
          </text>
          <text x={cx} y={cy + 22} textAnchor="middle" fill="#fde68a" fontSize="11">
            Containment
          </text>

          {/* Hazards (left) */}
          {bowtie.hazards.map((h, i) => (
            <g key={h.id}>
              <rect
                x={xHazards - 4}
                y={hazardYs[i] - 18}
                width="160"
                height="36"
                rx="6"
                fill="#0b1220"
                stroke="#33416d"
              />
              <text x={xHazards + 8} y={hazardYs[i] - 2} fill="#e2e8f0" fontSize="11" fontWeight="600">
                {h.label}
              </text>
              <text x={xHazards + 8} y={hazardYs[i] + 12} fill="#64748b" fontSize="9">
                {h.detail}
              </text>
            </g>
          ))}

          {/* Preventive barriers */}
          {bowtie.preventive.map((b, i) => (
            <BarrierBlock key={b.id} barrier={b} x={xPrev} y={prevYs[i]} />
          ))}

          {/* Mitigative barriers */}
          {bowtie.mitigative.map((b, i) => (
            <BarrierBlock key={b.id} barrier={b} x={xMit} y={mitYs[i]} />
          ))}

          {/* Consequences (right) */}
          {bowtie.consequences.map((c, i) => (
            <g key={c.id}>
              <rect
                x={xCons - 156}
                y={consYs[i] - 18}
                width="160"
                height="36"
                rx="6"
                fill="#0b1220"
                stroke="#33416d"
              />
              <text x={xCons - 148} y={consYs[i] - 2} fill="#e2e8f0" fontSize="11" fontWeight="600">
                {c.label}
              </text>
              <text x={xCons - 148} y={consYs[i] + 12} fill="#64748b" fontSize="9">
                {c.detail}
              </text>
            </g>
          ))}

          {/* Column titles */}
          <text x={xHazards} y="22" fill="#94a3b8" fontSize="10" letterSpacing="2">
            HAZARDS
          </text>
          <text x={xPrev} y="22" fill="#94a3b8" fontSize="10" letterSpacing="2">
            PREVENTIVE BARRIERS
          </text>
          <text x={xMit} y="22" fill="#94a3b8" fontSize="10" letterSpacing="2">
            MITIGATIVE BARRIERS
          </text>
          <text x={xCons - 90} y="22" fill="#94a3b8" fontSize="10" letterSpacing="2">
            CONSEQUENCES
          </text>
        </svg>
      </div>
    </Panel>
  );
}

function BarrierBlock({ barrier, x, y }: { barrier: Barrier; x: number; y: number }) {
  const color = barrierColor(barrier.health);
  const typeChar = barrier.type === 'instrumented' ? 'I' : barrier.type === 'mechanical' ? 'M' : 'P';
  return (
    <g>
      <rect
        x={x}
        y={y - 16}
        width="110"
        height="32"
        rx="5"
        fill="#0e1626"
        stroke={color}
        strokeWidth="1.4"
      />
      <rect x={x} y={y - 16} width="3" height="32" fill={color} />
      <circle cx={x + 14} cy={y} r="4" fill={color} />
      <text x={x + 14} y={y + 1} textAnchor="middle" fill="#0b1220" fontSize="6" fontWeight="700">
        {typeChar}
      </text>
      <text x={x + 22} y={y - 3} fill="#e2e8f0" fontSize="9.5" fontWeight="600">
        {truncate(barrier.label, 16)}
      </text>
      <text x={x + 22} y={y + 9} fill="#64748b" fontSize="8">
        {truncate(barrier.detail, 18)}
      </text>
    </g>
  );
}

function layoutY(n: number, H: number, padding: number): number[] {
  if (n === 1) return [H / 2];
  const usable = H - padding * 2;
  return Array.from({ length: n }, (_, i) => padding + (i / (n - 1)) * usable);
}

function truncate(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-1 text-slate-400">
      <span
        className="inline-block h-2.5 w-2.5 rounded-sm"
        style={{ backgroundColor: swatch }}
      />
      <span>{label}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// 3. Risk register matrix
// ---------------------------------------------------------------------------
function RiskMatrixPanel() {
  const { seedFor } = useQuarter();
  const { matrix: riskMatrix, total: totalRisks } = useMemo(
    () => buildRiskMatrix(seedFor(0x5af3a2)),
    [seedFor],
  );
  const [hovered, setHovered] = useState<RiskCell | null>(null);
  return (
    <Panel
      title="Risk Register · 5 × 5"
      subtitle={`${totalRisks} risks tracked · likelihood × consequence`}
      icon={<AlertOctagon className="h-4 w-4" />}
    >
      <div className="flex gap-3">
        <div className="flex flex-col items-center justify-center pr-1">
          <span className="rotate-180 text-[10px] uppercase tracking-[0.2em] text-slate-500" style={{ writingMode: 'vertical-rl' }}>
            consequence →
          </span>
        </div>
        <div className="flex-1">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))' }}
          >
            <div />
            {[1, 2, 3, 4, 5].map((l) => (
              <div key={l} className="text-center text-[9px] text-slate-500">
                L{l}
              </div>
            ))}
            {[5, 4, 3, 2, 1].map((c) => (
              <RiskRow
                key={c}
                c={c}
                cells={riskMatrix.filter((r) => r.c === c).sort((a, b) => a.l - b.l)}
                onHover={setHovered}
                hovered={hovered}
              />
            ))}
            <div />
            {likelihoodLabels.map((label, i) => (
              <div key={i} className="truncate text-center text-[8.5px] text-slate-600">
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[10px] text-slate-400">
        <div className="flex items-center gap-3">
          <Legend swatch="#10b981" label="Low" />
          <Legend swatch="#f59e0b" label="Medium" />
          <Legend swatch="#f97316" label="High" />
          <Legend swatch="#ef4444" label="Critical" />
        </div>
        <div className="font-mono text-[10px] text-slate-500">
          {hovered
            ? `L${hovered.l} × C${hovered.c} · ${hovered.count} risks · ${hovered.level.toUpperCase()}`
            : 'Hover a cell for detail'}
        </div>
      </div>
    </Panel>
  );
}

function RiskRow({
  c,
  cells,
  onHover,
  hovered,
}: {
  c: number;
  cells: RiskCell[];
  onHover: (c: RiskCell | null) => void;
  hovered: RiskCell | null;
}) {
  return (
    <>
      <div className="flex items-center justify-end pr-1 text-[9px] text-slate-500">
        C{c}
        <span className="ml-1 text-slate-700">·</span>
        <span className="ml-1 truncate text-[9px] text-slate-600">{consequenceLabels[c - 1]}</span>
      </div>
      {cells.map((cell) => {
        const isHovered = hovered === cell;
        return (
          <button
            key={`${cell.l}-${cell.c}`}
            type="button"
            onMouseEnter={() => onHover(cell)}
            onMouseLeave={() => onHover(null)}
            className="group relative aspect-square rounded transition focus:outline-none"
            style={{
              backgroundColor: riskColor(cell.level),
              opacity: cell.count === 0 ? 0.18 : 0.35 + Math.min(0.55, cell.count / 14),
              outline: isHovered ? '1.5px solid #fbbf24' : 'none',
            }}
          >
            <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-semibold text-white drop-shadow">
              {cell.count > 0 ? cell.count : ''}
            </span>
          </button>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// 4. Safety rounds heatmap
// ---------------------------------------------------------------------------
function RoundsHeatmapPanel() {
  const { seedFor } = useQuarter();
  const roundsHeatmap = useMemo(
    () => buildRoundsHeatmap(seedFor(0x5af3a3)),
    [seedFor],
  );
  const days = 28;
  const W = 700;
  const cellH = 22;
  const gap = 2;
  const labelW = 110;
  const cellW = (W - labelW) / days;
  const H = roundsUnits.length * (cellH + gap);

  // Average per unit
  const unitAverages = useMemo(
    () =>
      roundsUnits.map(
        (u) =>
          Math.round(
            roundsHeatmap
              .filter((c) => c.unit === u)
              .reduce((s, c) => s + c.pct, 0) / days,
          ),
      ),
    [days, roundsHeatmap],
  );

  return (
    <Panel
      title="Safety Rounds Heatmap"
      subtitle={`${roundsUnits.length} units × last ${days} days · % round completion`}
      icon={<ClipboardList className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-2 text-[10px] text-slate-400">
          <span>low</span>
          <div className="flex h-2 w-32 overflow-hidden rounded">
            {[20, 40, 60, 75, 85, 95, 100].map((p, i) => (
              <div key={i} className="h-2 flex-1" style={{ backgroundColor: roundsColor(p) }} />
            ))}
          </div>
          <span>high</span>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" style={{ minWidth: 560 }}>
          {roundsUnits.map((unit, i) => (
            <g key={unit}>
              <text x="4" y={i * (cellH + gap) + cellH / 2 + 4} fill="#cbd5e1" fontSize="10">
                {unit}
              </text>
              <text
                x={labelW - 6}
                y={i * (cellH + gap) + cellH / 2 + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="9"
                fontFamily="ui-monospace, monospace"
              >
                {unitAverages[i]}%
              </text>
              {Array.from({ length: days }).map((_, d) => {
                const cell = roundsHeatmap.find((c) => c.unit === unit && c.dayIdx === d);
                if (!cell) return null;
                return (
                  <rect
                    key={d}
                    x={labelW + d * cellW}
                    y={i * (cellH + gap)}
                    width={cellW - 1.5}
                    height={cellH}
                    rx="2"
                    fill={roundsColor(cell.pct)}
                    opacity={0.85}
                  >
                    <title>{`${unit} · day ${d - days + 1} · ${cell.pct}%`}</title>
                  </rect>
                );
              })}
            </g>
          ))}
          {/* X-axis labels */}
          {[0, 7, 14, 21, 27].map((d) => (
            <text
              key={d}
              x={labelW + d * cellW + cellW / 2}
              y={H + 14}
              textAnchor="middle"
              fill="#64748b"
              fontSize="9"
              fontFamily="ui-monospace, monospace"
            >
              {d === 27 ? 'today' : `−${27 - d}d`}
            </text>
          ))}
        </svg>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 5. Incident pareto
// ---------------------------------------------------------------------------
function IncidentParetoPanel() {
  const { seedFor } = useQuarter();
  const { bars: incidentPareto, total: incidentTotal } = useMemo(
    () => buildIncidentPareto(seedFor(0x5af3a4)),
    [seedFor],
  );
  const W = 600;
  const rowH = 28;
  const gap = 8;
  const labelW = 150;
  const valueW = 60;
  const barW = W - labelW - valueW - 20;
  const H = incidentPareto.length * (rowH + gap);
  const max = incidentPareto[0]?.count ?? 1;
  let cumulative = 0;
  // Cumulative line points (pareto curve)
  const cumPoints = incidentPareto.map((p) => {
    cumulative += p.count;
    return cumulative / incidentTotal;
  });

  return (
    <Panel
      title="Incident Root-Cause Pareto"
      subtitle={`${incidentTotal} investigated incidents · trailing 12 months`}
      icon={<Activity className="h-4 w-4" />}
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full" style={{ minWidth: 460 }}>
          {/* Pareto cumulative curve (overlaid) */}
          <path
            d={incidentPareto
              .map((_, i) => {
                const x = labelW + barW * ((i + 0.5) / incidentPareto.length);
                const y = (1 - cumPoints[i]) * (H - 4) + 2;
                return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
              })
              .join(' ')}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.4"
            strokeDasharray="3 3"
            opacity="0.7"
          />
          {/* 80% reference */}
          <line
            x1={labelW}
            x2={labelW + barW}
            y1={0.2 * H}
            y2={0.2 * H}
            stroke="#22d3ee"
            strokeOpacity="0.25"
            strokeDasharray="2 4"
          />
          <text x={labelW + barW + 4} y={0.2 * H + 3} fill="#22d3ee" fontSize="9" opacity="0.7">
            80%
          </text>

          {incidentPareto.map((bar, i) => {
            const y = i * (rowH + gap);
            const w = (bar.count / max) * barW;
            return (
              <g key={bar.id}>
                <text x="4" y={y + rowH / 2 + 4} fill="#cbd5e1" fontSize="10.5">
                  {bar.label}
                </text>
                <rect
                  x={labelW}
                  y={y}
                  width={barW}
                  height={rowH}
                  rx="3"
                  fill="#0b1220"
                  stroke="#1a2542"
                />
                <rect
                  x={labelW}
                  y={y}
                  width={w}
                  height={rowH}
                  rx="3"
                  fill={i === 0 ? '#fbbf24' : i === 1 ? '#f59e0b' : i === 2 ? '#f97316' : '#475569'}
                  opacity={0.85}
                />
                <text
                  x={labelW + w - 6}
                  y={y + rowH / 2 + 4}
                  textAnchor="end"
                  fill="#0b1220"
                  fontSize="10"
                  fontWeight="700"
                >
                  {bar.count}
                </text>
                <text
                  x={W - 4}
                  y={y + rowH / 2 + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {bar.pct.toFixed(1)}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <Legend swatch="#fbbf24" label="Top driver" />
        <Legend swatch="#22d3ee" label="Cumulative %" />
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 6. PSE rate trend
// ---------------------------------------------------------------------------
function PseTrendPanel() {
  const { seedFor } = useQuarter();
  const pseTrend = useMemo(
    () => buildPseTrend(seedFor(0x5af3a5)),
    [seedFor],
  );
  const W = 1000;
  const H = 240;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const allVals = pseTrend.flatMap((p) => [p.tier1, p.tier2]).concat([benchmarkT1, benchmarkT2]);
  const yMax = Math.max(...allVals) * 1.15;
  const px = (i: number) => padL + (i / (pseTrend.length - 1)) * innerW;
  const py = (v: number) => padT + (1 - v / yMax) * innerH;

  const t1Path = pseTrend.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(p.tier1).toFixed(1)}`).join(' ');
  const t2Path = pseTrend.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(p.tier2).toFixed(1)}`).join(' ');
  const t2Area = `${t2Path} L${px(pseTrend.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L${px(0).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const last = pseTrend[pseTrend.length - 1];
  const t1Trend = last.tier1 - pseTrend[0].tier1;
  const t2Trend = last.tier2 - pseTrend[0].tier2;

  return (
    <Panel
      title="PSE Rate Trend · 24 months"
      subtitle="Tier-1 + Tier-2 events · normalized per 200,000 work hours (API 754)"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px]">
          <Legend swatch="#fbbf24" label="Tier-1" />
          <Legend swatch="#a78bfa" label="Tier-2" />
          <Legend swatch="#64748b" label="Benchmark" />
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height: 240 }}>
        <defs>
          <linearGradient id="t2grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />
        {/* Y gridlines */}
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={padT + (1 - g) * innerH}
              y2={padT + (1 - g) * innerH}
              stroke="#1a2542"
            />
            <text
              x={padL - 4}
              y={padT + (1 - g) * innerH + 3}
              textAnchor="end"
              fill="#475569"
              fontSize="9"
              fontFamily="ui-monospace, monospace"
            >
              {(g * yMax).toFixed(2)}
            </text>
          </g>
        ))}

        {/* Benchmark lines */}
        <line
          x1={padL}
          x2={padL + innerW}
          y1={py(benchmarkT1)}
          y2={py(benchmarkT1)}
          stroke="#64748b"
          strokeDasharray="5 4"
          strokeWidth="1"
        />
        <text
          x={padL + innerW - 4}
          y={py(benchmarkT1) - 3}
          textAnchor="end"
          fill="#94a3b8"
          fontSize="9"
        >
          T1 industry {benchmarkT1.toFixed(2)}
        </text>
        <line
          x1={padL}
          x2={padL + innerW}
          y1={py(benchmarkT2)}
          y2={py(benchmarkT2)}
          stroke="#64748b"
          strokeDasharray="5 4"
          strokeWidth="1"
          opacity="0.7"
        />
        <text
          x={padL + innerW - 4}
          y={py(benchmarkT2) - 3}
          textAnchor="end"
          fill="#94a3b8"
          fontSize="9"
          opacity="0.85"
        >
          T2 industry {benchmarkT2.toFixed(2)}
        </text>

        {/* Tier 2 area + line */}
        <path d={t2Area} fill="url(#t2grad)" />
        <path d={t2Path} fill="none" stroke="#a78bfa" strokeWidth="1.6" />
        {/* Tier 1 line */}
        <path d={t1Path} fill="none" stroke="#fbbf24" strokeWidth="2" />

        {/* Markers on last point */}
        <circle cx={px(pseTrend.length - 1)} cy={py(last.tier1)} r="3.5" fill="#fbbf24" />
        <circle cx={px(pseTrend.length - 1)} cy={py(last.tier2)} r="3.5" fill="#a78bfa" />

        {/* X labels every 3 months */}
        {pseTrend.map((p, i) =>
          i % 3 === 0 || i === pseTrend.length - 1 ? (
            <text
              key={i}
              x={px(i)}
              y={H - 8}
              textAnchor="middle"
              fill="#64748b"
              fontSize="9"
              fontFamily="ui-monospace, monospace"
            >
              {p.label}
            </text>
          ) : null,
        )}
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-3 text-[11px]">
        <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-amber-300/80">Tier-1 current</div>
          <div className="font-mono text-base text-amber-300">
            {last.tier1.toFixed(2)}
            <span className="ml-1 text-[10px] text-slate-400">/ 200k hrs</span>
          </div>
          <div className={`text-[10px] ${t1Trend < 0 ? 'text-ok' : 'text-danger'}`}>
            {t1Trend > 0 ? '+' : ''}
            {t1Trend.toFixed(2)} vs 24-mo start
          </div>
        </div>
        <div className="rounded-lg border border-violet-400/30 bg-violet-400/5 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-violet-300/80">Tier-2 current</div>
          <div className="font-mono text-base text-violet-300">
            {last.tier2.toFixed(2)}
            <span className="ml-1 text-[10px] text-slate-400">/ 200k hrs</span>
          </div>
          <div className={`text-[10px] ${t2Trend < 0 ? 'text-ok' : 'text-danger'}`}>
            {t2Trend > 0 ? '+' : ''}
            {t2Trend.toFixed(2)} vs 24-mo start
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 7. Active bypasses table
// ---------------------------------------------------------------------------
function BypassesPanel() {
  const { seedFor } = useQuarter();
  const bypasses = useMemo(
    () => buildBypasses(seedFor(0x5af3a6)),
    [seedFor],
  );
  return (
    <Panel
      title="Active Bypasses"
      subtitle={`${bypasses.length} active · alarm + SIS overrides`}
      icon={<ShieldAlert className="h-4 w-4" />}
    >
      {bypasses.length === 0 ? (
        <div className="grid h-32 place-items-center text-sm text-slate-500">
          No active bypasses
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto pr-1">
          <table className="w-full border-separate border-spacing-y-1 text-[11px]">
            <thead>
              <tr className="text-left text-[9.5px] uppercase tracking-wider text-slate-500">
                <th className="pb-1.5">Tag</th>
                <th className="pb-1.5">Since</th>
                <th className="pb-1.5">Expiry</th>
                <th className="pb-1.5">Owner</th>
                <th className="pb-1.5 text-right">Risk</th>
              </tr>
            </thead>
            <tbody>
              {bypasses.map((b) => (
                <BypassRow key={b.id} bypass={b} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

function BypassRow({ bypass: b }: { bypass: Bypass }) {
  const today = new Date(2026, 3, 28);
  const expiry = new Date(b.expiry);
  const daysToExpiry = Math.round((expiry.getTime() - today.getTime()) / 86400000);
  const expiringSoon = daysToExpiry <= 3;
  const riskColor = bypassRiskColor(b.risk);

  return (
    <tr className="bg-ink-800/40">
      <td className="rounded-l-md px-2 py-1.5 align-top">
        <div className="font-mono text-[11px] font-semibold text-amber-300">{b.tag}</div>
        <div className="text-[9.5px] text-slate-500">{b.description}</div>
        <div className="mt-0.5 text-[9.5px] italic text-slate-600">{b.justification}</div>
      </td>
      <td className="px-2 py-1.5 align-top font-mono text-[10px] text-slate-400">{b.since}</td>
      <td className="px-2 py-1.5 align-top font-mono text-[10px]">
        <span className={expiringSoon ? 'text-danger' : 'text-slate-400'}>{b.expiry}</span>
        <div className={`text-[9px] ${expiringSoon ? 'text-danger' : 'text-slate-600'}`}>
          {daysToExpiry > 0 ? `${daysToExpiry}d left` : 'expired'}
        </div>
      </td>
      <td className="px-2 py-1.5 align-top text-[10px] text-slate-300">{b.owner}</td>
      <td className="rounded-r-md px-2 py-1.5 text-right align-top">
        <div className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: riskColor, boxShadow: `0 0 6px ${riskColor}` }}
          />
          <span
            className="font-mono text-[10px] uppercase tracking-wider"
            style={{ color: riskColor }}
          >
            {b.risk}
          </span>
        </div>
      </td>
    </tr>
  );
}

