import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CircleDot,
  Filter,
  Gauge,
  Layers,
  LineChart,
  Radio,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  bandColor,
  critColor,
  buildAtRisk,
  buildCritMatrix,
  buildFailureModes,
  buildFftSpec,
  buildHealthHeatmap,
  buildKpis,
  buildRulBins,
  buildVibTrend,
  fftRunningHz,
  healthColor,
  heatmapClasses,
  heatmapUnits,
  pfAssetPosition,
  pfTechs,
  priorityColor,
} from './AssetReliability.data';
import type {
  HeatCell,
  KpiCard as KpiCardData,
} from './AssetReliability.data';

export function AssetReliability() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Asset Reliability & Predictive Maintenance"
      subtitle="Failure-mode detection and remaining useful life across rotating + fixed equipment."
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
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <CriticalityMatrix />
            </div>
            <div className="lg:col-span-2">
              <HealthHeatmap />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <RulDistribution />
            </div>
            <div className="lg:col-span-2">
              <VibrationPanel />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <PfCurve />
            </div>
            <div className="lg:col-span-1">
              <FailurePareto />
            </div>
          </div>
          <AtRiskTable />
          <MaintenanceGantt />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0xa55e7)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} k={k} />
      ))}
    </div>
  );
}

function KpiTile({ k }: { k: KpiCardData }) {
  const tone =
    k.tone === 'ok'
      ? 'text-ok'
      : k.tone === 'warn'
        ? 'text-warn'
        : k.tone === 'danger'
          ? 'text-danger'
          : 'text-slate-300';
  const deltaUp = k.delta >= 0;
  const goodUp = k.id !== 'mttr' && k.id !== 'rul';
  const deltaTone =
    deltaUp === goodUp ? 'text-ok' : k.tone === 'danger' ? 'text-danger' : 'text-warn';
  const Icon =
    k.id === 'mtbf'
      ? Gauge
      : k.id === 'mttr'
        ? Wrench
        : k.id === 'oee'
          ? Activity
          : k.id === 'critGreen'
            ? ShieldCheck
            : k.id === 'rul'
              ? AlertTriangle
              : Sparkles;

  return (
    <div className="panel panel-hover relative overflow-hidden p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <Icon className="h-3.5 w-3.5 text-slate-500" />
          {k.label}
        </div>
        <span className={`flex items-center gap-0.5 text-[11px] font-medium ${deltaTone}`}>
          {deltaUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(k.delta).toFixed(1)}%
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={`font-mono text-2xl font-semibold ${tone}`}>{k.value}</span>
        {k.unit && <span className="text-xs text-slate-400">{k.unit}</span>}
      </div>
      <Sparkline points={k.spark} tone={k.tone} />
    </div>
  );
}

function Sparkline({ points, tone }: { points: number[]; tone: KpiCardData['tone'] }) {
  const W = 200;
  const H = 36;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const stroke =
    tone === 'ok'
      ? '#10b981'
      : tone === 'warn'
        ? '#f59e0b'
        : tone === 'danger'
          ? '#ef4444'
          : '#22d3ee';
  const path = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * W;
      const y = H - ((v - min) / span) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `${path} L${W} ${H} L0 ${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={36} className="mt-2">
      <path d={area} fill={stroke} fillOpacity="0.08" />
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.5" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Section header helper
// ---------------------------------------------------------------------------
function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  right,
}: {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  right?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 grid h-7 w-7 place-items-center rounded-md border border-ink-700 bg-ink-850 text-amber-300">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div>
          <div className="text-sm font-semibold text-slate-200">{title}</div>
          {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
        </div>
      </div>
      {right}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Criticality matrix
// ---------------------------------------------------------------------------
function CriticalityMatrix() {
  const { seedFor } = useQuarter();
  const critMatrix = useMemo(() => buildCritMatrix(seedFor(0xa55e8)), [seedFor]);
  const [hover, setHover] = useState<string | null>(null);
  const W = 360;
  const H = 360;
  const pad = { l: 36, r: 12, t: 14, b: 36 };
  const cellW = (W - pad.l - pad.r) / 5;
  const cellH = (H - pad.t - pad.b) / 5;

  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="Asset Criticality Matrix"
        subtitle="Likelihood x Consequence · counts per cell"
        icon={Layers}
      />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={340}>
        <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">
          Consequence
        </text>
        <text
          x={10}
          y={H / 2}
          textAnchor="middle"
          fontSize="10"
          fill="#94a3b8"
          transform={`rotate(-90 10 ${H / 2})`}
        >
          Likelihood
        </text>
        {[1, 2, 3, 4, 5].map((n) => (
          <text
            key={`cx-${n}`}
            x={pad.l + cellW * (n - 0.5)}
            y={H - pad.b + 14}
            textAnchor="middle"
            fontSize="10"
            fill="#64748b"
          >
            {n}
          </text>
        ))}
        {[1, 2, 3, 4, 5].map((n) => (
          <text
            key={`cy-${n}`}
            x={pad.l - 8}
            y={H - pad.b - cellH * (n - 0.5) + 3}
            textAnchor="end"
            fontSize="10"
            fill="#64748b"
          >
            {n}
          </text>
        ))}
        {critMatrix.map((cell) => {
          const x = pad.l + cellW * (cell.c - 1);
          const y = H - pad.b - cellH * cell.l;
          const fill = critColor(cell.level);
          const key = `${cell.l}-${cell.c}`;
          const isHover = hover === key;
          return (
            <g
              key={key}
              onMouseEnter={() => setHover(key)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={x + 1}
                y={y + 1}
                width={cellW - 2}
                height={cellH - 2}
                rx={4}
                fill={fill}
                fillOpacity={isHover ? 0.55 : 0.32}
                stroke={fill}
                strokeOpacity={isHover ? 1 : 0.55}
              />
              <text
                x={x + cellW / 2}
                y={y + cellH / 2 + 4}
                textAnchor="middle"
                fontSize="13"
                fontWeight="600"
                fill="#f8fafc"
              >
                {cell.count}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <LegendDot color="#10b981" label="Low" />
        <LegendDot color="#f59e0b" label="Medium" />
        <LegendDot color="#ef4444" label="High" />
        <span className="font-mono">
          {critMatrix.reduce((a, c) => a + c.count, 0)} assets total
        </span>
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-block h-2 w-2 rounded-sm" style={{ background: color }} />
      <span className="text-slate-400">{label}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Equipment health heatmap
// ---------------------------------------------------------------------------
function HealthHeatmap() {
  const { seedFor } = useQuarter();
  const healthHeatmap = useMemo(
    () => buildHealthHeatmap(seedFor(0xa55e9)),
    [seedFor],
  );
  const [hover, setHover] = useState<{ unit: string; klass: string } | null>(null);
  const cell = hover
    ? healthHeatmap.find((c) => c.unit === hover.unit && c.klass === hover.klass)
    : null;
  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="Equipment Health Heatmap"
        subtitle="Health index 0-100 · unit x asset class"
        icon={Gauge}
        right={
          <div className="flex items-center gap-2 text-[10px] text-slate-500">
            <span>0</span>
            <span
              className="block h-1.5 w-24 rounded"
              style={{
                background:
                  'linear-gradient(90deg, #ef4444 0%, #f97316 25%, #f59e0b 50%, #84cc16 75%, #10b981 100%)',
              }}
            />
            <span>100</span>
          </div>
        }
      />
      <div
        className="grid"
        style={{ gridTemplateColumns: `120px repeat(${heatmapClasses.length}, minmax(0, 1fr))` }}
      >
        <div />
        {heatmapClasses.map((c) => (
          <div
            key={c}
            className="px-1 pb-2 text-center text-[10px] uppercase tracking-wider text-slate-500"
          >
            {c}
          </div>
        ))}
        {heatmapUnits.map((u) => (
          <FragmentRow
            key={u}
            unit={u}
            cells={healthHeatmap}
            onEnter={(klass) => setHover({ unit: u, klass })}
            onLeave={() => setHover(null)}
            isHovered={(klass) => hover?.unit === u && hover.klass === klass}
          />
        ))}
      </div>
      <div className="mt-3 grid h-12 items-center rounded border border-ink-700 bg-ink-850/60 px-3 text-xs">
        {cell ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: healthColor(cell.health) }}
              />
              <span className="font-medium text-slate-200">
                {cell.unit} · {cell.klass}
              </span>
              <span className="text-slate-500">{cell.assets} assets</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-slate-400">
                Top issue: <span className="text-slate-200">{cell.topIssue}</span>
              </span>
              <span
                className="font-mono text-base font-semibold"
                style={{ color: healthColor(cell.health) }}
              >
                {cell.health}
              </span>
            </div>
          </div>
        ) : (
          <div className="text-slate-500">Hover any cell for unit / asset-class detail</div>
        )}
      </div>
    </div>
  );
}

function FragmentRow({
  unit,
  cells,
  onEnter,
  onLeave,
  isHovered,
}: {
  unit: string;
  cells: HeatCell[];
  onEnter: (klass: string) => void;
  onLeave: () => void;
  isHovered: (klass: string) => boolean;
}) {
  return (
    <>
      <div className="flex items-center pr-2 text-[11px] font-medium text-slate-300">{unit}</div>
      {heatmapClasses.map((klass) => {
        const cell = cells.find((c) => c.unit === unit && c.klass === klass)!;
        const color = healthColor(cell.health);
        const hovered = isHovered(klass);
        return (
          <button
            key={klass}
            type="button"
            onMouseEnter={() => onEnter(klass)}
            onMouseLeave={onLeave}
            className="m-0.5 flex h-12 items-center justify-center rounded transition"
            style={{
              background: `${color}${hovered ? '55' : '22'}`,
              border: `1px solid ${color}${hovered ? 'cc' : '55'}`,
            }}
            title={`${unit} · ${klass}: health ${cell.health}`}
          >
            <span className="font-mono text-xs font-semibold text-white">{cell.health}</span>
          </button>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// RUL distribution histogram
// ---------------------------------------------------------------------------
function RulDistribution() {
  const { seedFor } = useQuarter();
  const rulBins = useMemo(() => buildRulBins(seedFor(0xa55ea)), [seedFor]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const W = 420;
  const H = 240;
  const pad = { l: 28, r: 10, t: 10, b: 28 };
  const max = Math.max(...rulBins.map((b) => b.count));
  const barW = (W - pad.l - pad.r) / rulBins.length;

  const total = rulBins.reduce((a, b) => a + b.count, 0);
  const actCount = rulBins.filter((b) => b.band === 'act').reduce((a, b) => a + b.count, 0);
  const schedCount = rulBins
    .filter((b) => b.band === 'schedule')
    .reduce((a, b) => a + b.count, 0);
  const monitorCount = total - actCount - schedCount;

  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="RUL Distribution"
        subtitle={`Predicted remaining useful life across ${total} assets`}
        icon={LineChart}
      />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={220}>
        {[0.25, 0.5, 0.75, 1].map((g) => {
          const y = H - pad.b - g * (H - pad.t - pad.b);
          return (
            <line
              key={g}
              x1={pad.l}
              x2={W - pad.r}
              y1={y}
              y2={y}
              stroke="#1a2542"
              strokeDasharray="2 3"
            />
          );
        })}
        <rect
          x={pad.l}
          y={pad.t}
          width={barW * 2}
          height={H - pad.t - pad.b}
          fill="#ef4444"
          fillOpacity="0.05"
        />
        <rect
          x={pad.l + barW * 2}
          y={pad.t}
          width={barW * 3}
          height={H - pad.t - pad.b}
          fill="#f59e0b"
          fillOpacity="0.05"
        />
        <text x={pad.l + 4} y={pad.t + 12} fontSize="9" fill="#ef4444">
          Act now
        </text>
        <text x={pad.l + barW * 2 + 4} y={pad.t + 12} fontSize="9" fill="#f59e0b">
          Schedule
        </text>
        <text x={pad.l + barW * 5 + 4} y={pad.t + 12} fontSize="9" fill="#10b981">
          Monitor
        </text>
        {rulBins.map((b, i) => {
          const h = (b.count / max) * (H - pad.t - pad.b - 16);
          const x = pad.l + i * barW;
          const y = H - pad.b - h;
          const color = bandColor(b.band);
          const hover = hoverIdx === i;
          return (
            <g
              key={b.label}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              <rect
                x={x + 2}
                y={pad.t}
                width={barW - 4}
                height={H - pad.t - pad.b}
                fill="transparent"
              />
              <rect
                x={x + 3}
                y={y}
                width={barW - 6}
                height={h}
                rx={2}
                fill={color}
                fillOpacity={hover ? 0.95 : 0.7}
              />
              {hover && (
                <text
                  x={x + barW / 2}
                  y={y - 4}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#f8fafc"
                >
                  {b.count}
                </text>
              )}
              <text
                x={x + barW / 2}
                y={H - pad.b + 12}
                textAnchor="middle"
                fontSize="8"
                fill="#64748b"
              >
                {b.min}
              </text>
            </g>
          );
        })}
        {[0, 0.5, 1].map((g) => {
          const y = H - pad.b - g * (H - pad.t - pad.b);
          return (
            <text
              key={g}
              x={pad.l - 6}
              y={y + 3}
              textAnchor="end"
              fontSize="9"
              fill="#64748b"
            >
              {Math.round(g * max)}
            </text>
          );
        })}
        <text x={W / 2} y={H - 4} textAnchor="middle" fontSize="9" fill="#64748b">
          Days remaining
        </text>
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
        <BandStat color="#ef4444" label="Act now" value={actCount} sub="<= 60d" />
        <BandStat color="#f59e0b" label="Schedule" value={schedCount} sub="60-180d" />
        <BandStat color="#10b981" label="Monitor" value={monitorCount} sub="> 180d" />
      </div>
    </div>
  );
}

function BandStat({
  color,
  label,
  value,
  sub,
}: {
  color: string;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850/50 px-2 py-1.5">
      <div
        className="flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-wider"
        style={{ color }}
      >
        <CircleDot className="h-3 w-3" />
        {label}
      </div>
      <div className="font-mono text-lg font-semibold text-slate-100">{value}</div>
      <div className="text-[10px] text-slate-500">{sub}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Vibration trend + FFT
// ---------------------------------------------------------------------------
function VibrationPanel() {
  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="Vibration Trend · K-101A"
        subtitle="Overall RMS · 45-day window with FFT preview"
        icon={Activity}
        right={
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-amber-300">
            <Radio className="h-3 w-3" />
            Live
          </span>
        }
      />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[3fr_2fr]">
        <VibTrend />
        <FftPreview />
      </div>
    </div>
  );
}

function VibTrend() {
  const { seedFor } = useQuarter();
  const { vibTrend, trendBreakIdx } = useMemo(
    () => buildVibTrend(seedFor(0xa55eb)),
    [seedFor],
  );
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = 220;
  const pad = { l: 28, r: 10, t: 14, b: 24 };
  const N = vibTrend.length;
  const vMin = 0;
  const vMax = 8;
  const warn = 4.5;
  const crit = 6.5;
  const px = (i: number) => pad.l + (i / (N - 1)) * (W - pad.l - pad.r);
  const py = (v: number) => H - pad.b - ((v - vMin) / (vMax - vMin)) * (H - pad.t - pad.b);

  const path = vibTrend
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(p.rms).toFixed(1)}`)
    .join(' ');
  const area = `${path} L${px(N - 1).toFixed(1)} ${H - pad.b} L${px(0).toFixed(1)} ${H - pad.b} Z`;

  const breakX = px(trendBreakIdx);
  const breakY = py(vibTrend[trendBreakIdx].rms);
  const lastX = px(N - 1);
  const lastY = py(vibTrend[N - 1].rms);
  const hoverPt = hover != null ? vibTrend[hover] : null;
  const hoverX = hover != null ? px(hover) : 0;
  const hoverY = hover != null ? py(vibTrend[hover].rms) : 0;

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950/40 p-2">
      <div className="mb-1 flex items-baseline justify-between px-1">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">
          Overall vibration RMS · mm/s
        </div>
        <div className="font-mono text-sm text-amber-300">
          {vibTrend[N - 1].rms.toFixed(2)}{' '}
          <span className="text-[10px] text-slate-500">mm/s</span>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={220}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const target = e.currentTarget;
          const rect = target.getBoundingClientRect();
          const xRatio = (e.clientX - rect.left) / rect.width;
          const i = Math.max(0, Math.min(N - 1, Math.round(xRatio * (N - 1))));
          setHover(i);
        }}
      >
        <defs>
          <linearGradient id="vibArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        <rect
          x={pad.l}
          y={pad.t}
          width={W - pad.l - pad.r}
          height={py(crit) - pad.t}
          fill="#ef4444"
          fillOpacity="0.06"
        />
        <rect
          x={pad.l}
          y={py(crit)}
          width={W - pad.l - pad.r}
          height={py(warn) - py(crit)}
          fill="#f59e0b"
          fillOpacity="0.06"
        />
        <line
          x1={pad.l}
          x2={W - pad.r}
          y1={py(warn)}
          y2={py(warn)}
          stroke="#f59e0b"
          strokeOpacity="0.6"
          strokeDasharray="3 3"
        />
        <line
          x1={pad.l}
          x2={W - pad.r}
          y1={py(crit)}
          y2={py(crit)}
          stroke="#ef4444"
          strokeOpacity="0.6"
          strokeDasharray="3 3"
        />
        <text x={W - pad.r - 2} y={py(warn) - 2} textAnchor="end" fontSize="9" fill="#f59e0b">
          warn 4.5
        </text>
        <text x={W - pad.r - 2} y={py(crit) - 2} textAnchor="end" fontSize="9" fill="#ef4444">
          crit 6.5
        </text>
        {[0, 2, 4, 6, 8].map((v) => (
          <text key={v} x={pad.l - 4} y={py(v) + 3} textAnchor="end" fontSize="9" fill="#64748b">
            {v}
          </text>
        ))}
        <path d={area} fill="url(#vibArea)" />
        <path d={path} fill="none" stroke="#22d3ee" strokeWidth="1.6" />
        <line
          x1={breakX}
          x2={breakX}
          y1={pad.t}
          y2={H - pad.b}
          stroke="#f59e0b"
          strokeDasharray="4 3"
          strokeOpacity="0.7"
        />
        <circle cx={breakX} cy={breakY} r="4" fill="#f59e0b" />
        <g transform={`translate(${breakX + 6}, ${pad.t + 8})`}>
          <rect
            x="0"
            y="0"
            rx="3"
            ry="3"
            width="86"
            height="28"
            fill="#1a2542"
            stroke="#f59e0b"
            strokeOpacity="0.5"
          />
          <text x="6" y="11" fontSize="9" fill="#f59e0b" fontWeight="600">
            Trend break
          </text>
          <text x="6" y="22" fontSize="9" fill="#cbd5e1">
            +0.04 mm/s/day
          </text>
        </g>
        <circle cx={lastX} cy={lastY} r="3.5" fill="#22d3ee" stroke="#0b1220" strokeWidth="1.5" />
        {hoverPt && (
          <g>
            <line
              x1={hoverX}
              x2={hoverX}
              y1={pad.t}
              y2={H - pad.b}
              stroke="#94a3b8"
              strokeOpacity="0.4"
            />
            <circle cx={hoverX} cy={hoverY} r="3" fill="#22d3ee" />
            <g
              transform={`translate(${Math.min(W - 100, hoverX + 6)}, ${Math.max(
                pad.t + 4,
                hoverY - 28,
              )})`}
            >
              <rect width="92" height="28" rx="3" fill="#0e1626" stroke="#243155" />
              <text x="6" y="11" fontSize="9" fill="#94a3b8">
                {new Date(hoverPt.t).toLocaleDateString()}
              </text>
              <text x="6" y="22" fontSize="10" fill="#22d3ee" fontWeight="600">
                {hoverPt.rms.toFixed(2)} mm/s
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

function FftPreview() {
  const { seedFor } = useQuarter();
  const fftSpec = useMemo(() => buildFftSpec(seedFor(0xa55ec)), [seedFor]);
  const W = 360;
  const H = 220;
  const pad = { l: 24, r: 8, t: 14, b: 24 };
  const fmax = fftSpec[fftSpec.length - 1].hz;
  const max = Math.max(...fftSpec.map((b) => b.mag));
  const px = (hz: number) => pad.l + (hz / fmax) * (W - pad.l - pad.r);
  const py = (m: number) => H - pad.b - (m / max) * (H - pad.t - pad.b);
  const barW = (W - pad.l - pad.r) / fftSpec.length;
  const peakIdx = fftSpec.reduce((a, b, i, arr) => (b.mag > arr[a].mag ? i : a), 0);
  const orders = [
    { k: 1, color: '#22d3ee' },
    { k: 2, color: '#a78bfa' },
    { k: 3, color: '#f472b6' },
  ];

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950/40 p-2">
      <div className="mb-1 flex items-baseline justify-between px-1">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">
          FFT spectrum · synchronous orders
        </div>
        <div className="font-mono text-[10px] text-slate-500">
          running {fftRunningHz.toFixed(1)} Hz · {(fftRunningHz * 60).toFixed(0)} rpm
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={220}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {[0.25, 0.5, 0.75].map((g) => {
          const y = H - pad.b - g * (H - pad.t - pad.b);
          return <line key={g} x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="#1a2542" />;
        })}
        {orders.map((o) => {
          const x = px(fftRunningHz * o.k);
          if (x > W - pad.r) return null;
          return (
            <g key={o.k}>
              <line
                x1={x}
                x2={x}
                y1={pad.t}
                y2={H - pad.b}
                stroke={o.color}
                strokeOpacity="0.55"
                strokeDasharray="3 3"
              />
              <text x={x + 3} y={pad.t + 10} fontSize="9" fill={o.color}>
                {o.k}x
              </text>
            </g>
          );
        })}
        {fftSpec.map((b, i) => {
          const isPeak = i === peakIdx;
          const x = pad.l + i * barW;
          const y = py(b.mag);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={Math.max(1, barW - 0.5)}
              height={H - pad.b - y}
              fill={isPeak ? '#f59e0b' : '#22d3ee'}
              opacity={isPeak ? 0.95 : 0.7}
            />
          );
        })}
        <text x={pad.l} y={H - 6} fontSize="9" fill="#64748b">
          0 Hz
        </text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="9" fill="#64748b">
          {fmax.toFixed(0)} Hz
        </text>
      </svg>
      <div className="mt-1 flex flex-wrap gap-2 px-1 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-sm bg-[#22d3ee]" /> spectrum
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-sm bg-[#f59e0b]" /> peak
        </span>
        <span className="text-slate-500">1x dominant -&gt; unbalance signature</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// P-F curve
// ---------------------------------------------------------------------------
function PfCurve() {
  const [hover, setHover] = useState<string | null>(null);
  const W = 720;
  const H = 280;
  const pad = { l: 40, r: 16, t: 18, b: 40 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const fy = (x: number) => {
    const k = 9;
    return 1 / (1 + Math.exp(k * (x - 0.7)));
  };

  const segs = 80;
  let pathD = '';
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs;
    const x = pad.l + u * innerW;
    const y = pad.t + (1 - fy(u)) * innerH;
    pathD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }

  const assetX = pad.l + pfAssetPosition * innerW;
  const assetY = pad.t + (1 - fy(pfAssetPosition)) * innerH;

  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="P-F Curve · Detection Stack"
        subtitle="Potential to functional failure with detection-tech lead time"
        icon={TrendingDown}
      />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={280}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={pad.l}
            x2={W - pad.r}
            y1={pad.t + g * innerH}
            y2={pad.t + g * innerH}
            stroke="#1a2542"
          />
        ))}
        <line x1={pad.l} x2={pad.l} y1={pad.t} y2={H - pad.b} stroke="#243155" />
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="#243155" />
        <text x={pad.l - 8} y={pad.t + 6} textAnchor="end" fontSize="9" fill="#64748b">
          P
        </text>
        <text x={pad.l - 8} y={H - pad.b} textAnchor="end" fontSize="9" fill="#64748b">
          F
        </text>
        <text x={pad.l + 4} y={H - pad.b + 14} fontSize="9" fill="#64748b">
          earliest
        </text>
        <text x={W - pad.r} y={H - pad.b + 14} textAnchor="end" fontSize="9" fill="#64748b">
          functional failure
        </text>
        <text
          x={pad.l - 28}
          y={pad.t + innerH / 2}
          textAnchor="middle"
          fontSize="10"
          fill="#94a3b8"
          transform={`rotate(-90 ${pad.l - 28} ${pad.t + innerH / 2})`}
        >
          Asset condition
        </text>
        <path d={pathD} fill="none" stroke="#22d3ee" strokeWidth="2" />
        <path
          d={`${pathD} L${W - pad.r} ${H - pad.b} L${pad.l} ${H - pad.b} Z`}
          fill="#22d3ee"
          fillOpacity="0.06"
        />
        {pfTechs.map((t) => {
          const x = pad.l + t.x * innerW;
          const y = pad.t + (1 - fy(t.x)) * innerH;
          const isHover = hover === t.name;
          return (
            <g
              key={t.name}
              onMouseEnter={() => setHover(t.name)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              <line
                x1={x}
                x2={x}
                y1={y}
                y2={H - pad.b}
                stroke={t.color}
                strokeOpacity="0.35"
                strokeDasharray="2 3"
              />
              <circle
                cx={x}
                cy={y}
                r={isHover ? 7 : 5}
                fill={t.color}
                stroke="#0b1220"
                strokeWidth="1.5"
              />
              <text x={x} y={H - pad.b + 26} textAnchor="middle" fontSize="9" fill={t.color}>
                {t.name}
              </text>
              {isHover && (
                <g transform={`translate(${Math.min(W - 140, x + 8)}, ${y - 32})`}>
                  <rect
                    width="130"
                    height="26"
                    rx="3"
                    fill="#0e1626"
                    stroke={t.color}
                    strokeOpacity="0.5"
                  />
                  <text x="6" y="11" fontSize="9" fill="#94a3b8">
                    {t.name}
                  </text>
                  <text x="6" y="22" fontSize="9" fill="#cbd5e1">
                    lead ~ {Math.round((1 - t.x) * 180)} days
                  </text>
                </g>
              )}
            </g>
          );
        })}
        <g>
          <line
            x1={assetX}
            x2={assetX}
            y1={pad.t}
            y2={H - pad.b}
            stroke="#f59e0b"
            strokeDasharray="4 3"
          />
          <circle cx={assetX} cy={assetY} r="6" fill="#f59e0b" stroke="#0b1220" strokeWidth="2" />
          <g transform={`translate(${assetX + 8}, ${assetY - 30})`}>
            <rect
              width="118"
              height="28"
              rx="3"
              fill="#1a2542"
              stroke="#f59e0b"
              strokeOpacity="0.55"
            />
            <text x="6" y="11" fontSize="9" fill="#f59e0b" fontWeight="600">
              K-101A · current
            </text>
            <text x="6" y="22" fontSize="9" fill="#cbd5e1">
              ~ 142 days lead
            </text>
          </g>
        </g>
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500">
        {pfTechs.map((t) => (
          <span key={t.name} className="inline-flex items-center gap-1">
            <span className="block h-2 w-2 rounded-sm" style={{ background: t.color }} />
            <span className="text-slate-300">{t.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Failure-mode Pareto
// ---------------------------------------------------------------------------
function FailurePareto() {
  const { seedFor } = useQuarter();
  const failureModes = useMemo(
    () => buildFailureModes(seedFor(0xa55ed)),
    [seedFor],
  );
  const [hover, setHover] = useState<number | null>(null);
  const W = 360;
  const max = Math.max(...failureModes.map((f) => f.costMm));
  const total = failureModes.reduce((a, f) => a + f.costMm, 0);
  let acc = 0;
  const cum = failureModes.map((f) => {
    acc += f.costMm;
    return acc / total;
  });
  const rowH = 26;
  const H = failureModes.length * rowH + 30;
  const pad = { l: 100, r: 40, t: 8, b: 18 };
  const innerW = W - pad.l - pad.r;

  const cumPath = cum
    .map((c, i) => {
      const x = pad.l + c * innerW;
      const y = pad.t + (i + 0.5) * rowH;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="panel h-full p-4">
      <SectionHeader
        title="Failure-mode Pareto"
        subtitle="Top modes by $ impact YTD"
        icon={TrendingUp}
      />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {failureModes.map((f, i) => {
          const w = (f.costMm / max) * innerW;
          const y = pad.t + i * rowH;
          const isHover = hover === i;
          const color = i < 3 ? '#ef4444' : i < 6 ? '#f59e0b' : '#22d3ee';
          return (
            <g
              key={f.name}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              <text
                x={pad.l - 6}
                y={y + rowH / 2 + 3}
                textAnchor="end"
                fontSize="10"
                fill="#cbd5e1"
              >
                {f.name}
              </text>
              <rect
                x={pad.l}
                y={y + 5}
                width={innerW}
                height={rowH - 10}
                fill="#0b1220"
                stroke="#1a2542"
                rx={2}
              />
              <rect
                x={pad.l}
                y={y + 5}
                width={w}
                height={rowH - 10}
                fill={color}
                fillOpacity={isHover ? 0.95 : 0.65}
                rx={2}
              />
              <text
                x={pad.l + w + 4}
                y={y + rowH / 2 + 3}
                fontSize="9"
                fill={color}
                fontWeight="600"
              >
                ${f.costMm.toFixed(2)}M
              </text>
              {isHover && (
                <text
                  x={pad.l + 4}
                  y={y + rowH / 2 + 3}
                  fontSize="9"
                  fill="#0b1220"
                  fontWeight="600"
                >
                  {f.count} events
                </text>
              )}
            </g>
          );
        })}
        <path d={cumPath} fill="none" stroke="#a78bfa" strokeWidth="1.5" strokeDasharray="3 2" />
        {cum.map((c, i) => {
          const x = pad.l + c * innerW;
          const y = pad.t + (i + 0.5) * rowH;
          return <circle key={i} cx={x} cy={y} r="2.5" fill="#a78bfa" />;
        })}
      </svg>
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-sm bg-[#ef4444]" /> top 3 ~
          <span className="font-mono text-slate-300">
            {(
              (failureModes.slice(0, 3).reduce((a, f) => a + f.costMm, 0) / total) *
              100
            ).toFixed(0)}
            %
          </span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-sm bg-[#a78bfa]" /> cumulative
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Top-10 at-risk assets table
// ---------------------------------------------------------------------------
function AtRiskTable() {
  const { seedFor } = useQuarter();
  const { atRisk } = useMemo(
    () => buildAtRisk(seedFor(0xa55ee)),
    [seedFor],
  );
  const [selected, setSelected] = useState<string | null>(atRisk[0].id);
  const totalImpact = atRisk.reduce((a, x) => a + x.impactMm, 0);
  return (
    <div className="panel p-4">
      <SectionHeader
        title="Top-10 At-Risk Assets"
        subtitle={`$${totalImpact.toFixed(1)}M aggregate downside · sorted by composite risk score`}
        icon={AlertTriangle}
        right={
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md border border-ink-600 bg-ink-850/60 px-2 py-1 text-[11px] text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
          >
            <Filter className="h-3 w-3" />
            All units
          </button>
        }
      />
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink-700 text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2">Asset</th>
              <th className="px-3 py-2">Unit</th>
              <th className="px-3 py-2">Class</th>
              <th className="px-3 py-2">Risk</th>
              <th className="px-3 py-2">RUL (days)</th>
              <th className="px-3 py-2">Recommended Action</th>
              <th className="px-3 py-2 text-right">$ Impact</th>
            </tr>
          </thead>
          <tbody>
            {atRisk.map((a) => {
              const isSelected = a.id === selected;
              const pip =
                a.riskScore >= 85 ? '#ef4444' : a.riskScore >= 70 ? '#f59e0b' : '#10b981';
              const rulTone =
                a.rulDays <= 30
                  ? 'text-danger'
                  : a.rulDays <= 90
                    ? 'text-warn'
                    : 'text-slate-200';
              return (
                <tr
                  key={a.id}
                  onClick={() => setSelected(a.id)}
                  className={`cursor-pointer border-b border-ink-800/70 transition ${
                    isSelected ? 'bg-amber-400/[0.04]' : 'hover:bg-ink-850/60'
                  }`}
                >
                  <td className="px-3 py-2 font-mono text-slate-100">{a.id}</td>
                  <td className="px-3 py-2 text-slate-300">{a.unit}</td>
                  <td className="px-3 py-2 text-slate-400">{a.klass}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ background: pip, boxShadow: `0 0 0 3px ${pip}22` }}
                      />
                      <span className="font-mono text-sm text-slate-200">{a.riskScore}</span>
                      <RiskBar score={a.riskScore} color={pip} />
                    </div>
                  </td>
                  <td className={`px-3 py-2 font-mono ${rulTone}`}>{a.rulDays}d</td>
                  <td className="px-3 py-2 text-slate-300">{a.action}</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-100">
                    ${a.impactMm.toFixed(2)}M
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RiskBar({ score, color }: { score: number; color: string }) {
  return (
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-800">
      <div
        className="h-full rounded-full"
        style={{
          width: `${score}%`,
          background: color,
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Maintenance window optimizer (Gantt)
// ---------------------------------------------------------------------------
function MaintenanceGantt() {
  const { seedFor } = useQuarter();
  const { maintWindows } = useMemo(
    () => buildAtRisk(seedFor(0xa55ee)),
    [seedFor],
  );
  const days = 90;
  const [hover, setHover] = useState<string | null>(null);

  const stats = useMemo(() => {
    const movedEarlier = maintWindows.filter(
      (w) => w.recommendedStart < w.scheduledStart,
    ).length;
    const high = maintWindows.filter((w) => w.priority === 'high').length;
    return { movedEarlier, high };
  }, [maintWindows]);

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Maintenance Window Optimizer"
        subtitle={`Next ${days} days · scheduled vs. recommended for the at-risk fleet`}
        icon={CalendarClock}
        right={
          <div className="flex items-center gap-3 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="block h-2 w-3 rounded-sm border border-slate-400 bg-slate-500/30" />{' '}
              scheduled
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="block h-2 w-3 rounded-sm bg-amber-400" /> recommended
            </span>
            <span className="text-slate-400">
              {stats.movedEarlier} pulled earlier · {stats.high} high-priority
            </span>
          </div>
        }
      />
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[80px_1fr_60px] items-center text-[10px] text-slate-500">
            <div />
            <div className="relative h-6">
              {[0, 15, 30, 45, 60, 75, 90].map((d) => (
                <div
                  key={d}
                  className="absolute top-0 border-l border-ink-700 pl-1 text-slate-500"
                  style={{ left: `${(d / days) * 100}%`, height: '100%' }}
                >
                  D+{d}
                </div>
              ))}
            </div>
            <div className="text-right">priority</div>
          </div>
          <div className="space-y-1">
            {maintWindows.map((w) => {
              const sLeft = (w.scheduledStart / days) * 100;
              const sWidth = (w.scheduledLen / days) * 100;
              const rLeft = (w.recommendedStart / days) * 100;
              const rWidth = (w.recommendedLen / days) * 100;
              const priColor = priorityColor(w.priority);
              const isHover = hover === w.assetId;
              return (
                <div
                  key={w.assetId}
                  onMouseEnter={() => setHover(w.assetId)}
                  onMouseLeave={() => setHover(null)}
                  className={`grid grid-cols-[80px_1fr_60px] items-center gap-2 rounded px-2 py-1 transition ${
                    isHover ? 'bg-ink-850/60' : ''
                  }`}
                >
                  <div className="font-mono text-xs text-slate-200">{w.assetId}</div>
                  <div className="relative h-6 rounded border border-ink-700 bg-ink-950/50">
                    {[15, 30, 45, 60, 75].map((d) => (
                      <div
                        key={d}
                        className="absolute top-0 h-full border-l border-ink-800"
                        style={{ left: `${(d / days) * 100}%` }}
                      />
                    ))}
                    <div
                      className="absolute top-1 h-4 rounded-sm border border-slate-500/60 bg-slate-500/15"
                      style={{ left: `${sLeft}%`, width: `${sWidth}%` }}
                      title={`Scheduled D+${w.scheduledStart} · ${w.scheduledLen}d`}
                    />
                    <div
                      className="absolute top-1 h-4 rounded-sm"
                      style={{
                        left: `${rLeft}%`,
                        width: `${rWidth}%`,
                        background: '#f59e0b',
                        boxShadow: isHover ? '0 0 0 1px #f59e0b' : 'none',
                      }}
                      title={`Recommended D+${w.recommendedStart} · ${w.recommendedLen}d`}
                    />
                    {Math.abs(rLeft - sLeft) > 0.5 && (
                      <svg
                        className="absolute top-0 h-full w-full"
                        preserveAspectRatio="none"
                        viewBox="0 0 100 24"
                      >
                        <line
                          x1={sLeft + sWidth / 2}
                          x2={rLeft + rWidth / 2}
                          y1="12"
                          y2="12"
                          stroke="#f59e0b"
                          strokeOpacity="0.5"
                          strokeDasharray="2 2"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-[10px]">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: priColor }}
                    />
                    <span className="capitalize text-slate-300">{w.priority}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
