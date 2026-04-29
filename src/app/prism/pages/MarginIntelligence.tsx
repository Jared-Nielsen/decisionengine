// =============================================================================
// MarginIntelligence
// -----------------------------------------------------------------------------
// Real-time margin attribution + prescriptive recommendations lens. All visuals
// are inline SVG, dark theme, amber + cyan accents. Every dataset is sourced
// from MarginIntelligence.data.ts and reseeded per quarter via useQuarter().
// =============================================================================
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Beaker,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Eye,
  Factory,
  Gauge as GaugeIcon,
  LineChart as LineChartIcon,
  ListChecks,
  Minus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../PageScaffold';
import { useQuarter } from '../quarter/QuarterContext';
import { VoiceTourButton, type VoiceTourStep } from '../voice-tour';
import { FormulaIcon } from '../reference';
import {
  APERTURE_CONFIG,
  PRODUCT_COLORS,
  STATUS_COLOR,
  buildActions,
  buildGauge,
  buildHeatmap,
  buildKpis,
  buildReconciliation,
  buildSites,
  buildSpreads,
  buildStream,
  buildStreamPrevious,
  buildWaterfall,
  type Aperture,
  type GaugeState,
  type HeatmapModel,
  type KpiSpark,
  type PrescriptiveAction,
  type ReconciliationModel,
  type SiteScorecard,
  type SpreadSpark,
  type Status,
  type StreamPoint,
  type WaterfallStep,
} from './MarginIntelligence.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const MARGIN_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="margin-kpis"]',
    title: 'Margin KPI strip',
    narration:
      'Six headline metrics summarise today\'s margin posture: realized dollars per barrel, plan, capture rate, open alerts, the top monetary opportunity, and the gap between cracks and what we actually realised. Each card carries a 24-point sparkline and a status pip.',
  },
  {
    selector: '[data-voice-tour="margin-gauge"]',
    title: 'Real-time gauge + waterfall',
    narration:
      'On the left, a radial gauge shows realised, plan, and theoretical margin on the same arc so the capture gap is obvious at a glance. On the right, an attribution waterfall walks plan baseline through every plus and minus driver to today\'s realised margin.',
  },
  {
    selector: '[data-voice-tour="margin-stream"]',
    title: 'Streaming margin chart',
    narration:
      'The realised versus plan margin band over the selected aperture: 24 hours, week, month, or year. Toggle Period over Period to overlay the prior window as a dashed translucent line. Anomaly markers flag deterministic excursions on the current series only.',
  },
  {
    selector: '[data-voice-tour="margin-actions"]',
    title: 'Prescriptive action queue',
    narration:
      'A ranked list of optimiser-generated recommendations, sorted by expected dollars per day uplift. Each row exposes the lever, the optimiser source, the unit, the site, and a confidence percentage. Operators accept or open for inspection.',
  },
  {
    selector: '[data-voice-tour="margin-heatmap"]',
    title: 'Margin heatmap + product mix',
    narration:
      'A six-product by fourteen-day grid of dollar-per-barrel margin contribution. Greener cells beat plan, redder cells lag. The side strip shows today\'s volumetric product mix so you can read margin alongside throughput share.',
  },
  {
    selector: '[data-voice-tour="margin-sites"]',
    title: 'Site scorecard',
    narration:
      'Seven active refineries ranked on realised, plan, delta, capture rate, and the dominant driver of today\'s gap. The right-hand pip turns amber or red for sites missing plan and green for sites running ahead.',
  },
  {
    selector: '[data-voice-tour="margin-spreads"]',
    title: 'Spread monitor + crack ladder',
    narration:
      'Six sparkline tiles cover the 3-2-1 crack, the gasoline, diesel, and jet cracks, and the WTI-Brent and WCS-WTI differentials. Tone shifts to green or red when the current value breaks the 30-day trailing band.',
  },
];

// =============================================================================
// Page
// =============================================================================
export function MarginIntelligence() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(4201)), [seedFor]);
  const gauge = useMemo(() => buildGauge(), []);
  const waterfall = useMemo(() => buildWaterfall(), []);
  const actions = useMemo(() => buildActions(seedFor(3307)), [seedFor]);
  const heatmap = useMemo(() => buildHeatmap(seedFor(5821)), [seedFor]);
  const sites = useMemo(() => buildSites(seedFor(6011)), [seedFor]);
  const spreads = useMemo(() => buildSpreads(seedFor(7311)), [seedFor]);
  const reconciliation = useMemo(() => buildReconciliation(), []);

  return (
    <PageScaffold
      title="Margin Intelligence"
      subtitle="Real-time margin attribution and prescriptive recommendations."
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
            <VoiceTourButton steps={MARGIN_TOUR_STEPS} />
          </div>

          <div data-voice-tour="margin-kpis">
            <KpiStrip kpis={kpis} />
          </div>

          <div data-voice-tour="margin-gauge" className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <GaugePanel gauge={gauge} />
            <div className="xl:col-span-2">
              <WaterfallPanel steps={waterfall} />
            </div>
          </div>

          <div data-voice-tour="margin-stream">
            <StreamPanel quarterKey={key} seedFor={seedFor} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div data-voice-tour="margin-actions" className="xl:col-span-2">
              <ActionsPanel actions={actions} />
            </div>
            <div data-voice-tour="margin-heatmap">
              <HeatmapPanel model={heatmap} />
            </div>
          </div>

          <div data-voice-tour="margin-sites">
            <SitesPanel sites={sites} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div data-voice-tour="margin-spreads" className="xl:col-span-2">
              <SpreadsPanel spreads={spreads} />
            </div>
            <ReconciliationPanel model={reconciliation} />
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// =============================================================================
// Shared building blocks
// =============================================================================

function Panel({
  title,
  subtitle,
  icon,
  vizId,
  right,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  vizId?: string;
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
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
              {title}
            </div>
            {subtitle && <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {right && <div className="text-[11px] text-slate-400">{right}</div>}
          {vizId && <FormulaIcon vizId={vizId} />}
        </div>
      </header>
      {children}
    </section>
  );
}

function statusTone(s: Status) {
  switch (s) {
    case 'ok':
      return { color: STATUS_COLOR.ok, text: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' };
    case 'warn':
      return { color: STATUS_COLOR.warn, text: 'text-amber-300', bg: 'bg-amber-500/10', border: 'border-amber-500/40' };
    case 'danger':
      return { color: STATUS_COLOR.danger, text: 'text-rose-300', bg: 'bg-rose-500/10', border: 'border-rose-500/40' };
    default:
      return { color: STATUS_COLOR.neutral, text: 'text-slate-300', bg: 'bg-slate-500/10', border: 'border-slate-500/30' };
  }
}

function StatusPip({ status, label }: { status: Status; label?: string }) {
  const tone = statusTone(status);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${tone.border} ${tone.bg} ${tone.text}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone.color }} />
      {label ?? status}
    </span>
  );
}

function Sparkline({
  data,
  color,
  height = 30,
  width = 100,
  fill = true,
}: {
  data: number[];
  color: string;
  height?: number;
  width?: number;
  fill?: boolean;
}) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const path = data
    .map((v, i) => {
      const x = (i / Math.max(1, data.length - 1)) * width;
      const y = height - ((v - min) / span) * (height - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const last = data[data.length - 1];
  const lx = width;
  const ly = height - ((last - min) / span) * (height - 4) - 2;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width="100%" height={height}>
      {fill && <path d={`${path} L${width} ${height} L0 ${height} Z`} fill={color} fillOpacity="0.12" />}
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
        const Trend = k.delta > 0 ? ArrowUpRight : k.delta < 0 ? ArrowDownRight : Minus;
        const sign = k.delta > 0 ? '+' : '';
        return (
          <div
            key={k.key}
            className="relative rounded-xl border border-ink-700 bg-ink-900/60 p-3"
          >
            <div className="flex items-start justify-between">
              <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-slate-400">
                {k.label}
              </div>
              <span className={`flex items-center gap-0.5 text-[10px] ${tone.text}`}>
                <Trend className="h-3 w-3" />
                {sign}
                {k.delta.toFixed(2)}
                {k.deltaUnit ? ` ${k.deltaUnit}` : ''}
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className="font-mono text-xl text-white">
                {k.value}
                {k.unit && (
                  <span className="ml-1 text-[10px] uppercase tracking-wide text-slate-500">
                    {k.unit}
                  </span>
                )}
              </div>
              <div className="w-20">
                <Sparkline data={k.spark} color={tone.color} height={28} width={100} />
              </div>
            </div>
            <div className="absolute right-2 top-2">
              <span
                className="block h-1.5 w-1.5 rounded-full"
                style={{ background: tone.color }}
                title={k.status}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// =============================================================================
// 2a. Gauge panel
// =============================================================================

function GaugePanel({ gauge }: { gauge: GaugeState }) {
  const W = 320;
  const H = 240;
  const cx = W / 2;
  const cy = H * 0.78;
  const r = 110;
  const start = -Math.PI;
  const end = 0;
  const span = end - start;

  const pct = (v: number) => Math.max(0, Math.min(1, (v - gauge.min) / (gauge.max - gauge.min)));
  const angle = (v: number) => start + pct(v) * span;
  const polar = (a: number, rr: number) => ({ x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) });

  const arcPath = (a0: number, a1: number, rr: number) => {
    const p0 = polar(a0, rr);
    const p1 = polar(a1, rr);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${p0.x} ${p0.y} A ${rr} ${rr} 0 ${large} 1 ${p1.x} ${p1.y}`;
  };

  const realizedAngle = angle(gauge.realized);
  const planAngle = angle(gauge.plan);
  const theoAngle = angle(gauge.theoretical);
  const tickValues = [gauge.min, (gauge.min + gauge.max) / 2, gauge.max];

  // Tone for realized vs plan
  const status: Status = gauge.realized >= gauge.plan ? 'ok' : 'warn';
  const tone = statusTone(status);

  return (
    <Panel
      title="Real-time margin gauge"
      subtitle="Realized vs plan vs theoretical ($/bbl)"
      icon={<GaugeIcon className="h-4 w-4" />}
      vizId="margin-intelligence:gauge"
      right={<StatusPip status={status} label={status === 'ok' ? 'on plan' : 'below plan'} />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={240}>
        {/* base track */}
        <path d={arcPath(start, end, r)} stroke="#1a2542" strokeWidth={18} fill="none" strokeLinecap="round" />
        {/* plan -> theoretical band (capture target) */}
        <path
          d={arcPath(planAngle, theoAngle, r)}
          stroke="#243155"
          strokeWidth={18}
          fill="none"
          strokeLinecap="round"
        />
        {/* realized arc */}
        <path
          d={arcPath(start, realizedAngle, r)}
          stroke={tone.color}
          strokeWidth={18}
          fill="none"
          strokeLinecap="round"
        />
        {/* plan tick */}
        {(() => {
          const inner = polar(planAngle, r - 18);
          const outer = polar(planAngle, r + 6);
          return (
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#22d3ee"
              strokeWidth={2.5}
            />
          );
        })()}
        {/* theoretical tick */}
        {(() => {
          const inner = polar(theoAngle, r - 18);
          const outer = polar(theoAngle, r + 6);
          return (
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#fbbf24"
              strokeWidth={2.5}
              strokeDasharray="3 2"
            />
          );
        })()}
        {/* tick labels */}
        {tickValues.map((v) => {
          const a = angle(v);
          const p = polar(a, r + 22);
          return (
            <text
              key={v}
              x={p.x}
              y={p.y}
              fontSize={9}
              fill="#64748b"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              ${v.toFixed(0)}
            </text>
          );
        })}
        {/* center readout */}
        <text x={cx} y={cy - 30} textAnchor="middle" fontSize={11} fill="#64748b" style={{ letterSpacing: '0.18em', textTransform: 'uppercase' }}>
          Realized
        </text>
        <text x={cx} y={cy} textAnchor="middle" fontSize={32} fill="#f1f5f9" fontFamily="monospace" fontWeight={700}>
          ${gauge.realized.toFixed(2)}
        </text>
        <text x={cx} y={cy + 18} textAnchor="middle" fontSize={10} fill="#94a3b8">
          $/bbl
        </text>
      </svg>

      <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
        <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
          <div className="text-[9px] uppercase tracking-wider text-slate-500">Plan</div>
          <div className="font-mono text-cyan-300">${gauge.plan.toFixed(2)}</div>
        </div>
        <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
          <div className="text-[9px] uppercase tracking-wider text-slate-500">Capture</div>
          <div className="font-mono text-amber-300">
            {((gauge.realized / gauge.theoretical) * 100).toFixed(1)}%
          </div>
        </div>
        <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
          <div className="text-[9px] uppercase tracking-wider text-slate-500">Theoretical</div>
          <div className="font-mono text-amber-300">${gauge.theoretical.toFixed(2)}</div>
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// 2b. Waterfall panel
// =============================================================================

function WaterfallPanel({ steps }: { steps: WaterfallStep[] }) {
  const W = 880;
  const H = 290;
  const padL = 50;
  const padR = 18;
  const padT = 18;
  const padB = 60;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const slotW = innerW / steps.length;
  const barW = slotW - 14;

  // Build accumulators
  type Bar = { step: WaterfallStep; x: number; yTop: number; yBottom: number; color: string; topAcc: number };
  const bars: Bar[] = [];
  let acc = 0;
  let minV = 0;
  let maxV = 0;
  steps.forEach((s) => {
    if (s.kind === 'total') {
      acc = s.value;
      minV = Math.min(minV, 0, s.value);
      maxV = Math.max(maxV, s.value);
    } else if (s.value >= 0) {
      const next = acc + s.value;
      minV = Math.min(minV, acc);
      maxV = Math.max(maxV, next);
      acc = next;
    } else {
      const next = acc + s.value;
      minV = Math.min(minV, next);
      maxV = Math.max(maxV, acc);
      acc = next;
    }
  });
  const range = Math.max(1e-6, maxV - minV);
  const yFor = (v: number) => padT + innerH * (1 - (v - minV) / range);

  acc = 0;
  steps.forEach((s, i) => {
    const x = padL + i * slotW + 7;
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
    bars.push({ step: s, x, yTop: yFor(top), yBottom: yFor(bottom), color, topAcc: acc });
  });

  return (
    <Panel
      title="Margin attribution waterfall"
      subtitle="Plan baseline → drivers → realized today ($/bbl)"
      icon={<TrendingUp className="h-4 w-4" />}
      vizId="margin-intelligence:waterfall"
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={290} className="rounded-lg bg-ink-950/40">
        {[0, 0.25, 0.5, 0.75, 1].map((p) => {
          const v = minV + p * range;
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
              y2={yFor(prev.topAcc)}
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
              <rect
                x={b.x}
                y={b.yTop}
                width={barW}
                height={h}
                fill={b.color}
                fillOpacity={0.35}
                stroke={b.color}
              />
              <text
                x={b.x + barW / 2}
                y={b.yTop - 6}
                textAnchor="middle"
                fontSize={10}
                fill="#e2e8f0"
                fontFamily="monospace"
              >
                {labelText}
              </text>
              <text
                x={b.x + barW / 2}
                y={H - padB + 16}
                textAnchor="middle"
                fontSize={10}
                fill="#94a3b8"
              >
                {b.step.label}
              </text>
              <text
                x={b.x + barW / 2}
                y={H - padB + 30}
                textAnchor="middle"
                fontSize={9}
                fill="#475569"
              >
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
// 3. Streaming margin chart with aperture pills + PoP overlay
// =============================================================================

const APERTURE_LABELS: Array<{ value: Aperture; label: string }> = [
  { value: '24h', label: '24H' },
  { value: 'week', label: '1W' },
  { value: 'month', label: '1M' },
  { value: 'year', label: '1Y' },
];

function StreamPanel({
  quarterKey,
  seedFor,
}: {
  quarterKey: string;
  seedFor: (s: number) => number;
}) {
  const [aperture, setAperture] = useState<Aperture>('24h');
  const [pop, setPop] = useState<boolean>(false);

  const points = useMemo(
    () => buildStream(aperture, seedFor(1109)),
    // quarterKey participates so a quarter switch reseeds and we recompute
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aperture, seedFor, quarterKey],
  );
  const previous = useMemo(
    () => buildStreamPrevious(aperture, seedFor(1109)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aperture, seedFor, quarterKey],
  );

  const W = 1200;
  const H = 320;
  const padL = 46;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const all = [
    ...points.map((p) => p.realized),
    ...points.map((p) => p.bandLow),
    ...points.map((p) => p.bandHigh),
    ...(pop ? previous.map((p) => p.realized) : []),
  ];
  const minV = Math.min(...all) - 0.2;
  const maxV = Math.max(...all) + 0.2;
  const range = Math.max(1e-6, maxV - minV);

  const xFor = (i: number, n: number) => padL + (i / Math.max(1, n - 1)) * innerW;
  const yFor = (v: number) => padT + innerH * (1 - (v - minV) / range);

  const buildLine = (vals: number[]) =>
    vals
      .map((v, i) => `${i === 0 ? 'M' : 'L'}${xFor(i, vals.length).toFixed(1)} ${yFor(v).toFixed(1)}`)
      .join(' ');

  const buildBand = (
    series: StreamPoint[],
    low: (p: StreamPoint) => number,
    high: (p: StreamPoint) => number,
  ) => {
    const n = series.length;
    let path = '';
    series.forEach((p, i) => {
      const x = xFor(i, n);
      const y = yFor(high(p));
      path += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    for (let i = n - 1; i >= 0; i--) {
      const x = xFor(i, n);
      const y = yFor(low(series[i]));
      path += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    path += ' Z';
    return path;
  };

  const realizedPath = buildLine(points.map((p) => p.realized));
  const planPath = buildLine(points.map((p) => p.plan));
  const bandPath = buildBand(points, (p) => p.bandLow, (p) => p.bandHigh);
  const previousPath = buildLine(previous.map((p) => p.realized));

  const cfg = APERTURE_CONFIG[aperture];
  const apertureUnit =
    aperture === '24h' ? 'min ago' : aperture === 'week' ? 'hr ago' : aperture === 'month' ? 'days ago' : 'days ago';
  const xTickIndices = [0, Math.floor(points.length * 0.25), Math.floor(points.length * 0.5), Math.floor(points.length * 0.75), points.length - 1];

  const fmtT = (t: number) => {
    if (aperture === '24h') return `${Math.round(-t)}m`;
    if (aperture === 'week') return `${Math.round(-t / 60)}h`;
    return `${Math.round(-t / (60 * 24))}d`;
  };

  return (
    <Panel
      title="Streaming margin"
      subtitle="Realized vs plan band, with anomaly markers"
      icon={<Activity className="h-4 w-4" />}
      vizId="margin-intelligence:stream"
      right={
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/40 p-0.5">
            {APERTURE_LABELS.map((a) => {
              const active = a.value === aperture;
              return (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => setAperture(a.value)}
                  className={`rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition ${
                    active
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={pop}
              onChange={(e) => setPop(e.target.checked)}
              className="h-3 w-3 rounded border-ink-600 bg-ink-900 accent-amber-400"
            />
            Period over Period
          </label>
          <span className="font-mono text-[10px] text-slate-500">
            {points.length} pts · σ {cfg.sigma.toFixed(1)}
          </span>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${aperture}-${pop}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={320} className="rounded-lg bg-ink-950/40">
            {[0, 0.25, 0.5, 0.75, 1].map((p) => {
              const v = minV + p * range;
              return (
                <g key={p}>
                  <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
                  <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end">
                    ${v.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* plan band */}
            <path d={bandPath} fill="#22d3ee" fillOpacity={0.08} stroke="none" />

            {/* prior period overlay */}
            {pop && (
              <path
                d={previousPath}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={1.4}
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
            )}

            {/* plan line */}
            <path d={planPath} fill="none" stroke="#22d3ee" strokeWidth={1.2} strokeOpacity={0.6} strokeDasharray="2 2" />

            {/* realized line */}
            <path d={realizedPath} fill="none" stroke="#fbbf24" strokeWidth={1.8} />

            {/* anomaly markers (current series only) */}
            {points.map((p, i) => {
              if (!p.anomaly) return null;
              const x = xFor(i, points.length);
              const y = yFor(p.realized);
              const color = p.anomaly === 'high' ? '#10b981' : '#ef4444';
              return (
                <g key={`an-${i}`}>
                  <circle cx={x} cy={y} r={5} fill="none" stroke={color} strokeWidth={1.6} />
                  <circle cx={x} cy={y} r={2} fill={color} />
                  <title>
                    {p.anomaly === 'high' ? 'High' : 'Low'} anomaly · ${p.realized.toFixed(2)}/bbl
                  </title>
                </g>
              );
            })}

            {/* x ticks */}
            {xTickIndices.map((i) => {
              const x = xFor(i, points.length);
              return (
                <text key={i} x={x} y={H - 8} fontSize={9} fill="#64748b" textAnchor="middle">
                  {fmtT(points[i]?.t ?? 0)}
                </text>
              );
            })}

            {/* legend */}
            <g transform={`translate(${padL + 8}, ${padT + 6})`}>
              <rect x={-2} y={-12} width={pop ? 230 : 180} height={20} rx={4} fill="#0b1220" fillOpacity={0.7} stroke="#1a2542" />
              <line x1={4} y1={-2} x2={20} y2={-2} stroke="#fbbf24" strokeWidth={1.8} />
              <text x={24} y={2} fontSize={9} fill="#cbd5e1">
                Realized
              </text>
              <line x1={70} y1={-2} x2={86} y2={-2} stroke="#22d3ee" strokeWidth={1.2} strokeDasharray="2 2" />
              <text x={90} y={2} fontSize={9} fill="#cbd5e1">
                Plan
              </text>
              <rect x={120} y={-7} width={14} height={9} fill="#22d3ee" fillOpacity={0.18} />
              <text x={138} y={2} fontSize={9} fill="#cbd5e1">
                Band
              </text>
              {pop && (
                <>
                  <line x1={170} y1={-2} x2={186} y2={-2} stroke="#94a3b8" strokeWidth={1.4} strokeDasharray="4 4" />
                  <text x={190} y={2} fontSize={9} fill="#cbd5e1">
                    Prior
                  </text>
                </>
              )}
            </g>

            <text x={W - padR - 6} y={H - 8} fontSize={9} fill="#475569" textAnchor="end">
              now ({apertureUnit})
            </text>
          </svg>
        </motion.div>
      </AnimatePresence>
    </Panel>
  );
}

// =============================================================================
// 4. Prescriptive action queue
// =============================================================================

function ActionsPanel({ actions }: { actions: PrescriptiveAction[] }) {
  return (
    <Panel
      title="Prescriptive action queue"
      subtitle="Ranked optimiser recommendations · accept / inspect"
      icon={<Sparkles className="h-4 w-4" />}
      vizId="margin-intelligence:actions"
      right={
        <span className="font-mono text-[10px] text-slate-500">
          {actions.length} pending
        </span>
      }
    >
      <div className="overflow-hidden rounded-lg border border-ink-700">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-2 py-1.5">#</th>
              <th className="px-2 py-1.5">Recommendation</th>
              <th className="px-2 py-1.5 text-right">Uplift</th>
              <th className="px-2 py-1.5 text-right">Conf</th>
              <th className="px-2 py-1.5">Lever</th>
              <th className="px-2 py-1.5">Optimizer</th>
              <th className="px-2 py-1.5">Site</th>
              <th className="px-2 py-1.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {actions.map((a, i) => {
              const tone = statusTone(a.severity);
              return (
                <tr key={a.id} className="border-t border-ink-800 align-top text-slate-300">
                  <td className="px-2 py-2 font-mono text-slate-500">{(i + 1).toString().padStart(2, '0')}</td>
                  <td className="px-2 py-2">
                    <div className="flex items-start gap-2">
                      <span
                        className="mt-1 h-2 w-2 flex-none rounded-full"
                        style={{ background: tone.color }}
                      />
                      <div>
                        <div className="font-medium text-slate-100">{a.title}</div>
                        <div className="mt-0.5 text-[10px] text-slate-500">{a.rationale}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-right font-mono text-emerald-300">
                    +${(a.upliftUsdPerDay / 1000).toFixed(0)}k/d
                  </td>
                  <td className="px-2 py-2 text-right">
                    <ConfidenceBar pct={a.confidencePct} />
                  </td>
                  <td className="px-2 py-2 text-slate-400">{a.lever}</td>
                  <td className="px-2 py-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border border-ink-700 bg-ink-950/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                      style={{ color: tone.color }}
                    >
                      <Brain className="h-2.5 w-2.5" />
                      {a.optimizer}
                    </span>
                  </td>
                  <td className="px-2 py-2 text-slate-400">
                    <div>{a.site}</div>
                    <div className="text-[9px] text-slate-600">{a.unit}</div>
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200 transition hover:bg-emerald-500/20"
                        title={`Accept · expires in ${a.expiresInMin}m`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Accept
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-md border border-ink-600 bg-ink-900/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
                        title="Inspect"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                    </div>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-slate-600">
                      <Clock3 className="h-2.5 w-2.5" />
                      {a.expiresInMin}m
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ConfidenceBar({ pct }: { pct: number }) {
  const color = pct >= 80 ? '#10b981' : pct >= 65 ? '#f59e0b' : '#ef4444';
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-ink-800">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="font-mono text-[10px] text-slate-300">{pct}%</span>
    </div>
  );
}

// =============================================================================
// 5. Heatmap (6 products × 14 days) + today's product mix
// =============================================================================

function HeatmapPanel({ model }: { model: HeatmapModel }) {
  const W = 520;
  const H = 220;
  const padL = 86;
  const padR = 8;
  const padT = 24;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const cellW = innerW / model.days.length;
  const cellH = innerH / model.products.length;

  // Diverging color scale around 0
  const allVals = model.cells.flat();
  const lo = Math.min(...allVals);
  const hi = Math.max(...allVals);
  const cellColor = (v: number) => {
    if (v >= 0) {
      const t = Math.min(1, v / Math.max(0.01, hi));
      // teal/cyan -> amber
      return `rgba(16,185,129,${0.18 + t * 0.55})`;
    }
    const t = Math.min(1, Math.abs(v) / Math.max(0.01, Math.abs(lo)));
    return `rgba(239,68,68,${0.18 + t * 0.55})`;
  };

  return (
    <Panel
      title="Margin heatmap"
      subtitle="$/bbl margin contribution · 14d × product · with today's mix"
      icon={<LineChartIcon className="h-4 w-4" />}
      vizId="margin-intelligence:heatmap"
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={220} className="rounded-lg bg-ink-950/40">
        {/* product labels */}
        {model.products.map((p, r) => (
          <g key={p}>
            <rect x={4} y={padT + r * cellH + 2} width={6} height={cellH - 4} rx={1} fill={PRODUCT_COLORS[p]} />
            <text
              x={16}
              y={padT + r * cellH + cellH / 2 + 3}
              fontSize={10}
              fill="#cbd5e1"
              fontWeight={500}
            >
              {p}
            </text>
          </g>
        ))}

        {/* day labels (subset to avoid clutter) */}
        {model.days.map((d, c) => {
          if (c % 2 !== 0 && c !== model.days.length - 1) return null;
          return (
            <text
              key={d}
              x={padL + c * cellW + cellW / 2}
              y={padT - 6}
              fontSize={8}
              fill="#64748b"
              textAnchor="middle"
            >
              {d}
            </text>
          );
        })}

        {/* cells */}
        {model.cells.map((row, r) =>
          row.map((v, c) => (
            <g key={`${r}-${c}`}>
              <rect
                x={padL + c * cellW + 1}
                y={padT + r * cellH + 1}
                width={cellW - 2}
                height={cellH - 2}
                fill={cellColor(v)}
                stroke={c === row.length - 1 ? '#fbbf24' : 'none'}
                strokeWidth={c === row.length - 1 ? 1 : 0}
              />
              <text
                x={padL + c * cellW + cellW / 2}
                y={padT + r * cellH + cellH / 2 + 3}
                fontSize={8}
                fill="#0b1220"
                textAnchor="middle"
                fontFamily="monospace"
                fontWeight={600}
              >
                {v.toFixed(1)}
              </text>
            </g>
          )),
        )}
      </svg>

      {/* today's mix */}
      <div className="mt-3">
        <div className="mb-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Today&apos;s product mix
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full border border-ink-700">
          {model.todayMix.map((m) => (
            <div
              key={m.product}
              style={{ width: `${m.pct}%`, background: m.color }}
              title={`${m.product} · ${m.pct}%`}
            />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1">
          {model.todayMix.map((m) => (
            <div key={m.product} className="flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 text-slate-400">
                <span className="h-2 w-2 rounded-sm" style={{ background: m.color }} />
                {m.product}
              </span>
              <span className="font-mono text-slate-300">{m.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// 6. Site scorecard
// =============================================================================

function SitesPanel({ sites }: { sites: SiteScorecard[] }) {
  return (
    <Panel
      title="Site scorecard"
      subtitle="Active refineries · realized vs plan · top driver"
      icon={<Factory className="h-4 w-4" />}
      vizId="margin-intelligence:sites"
      right={
        <span className="font-mono text-[10px] text-slate-500">
          {sites.length} sites · {sites.reduce((s, x) => s + x.capacityKbpd, 0).toLocaleString()}k bpd
        </span>
      }
    >
      <div className="overflow-hidden rounded-lg border border-ink-700">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-2 py-1.5">Site</th>
              <th className="px-2 py-1.5">State</th>
              <th className="px-2 py-1.5 text-right">Capacity</th>
              <th className="px-2 py-1.5 text-right">Realized</th>
              <th className="px-2 py-1.5 text-right">Plan</th>
              <th className="px-2 py-1.5 text-right">Δ</th>
              <th className="px-2 py-1.5">Capture</th>
              <th className="px-2 py-1.5">Top driver</th>
              <th className="px-2 py-1.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {sites.map((s) => {
              const tone = statusTone(s.status);
              const Trend = s.delta > 0 ? TrendingUp : s.delta < 0 ? TrendingDown : Minus;
              return (
                <tr key={s.id} className="border-t border-ink-800 text-slate-300">
                  <td className="px-2 py-1.5">
                    <div className="font-semibold text-slate-100">{s.name}</div>
                    <div className="text-[9px] text-slate-600">{s.shortName}</div>
                  </td>
                  <td className="px-2 py-1.5 text-slate-500">{s.state}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-400">
                    {s.capacityKbpd}k bpd
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-amber-200">
                    ${s.realized.toFixed(2)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono text-cyan-300">
                    ${s.plan.toFixed(2)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">
                    <span className={`inline-flex items-center gap-0.5 ${tone.text}`}>
                      <Trend className="h-3 w-3" />
                      {s.delta > 0 ? '+' : ''}
                      {s.delta.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${s.capturePct}%`, background: tone.color }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-slate-300">{s.capturePct}%</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-slate-400">{s.topDriver}</td>
                  <td className="px-2 py-1.5 text-right">
                    <StatusPip status={s.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// =============================================================================
// 7. Spread monitor + crack ladder
// =============================================================================

function SpreadsPanel({ spreads }: { spreads: SpreadSpark[] }) {
  return (
    <Panel
      title="Spread monitor + crack ladder"
      subtitle="30-day series · current vs trailing band"
      icon={<Beaker className="h-4 w-4" />}
      vizId="margin-intelligence:spreads"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {spreads.map((s) => {
          const tone = statusTone(s.tone);
          const diff = s.current - s.trailing30Mean;
          const sign = diff > 0 ? '+' : '';
          return (
            <div
              key={s.key}
              className="rounded-lg border border-ink-700 bg-ink-950/40 p-2"
            >
              <div className="flex items-baseline justify-between">
                <div className="text-[11px] font-semibold text-slate-200">{s.label}</div>
                <div className={`flex items-center gap-1 font-mono text-[11px] ${tone.text}`}>
                  ${s.current.toFixed(2)}
                  <span className="text-[9px] text-slate-500">
                    ({sign}
                    {diff.toFixed(2)})
                  </span>
                </div>
              </div>
              <div className="mt-1">
                <Sparkline data={s.series} color={tone.color} height={32} width={260} />
              </div>
              <div className="mt-1 flex items-center justify-between text-[9px] text-slate-500">
                <span>
                  band ${s.band30Low.toFixed(2)} · ${s.band30High.toFixed(2)}
                </span>
                <span className="font-mono">
                  μ ${s.trailing30Mean.toFixed(2)} {s.unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
// 8. Reconciliation panel — daily margin closure waterfall
// =============================================================================

function ReconciliationPanel({ model }: { model: ReconciliationModel }) {
  const W = 360;
  const H = 260;
  const padL = 42;
  const padR = 14;
  const padT = 18;
  const padB = 60;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const slotW = innerW / model.steps.length;
  const barW = slotW - 6;

  type Bar = { step: typeof model.steps[number]; x: number; yTop: number; yBottom: number; color: string; topAcc: number };
  const bars: Bar[] = [];
  let acc = 0;
  let minV = 0;
  let maxV = 0;
  model.steps.forEach((s) => {
    if (s.kind === 'total') {
      acc = s.value;
      minV = Math.min(minV, 0, s.value);
      maxV = Math.max(maxV, s.value);
    } else if (s.value >= 0) {
      const next = acc + s.value;
      minV = Math.min(minV, acc);
      maxV = Math.max(maxV, next);
      acc = next;
    } else {
      const next = acc + s.value;
      minV = Math.min(minV, next);
      maxV = Math.max(maxV, acc);
      acc = next;
    }
  });
  const range = Math.max(1e-6, maxV - minV);
  const yFor = (v: number) => padT + innerH * (1 - (v - minV) / range);

  acc = 0;
  model.steps.forEach((s, i) => {
    const x = padL + i * slotW + 3;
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
    bars.push({ step: s, x, yTop: yFor(top), yBottom: yFor(bottom), color, topAcc: acc });
  });

  return (
    <Panel
      title="Reconciliation"
      subtitle="Daily margin closure · gross → certified net ($M)"
      icon={<ClipboardCheck className="h-4 w-4" />}
      vizId="margin-intelligence:reconciliation"
      right={<StatusPip status={model.status} label={model.asOf} />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={260} className="rounded-lg bg-ink-950/40">
        {[0, 0.5, 1].map((p) => {
          const v = minV + p * range;
          return (
            <g key={p}>
              <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
              <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end">
                ${v.toFixed(0)}M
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
              y2={yFor(prev.topAcc)}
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
              <rect
                x={b.x}
                y={b.yTop}
                width={barW}
                height={h}
                fill={b.color}
                fillOpacity={0.35}
                stroke={b.color}
              />
              <text
                x={b.x + barW / 2}
                y={b.yTop - 4}
                textAnchor="middle"
                fontSize={9}
                fill="#e2e8f0"
                fontFamily="monospace"
              >
                {labelText}
              </text>
              <text
                x={b.x + barW / 2}
                y={H - padB + 14}
                textAnchor="middle"
                fontSize={8}
                fill="#94a3b8"
              >
                {b.step.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
          <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-slate-500">
            <ListChecks className="h-3 w-3" />
            Custody loss
          </div>
          <div className="font-mono text-amber-300">{model.custodyPct.toFixed(2)}%</div>
        </div>
        <div className="rounded-md border border-ink-700/60 bg-ink-950/40 px-2 py-1.5">
          <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-slate-500">
            <AlertTriangle className="h-3 w-3" />
            Unaccounted
          </div>
          <div className="font-mono text-rose-300">{model.unaccountedPct.toFixed(2)}%</div>
        </div>
      </div>
    </Panel>
  );
}

// Suppress unused-icon warnings for icons reserved for future iterations.
// (Some lucide icons are imported above as part of the visual vocabulary but
// only used conditionally.)
void Target;
