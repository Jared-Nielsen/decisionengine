import { useState, useMemo } from 'react';
import {
  FileText,
  GitBranch,
  ScrollText,
  ShieldCheck,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Hash,
  Database,
  Cpu,
  Lightbulb,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  buildKpis,
  buildAuditEvents,
  buildCalibBins,
  buildDriftSeries,
  buildOverrideReasons,
  featured,
  shapSteps,
  dagNodes,
  dagEdges,
  driftThreshold,
  driftWarn,
  toneText,
  toneStroke,
  type KpiCard,
  type DagNode,
  type AuditEvent,
  type DriftSeries,
  type OverrideReason,
  type Tone,
} from './ModelExplainability.data';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function ModelExplainability() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Model Explainability & Audit Trail"
      subtitle="Decision provenance, feature attribution, and immutable audit log."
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
            <div className="xl:col-span-2 space-y-5">
              <FeaturedDecisionPanel />
              <ShapWaterfall />
              <DecisionDag />
            </div>
            <div className="space-y-5">
              <CalibrationPanel />
              <OverridePareto />
            </div>
          </div>
          <DriftLineChart />
          <AuditTimeline />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0xa11ce7)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiTile({ kpi }: { kpi: KpiCard }) {
  const min = Math.min(...kpi.spark);
  const max = Math.max(...kpi.spark);
  const W = 120;
  const H = 28;
  const path = kpi.spark
    .map((v, i) => {
      const x = (i / (kpi.spark.length - 1)) * W;
      const y = H - ((v - min) / Math.max(1e-6, max - min)) * H;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const strokeColor = toneStroke(kpi.tone);

  return (
    <div className="panel panel-hover p-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{kpi.label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="font-mono text-2xl text-white">{kpi.value}</span>
        {kpi.unit && <span className="text-xs text-slate-400">{kpi.unit}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between">
        <DeltaBadge delta={kpi.delta} tone={kpi.tone} />
        <span className="text-[10px] text-slate-500">{kpi.hint}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 h-7 w-full">
        <path d={path} fill="none" stroke={strokeColor} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function DeltaBadge({ delta, tone }: { delta: number; tone: Tone }) {
  if (delta === 0) {
    return <span className="text-[10px] text-slate-500">flat</span>;
  }
  const positive = delta > 0;
  const colorClass =
    tone === 'danger' || (tone === 'warn' && positive)
      ? 'text-danger'
      : tone === 'warn'
        ? 'text-warn'
        : positive
          ? 'text-ok'
          : 'text-warn';
  const Arrow = positive ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-0.5 font-mono text-[10px] ${colorClass}`}>
      <Arrow className="h-3 w-3" />
      {positive ? '+' : ''}
      {delta.toFixed(1)}%
    </span>
  );
}

// ---------------------------------------------------------------------------
// Featured decision header card
// ---------------------------------------------------------------------------
function FeaturedDecisionPanel() {
  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Featured decision
            </div>
            <div className="font-mono text-sm text-white">{featured.id}</div>
            <div className="text-xs text-slate-400">
              {featured.asset} · <span className="text-slate-300">{featured.recommendation}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-md border border-ink-700 bg-ink-900/70 px-2 py-1 font-mono text-slate-300">
            {featured.modelId} · {featured.modelVersion}
          </span>
          <span className="rounded-md border border-accent-400/40 bg-accent-400/10 px-2 py-1 font-mono text-accent-400">
            p(fail) {featured.predicted.toFixed(2)}
          </span>
          <span className="rounded-md border border-ok/40 bg-ok/10 px-2 py-1 font-mono text-ok">
            conf {(featured.confidence * 100).toFixed(0)}%
          </span>
          <span className="rounded-md border border-ok/40 bg-ok/10 px-2 py-1 text-ok">
            <CheckCircle2 className="mr-1 inline h-3 w-3" />
            {featured.outcome}
          </span>
          <span className="font-mono text-slate-500">{featured.timestamp}</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. SHAP-like waterfall
// ---------------------------------------------------------------------------
function ShapWaterfall() {
  const W = 1000;
  const H = 280;
  const padTop = 30;
  const padBottom = 30;
  const padLeft = 220;
  const padRight = 80;

  // Compute cumulative trail
  const baseline = featured.baseline;
  const final = featured.predicted;
  const steps = shapSteps;

  // Y axis: probability 0..1 mapped vertically
  const yMin = 0;
  const yMax = 1;
  const py = (p: number) =>
    padTop + (1 - (p - yMin) / (yMax - yMin)) * (H - padTop - padBottom);

  const baselineY = py(baseline);
  const finalY = py(final);

  // Build trail values
  const trail: { yStart: number; yEnd: number; signed: number }[] = [];
  let cur = baseline;
  for (const s of steps) {
    const next = Math.max(0, Math.min(1, cur + s.contribution));
    trail.push({ yStart: py(cur), yEnd: py(next), signed: s.contribution });
    cur = next;
  }

  // Bars stacked horizontally column by column
  const barWidth = (W - padLeft - padRight) / (steps.length + 2);
  const colCenter = (i: number) => padLeft + barWidth * (i + 0.5);

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Feature attribution waterfall</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            SHAP-like contributions of top 8 features for the featured decision.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-ok" /> positive push
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-danger" /> negative push
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

        {/* Y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line
              x1={padLeft - 8}
              x2={W - padRight}
              y1={py(g)}
              y2={py(g)}
              stroke="#1a2542"
              strokeDasharray={g === 0 || g === 1 ? '0' : '3 3'}
            />
            <text x={padLeft - 14} y={py(g) + 3} textAnchor="end" fontSize="10" fill="#475569" fontFamily="monospace">
              {g.toFixed(2)}
            </text>
          </g>
        ))}

        {/* Baseline bar */}
        <BarPair
          x={colCenter(0) - barWidth * 0.32}
          y={Math.min(py(0), baselineY)}
          height={Math.abs(py(0) - baselineY)}
          width={barWidth * 0.64}
          fill="#475569"
          opacity={0.55}
        />
        <text x={colCenter(0)} y={py(0) + 18} textAnchor="middle" fontSize="10" fill="#94a3b8">
          baseline
        </text>
        <text x={colCenter(0)} y={baselineY - 6} textAnchor="middle" fontSize="10" fill="#cbd5e1" fontFamily="monospace">
          {baseline.toFixed(2)}
        </text>

        {/* Step bars */}
        {steps.map((s, i) => {
          const t = trail[i];
          const positive = s.contribution >= 0;
          const color = positive ? '#10b981' : '#ef4444';
          const top = Math.min(t.yStart, t.yEnd);
          const h = Math.abs(t.yEnd - t.yStart);
          return (
            <g key={s.feature}>
              <rect
                x={colCenter(i + 1) - barWidth * 0.34}
                y={top}
                width={barWidth * 0.68}
                height={Math.max(2, h)}
                fill={color}
                opacity={0.85}
                rx="2"
              />
              <line
                x1={colCenter(i + 1) - barWidth * 0.34}
                x2={colCenter(i + 1) + barWidth * 0.34}
                y1={t.yStart}
                y2={t.yStart}
                stroke="#0f172a"
                strokeWidth="1"
              />
              {/* Connector to next column */}
              {i < steps.length - 1 && (
                <line
                  x1={colCenter(i + 1) + barWidth * 0.34}
                  x2={colCenter(i + 2) - barWidth * 0.34}
                  y1={t.yEnd}
                  y2={t.yEnd}
                  stroke="#243155"
                  strokeDasharray="2 3"
                />
              )}
              {/* Signed delta label */}
              <text
                x={colCenter(i + 1)}
                y={positive ? t.yEnd - 5 : t.yEnd + 12}
                textAnchor="middle"
                fontSize="10"
                fill={color}
                fontFamily="monospace"
              >
                {positive ? '+' : ''}
                {s.contribution.toFixed(3)}
              </text>
            </g>
          );
        })}

        {/* Final prediction */}
        <BarPair
          x={colCenter(steps.length + 1) - barWidth * 0.32}
          y={Math.min(py(0), finalY)}
          height={Math.abs(py(0) - finalY)}
          width={barWidth * 0.64}
          fill="#f59e0b"
          opacity={0.9}
        />
        <text x={colCenter(steps.length + 1)} y={py(0) + 18} textAnchor="middle" fontSize="10" fill="#fbbf24">
          prediction
        </text>
        <text
          x={colCenter(steps.length + 1)}
          y={finalY - 6}
          textAnchor="middle"
          fontSize="10"
          fill="#fde68a"
          fontFamily="monospace"
        >
          {final.toFixed(2)}
        </text>

        {/* Y-axis label */}
        <text
          x={14}
          y={H / 2}
          fontSize="10"
          fill="#64748b"
          transform={`rotate(-90 14 ${H / 2})`}
          textAnchor="middle"
          fontFamily="monospace"
        >
          p(failure 24h)
        </text>

        {/* Feature labels left side */}
        {steps.map((s, i) => (
          <g key={`lbl-${s.feature}`}>
            <text x={padLeft - 14} y={padTop + 10 + i * 22} textAnchor="end" fontSize="10" fill="#cbd5e1">
              {s.feature}
            </text>
            <text
              x={padLeft - 14}
              y={padTop + 22 + i * 22}
              textAnchor="end"
              fontSize="9"
              fill="#64748b"
              fontFamily="monospace"
            >
              {s.value}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function BarPair(props: {
  x: number;
  y: number;
  height: number;
  width: number;
  fill: string;
  opacity?: number;
}) {
  return (
    <rect
      x={props.x}
      y={props.y}
      width={props.width}
      height={Math.max(2, props.height)}
      fill={props.fill}
      opacity={props.opacity}
      rx="3"
    />
  );
}

// ---------------------------------------------------------------------------
// 3. Decision DAG
// ---------------------------------------------------------------------------
function DecisionDag() {
  const [selected, setSelected] = useState<string>('mdl');
  const W = 960;
  const H = 220;
  const node = dagNodes.find((n) => n.id === selected) ?? dagNodes[0];

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Decision DAG</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Click any node to inspect lineage. Edges carry confidence and timestamps.
          </p>
        </div>
        <div className="hidden text-[11px] text-slate-500 sm:block">
          input → model → reco → action → outcome
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

        {/* Edges */}
        {dagEdges.map((e) => {
          const from = dagNodes.find((n) => n.id === e.from)!;
          const to = dagNodes.find((n) => n.id === e.to)!;
          const x1 = from.x + 80;
          const x2 = to.x;
          const y = from.y + 30;
          return (
            <g key={`${e.from}-${e.to}`}>
              <line x1={x1} x2={x2 - 6} y1={y} y2={y} stroke="#243155" strokeWidth="1.5" />
              <polygon
                points={`${x2 - 6},${y - 4} ${x2},${y} ${x2 - 6},${y + 4}`}
                fill="#475569"
              />
              <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle" fontSize="9.5" fill="#94a3b8">
                {e.label}
              </text>
              <text
                x={(x1 + x2) / 2}
                y={y + 14}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
                fontFamily="monospace"
              >
                {e.ts}
              </text>
            </g>
          );
        })}

        {/* Nodes */}
        {dagNodes.map((n) => (
          <DagNodeCard
            key={n.id}
            node={n}
            selected={selected === n.id}
            onSelect={() => setSelected(n.id)}
          />
        ))}
      </svg>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-ink-700 bg-ink-900/60 p-3">
          <div className="flex items-center gap-2">
            <DagNodeIcon kind={node.kind} />
            <span className="text-sm font-semibold text-white">{node.title}</span>
            <span className="text-xs text-slate-500">· {node.subtitle}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{node.detail}</p>
        </div>
        <div className="rounded-lg border border-ink-700 bg-ink-900/60 p-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Lineage hash</div>
          <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-amber-300">
            <Hash className="h-3 w-3" />
            sha256 · 4f8a…91c0
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Replayable bundle · 142 inputs · 4.1 MB
          </div>
        </div>
      </div>
    </div>
  );
}

function DagNodeCard({
  node,
  selected,
  onSelect,
}: {
  node: DagNode;
  selected: boolean;
  onSelect: () => void;
}) {
  const palette: Record<DagNode['kind'], { stroke: string; fill: string; iconColor: string }> = {
    input:   { stroke: '#22d3ee', fill: 'rgba(34,211,238,0.10)',  iconColor: '#22d3ee' },
    model:   { stroke: '#a78bfa', fill: 'rgba(167,139,250,0.10)', iconColor: '#a78bfa' },
    reco:    { stroke: '#f59e0b', fill: 'rgba(245,158,11,0.12)',  iconColor: '#fbbf24' },
    action:  { stroke: '#10b981', fill: 'rgba(16,185,129,0.10)',  iconColor: '#10b981' },
    outcome: { stroke: '#f472b6', fill: 'rgba(244,114,182,0.10)', iconColor: '#f472b6' },
  };
  const p = palette[node.kind];
  return (
    <g onClick={onSelect} style={{ cursor: 'pointer' }}>
      <rect
        x={node.x}
        y={node.y}
        width={80}
        height={60}
        rx="8"
        fill={p.fill}
        stroke={p.stroke}
        strokeWidth={selected ? 2 : 1}
        opacity={selected ? 1 : 0.85}
      />
      <text x={node.x + 40} y={node.y + 14} textAnchor="middle" fontSize="9" fill={p.iconColor}>
        {node.kind}
      </text>
      <text x={node.x + 40} y={node.y + 32} textAnchor="middle" fontSize="10.5" fill="#e2e8f0">
        {truncate(node.title, 12)}
      </text>
      <text x={node.x + 40} y={node.y + 48} textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace">
        {truncate(node.subtitle, 14)}
      </text>
    </g>
  );
}

function DagNodeIcon({ kind }: { kind: DagNode['kind'] }) {
  const cls = 'h-4 w-4';
  if (kind === 'input') return <Database className={`${cls} text-accent-400`} />;
  if (kind === 'model') return <Cpu className={`${cls} text-violet-400`} />;
  if (kind === 'reco') return <Lightbulb className={`${cls} text-amber-400`} />;
  if (kind === 'action') return <CheckCircle2 className={`${cls} text-ok`} />;
  return <Activity className={`${cls} text-pink-400`} />;
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

// ---------------------------------------------------------------------------
// 4. Calibration curve
// ---------------------------------------------------------------------------
function CalibrationPanel() {
  const { seedFor } = useQuarter();
  const calibBins = useMemo(
    () => buildCalibBins(seedFor(0xa11ce8)),
    [seedFor],
  );
  const brierScore = useMemo(() => {
    const totalCount = calibBins.reduce((s, b) => s + b.count, 0);
    const w = calibBins.reduce(
      (s, b) => s + b.count * (b.observed - b.predicted) ** 2,
      0,
    );
    return totalCount === 0 ? 0 : w / totalCount;
  }, [calibBins]);
  const W = 360;
  const H = 320;
  const pad = 36;
  const px = (v: number) => pad + v * (W - pad - 16);
  const py = (v: number) => H - pad - v * (H - pad - 16);

  const path = calibBins
    .map((b, i) => `${i === 0 ? 'M' : 'L'}${px(b.predicted)} ${py(b.observed)}`)
    .join(' ');

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Confidence calibration</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">Reliability diagram · 30d window</p>
        </div>
        <div className="rounded-md border border-accent-400/40 bg-accent-400/10 px-2 py-1 font-mono text-[11px] text-accent-400">
          Brier {brierScore.toFixed(4)}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

        {/* Gridlines */}
        {[0.2, 0.4, 0.6, 0.8].map((g) => (
          <g key={g}>
            <line x1={px(g)} x2={px(g)} y1={pad} y2={H - pad} stroke="#1a2542" />
            <line x1={pad} x2={W - 16} y1={py(g)} y2={py(g)} stroke="#1a2542" />
          </g>
        ))}

        {/* Axes */}
        <line x1={pad} x2={W - 16} y1={H - pad} y2={H - pad} stroke="#33416d" />
        <line x1={pad} x2={pad} y1={pad} y2={H - pad} stroke="#33416d" />

        {/* Ideal 45° line */}
        <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} stroke="#475569" strokeDasharray="4 4" strokeWidth="1.2" />
        <text x={px(0.78)} y={py(0.83)} fontSize="9" fill="#64748b" fontFamily="monospace">
          ideal
        </text>

        {/* Bin polyline */}
        <path d={path} fill="none" stroke="#22d3ee" strokeWidth="1.6" />

        {/* Points */}
        {calibBins.map((b) => (
          <g key={b.bucket}>
            <circle
              cx={px(b.predicted)}
              cy={py(b.observed)}
              r={Math.max(3, Math.sqrt(b.count) * 0.5)}
              fill="rgba(34,211,238,0.25)"
              stroke="#22d3ee"
              strokeWidth="1.2"
            />
          </g>
        ))}

        {/* Axis labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <text x={px(t)} y={H - pad + 14} fontSize="9" fill="#64748b" textAnchor="middle" fontFamily="monospace">
              {t.toFixed(2)}
            </text>
            <text x={pad - 8} y={py(t) + 3} fontSize="9" fill="#64748b" textAnchor="end" fontFamily="monospace">
              {t.toFixed(2)}
            </text>
          </g>
        ))}

        <text x={W / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          predicted probability
        </text>
        <text
          x={12}
          y={H / 2}
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
          transform={`rotate(-90 12 ${H / 2})`}
        >
          observed frequency
        </text>
      </svg>

      <div className="mt-2 grid grid-cols-3 gap-2 text-[10px] text-slate-400">
        <Stat label="Bins" value={String(calibBins.length)} />
        <Stat label="Samples" value={String(calibBins.reduce((s, b) => s + b.count, 0))} />
        <Stat label="ECE" value={ece(calibBins).toFixed(3)} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className="font-mono text-xs text-slate-200">{value}</div>
    </div>
  );
}

function ece(
  bins: { predicted: number; observed: number; count: number }[],
): number {
  const total = bins.reduce((s, b) => s + b.count, 0);
  return bins.reduce((s, b) => s + (b.count / total) * Math.abs(b.predicted - b.observed), 0);
}

// ---------------------------------------------------------------------------
// 5. Audit timeline
// ---------------------------------------------------------------------------
function AuditTimeline() {
  const { seedFor } = useQuarter();
  const { events: auditEvents, filters: auditFilters } = useMemo(
    () => buildAuditEvents(seedFor(0xa11ce9)),
    [seedFor],
  );
  const [activeFilter, setActiveFilter] = useState('all');
  const filtered = useMemo(() => {
    if (activeFilter === 'overrides') return auditEvents.filter((e) => e.override);
    return auditEvents;
  }, [activeFilter, auditEvents]);

  return (
    <div className="panel p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Audit trail</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Last 12 events · immutable hash chain · SOX retention 7y
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {auditFilters.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`pill border ${
                activeFilter === f.id
                  ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                  : 'border-ink-700 bg-ink-900/60 text-slate-400 hover:border-ink-600'
              }`}
            >
              {f.label}
              <span className="ml-1 font-mono text-[10px] text-slate-500">{f.count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[7px] top-0 bottom-0 w-px bg-ink-700" />
        <ul className="space-y-2">
          {filtered.map((e) => (
            <AuditRow key={e.id} event={e} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function AuditRow({ event }: { event: AuditEvent }) {
  const dotColor = event.override ? 'bg-warn' : 'bg-accent-400';
  return (
    <li className="relative flex items-start gap-3 pl-6">
      <span className={`absolute left-0 top-2 h-3.5 w-3.5 rounded-full border-2 border-ink-900 ${dotColor}`} />
      <div className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-ink-700 bg-ink-900/60 px-3 py-2 text-[11px]">
        <span className="font-mono text-slate-500">{event.date} {event.ts}</span>
        <span className="font-mono text-amber-300">{event.id}</span>
        <span className="rounded border border-ink-700 bg-ink-800/60 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
          {event.app}
        </span>
        <span className="text-slate-200">
          <span className="text-slate-400">{event.actor}</span> {event.action}
        </span>
        <span className="rounded border border-violet-400/30 bg-violet-400/5 px-1.5 py-0.5 font-mono text-[10px] text-violet-300">
          {event.modelVer}
        </span>
        {event.override && (
          <span className="inline-flex items-center gap-1 rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-warn">
            <AlertTriangle className="h-3 w-3" /> override
          </span>
        )}
        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[10px] text-slate-500">
          <Hash className="h-3 w-3" />
          {event.hash}
        </span>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
// 6. Drift line chart
// ---------------------------------------------------------------------------
function DriftLineChart() {
  const { seedFor } = useQuarter();
  const driftSeries = useMemo(
    () => buildDriftSeries(seedFor(0xa11cea)),
    [seedFor],
  );
  const W = 1100;
  const H = 280;
  const padTop = 22;
  const padBottom = 30;
  const padLeft = 46;
  const padRight = 12;
  const N = 90;
  const yMax = 0.4;

  const px = (i: number) => padLeft + (i / (N - 1)) * (W - padLeft - padRight);
  const py = (v: number) => padTop + (1 - v / yMax) * (H - padTop - padBottom);

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Model drift · top 6 features</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            PSI over 90 days · alert at PSI &ge; {driftThreshold.toFixed(2)} · warn at {driftWarn.toFixed(2)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px]">
          {driftSeries.map((s) => (
            <span key={s.feature} className="inline-flex items-center gap-1.5 text-slate-400">
              <span className="h-2 w-3 rounded-sm" style={{ background: s.color }} />
              {s.feature}
              <span className="font-mono text-slate-500">{s.current.toFixed(2)}</span>
            </span>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" rx="6" />

        {/* Threshold zones */}
        <rect
          x={padLeft}
          y={padTop}
          width={W - padLeft - padRight}
          height={py(driftThreshold) - padTop}
          fill="rgba(239,68,68,0.06)"
        />
        <rect
          x={padLeft}
          y={py(driftThreshold)}
          width={W - padLeft - padRight}
          height={py(driftWarn) - py(driftThreshold)}
          fill="rgba(245,158,11,0.05)"
        />

        {/* Threshold lines */}
        <line
          x1={padLeft}
          x2={W - padRight}
          y1={py(driftThreshold)}
          y2={py(driftThreshold)}
          stroke="rgba(239,68,68,0.6)"
          strokeDasharray="4 4"
        />
        <text x={W - padRight - 4} y={py(driftThreshold) - 3} fontSize="9" fill="#ef4444" textAnchor="end" fontFamily="monospace">
          alert {driftThreshold.toFixed(2)}
        </text>
        <line
          x1={padLeft}
          x2={W - padRight}
          y1={py(driftWarn)}
          y2={py(driftWarn)}
          stroke="rgba(245,158,11,0.6)"
          strokeDasharray="4 4"
        />
        <text x={W - padRight - 4} y={py(driftWarn) - 3} fontSize="9" fill="#f59e0b" textAnchor="end" fontFamily="monospace">
          warn {driftWarn.toFixed(2)}
        </text>

        {/* Y axis labels */}
        {[0, 0.1, 0.2, 0.3, 0.4].map((g) => (
          <g key={g}>
            <line x1={padLeft - 4} x2={padLeft} y1={py(g)} y2={py(g)} stroke="#33416d" />
            <text x={padLeft - 8} y={py(g) + 3} textAnchor="end" fontSize="9" fill="#64748b" fontFamily="monospace">
              {g.toFixed(2)}
            </text>
          </g>
        ))}

        {/* X axis labels (day markers) */}
        {[0, 30, 60, 89].map((d) => (
          <g key={d}>
            <line x1={px(d)} x2={px(d)} y1={H - padBottom} y2={H - padBottom + 4} stroke="#33416d" />
            <text x={px(d)} y={H - padBottom + 14} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="monospace">
              d-{89 - d}
            </text>
          </g>
        ))}

        {/* Series lines */}
        {driftSeries.map((s) => (
          <DriftLine key={s.feature} series={s} px={px} py={py} />
        ))}

        {/* Alert pins */}
        {driftSeries.map((s) =>
          s.alertDay !== undefined ? (
            <g key={`pin-${s.feature}`}>
              <circle cx={px(s.alertDay)} cy={py(s.values[s.alertDay])} r="4" fill={s.color} stroke="#0b1220" strokeWidth="1.2" />
              <line
                x1={px(s.alertDay)}
                x2={px(s.alertDay)}
                y1={py(s.values[s.alertDay]) - 6}
                y2={py(s.values[s.alertDay]) - 22}
                stroke={s.color}
                strokeWidth="1"
              />
              <rect
                x={px(s.alertDay) - 36}
                y={py(s.values[s.alertDay]) - 36}
                width={72}
                height={14}
                rx="3"
                fill="rgba(15,23,42,0.92)"
                stroke={s.color}
                strokeOpacity="0.7"
              />
              <text
                x={px(s.alertDay)}
                y={py(s.values[s.alertDay]) - 26}
                fontSize="9"
                fill={s.color}
                textAnchor="middle"
                fontFamily="monospace"
              >
                drift alert
              </text>
            </g>
          ) : null,
        )}
      </svg>
    </div>
  );
}

function DriftLine({
  series,
  px,
  py,
}: {
  series: DriftSeries;
  px: (i: number) => number;
  py: (v: number) => number;
}) {
  const path = series.values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`)
    .join(' ');
  return <path d={path} fill="none" stroke={series.color} strokeWidth="1.4" opacity={0.9} />;
}

// ---------------------------------------------------------------------------
// 7. Override pareto
// ---------------------------------------------------------------------------
function OverridePareto() {
  const { seedFor } = useQuarter();
  const { reasons: overrideReasons, total: overrideTotal } = useMemo(
    () => buildOverrideReasons(seedFor(0xa11ceb)),
    [seedFor],
  );
  const max = overrideReasons[0]?.count ?? 1;
  let cumulative = 0;

  return (
    <div className="panel p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Override pareto</h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Reasons (last 30d) · {overrideTotal} overrides total
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {overrideReasons.map((r) => {
          cumulative += r.count;
          const pct = (r.count / max) * 100;
          const cumPct = (cumulative / overrideTotal) * 100;
          return (
            <ParetoRow
              key={r.id}
              reason={r}
              widthPct={pct}
              cumPct={cumPct}
            />
          );
        })}
      </ul>
    </div>
  );
}

function ParetoRow({
  reason,
  widthPct,
  cumPct,
}: {
  reason: OverrideReason;
  widthPct: number;
  cumPct: number;
}) {
  return (
    <li>
      <div className="mb-0.5 flex items-baseline justify-between text-[11px]">
        <span className={`text-slate-300 ${toneText(reason.tone)}`}>{reason.label}</span>
        <span className="font-mono text-slate-400">
          {reason.count}
          <span className="ml-1.5 text-slate-500">cum {cumPct.toFixed(0)}%</span>
        </span>
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded bg-ink-900/60">
        <div
          className="h-full rounded"
          style={{
            width: `${widthPct}%`,
            background: toneStroke(reason.tone),
            opacity: 0.85,
          }}
        />
      </div>
    </li>
  );
}
