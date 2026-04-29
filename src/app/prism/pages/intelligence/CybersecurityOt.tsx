import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bug,
  Clock,
  Network,
  Radar,
  ShieldCheck,
  ShieldAlert,
  Target,
  Workflow,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  anomalyCategories,
  buildAnomalySeries,
  buildCritMatrix,
  buildIocFunnel,
  buildKpis,
  buildThreatHeatmap,
  critColor,
  heatColor,
  mitreTechniques,
  overallReadiness,
  purdueAnomalies,
  purdueLevels,
  readiness,
  threatZones,
  toneBgClass,
  toneTextClass,
  trustColor,
  type AnomalyCategory,
  type FunnelStage,
  type KpiCard,
  type PurdueAnomaly,
  type PurdueLevel,
  type ReadinessMetric,
} from './CybersecurityOt.data';

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export function CybersecurityOt() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Cybersecurity & OT Resilience Monitoring"
      subtitle="OT/IT boundary posture, anomaly detection, and incident readiness."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="space-y-6"
        >
          <KpiStrip />
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <PurduePanel />
            </div>
            <div className="xl:col-span-7">
              <AnomalyTimeSeriesPanel />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ThreatHeatmapPanel />
            </div>
            <div className="xl:col-span-5">
              <FunnelPanel />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <CritMatrixPanel />
            </div>
            <div className="xl:col-span-5">
              <ReadinessPanel />
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Panel chrome
// ---------------------------------------------------------------------------
function Panel({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <header className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-md border border-ink-600 bg-ink-800/70 text-amber-300">
            {icon}
          </span>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200">{title}</h2>
        </div>
        {hint && (
          <span className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{hint}</span>
        )}
      </header>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0xc7be12)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiTile({ kpi }: { kpi: KpiCard }) {
  const sparkPath = useMemo(() => buildSparkPath(kpi.spark), [kpi.spark]);
  const tone = toneTextClass(kpi.tone);
  const deltaSign = kpi.delta > 0 ? '+' : kpi.delta < 0 ? '' : '±';
  const deltaTone =
    kpi.delta === 0
      ? 'text-slate-400'
      : kpi.tone === 'ok'
        ? 'text-ok'
        : kpi.tone === 'warn'
          ? 'text-warn'
          : kpi.tone === 'danger'
            ? 'text-danger'
            : 'text-slate-400';

  return (
    <div className={`rounded-xl border bg-ink-900/60 p-3 ${toneBgClass(kpi.tone)}`}>
      <div className="flex items-baseline justify-between">
        <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400">{kpi.label}</div>
        <div className={`text-[11px] font-mono ${deltaTone}`}>
          {deltaSign}
          {Math.abs(kpi.delta).toFixed(1)}%
        </div>
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <div className={`text-2xl font-semibold tracking-tight ${tone}`}>{kpi.value}</div>
        {kpi.unit && <div className="text-xs text-slate-500">{kpi.unit}</div>}
      </div>
      <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="mt-2 h-7 w-full">
        <path d={sparkPath.area} fill="rgba(245, 158, 11, 0.15)" />
        <path d={sparkPath.line} fill="none" stroke="#f59e0b" strokeWidth="1.4" />
      </svg>
      <div className="mt-1 text-[10px] text-slate-500">{kpi.hint}</div>
    </div>
  );
}

function buildSparkPath(values: number[]) {
  const W = 100;
  const H = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = W / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = H - ((v - min) / range) * (H - 4) - 2;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  return { line, area };
}

// ---------------------------------------------------------------------------
// Purdue model topology
// ---------------------------------------------------------------------------
function PurduePanel() {
  const W = 520;
  const rowH = 60;
  const gap = 14;
  const totalH = purdueLevels.length * (rowH + gap) + 8;
  const rowY = (idx: number) => 8 + idx * (rowH + gap);
  const idIndex = new Map(purdueLevels.map((l, i) => [l.id, i] as const));

  return (
    <Panel
      icon={<Network className="h-4 w-4" />}
      title="Purdue Model Topology"
      hint="OT / IT boundary"
    >
      <div className="text-[11px] text-slate-400 mb-3">
        Level-by-level asset count and zone trust. Anomalous cross-level flows shown in red.
      </div>
      <svg
        viewBox={`0 0 ${W} ${totalH}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full"
        style={{ maxHeight: 540 }}
      >
        <defs>
          <marker
            id="arrowDanger"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8 Z" fill="#ef4444" />
          </marker>
          <marker
            id="arrowWarn"
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0 0 L8 4 L0 8 Z" fill="#f59e0b" />
          </marker>
        </defs>

        {/* Boundary band hint between L3.5 and L3 (IT/OT) */}
        {(() => {
          const top = rowY(1) + rowH + 2;
          const bot = rowY(2) - 2;
          return (
            <g>
              <rect
                x="0"
                y={top}
                width={W}
                height={Math.max(0, bot - top)}
                fill="rgba(245,158,11,0.05)"
              />
              <text
                x={W - 6}
                y={top + 10}
                textAnchor="end"
                fontSize="9"
                fill="#f59e0b"
                opacity="0.85"
              >
                IT / OT BOUNDARY
              </text>
            </g>
          );
        })()}

        {purdueLevels.map((lvl, i) => (
          <PurdueRow key={lvl.id} level={lvl} y={rowY(i)} width={W} height={rowH} />
        ))}

        {purdueAnomalies.map((an, i) => (
          <PurdueAnomalyArrow
            key={i}
            an={an}
            rowYFn={rowY}
            rowH={rowH}
            idIndex={idIndex}
            width={W}
            offsetX={70 + i * 18}
          />
        ))}
      </svg>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <LegendDot color="#10b981" label="trust ≥ 90" />
          <LegendDot color="#f59e0b" label="60–89" />
          <LegendDot color="#ef4444" label="< 60" />
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1 text-danger">
            <span className="block h-px w-4 border-t border-dashed border-danger" />
            anomalous flow
          </span>
        </div>
      </div>
    </Panel>
  );
}

function PurdueRow({
  level,
  y,
  width,
  height,
}: {
  level: PurdueLevel;
  y: number;
  width: number;
  height: number;
}) {
  const trust = trustColor(level.trust);
  return (
    <g>
      <rect
        x="0"
        y={y}
        width={width}
        height={height}
        rx="8"
        fill="rgba(14,22,38,0.85)"
        stroke="#1a2542"
      />
      {/* Level chip */}
      <rect x="10" y={y + 10} width="44" height={height - 20} rx="6" fill="#0b1220" stroke="#243155" />
      <text
        x="32"
        y={y + height / 2 + 5}
        textAnchor="middle"
        fontSize="16"
        fontWeight="600"
        fill="#f59e0b"
        fontFamily="ui-monospace, monospace"
      >
        L{level.level}
      </text>

      {/* Name + description */}
      <text x="68" y={y + 22} fontSize="13" fontWeight="600" fill="#e2e8f0">
        {level.name}
      </text>
      <text x="68" y={y + 40} fontSize="11" fill="#94a3b8">
        {level.description}
      </text>

      {/* Asset count */}
      <text x={width - 152} y={y + 22} fontSize="10" fill="#64748b" textAnchor="end">
        ASSETS
      </text>
      <text
        x={width - 152}
        y={y + 42}
        fontSize="14"
        fontWeight="600"
        fill="#cbd5e1"
        textAnchor="end"
        fontFamily="ui-monospace, monospace"
      >
        {level.assets.toLocaleString()}
      </text>

      {/* Trust badge */}
      <rect
        x={width - 132}
        y={y + 12}
        width="118"
        height={height - 24}
        rx="6"
        fill="rgba(7,11,20,0.6)"
        stroke={trust}
        strokeOpacity="0.55"
      />
      <text x={width - 73} y={y + 26} fontSize="10" fill="#64748b" textAnchor="middle">
        ZONE TRUST
      </text>
      <text
        x={width - 73}
        y={y + 44}
        fontSize="16"
        fontWeight="700"
        fill={trust}
        textAnchor="middle"
        fontFamily="ui-monospace, monospace"
      >
        {level.trust}
      </text>
    </g>
  );
}

function PurdueAnomalyArrow({
  an,
  rowYFn,
  rowH,
  idIndex,
  width,
  offsetX,
}: {
  an: PurdueAnomaly;
  rowYFn: (i: number) => number;
  rowH: number;
  idIndex: Map<string, number>;
  width: number;
  offsetX: number;
}) {
  const fromIdx = idIndex.get(an.fromId);
  const toIdx = idIndex.get(an.toId);
  if (fromIdx === undefined || toIdx === undefined) return null;
  const color = an.severity === 'danger' ? '#ef4444' : '#f59e0b';
  const fromY = rowYFn(fromIdx) + (fromIdx <= toIdx ? rowH : 0);
  const toY = rowYFn(toIdx) + (fromIdx <= toIdx ? 0 : rowH);
  const x = width - 168 - offsetX;
  return (
    <g>
      <line
        x1={x}
        x2={x}
        y1={fromY}
        y2={toY}
        stroke={color}
        strokeWidth="1.4"
        strokeDasharray="5 4"
        markerEnd={an.severity === 'danger' ? 'url(#arrowDanger)' : 'url(#arrowWarn)'}
      />
      <rect
        x={x - 86}
        y={(fromY + toY) / 2 - 9}
        width="84"
        height="18"
        rx="9"
        fill="rgba(7,11,20,0.92)"
        stroke={color}
        strokeOpacity="0.6"
      />
      <text
        x={x - 44}
        y={(fromY + toY) / 2 + 4}
        textAnchor="middle"
        fontSize="9"
        fill={color}
      >
        {an.label}
      </text>
    </g>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      <span>{label}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Anomaly time-series (stacked area)
// ---------------------------------------------------------------------------
function AnomalyTimeSeriesPanel() {
  const { seedFor } = useQuarter();
  const anomalySeries = useMemo(
    () => buildAnomalySeries(seedFor(0xc7be13)),
    [seedFor],
  );
  const W = 720;
  const H = 240;
  const padL = 38;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const N = anomalySeries.length;
  const totals = anomalySeries.map(
    (p) => p.auth + p.network + p.command + p.file,
  );
  const yMax = Math.ceil(Math.max(...totals) / 10) * 10 + 10;

  const xs = anomalySeries.map((_, i) => padL + (innerW / Math.max(1, N - 1)) * i);
  const ord: AnomalyCategory[] = ['auth', 'network', 'command', 'file'];

  const stacks = ord.map((cat, ci) => {
    const cat0 = ord.slice(0, ci);
    const ys = anomalySeries.map((p) => {
      const base = cat0.reduce((acc, k) => acc + p[k], 0);
      return [base, base + p[cat]] as const;
    });
    return { cat, ys };
  });

  const yPx = (v: number) => padT + innerH - (v / yMax) * innerH;

  return (
    <Panel
      icon={<Activity className="h-4 w-4" />}
      title="7-Day Anomaly Counts"
      hint="auth · network · command · file"
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height: 260 }}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />
        {/* gridlines */}
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line
              x1={padL}
              x2={W - padR}
              y1={padT + innerH - g * innerH}
              y2={padT + innerH - g * innerH}
              stroke="#1a2542"
            />
            <text
              x={padL - 6}
              y={padT + innerH - g * innerH + 3}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace, monospace"
            >
              {Math.round(g * yMax)}
            </text>
          </g>
        ))}

        {stacks.map(({ cat, ys }) => {
          const color = anomalyCategories.find((c) => c.key === cat)!.color;
          const top = ys.map(([, hi], i) => `${i === 0 ? 'M' : 'L'}${xs[i].toFixed(2)} ${yPx(hi).toFixed(2)}`).join(' ');
          const bot = ys
            .map(([lo], i) => [xs[i], yPx(lo)] as const)
            .reverse()
            .map(([x, y], i) => `${i === 0 ? 'L' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`)
            .join(' ');
          const area = `${top} ${bot} Z`;
          const lineTop = ys.map(([, hi], i) => `${i === 0 ? 'M' : 'L'}${xs[i].toFixed(2)} ${yPx(hi).toFixed(2)}`).join(' ');
          return (
            <g key={cat}>
              <path d={area} fill={color} fillOpacity="0.45" />
              <path d={lineTop} fill="none" stroke={color} strokeOpacity="0.85" strokeWidth="1.3" />
            </g>
          );
        })}

        {/* x-axis labels */}
        {anomalySeries.map((p, i) => (
          <text
            key={p.day}
            x={xs[i]}
            y={H - 10}
            fontSize="10"
            fill="#94a3b8"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            {p.day}
          </text>
        ))}

        {/* Friday spike marker */}
        <line
          x1={xs[4]}
          x2={xs[4]}
          y1={padT}
          y2={padT + innerH}
          stroke="#f59e0b"
          strokeOpacity="0.45"
          strokeDasharray="3 3"
        />
        <text x={xs[4] + 4} y={padT + 12} fontSize="9" fill="#f59e0b">
          Fri spike
        </text>
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        {anomalyCategories.map((c) => (
          <span key={c.key} className="inline-flex items-center gap-1.5">
            <span className="block h-2.5 w-3 rounded-sm" style={{ background: c.color }} />
            {c.label}
          </span>
        ))}
        <span className="ml-auto font-mono text-slate-500">
          7-day total {totals.reduce((a, b) => a + b, 0)}
        </span>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Threat heatmap
// ---------------------------------------------------------------------------
function ThreatHeatmapPanel() {
  const { seedFor } = useQuarter();
  const threatHeatmap = useMemo(
    () => buildThreatHeatmap(seedFor(0xc7be14)),
    [seedFor],
  );
  const [hover, setHover] = useState<{ zone: string; tech: string; score: number; hits: number } | null>(null);
  const cellW = 56;
  const cellH = 38;
  const labelW = 130;
  const headerH = 34;
  const W = labelW + cellW * mitreTechniques.length + 8;
  const H = headerH + cellH * threatZones.length + 8;

  return (
    <Panel
      icon={<Radar className="h-4 w-4" />}
      title="Threat Heatmap (MITRE ATT&CK ICS)"
      hint="recent activity score"
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minHeight: 220 }}>
          <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

          {/* Column headers */}
          {mitreTechniques.map((t, i) => (
            <g key={t.id}>
              <text
                x={labelW + i * cellW + cellW / 2}
                y={20}
                fontSize="11"
                fill="#cbd5e1"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                {t.id}
              </text>
              <text
                x={labelW + i * cellW + cellW / 2}
                y={32}
                fontSize="9"
                fill="#64748b"
                textAnchor="middle"
              >
                {t.name.length > 10 ? `${t.name.slice(0, 10)}…` : t.name}
              </text>
            </g>
          ))}

          {/* Rows */}
          {threatZones.map((zone, zi) => (
            <g key={zone}>
              <text
                x={labelW - 8}
                y={headerH + zi * cellH + cellH / 2 + 4}
                fontSize="11"
                fill="#e2e8f0"
                textAnchor="end"
              >
                {zone}
              </text>
              {mitreTechniques.map((t, ti) => {
                const cell = threatHeatmap.find((c) => c.zone === zone && c.technique === t.id)!;
                const x = labelW + ti * cellW + 2;
                const y = headerH + zi * cellH + 2;
                return (
                  <g
                    key={t.id}
                    onMouseEnter={() =>
                      setHover({ zone, tech: t.id, score: cell.score, hits: cell.hits24h })
                    }
                    onMouseLeave={() => setHover(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={cellW - 4}
                      height={cellH - 4}
                      rx="3"
                      fill={heatColor(cell.score)}
                      fillOpacity={0.35 + (cell.score / 100) * 0.6}
                      stroke={
                        hover && hover.zone === zone && hover.tech === t.id
                          ? '#f59e0b'
                          : '#0b1220'
                      }
                      strokeWidth={hover && hover.zone === zone && hover.tech === t.id ? 1.5 : 1}
                    />
                    <text
                      x={x + (cellW - 4) / 2}
                      y={y + (cellH - 4) / 2 + 4}
                      fontSize="11"
                      fontFamily="ui-monospace, monospace"
                      fill={cell.score >= 40 ? '#0b1220' : '#cbd5e1'}
                      textAnchor="middle"
                    >
                      {cell.score}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>

        {hover && (
          <div className="absolute right-2 top-2 rounded-md border border-amber-400/40 bg-ink-900/95 px-3 py-2 text-[11px] text-slate-200 shadow-glow">
            <div className="font-mono text-amber-300">
              {hover.tech} · {hover.zone}
            </div>
            <div className="text-slate-400">
              activity score{' '}
              <span className="font-mono text-slate-200">{hover.score}</span>
            </div>
            <div className="text-slate-400">
              hits 24h{' '}
              <span className="font-mono text-slate-200">{hover.hits}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
        <span>cool</span>
        <span className="inline-flex h-2 w-32 overflow-hidden rounded-sm">
          {[0, 20, 40, 60, 80].map((s) => (
            <span key={s} className="block h-full w-full" style={{ background: heatColor(s) }} />
          ))}
        </span>
        <span>hot</span>
        <span className="ml-auto font-mono text-slate-500">
          {threatZones.length} zones × {mitreTechniques.length} techniques
        </span>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// IoC funnel
// ---------------------------------------------------------------------------
function FunnelPanel() {
  const { seedFor } = useQuarter();
  const stages = useMemo(() => buildIocFunnel(seedFor(0xc7be15)), [seedFor]);
  const W = 460;
  const H = 250;
  const max = stages[0].count;
  const sliceH = (H - 20) / stages.length;
  const conv = (s: FunnelStage, i: number) =>
    i === 0 ? 100 : (s.count / stages[i - 1].count) * 100;

  return (
    <Panel
      icon={<Workflow className="h-4 w-4" />}
      title="IoC Triage Funnel"
      hint="alerts → remediated"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 260 }}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />
        {stages.map((s, i) => {
          const wTop = (s.count / max) * (W - 60);
          const wBot = i === stages.length - 1 ? wTop * 0.9 : (stages[i + 1].count / max) * (W - 60);
          const cx = W / 2;
          const yTop = 10 + i * sliceH;
          const yBot = yTop + sliceH - 6;
          const path = `M${cx - wTop / 2} ${yTop} L${cx + wTop / 2} ${yTop} L${cx + wBot / 2} ${yBot} L${cx - wBot / 2} ${yBot} Z`;
          const fill =
            s.tone === 'ok'
              ? '#10b981'
              : s.tone === 'warn'
                ? '#f59e0b'
                : s.tone === 'danger'
                  ? '#ef4444'
                  : '#22d3ee';
          return (
            <g key={s.id}>
              <path d={path} fill={fill} fillOpacity="0.22" stroke={fill} strokeOpacity="0.7" />
              <text
                x={cx}
                y={yTop + sliceH / 2 - 4}
                fontSize="12"
                fontWeight="600"
                fill="#e2e8f0"
                textAnchor="middle"
              >
                {s.label}
              </text>
              <text
                x={cx}
                y={yTop + sliceH / 2 + 12}
                fontSize="13"
                fill={fill}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                fontWeight="700"
              >
                {s.count.toLocaleString()}
              </text>
              <text
                x={W - 8}
                y={yTop + sliceH / 2 + 4}
                fontSize="10"
                fill="#94a3b8"
                textAnchor="end"
                fontFamily="ui-monospace, monospace"
              >
                {conv(s, i).toFixed(0)}%
              </text>
              <text
                x={8}
                y={yTop + sliceH / 2 + 4}
                fontSize="10"
                fill="#64748b"
                fontFamily="ui-monospace, monospace"
              >
                {(s.count / max * 100).toFixed(0)}% of intake
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>Stage labels: conversion vs prior step on the right</span>
        <span className="font-mono">
          end-to-end{' '}
          <span className="text-ok">
            {((stages[stages.length - 1].count / stages[0].count) * 100).toFixed(1)}%
          </span>
        </span>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Asset criticality matrix
// ---------------------------------------------------------------------------
function CritMatrixPanel() {
  const { seedFor } = useQuarter();
  const critMatrix = useMemo(() => buildCritMatrix(seedFor(0xc7be16)), [seedFor]);
  const cellSize = 64;
  const padL = 64;
  const padT = 22;
  const W = padL + 5 * cellSize + 24;
  const H = padT + 5 * cellSize + 60;

  return (
    <Panel
      icon={<Target className="h-4 w-4" />}
      title="Asset Criticality Matrix"
      hint="likelihood × consequence"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 380 }}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

        {/* Y-axis label */}
        <text
          x={14}
          y={padT + (5 * cellSize) / 2}
          fontSize="11"
          fill="#94a3b8"
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + (5 * cellSize) / 2})`}
        >
          CONSEQUENCE
        </text>
        {/* Y ticks */}
        {[5, 4, 3, 2, 1].map((c, i) => (
          <text
            key={c}
            x={padL - 6}
            y={padT + i * cellSize + cellSize / 2 + 4}
            fontSize="11"
            fill="#cbd5e1"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            {c}
          </text>
        ))}

        {/* X ticks */}
        {[1, 2, 3, 4, 5].map((l, i) => (
          <text
            key={l}
            x={padL + i * cellSize + cellSize / 2}
            y={padT + 5 * cellSize + 18}
            fontSize="11"
            fill="#cbd5e1"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            {l}
          </text>
        ))}
        <text
          x={padL + (5 * cellSize) / 2}
          y={padT + 5 * cellSize + 36}
          fontSize="11"
          fill="#94a3b8"
          textAnchor="middle"
        >
          LIKELIHOOD
        </text>

        {critMatrix.map((cell) => {
          // grid is laid out with c=5 at top, c=1 at bottom; l=1 left to l=5 right
          const col = cell.l - 1;
          const row = 5 - cell.c;
          const x = padL + col * cellSize + 2;
          const y = padT + row * cellSize + 2;
          const fill = critColor(cell.level);
          return (
            <g key={`${cell.l}-${cell.c}`}>
              <rect
                x={x}
                y={y}
                width={cellSize - 4}
                height={cellSize - 4}
                rx="6"
                fill={fill}
                fillOpacity="0.18"
                stroke={fill}
                strokeOpacity="0.55"
              />
              <text
                x={x + (cellSize - 4) / 2}
                y={y + (cellSize - 4) / 2 + 2}
                fontSize="20"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
                fill="#e2e8f0"
                textAnchor="middle"
              >
                {cell.count}
              </text>
              <text
                x={x + (cellSize - 4) / 2}
                y={y + (cellSize - 4) / 2 + 18}
                fontSize="9"
                fill={fill}
                textAnchor="middle"
                opacity="0.85"
              >
                {cell.level.toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        <LegendDot color="#10b981" label="low" />
        <LegendDot color="#f59e0b" label="med" />
        <LegendDot color="#f97316" label="high" />
        <LegendDot color="#ef4444" label="critical" />
        <span className="ml-auto font-mono text-slate-500">
          total{' '}
          <span className="text-slate-300">
            {critMatrix.reduce((acc, c) => acc + c.count, 0)}
          </span>{' '}
          assets · {critMatrix.filter((c) => c.level === 'crit').reduce((acc, c) => acc + c.count, 0)} critical
        </span>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Drill / IR readiness
// ---------------------------------------------------------------------------
function ReadinessPanel() {
  return (
    <Panel
      icon={<ShieldCheck className="h-4 w-4" />}
      title="Incident Response Readiness"
      hint="RTO · RPO · runbooks · training"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ReadinessGauge value={overallReadiness} />
        <div className="space-y-2">
          {readiness.map((m) => (
            <ReadinessRow key={m.id} metric={m} />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-md border border-ink-700 bg-ink-800/50 p-2 text-[11px] text-slate-400">
        <ShieldAlert className="h-4 w-4 text-amber-400" />
        <span>
          Next tabletop scheduled in{' '}
          <span className="font-mono text-slate-200">11 days</span> · runbook gap on{' '}
          <span className="text-warn">Tank Gauging zone</span> needs sign-off.
        </span>
      </div>
    </Panel>
  );
}

function ReadinessGauge({ value }: { value: number }) {
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const r = 70;
  const startA = -Math.PI * 1.1;
  const endA = Math.PI * 0.1;
  const sweep = endA - startA;
  const valA = startA + sweep * (value / 100);
  const arcPath = (a0: number, a1: number) => {
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const tone =
    value >= 90 ? '#10b981' : value >= 75 ? '#84cc16' : value >= 60 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-ink-700 bg-ink-900/60 p-3">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <path d={arcPath(startA, endA)} fill="none" stroke="#1a2542" strokeWidth="14" strokeLinecap="round" />
        <path d={arcPath(startA, valA)} fill="none" stroke={tone} strokeWidth="14" strokeLinecap="round" />
        {/* tick marks */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const a = startA + sweep * t;
          const x0 = cx + (r - 18) * Math.cos(a);
          const y0 = cy + (r - 18) * Math.sin(a);
          const x1 = cx + (r - 6) * Math.cos(a);
          const y1 = cy + (r - 6) * Math.sin(a);
          return (
            <line key={t} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#243155" strokeWidth="1.5" />
          );
        })}
        <text
          x={cx}
          y={cy + 4}
          fontSize="32"
          fontWeight="700"
          fill={tone}
          textAnchor="middle"
          fontFamily="ui-monospace, monospace"
        >
          {value}
        </text>
        <text x={cx} y={cy + 26} fontSize="11" fill="#94a3b8" textAnchor="middle">
          IR READINESS
        </text>
      </svg>
      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
        <Clock className="h-3.5 w-3.5 text-amber-400" />
        last drill: 23 d ago
      </div>
    </div>
  );
}

function ReadinessRow({ metric }: { metric: ReadinessMetric }) {
  const tone =
    metric.tone === 'ok' ? '#10b981' : metric.tone === 'warn' ? '#f59e0b' : '#ef4444';
  const targetX = `${Math.min(100, metric.target)}%`;
  return (
    <div className="rounded-md border border-ink-700 bg-ink-800/40 p-2.5">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-200">{metric.label}</span>
        <span className="font-mono text-xs" style={{ color: tone }}>
          {metric.value}%
        </span>
      </div>
      <div className="relative h-2 overflow-hidden rounded-sm bg-ink-700/60">
        <div
          className="absolute inset-y-0 left-0 rounded-sm"
          style={{ width: `${metric.value}%`, background: tone, opacity: 0.85 }}
        />
        <div
          className="absolute inset-y-[-2px] w-px bg-amber-300/70"
          style={{ left: targetX }}
          title={`target ${metric.target}%`}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
        <span>{metric.unitLabel}</span>
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-px bg-amber-300/80" /> target {metric.target}%
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Unused-icon tree-shake guard (keeps lucide imports we want available
// without the linter killing them if a section is trimmed in review).
// ---------------------------------------------------------------------------
const _icons = { AlertTriangle, Bug };
void _icons;
