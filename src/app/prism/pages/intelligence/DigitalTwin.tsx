import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  Gauge,
  Network,
  Sparkles,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  type ConstraintGauge,
  type GanttController,
  type HeatCell,
  type Move,
  type Recommendation,
  type SchematicTag,
  type TwinKpi,
  backcastSigma,
  buildBackcast,
  buildKpis,
  buildMoves,
  buildTwinHeat,
  constraintGauges,
  fmtUsd,
  gaugeTone,
  ganttControllers,
  healthColor,
  heatModels,
  heatUnits,
  mapeColor,
  recommendations,
  schematicTags,
  toneColor,
} from './DigitalTwin.data';

// ---------------------------------------------------------------------------
// Top-level page
// ---------------------------------------------------------------------------
export function DigitalTwin() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Digital Twin & Closed-Loop Execution"
      subtitle="Live calibrated process model translating economic targets into validated APC setpoints."
      highlight
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex flex-col gap-4"
        >
          <Link
            to="/prism/intelligence/digital-twin/3d"
            className="inline-flex w-fit items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20"
          >
            <Box className="h-3.5 w-3.5" />
            Open 3D model
          </Link>
          <KpiStrip />
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
            <Schematic />
            <RecommendationQueue />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.2fr]">
            <Backcast />
            <ConstraintGauges />
          </div>
          <MoveHistory />
          <TwinHealthHeatmap />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Section primitives
// ---------------------------------------------------------------------------
function SectionCard({
  title,
  subtitle,
  icon,
  right,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-ink-700 bg-ink-900/60 ${className ?? ''}`}
    >
      <header className="flex items-start justify-between gap-3 border-b border-ink-800 px-4 py-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 grid h-7 w-7 place-items-center rounded-md border border-ink-700 bg-ink-850 text-amber-300">
            {icon}
          </div>
          <div>
            <div className="text-sm font-semibold text-white">{title}</div>
            {subtitle && (
              <div className="text-[11px] text-slate-400">{subtitle}</div>
            )}
          </div>
        </div>
        {right}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  const { seedFor } = useQuarter();
  const twinKpis = useMemo(() => buildKpis(seedFor(0xd16174)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {twinKpis.map((k) => (
        <KpiCard key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: TwinKpi }) {
  const color = toneColor(kpi.tone);
  const min = Math.min(...kpi.spark);
  const max = Math.max(...kpi.spark);
  const W = 120;
  const H = 32;
  const path = kpi.spark
    .map((v, i) => {
      const x = (i / Math.max(1, kpi.spark.length - 1)) * W;
      const y = H - ((v - min) / Math.max(1e-6, max - min)) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `${path} L${W} ${H} L0 ${H} Z`;
  const deltaUp = kpi.delta >= 0;
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-850/80 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
          {kpi.label}
        </div>
        {kpi.delta !== 0 && (
          <div
            className="inline-flex items-center gap-0.5 font-mono text-[10px]"
            style={{ color: kpi.tone === 'danger' ? '#ef4444' : deltaUp ? '#10b981' : '#94a3b8' }}
          >
            {deltaUp ? (
              <ArrowUp className="h-3 w-3" />
            ) : (
              <ArrowDown className="h-3 w-3" />
            )}
            {Math.abs(kpi.delta).toFixed(1)}%
          </div>
        )}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <div className="font-mono text-2xl font-semibold text-white">{kpi.value}</div>
        {kpi.unit && <div className="text-xs text-slate-400">{kpi.unit}</div>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 h-8 w-full">
        <path d={area} fill={color} fillOpacity="0.12" />
        <path d={path} fill="none" stroke={color} strokeWidth="1.4" />
      </svg>
      {kpi.sub && (
        <div className="mt-1 truncate text-[10px] text-slate-500">{kpi.sub}</div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Unit schematic (CDU + VDU)
// ---------------------------------------------------------------------------
function Schematic() {
  return (
    <SectionCard
      title="Unit schematic — CDU/VDU"
      subtitle="Live tag overlays · 5 s refresh from PI · color-coded vs operating envelope"
      icon={<Network className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <LegendDot color="#10b981" label="ok" />
          <LegendDot color="#f59e0b" label="warn" />
          <LegendDot color="#ef4444" label="alarm" />
        </div>
      }
    >
      <SchematicSvg />
    </SectionCard>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span>{label}</span>
    </span>
  );
}

function SchematicSvg() {
  const W = 980;
  const H = 520;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[520px] w-full">
      <defs>
        <linearGradient id="dt-pipe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a2542" />
          <stop offset="100%" stopColor="#0e1626" />
        </linearGradient>
        <linearGradient id="dt-col-atm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f2c4f" />
          <stop offset="100%" stopColor="#0e1626" />
        </linearGradient>
        <linearGradient id="dt-col-vac" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26375f" />
          <stop offset="100%" stopColor="#101a2e" />
        </linearGradient>
        <linearGradient id="dt-furnace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b1d10" />
          <stop offset="100%" stopColor="#0c0a08" />
        </linearGradient>
        <radialGradient id="dt-flame" cx="0.5" cy="0.7" r="0.6">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#ef4444" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background grid */}
      <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />
      {Array.from({ length: 12 }).map((_, i) => (
        <line
          key={`gv-${i}`}
          x1={(i + 1) * (W / 13)}
          x2={(i + 1) * (W / 13)}
          y1="0"
          y2={H}
          stroke="#0f172a"
          strokeOpacity="0.5"
        />
      ))}

      {/* Crude feed line */}
      <Pipe d={`M 30 296 L 110 296`} />
      <FlowDot cx={70} cy={296} delay="0s" />

      {/* Furnace */}
      <rect x="110" y="262" width="130" height="120" rx="6" fill="url(#dt-furnace)" stroke="#3f2a14" />
      <text x="175" y="282" textAnchor="middle" fontSize="10" fill="#fbbf24" fontFamily="ui-monospace">
        H-501 HEATER
      </text>
      <ellipse cx="175" cy="332" rx="38" ry="18" fill="url(#dt-flame)" />
      <ellipse cx="148" cy="350" rx="14" ry="9" fill="url(#dt-flame)" opacity="0.7" />
      <ellipse cx="200" cy="350" rx="14" ry="9" fill="url(#dt-flame)" opacity="0.7" />
      {/* Coils */}
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={130 + i * 22}
          y={300}
          width="12"
          height="58"
          rx="3"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ))}

      {/* Hot crude feed to atm column */}
      <Pipe d={`M 240 296 L 305 296`} />
      <FlowDot cx={272} cy={296} delay="0.7s" />

      {/* Atmospheric column */}
      <rect x="305" y="80" width="100" height="320" rx="14" fill="url(#dt-col-atm)" stroke="#33416d" />
      <text x="355" y="74" textAnchor="middle" fontSize="11" fill="#cbd5e1" fontFamily="ui-monospace">
        T-201 ATM
      </text>
      {/* Trays */}
      {Array.from({ length: 16 }).map((_, i) => (
        <line
          key={`tray-${i}`}
          x1={314}
          x2={396}
          y1={100 + i * 19}
          y2={100 + i * 19}
          stroke="#3b4a78"
          strokeOpacity="0.55"
        />
      ))}
      {/* Side draws */}
      <Pipe d={`M 405 175 L 540 175`} />
      <FlowDot cx={470} cy={175} delay="0.2s" />
      <Pipe d={`M 405 250 L 540 250`} />
      <FlowDot cx={470} cy={250} delay="0.5s" />
      <Pipe d={`M 405 320 L 540 320`} />
      <FlowDot cx={470} cy={320} delay="0.8s" />

      {/* Naphtha overhead */}
      <Pipe d={`M 355 80 L 355 50 L 540 50 L 540 110`} />
      <FlowDot cx={460} cy={50} delay="0.4s" />

      {/* Atm bottoms to VDU */}
      <Pipe d={`M 355 400 L 355 440 L 760 440 L 760 270`} />
      <FlowDot cx={560} cy={440} delay="1.0s" />

      {/* Vacuum column */}
      <rect x="710" y="120" width="90" height="160" rx="12" fill="url(#dt-col-vac)" stroke="#33416d" />
      <text x="755" y="114" textAnchor="middle" fontSize="11" fill="#cbd5e1" fontFamily="ui-monospace">
        T-301 VAC
      </text>
      {Array.from({ length: 7 }).map((_, i) => (
        <line
          key={`vtr-${i}`}
          x1={718}
          x2={792}
          y1={140 + i * 18}
          y2={140 + i * 18}
          stroke="#3b4a78"
          strokeOpacity="0.55"
        />
      ))}
      {/* VGO out */}
      <Pipe d={`M 800 200 L 880 200`} />
      <FlowDot cx={840} cy={200} delay="0.3s" />
      {/* VDU OH */}
      <Pipe d={`M 755 120 L 755 90 L 880 90`} />
      <FlowDot cx={820} cy={90} delay="0.55s" />
      {/* Resid out */}
      <Pipe d={`M 760 280 L 760 470 L 880 470`} />
      <FlowDot cx={820} cy={470} delay="1.2s" />

      {/* Product labels */}
      <ProductLabel x={888} y={50} label="Light naphtha" tone="ok" />
      <ProductLabel x={888} y={175} label="Heavy naphtha" tone="ok" />
      <ProductLabel x={888} y={250} label="Kerosene" tone="warn" />
      <ProductLabel x={888} y={320} label="Diesel" tone="ok" />
      <ProductLabel x={888} y={90} label="VDU OH" tone="ok" />
      <ProductLabel x={888} y={200} label="VGO" tone="ok" />
      <ProductLabel x={888} y={470} label="Vac resid" tone="ok" />

      {/* Tag overlays */}
      {schematicTags.map((tag) => (
        <TagBadge key={tag.id} tag={tag} />
      ))}

      {/* Footer caption */}
      <text x={20} y={H - 14} fontSize="9.5" fill="#64748b" fontFamily="ui-monospace">
        Twin: hybrid 1st-principles + GBM yield · last calibration 4.6 h · drift 0.42% · APC: DMC3 active
      </text>
    </svg>
  );
}

function Pipe({ d }: { d: string }) {
  return (
    <g>
      <path d={d} fill="none" stroke="#33416d" strokeWidth="6" strokeLinecap="round" />
      <path d={d} fill="none" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  );
}

function FlowDot({ cx, cy, delay }: { cx: number; cy: number; delay: string }) {
  return (
    <circle cx={cx} cy={cy} r="2.4" fill="#22d3ee">
      <animate
        attributeName="opacity"
        values="0.2;1;0.2"
        dur="2.4s"
        begin={delay}
        repeatCount="indefinite"
      />
    </circle>
  );
}

function ProductLabel({
  x,
  y,
  label,
  tone,
}: {
  x: number;
  y: number;
  label: string;
  tone: 'ok' | 'warn' | 'danger';
}) {
  const color = tone === 'ok' ? '#10b981' : tone === 'warn' ? '#f59e0b' : '#ef4444';
  return (
    <g>
      <rect
        x={x}
        y={y - 9}
        width="86"
        height="18"
        rx="4"
        fill="rgba(15,23,42,0.7)"
        stroke={color}
        strokeOpacity="0.55"
      />
      <circle cx={x + 8} cy={y} r="3" fill={color} />
      <text x={x + 16} y={y + 3} fontSize="10" fill="#cbd5e1" fontFamily="ui-monospace">
        {label}
      </text>
    </g>
  );
}

function TagBadge({ tag }: { tag: SchematicTag }) {
  const c = healthColor(tag.health);
  return (
    <g>
      {/* Leader line */}
      <line x1={tag.x + 70} y1={tag.y + 14} x2={tag.ax} y2={tag.ay} stroke={c} strokeOpacity="0.45" strokeDasharray="3 3" />
      <circle cx={tag.ax} cy={tag.ay} r="3.2" fill={c}>
        <animate attributeName="r" values="2.6;4.2;2.6" dur="2.6s" repeatCount="indefinite" />
      </circle>
      {/* Badge body */}
      <rect
        x={tag.x}
        y={tag.y}
        width="140"
        height="30"
        rx="6"
        fill="rgba(11,18,32,0.9)"
        stroke={c}
        strokeOpacity="0.7"
      />
      <circle cx={tag.x + 9} cy={tag.y + 15} r="3.6" fill={c} />
      <text x={tag.x + 19} y={tag.y + 12} fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
        {tag.id}
      </text>
      <text x={tag.x + 19} y={tag.y + 24} fontSize="11" fill="#f8fafc" fontFamily="ui-monospace">
        {tag.value.toFixed(tag.value < 10 ? 2 : 1)} {tag.unit}
      </text>
      <text x={tag.x + 90} y={tag.y + 12} fontSize="8" fill="#64748b" fontFamily="ui-monospace">
        {tag.label}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------
// 3. Recommendation queue
// ---------------------------------------------------------------------------
function RecommendationQueue() {
  const [acted, setActed] = useState<Record<string, 'accept' | 'reject' | undefined>>({});
  const totalUsd = recommendations.reduce((s, r) => s + r.expectedUsd, 0);
  return (
    <SectionCard
      title="Recommendation queue"
      subtitle={`${recommendations.length} pending moves · ${fmtUsd(totalUsd)}/hr expected lift`}
      icon={<Sparkles className="h-4 w-4" />}
      right={
        <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
          operator-in-the-loop
        </span>
      }
    >
      <div className="flex max-h-[480px] flex-col gap-2.5 overflow-y-auto pr-1">
        {recommendations.map((r) => (
          <RecommendationRow
            key={r.id}
            rec={r}
            state={acted[r.id]}
            onAct={(state) => setActed((prev) => ({ ...prev, [r.id]: state }))}
          />
        ))}
      </div>
    </SectionCard>
  );
}

function RecommendationRow({
  rec,
  state,
  onAct,
}: {
  rec: Recommendation;
  state?: 'accept' | 'reject';
  onAct: (s: 'accept' | 'reject') => void;
}) {
  const delta = rec.recommended - rec.current;
  const dirUp = delta > 0;
  return (
    <div
      className={`rounded-lg border bg-ink-850/70 p-3 transition ${
        state === 'accept'
          ? 'border-emerald-500/40 bg-emerald-500/5'
          : state === 'reject'
            ? 'border-rose-500/40 bg-rose-500/5'
            : 'border-ink-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
              {rec.controller}
            </span>
            <span className="font-mono text-[11px] text-amber-300">{rec.tag}</span>
            <span className="text-[10px] text-slate-500">· {rec.age}</span>
          </div>
          <div className="mt-1 truncate text-[12px] text-slate-200">{rec.description}</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-sm font-semibold text-emerald-300">
            +{fmtUsd(rec.expectedUsd)}/hr
          </div>
          <div className="mt-0.5 text-[10px] text-slate-500">conf {rec.confidence}%</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2 font-mono text-[11px]">
        <span className="text-slate-400">{rec.current}</span>
        <span className={dirUp ? 'text-emerald-300' : 'text-sky-300'}>
          {dirUp ? '▲' : '▼'} {Math.abs(delta).toFixed(2)}
        </span>
        <span className="text-amber-200">→ {rec.recommended}</span>
        <span className="text-slate-500">{rec.unit}</span>
        <div className="ml-auto h-1.5 w-20 overflow-hidden rounded bg-ink-800">
          <div
            className="h-full bg-amber-300"
            style={{ width: `${rec.confidence}%` }}
          />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {rec.guardrails.map((g) => (
          <span
            key={g}
            className="rounded border border-ink-700 bg-ink-900/70 px-1.5 py-0.5 font-mono text-[9.5px] text-slate-400"
          >
            {g}
          </span>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="truncate text-[10px] text-slate-500">origin · {rec.origin}</div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => onAct('reject')}
            className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-900/70 px-2 py-1 text-[11px] text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
          >
            <X className="h-3 w-3" /> Reject
          </button>
          <button
            type="button"
            onClick={() => onAct('accept')}
            className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20"
          >
            <Check className="h-3 w-3" /> Accept & write
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Backcast comparison
// ---------------------------------------------------------------------------
function Backcast() {
  const { seedFor } = useQuarter();
  const backcast = useMemo(() => buildBackcast(seedFor(0xd16175)), [seedFor]);
  const W = 540;
  const H = 320;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const all = useMemo(() => {
    const flat = backcast.flatMap((b) => [b.predicted, b.realized]);
    const lo = Math.min(...flat);
    const hi = Math.max(...flat);
    return { lo, hi };
  }, [backcast]);
  const lo = Math.floor(all.lo / 250) * 250;
  const hi = Math.ceil(all.hi / 250) * 250;
  const x = (v: number) => padL + ((v - lo) / Math.max(1, hi - lo)) * innerW;
  const y = (v: number) => padT + innerH - ((v - lo) / Math.max(1, hi - lo)) * innerH;

  const ticks = Array.from({ length: 5 }).map((_, i) => lo + ((hi - lo) * i) / 4);

  // Line of perfect fit
  const linePath = `M ${x(lo)} ${y(lo)} L ${x(hi)} ${y(hi)}`;
  // ±2σ band: shifted parallel lines
  const shift = backcastSigma;
  const upperPath = `M ${x(lo)} ${y(lo + shift)} L ${x(hi)} ${y(hi + shift)} L ${x(hi)} ${y(hi - shift)} L ${x(lo)} ${y(lo - shift)} Z`;

  // Stats
  const errs = backcast.map((b) => b.realized - b.predicted);
  const mean = errs.reduce((s, v) => s + v, 0) / errs.length;
  const within2s = errs.filter((e) => Math.abs(e) <= shift).length;
  const r2 = useMemo(() => {
    const meanY = backcast.reduce((s, p) => s + p.realized, 0) / backcast.length;
    const ssRes = backcast.reduce((s, p) => s + Math.pow(p.realized - p.predicted, 2), 0);
    const ssTot = backcast.reduce((s, p) => s + Math.pow(p.realized - meanY, 2), 0);
    return 1 - ssRes / ssTot;
  }, [backcast]);

  const colorByCtrl: Record<string, string> = {
    CDU: '#22d3ee',
    FCC: '#a78bfa',
    HCU: '#34d399',
    VDU: '#f59e0b',
    REF: '#f472b6',
  };

  return (
    <SectionCard
      title="Backcast — predicted vs realized"
      subtitle="Per-move outcomes over the last 30 days · ±2σ confidence band shaded"
      icon={<TrendingUp className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span>R² {r2.toFixed(3)}</span>
          <span>μ err {mean.toFixed(0)}</span>
          <span className="text-emerald-300">
            {Math.round((within2s / backcast.length) * 100)}% within 2σ
          </span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[320px] w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Gridlines */}
        {ticks.map((t, i) => (
          <g key={`t-${i}`}>
            <line
              x1={x(t)}
              x2={x(t)}
              y1={padT}
              y2={padT + innerH}
              stroke="#1a2542"
              strokeOpacity="0.7"
            />
            <line
              x1={padL}
              x2={padL + innerW}
              y1={y(t)}
              y2={y(t)}
              stroke="#1a2542"
              strokeOpacity="0.7"
            />
            <text
              x={x(t)}
              y={padT + innerH + 14}
              fontSize="9"
              fill="#64748b"
              textAnchor="middle"
              fontFamily="ui-monospace"
            >
              {fmtUsd(t)}
            </text>
            <text
              x={padL - 6}
              y={y(t) + 3}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {fmtUsd(t)}
            </text>
          </g>
        ))}

        {/* ±2σ band */}
        <path d={upperPath} fill="#22d3ee" fillOpacity="0.07" />
        {/* 45° line */}
        <path d={linePath} stroke="#22d3ee" strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="5 4" />

        {/* Points */}
        {backcast.map((p, i) => (
          <circle
            key={i}
            cx={x(p.predicted)}
            cy={y(p.realized)}
            r="3.2"
            fill={colorByCtrl[p.controller] ?? '#22d3ee'}
            fillOpacity="0.8"
            stroke="#0b1220"
            strokeWidth="0.8"
          />
        ))}

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          predicted $/hr
        </text>
        <text
          x={-(padT + innerH / 2)}
          y="12"
          transform="rotate(-90)"
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          realized $/hr
        </text>

        {/* Legend */}
        <g transform={`translate(${padL + 8}, ${padT + 8})`}>
          {Object.entries(colorByCtrl).map(([k, v], i) => (
            <g key={k} transform={`translate(${i * 56}, 0)`}>
              <circle cx="3" cy="3" r="3" fill={v} />
              <text x="10" y="6" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
                {k}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// 5. Constraint distance gauges
// ---------------------------------------------------------------------------
function ConstraintGauges() {
  return (
    <SectionCard
      title="Constraint distance"
      subtitle="Distance-to-limit on critical operating variables · color codes margin"
      icon={<Gauge className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {constraintGauges.map((g) => (
          <GaugeCard key={g.id} g={g} />
        ))}
      </div>
    </SectionCard>
  );
}

function GaugeCard({ g }: { g: ConstraintGauge }) {
  const tone = gaugeTone(g.distancePct);
  const color = healthColor(tone);
  const size = 128;
  const cx = size / 2;
  const cy = size / 2 + 6;
  const r = 46;
  const start = Math.PI; // 180°
  const end = 0;          // 0°  (top semi-circle)
  const sweep = end - start;
  const pct = Math.max(0, Math.min(100, g.distancePct)) / 100;
  const angle = start + sweep * pct;

  function pt(a: number, rad: number) {
    return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
  }

  const p0 = pt(start, r);
  const p1 = pt(end, r);
  const arcBg = `M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${p1.x} ${p1.y}`;
  const pNow = pt(angle, r);
  const arcFg = `M ${p0.x} ${p0.y} A ${r} ${r} 0 0 1 ${pNow.x} ${pNow.y}`;
  const tickPositions = [0.05, 0.2, 0.5, 0.8];

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-850/70 p-3">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[11px] font-semibold text-slate-200">{g.label}</div>
          <div className="font-mono text-[10px] text-slate-500">
            {g.value} {g.unit} · limit {g.limit} {g.unit}
          </div>
        </div>
        <span
          className="rounded px-1.5 py-0.5 font-mono text-[9px] uppercase"
          style={{ background: `${color}1a`, color }}
        >
          {tone}
        </span>
      </div>
      <svg viewBox={`0 0 ${size} ${size * 0.7}`} className="mt-1 w-full">
        {/* Tick marks at thresholds */}
        {tickPositions.map((t, i) => {
          const a = start + sweep * t;
          const inner = pt(a, r - 6);
          const outer = pt(a, r + 4);
          const tickColor = t < 0.05 ? '#ef4444' : t < 0.2 ? '#f59e0b' : '#1a2542';
          return (
            <line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={tickColor}
              strokeWidth="1.4"
            />
          );
        })}
        <path d={arcBg} fill="none" stroke="#1a2542" strokeWidth="8" strokeLinecap="round" />
        <path d={arcFg} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" />
        <circle cx={pNow.x} cy={pNow.y} r="4" fill={color} stroke="#0b1220" strokeWidth="1" />
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize="20" fontFamily="ui-monospace" fill="#f8fafc">
          {Math.round(g.distancePct)}%
        </text>
        <text x={cx} y={cy + 8} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
          to limit
        </text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Move history Gantt
// ---------------------------------------------------------------------------
function MoveHistory() {
  const { seedFor } = useQuarter();
  const { moves, count: moveCount24h, accepted: moveAccepted } = useMemo(
    () => buildMoves(seedFor(0xd16176)),
    [seedFor],
  );
  const W = 980;
  const rowH = 32;
  const padL = 110;
  const padR = 16;
  const padT = 24;
  const innerW = W - padL - padR;
  const H = padT + ganttControllers.length * rowH + 32;

  const xH = (h: number) => padL + (h / 24) * innerW;

  return (
    <SectionCard
      title={`Move history — past 24 h`}
      subtitle={`${moveCount24h} setpoint moves · ${moveAccepted} accepted as recommended · hover for $/hr`}
      icon={<Activity className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Hour gridlines */}
        {Array.from({ length: 25 }).map((_, i) => (
          <g key={i}>
            <line
              x1={xH(i)}
              x2={xH(i)}
              y1={padT - 8}
              y2={H - 24}
              stroke="#1a2542"
              strokeOpacity={i % 6 === 0 ? 0.9 : 0.45}
            />
            {i % 3 === 0 && (
              <text
                x={xH(i)}
                y={H - 8}
                fontSize="9"
                fill="#64748b"
                textAnchor="middle"
                fontFamily="ui-monospace"
              >
                -{24 - i}h
              </text>
            )}
          </g>
        ))}

        {/* Row labels + bars */}
        {ganttControllers.map((c, ri) => {
          const yTop = padT + ri * rowH;
          const yMid = yTop + rowH / 2;
          const rowMoves = moves.filter((m) => m.controller === c);
          return (
            <g key={c}>
              <rect
                x={padL}
                y={yTop + 4}
                width={innerW}
                height={rowH - 8}
                fill="#0b1220"
                fillOpacity="0.5"
              />
              <text
                x={padL - 8}
                y={yMid + 4}
                fontSize="11"
                fill="#cbd5e1"
                textAnchor="end"
                fontFamily="ui-monospace"
              >
                {c}
              </text>
              {rowMoves.map((m) => (
                <GanttBar key={m.id} m={m} x={xH(m.startH)} w={Math.max(8, (m.durH / 24) * innerW)} y={yTop + 6} h={rowH - 12} />
              ))}
            </g>
          );
        })}

        {/* Legend */}
        <g transform={`translate(${padL}, 4)`}>
          <LegendBlock x={0} color="#10b981" label="moved up" />
          <LegendBlock x={92} color="#22d3ee" label="moved down" />
          <LegendBlock x={196} color="#f59e0b" label="modified" />
          <LegendBlock x={290} color="#a78bfa" label="auto-accept" />
        </g>
      </svg>
    </SectionCard>
  );
}

function LegendBlock({ x, color, label }: { x: number; color: string; label: string }) {
  return (
    <g transform={`translate(${x}, 0)`}>
      <rect x="0" y="0" width="10" height="10" rx="2" fill={color} />
      <text x="14" y="9" fontSize="9.5" fill="#94a3b8" fontFamily="ui-monospace">
        {label}
      </text>
    </g>
  );
}

function GanttBar({
  m,
  x,
  w,
  y,
  h,
}: {
  m: Move;
  x: number;
  w: number;
  y: number;
  h: number;
}) {
  const baseColor =
    m.status === 'modified'
      ? '#f59e0b'
      : m.status === 'auto'
        ? '#a78bfa'
        : m.direction === 'up'
          ? '#10b981'
          : '#22d3ee';
  const realizedRatio = Math.max(0, Math.min(1.4, m.realizedUsd / Math.max(1, m.expectedUsd)));
  // Inner bar shows realized vs expected (full-height block, width proportional)
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={baseColor} fillOpacity="0.25" stroke={baseColor} strokeOpacity="0.7" />
      <rect
        x={x}
        y={y}
        width={Math.min(w, w * realizedRatio)}
        height={h}
        rx="3"
        fill={baseColor}
        fillOpacity="0.55"
      />
      <title>
        {m.controller} · {m.tag} · expected {fmtUsd(m.expectedUsd)}/hr · realized {fmtUsd(m.realizedUsd)}/hr · {m.status}
      </title>
    </g>
  );
}

// ---------------------------------------------------------------------------
// 7. Twin health heatmap
// ---------------------------------------------------------------------------
function TwinHealthHeatmap() {
  const { seedFor } = useQuarter();
  const twinHeat = useMemo(() => buildTwinHeat(seedFor(0xd16177)), [seedFor]);
  const cellW = 150;
  const cellH = 56;
  const padL = 80;
  const padT = 36;
  const W = padL + heatModels.length * cellW + 16;
  const H = padT + heatUnits.length * cellH + 18;

  const alerts = twinHeat.filter((c) => c.alert).length;

  return (
    <SectionCard
      title="Twin health"
      subtitle="MAPE per unit × sub-model · drift > 0.4% / 24h triggers recalibration alert"
      icon={<Zap className="h-4 w-4" />}
      right={
        <span
          className={`rounded px-2 py-0.5 font-mono text-[10px] ${
            alerts > 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {alerts} drift alert{alerts === 1 ? '' : 's'}
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
        {/* Column headers */}
        {heatModels.map((m, ci) => (
          <text
            key={m}
            x={padL + ci * cellW + cellW / 2}
            y={padT - 12}
            textAnchor="middle"
            fontSize="11"
            fill="#cbd5e1"
            fontFamily="ui-monospace"
          >
            {m}
          </text>
        ))}
        {/* Cells */}
        {twinHeat.map((cell: HeatCell) => {
          const ri = heatUnits.indexOf(cell.unit);
          const ci = heatModels.indexOf(cell.model);
          const x = padL + ci * cellW;
          const y = padT + ri * cellH;
          const c = mapeColor(cell.mape, cell.threshold);
          return (
            <g key={`${cell.unit}-${cell.model}`}>
              <rect
                x={x + 4}
                y={y + 4}
                width={cellW - 8}
                height={cellH - 8}
                rx="6"
                fill={c}
                fillOpacity="0.18"
                stroke={c}
                strokeOpacity={cell.alert ? 0.95 : 0.45}
              />
              <text
                x={x + 14}
                y={y + 22}
                fontSize="10"
                fill="#94a3b8"
                fontFamily="ui-monospace"
              >
                MAPE
              </text>
              <text
                x={x + 14}
                y={y + 40}
                fontSize="16"
                fill="#f8fafc"
                fontFamily="ui-monospace"
              >
                {cell.mape.toFixed(2)}%
              </text>
              <text
                x={x + cellW - 14}
                y={y + 22}
                fontSize="9.5"
                fill={cell.drift24h > 0 ? '#f59e0b' : '#10b981'}
                textAnchor="end"
                fontFamily="ui-monospace"
              >
                {cell.drift24h > 0 ? '▲' : '▼'} {Math.abs(cell.drift24h).toFixed(2)}
              </text>
              {cell.alert && (
                <g>
                  <circle
                    cx={x + cellW - 16}
                    cy={y + 40}
                    r="4"
                    fill="#ef4444"
                  >
                    <animate
                      attributeName="opacity"
                      values="0.4;1;0.4"
                      dur="1.6s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <text
                    x={x + cellW - 24}
                    y={y + 44}
                    fontSize="9"
                    fill="#fecaca"
                    textAnchor="end"
                    fontFamily="ui-monospace"
                  >
                    drift
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {/* Row labels */}
        {heatUnits.map((u, ri) => (
          <text
            key={u}
            x={padL - 10}
            y={padT + ri * cellH + cellH / 2 + 4}
            textAnchor="end"
            fontSize="11"
            fill="#cbd5e1"
            fontFamily="ui-monospace"
          >
            {u}
          </text>
        ))}
        {/* Color scale legend */}
        <g transform={`translate(${padL}, ${H - 6})`}>
          <text x="-6" y="0" fontSize="9" fill="#64748b" fontFamily="ui-monospace" textAnchor="end">
            scale
          </text>
          {[0.4, 1.0, 1.6, 2.2, 2.8].map((v, i) => (
            <g key={i} transform={`translate(${i * 60}, -8)`}>
              <rect width="48" height="6" fill={mapeColor(v, 2.5)} fillOpacity="0.5" />
              <text x="0" y="18" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
                {v.toFixed(1)}%
              </text>
            </g>
          ))}
        </g>
      </svg>
    </SectionCard>
  );
}

// ---------------------------------------------------------------------------
// Unused-import guards (referenced types kept for IntelliSense and clarity)
// ---------------------------------------------------------------------------
export type _DigitalTwinRefs = {
  rec: Recommendation;
  k: TwinKpi;
  s: SchematicTag;
  m: Move;
  c: ConstraintGauge;
  g: GanttController;
};
