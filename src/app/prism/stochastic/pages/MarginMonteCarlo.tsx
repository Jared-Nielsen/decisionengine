import { useMemo, useState } from 'react';
import {
  Sparkles,
  Activity,
  BarChart3,
  AlertTriangle,
  TrendingDown,
  Target,
  Gauge,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  INPUTS,
  N_DRAWS,
  CORR,
  empiricalCorr,
  histogram,
  histMaxCount,
  cdf,
  tornado,
  percentileCards,
  convergence,
  stats,
  fmtBbl,
  fmtPct,
  fmtCount,
  type PercentileCard,
} from './MarginMonteCarlo.data';

// ---------------------------------------------------------------------------
// Voice tour steps
// ---------------------------------------------------------------------------
const MARGIN_MONTECARLO_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="margin-montecarlo-kpi-strip"]',
    title: 'Monte Carlo KPI strip',
    narration:
      "Six headline tiles summarise the simulation: draw count, expected margin, standard deviation, VaR ninety-five, CVaR ninety-five, and probability of loss. Together they give you the centre, the spread, the loss-side tail, and the chance the day ends in the red.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-histogram"]',
    title: 'Margin distribution histogram',
    narration:
      "The full shape of margin outcomes across every simulated scenario. Bars to the left of the dashed zero line are losing days, shaded rose. Cyan is the mean, lavender the median, amber the VaR ninety-five, and red the CVaR ninety-five — read the gap between them to feel the tail.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-cdf"]',
    title: 'Empirical cumulative distribution',
    narration:
      "The cyan curve answers the probability that realised margin lands at or below any given level. The amber dot at the five percent gridline is VaR ninety-five, the red dot just below it is CVaR ninety-five, and the lavender dot at fifty percent is the median. Area to the left of the dashed zero line is the probability of a losing day.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-convergence"]',
    title: 'Monte Carlo convergence',
    narration:
      "The three lines track the running estimate of mean, VaR ninety-five, and CVaR ninety-five as draws accumulate, plotted on a log axis. Early on they wobble; as the sample grows they flatten. Flat lines at the right edge mean you have enough paths to trust the answer.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-correlation"]',
    title: 'Input correlation matrix',
    narration:
      "Every cell is the empirical correlation between two simulator inputs across all draws. Amber means they move together, red means they move opposite, faded grey means roughly independent. Hover any cell to see the empirical value alongside the target the copula was supposed to enforce.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-tornado"]',
    title: 'Sensitivity tornado',
    narration:
      "Each row flexes one input by plus or minus one sigma and shows the resulting margin swing. The cyan bar is the upside, the red bar the downside, and the dashed cyan centreline is the base case. The longest rows at the top are the levers with the most leverage on margin.",
  },
  {
    selector: '[data-voice-tour="margin-montecarlo-percentile-cards"]',
    title: 'Scenario percentile cards',
    narration:
      "Five cards anchor specific quantiles of the distribution and show what a representative scenario at that percentile actually looked like. Each card lists the three input drivers that mattered most, with their sigma deviation and dollar contribution to margin.",
  },
];

// ---------------------------------------------------------------------------
// Top-level page
// ---------------------------------------------------------------------------
export function MarginMonteCarlo() {
  return (
    <PageScaffold
      title="Margin Monte Carlo &amp; VaR"
      subtitle="Correlated price and outage simulation against the LP plan."
      headerActions={<VoiceTourButton steps={MARGIN_MONTECARLO_TOUR_STEPS} />}
    >
      <div className="space-y-4">
        <StochasticRoiBanner />
        <div data-voice-tour="margin-montecarlo-kpi-strip">
          <KpiStrip />
        </div>
        <div data-voice-tour="margin-montecarlo-histogram">
          <MarginHistogram />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="margin-montecarlo-cdf" className="xl:col-span-2">
            <CdfPanel />
          </div>
          <div data-voice-tour="margin-montecarlo-convergence">
            <ConvergencePanel />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div data-voice-tour="margin-montecarlo-correlation">
            <CorrelationHeatmap />
          </div>
          <div data-voice-tour="margin-montecarlo-tornado" className="xl:col-span-2">
            <TornadoPanel />
          </div>
        </div>
        <div data-voice-tour="margin-montecarlo-percentile-cards">
          <PercentileCards />
        </div>
      </div>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Section 1: KPI strip
// ---------------------------------------------------------------------------
interface KpiTileProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone?: 'ok' | 'warn' | 'danger' | 'neutral';
}

function KpiStrip() {
  const lossPct = stats.probLoss * 100;
  const lossTone: KpiTileProps['tone'] = lossPct < 2 ? 'ok' : lossPct < 5 ? 'warn' : 'danger';
  return (
    <Panel
      vizId="margin-montecarlo:kpi-strip"
      title="Monte Carlo KPIs"
      subtitle="Headline distributional metrics across all draws"
      icon={<Sparkles className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          icon={Sparkles}
          label="Draws"
          value={fmtCount(N_DRAWS)}
          unit="paths"
          hint="correlated MC"
          tone="neutral"
        />
        <KpiTile
          icon={Target}
          label="Expected margin"
          value={fmtBbl(stats.mean)}
          unit="/bbl"
          hint={`median ${fmtBbl(stats.median)}`}
          tone="ok"
        />
        <KpiTile
          icon={Gauge}
          label="Std deviation"
          value={`$${stats.sd.toFixed(2)}`}
          unit="/bbl"
          hint={`min ${fmtBbl(stats.min)} · max ${fmtBbl(stats.max)}`}
          tone="neutral"
        />
        <KpiTile
          icon={TrendingDown}
          label="VaR 95%"
          value={fmtBbl(stats.var95)}
          unit="/bbl"
          hint="5th-percentile margin"
          tone="warn"
        />
        <KpiTile
          icon={AlertTriangle}
          label="CVaR 95%"
          value={fmtBbl(stats.cvar95)}
          unit="/bbl"
          hint="mean of worst 5%"
          tone="danger"
        />
        <KpiTile
          icon={Activity}
          label="P(loss)"
          value={fmtPct(stats.probLoss, 2)}
          hint={`${fmtCount(Math.round(stats.probLoss * N_DRAWS))} of ${fmtCount(N_DRAWS)} draws`}
          tone={lossTone}
        />
      </div>
    </Panel>
  );
}

function KpiTile({ icon: Icon, label, value, unit, hint, tone = 'neutral' }: KpiTileProps) {
  const toneText =
    tone === 'ok'
      ? 'text-ok'
      : tone === 'warn'
        ? 'text-warn'
        : tone === 'danger'
          ? 'text-danger'
          : 'text-amber-300';
  return (
    <div className="panel panel-hover p-3">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-400">
        <Icon className="h-3.5 w-3.5 text-amber-400" />
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5 font-mono">
        <span className={`text-xl ${toneText}`}>{value}</span>
        {unit && <span className="text-[11px] text-slate-400">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-[10px] text-slate-500">{hint}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section 2: Margin histogram
// ---------------------------------------------------------------------------
function MarginHistogram() {
  const W = 1200;
  const H = 360;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xMin = histogram[0].x0;
  const xMax = histogram[histogram.length - 1].x1;
  const px = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * innerW;
  const py = (count: number) => padT + (1 - count / histMaxCount) * innerH;

  const xTicks = (() => {
    const lo = Math.ceil(xMin / 5) * 5;
    const hi = Math.floor(xMax / 5) * 5;
    const ticks: number[] = [];
    for (let v = lo; v <= hi; v += 5) ticks.push(v);
    return ticks;
  })();
  const yTicks = [0, 0.25, 0.5, 0.75, 1.0].map((p) => Math.round(p * histMaxCount));

  const lossWidth = Math.max(0, px(0) - padL);

  return (
    <Panel
      vizId="margin-montecarlo:margin-histogram"
      title={`Margin distribution · ${fmtCount(N_DRAWS)} draws`}
      subtitle="Loss region shaded · mean / median / VaR95 / CVaR95 markers"
      icon={<BarChart3 className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap gap-4 font-mono text-[11px] text-slate-300">
          <span><span className="text-slate-500">μ </span>{fmtBbl(stats.mean)}</span>
          <span><span className="text-slate-500">σ </span>${stats.sd.toFixed(2)}</span>
          <span style={{ color: '#f59e0b' }}><span className="text-slate-500">VaR95 </span>{fmtBbl(stats.var95)}</span>
          <span style={{ color: '#ef4444' }}><span className="text-slate-500">CVaR95 </span>{fmtBbl(stats.cvar95)}</span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Margin histogram">
        <defs>
          <linearGradient id="histBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="histLoss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        {/* plot bg */}
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />
        {/* loss-region shading */}
        {lossWidth > 0 && (
          <rect x={padL} y={padT} width={lossWidth} height={innerH} fill="rgba(239,68,68,0.07)" />
        )}

        {/* y grid */}
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={padL + innerW} y1={py(t)} y2={py(t)} stroke="#1a2542" strokeWidth="1" />
            <text x={padL - 6} y={py(t) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t}
            </text>
          </g>
        ))}

        {/* x grid */}
        {xTicks.map((t) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#101a31" strokeDasharray="2 4" />
            <text x={px(t)} y={H - 18} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t === 0 ? '0' : t > 0 ? `+${t}` : t}
            </text>
          </g>
        ))}

        {/* zero line */}
        <line x1={px(0)} x2={px(0)} y1={padT} y2={padT + innerH} stroke="#ef4444" strokeWidth="1.2" strokeDasharray="6 4" opacity="0.65" />

        {/* bars */}
        {histogram.map((b, i) => {
          const x = px(b.x0);
          const w = Math.max(1, px(b.x1) - px(b.x0) - 0.6);
          const y = py(b.count);
          const h = Math.max(0, padT + innerH - y);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={w}
              height={h}
              fill={b.loss ? 'url(#histLoss)' : 'url(#histBar)'}
            />
          );
        })}

        {/* CVaR shaded area + tick (worst end) */}
        <line x1={px(stats.cvar95)} x2={px(stats.cvar95)} y1={padT} y2={padT + innerH} stroke="#ef4444" strokeWidth="1.6" />
        <line x1={px(stats.var95)} x2={px(stats.var95)} y1={padT} y2={padT + innerH} stroke="#f59e0b" strokeWidth="1.6" />

        {/* mean / median */}
        <line x1={px(stats.mean)} x2={px(stats.mean)} y1={padT} y2={padT + innerH} stroke="#22d3ee" strokeWidth="1.8" />
        <line x1={px(stats.median)} x2={px(stats.median)} y1={padT} y2={padT + innerH} stroke="#a78bfa" strokeWidth="1.4" strokeDasharray="4 3" />

        {/* labels */}
        <MarkerLabel x={px(stats.cvar95)} top={padT + 10} color="#ef4444" text={`CVaR95 ${fmtBbl(stats.cvar95)}`} anchor="start" />
        <MarkerLabel x={px(stats.var95)} top={padT + 28} color="#f59e0b" text={`VaR95 ${fmtBbl(stats.var95)}`} anchor="start" />
        <MarkerLabel x={px(stats.mean)} top={padT + 10} color="#22d3ee" text={`μ ${fmtBbl(stats.mean)}`} anchor="end" />
        <MarkerLabel x={px(stats.median)} top={padT + 28} color="#a78bfa" text={`med ${fmtBbl(stats.median)}`} anchor="end" />

        <text x={padL + innerW / 2} y={H - 4} textAnchor="middle" fontSize="10" fill="#94a3b8">
          Margin ($/bbl)
        </text>
        <text x={14} y={padT + innerH / 2} textAnchor="middle" fontSize="10" fill="#94a3b8" transform={`rotate(-90 14 ${padT + innerH / 2})`}>
          Draw count
        </text>
      </svg>
    </Panel>
  );
}

function MarkerLabel({
  x,
  top,
  color,
  text,
  anchor,
}: {
  x: number;
  top: number;
  color: string;
  text: string;
  anchor: 'start' | 'end' | 'middle';
}) {
  const dx = anchor === 'start' ? 4 : anchor === 'end' ? -4 : 0;
  return (
    <text x={x + dx} y={top} fontSize="10" fontFamily="ui-monospace" fill={color} textAnchor={anchor}>
      {text}
    </text>
  );
}

// ---------------------------------------------------------------------------
// Section 3: Cumulative distribution
// ---------------------------------------------------------------------------
function CdfPanel() {
  const W = 800;
  const H = 320;
  const padL = 50;
  const padR = 14;
  const padT = 18;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xMin = cdf[0].margin;
  const xMax = cdf[cdf.length - 1].margin;
  const px = (v: number) => padL + ((v - xMin) / (xMax - xMin)) * innerW;
  const py = (p: number) => padT + (1 - p) * innerH;

  const path = cdf
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.margin).toFixed(2)} ${py(p.p).toFixed(2)}`)
    .join(' ');

  // Closed area version
  const area =
    `M${px(cdf[0].margin).toFixed(2)} ${py(0).toFixed(2)} ` +
    cdf.map((p) => `L${px(p.margin).toFixed(2)} ${py(p.p).toFixed(2)}`).join(' ') +
    ` L${px(cdf[cdf.length - 1].margin).toFixed(2)} ${py(0).toFixed(2)} Z`;

  const yTicks = [0, 0.05, 0.25, 0.5, 0.75, 0.95, 1];
  const xTicks = (() => {
    const lo = Math.ceil(xMin / 5) * 5;
    const hi = Math.floor(xMax / 5) * 5;
    const ticks: number[] = [];
    for (let v = lo; v <= hi; v += 5) ticks.push(v);
    return ticks;
  })();

  return (
    <Panel
      vizId="margin-montecarlo:cdf"
      title="Empirical CDF"
      subtitle="Probability that realized margin ≤ x — VaR/CVaR percentiles annotated"
      icon={<Activity className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Empirical CDF">
        <defs>
          <linearGradient id="cdfFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />

        {/* y grid */}
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={py(t)}
              y2={py(t)}
              stroke="#1a2542"
              strokeDasharray={t === 0.05 || t === 0.95 ? '5 3' : '0'}
              opacity={t === 0.05 || t === 0.95 ? 0.7 : 0.35}
            />
            <text x={padL - 6} y={py(t) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {(t * 100).toFixed(0)}%
            </text>
          </g>
        ))}

        {/* x grid */}
        {xTicks.map((t) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#101a31" strokeDasharray="2 4" />
            <text x={px(t)} y={H - 12} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t}
            </text>
          </g>
        ))}

        {/* zero line */}
        <line x1={px(0)} x2={px(0)} y1={padT} y2={padT + innerH} stroke="#ef4444" strokeDasharray="6 4" opacity="0.55" />

        {/* curve fill + stroke */}
        <path d={area} fill="url(#cdfFill)" />
        <path d={path} stroke="#22d3ee" strokeWidth="1.8" fill="none" />

        {/* VaR95 marker */}
        <g>
          <line x1={px(stats.var95)} x2={px(stats.var95)} y1={py(0.05)} y2={padT + innerH} stroke="#f59e0b" strokeDasharray="4 3" />
          <line x1={padL} x2={px(stats.var95)} y1={py(0.05)} y2={py(0.05)} stroke="#f59e0b" strokeDasharray="4 3" />
          <circle cx={px(stats.var95)} cy={py(0.05)} r="3.5" fill="#f59e0b" stroke="#0b1220" strokeWidth="1" />
          <text x={px(stats.var95) + 8} y={py(0.05) - 8} fontSize="11" fill="#fbbf24" fontFamily="ui-monospace">
            VaR95 {fmtBbl(stats.var95)}
          </text>
        </g>

        {/* CVaR95 marker (placed slightly left at p≈0.025) */}
        <g>
          <line x1={px(stats.cvar95)} x2={px(stats.cvar95)} y1={py(0.025)} y2={padT + innerH} stroke="#ef4444" strokeDasharray="4 3" />
          <circle cx={px(stats.cvar95)} cy={py(0.025)} r="3.5" fill="#ef4444" stroke="#0b1220" strokeWidth="1" />
          <text x={px(stats.cvar95) - 8} y={py(0.025) - 8} fontSize="11" fill="#fca5a5" fontFamily="ui-monospace" textAnchor="end">
            CVaR95 {fmtBbl(stats.cvar95)}
          </text>
        </g>

        {/* p50 marker */}
        <g>
          <line x1={px(stats.p50)} x2={px(stats.p50)} y1={py(0.5)} y2={padT + innerH} stroke="#a78bfa" strokeDasharray="3 4" opacity="0.65" />
          <line x1={padL} x2={px(stats.p50)} y1={py(0.5)} y2={py(0.5)} stroke="#a78bfa" strokeDasharray="3 4" opacity="0.65" />
          <circle cx={px(stats.p50)} cy={py(0.5)} r="3" fill="#a78bfa" />
          <text x={px(stats.p50) + 8} y={py(0.5) - 6} fontSize="10" fill="#c4b5fd" fontFamily="ui-monospace">
            P50 {fmtBbl(stats.p50)}
          </text>
        </g>

        <text x={padL + innerW / 2} y={H - 2} textAnchor="middle" fontSize="10" fill="#94a3b8">
          Margin ($/bbl)
        </text>
        <text x={14} y={padT + innerH / 2} textAnchor="middle" fontSize="10" fill="#94a3b8" transform={`rotate(-90 14 ${padT + innerH / 2})`}>
          Cumulative probability
        </text>
      </svg>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Section 7: Convergence plot
// ---------------------------------------------------------------------------
function ConvergencePanel() {
  const W = 460;
  const H = 320;
  const padL = 48;
  const padR = 12;
  const padT = 18;
  const padB = 32;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const minN = convergence[0].n;
  const maxN = convergence[convergence.length - 1].n;

  // y range covers VaR/CVaR (negative) up to mean (positive)
  const yMin = Math.floor(Math.min(...convergence.map((c) => c.cvar95)) - 1);
  const yMax = Math.ceil(Math.max(...convergence.map((c) => c.mean)) + 1);

  // log10 scale on x
  const lx = (n: number) => Math.log10(n);
  const px = (n: number) => padL + ((lx(n) - lx(minN)) / (lx(maxN) - lx(minN))) * innerW;
  const py = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;

  const linePath = (key: 'mean' | 'var95' | 'cvar95') =>
    convergence
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${px(c.n).toFixed(2)} ${py(c[key]).toFixed(2)}`)
      .join(' ');

  const xTicks = [100, 300, 1000, 3000, 10000];
  const yTicks = [];
  for (let v = yMin; v <= yMax; v += Math.max(1, Math.round((yMax - yMin) / 5))) yTicks.push(v);

  return (
    <Panel
      vizId="margin-montecarlo:convergence"
      title="MC Convergence"
      subtitle="Running estimate of mean / VaR-95 / CVaR-95 vs draws (log scale)."
      icon={<Sparkles className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" aria-label="Convergence plot">
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.5)" />

        {yTicks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={padL + innerW} y1={py(t)} y2={py(t)} stroke="#1a2542" />
            <text x={padL - 6} y={py(t) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t === 0 ? '0' : t > 0 ? `+${t}` : t}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#101a31" strokeDasharray="2 4" />
            <text x={px(t)} y={H - 12} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="ui-monospace">
              {t >= 1000 ? `${t / 1000}k` : t}
            </text>
          </g>
        ))}

        {/* zero line */}
        <line x1={padL} x2={padL + innerW} y1={py(0)} y2={py(0)} stroke="#ef4444" strokeDasharray="3 4" opacity="0.6" />

        {/* curves */}
        <path d={linePath('mean')} stroke="#22d3ee" strokeWidth="1.8" fill="none" />
        <path d={linePath('var95')} stroke="#f59e0b" strokeWidth="1.6" fill="none" />
        <path d={linePath('cvar95')} stroke="#ef4444" strokeWidth="1.6" fill="none" />

        {/* end labels */}
        <g>
          {(['mean', 'var95', 'cvar95'] as const).map((k) => {
            const last = convergence[convergence.length - 1];
            const color = k === 'mean' ? '#22d3ee' : k === 'var95' ? '#f59e0b' : '#ef4444';
            return (
              <circle key={k} cx={px(last.n)} cy={py(last[k])} r="2.6" fill={color} />
            );
          })}
        </g>

        <text x={padL + innerW / 2} y={H - 2} textAnchor="middle" fontSize="10" fill="#94a3b8">
          # draws (log)
        </text>
      </svg>

      <div className="mt-1 grid grid-cols-3 gap-1 text-[10px]">
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="inline-block h-2 w-3 rounded-sm" style={{ background: '#22d3ee' }} /> mean
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="inline-block h-2 w-3 rounded-sm" style={{ background: '#f59e0b' }} /> VaR95
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="inline-block h-2 w-3 rounded-sm" style={{ background: '#ef4444' }} /> CVaR95
        </span>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Section 4: Correlation heatmap
// ---------------------------------------------------------------------------
function CorrelationHeatmap() {
  const [hover, setHover] = useState<{ i: number; j: number } | null>(null);
  const N = INPUTS.length;
  const cell = 38;
  const padL = 88;
  const padT = 84;
  const padR = 12;
  const padB = 12;
  const W = padL + N * cell + padR;
  const H = padT + N * cell + padB;

  const colorFor = (r: number) => {
    // -1 → red, 0 → ink, +1 → amber
    if (r >= 0) {
      const t = Math.min(1, r);
      // amber blend
      const a = Math.round(20 + t * 235);   // alpha
      return `rgba(245, 158, 11, ${a / 255})`;
    }
    const t = Math.min(1, -r);
    const a = Math.round(20 + t * 235);
    return `rgba(239, 68, 68, ${a / 255})`;
  };

  return (
    <Panel
      vizId="margin-montecarlo:correlation-heatmap"
      title="Input correlation matrix"
      subtitle={`Empirical Pearson correlation across ${fmtCount(N_DRAWS)} draws · amber +, red −.`}
      icon={<BarChart3 className="h-4 w-4" />}
    >
      <div className="relative mt-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Correlation matrix">
          {/* Column labels (rotated) */}
          {INPUTS.map((inp, j) => {
            const x = padL + j * cell + cell / 2;
            return (
              <text
                key={inp.id}
                x={x}
                y={padT - 8}
                fontSize="10"
                fill="#cbd5e1"
                textAnchor="end"
                transform={`rotate(-50 ${x} ${padT - 8})`}
              >
                {inp.label}
              </text>
            );
          })}

          {/* Row labels */}
          {INPUTS.map((inp, i) => (
            <text
              key={inp.id}
              x={padL - 6}
              y={padT + i * cell + cell / 2 + 4}
              fontSize="10"
              fill="#cbd5e1"
              textAnchor="end"
            >
              {inp.label}
            </text>
          ))}

          {/* Cells */}
          {INPUTS.map((_rowInp, i) =>
            INPUTS.map((_colInp, j) => {
              const r = empiricalCorr[i][j];
              const isHover = hover && hover.i === i && hover.j === j;
              return (
                <g
                  key={`${i}-${j}`}
                  onMouseEnter={() => setHover({ i, j })}
                  onMouseLeave={() => setHover(null)}
                >
                  <rect
                    x={padL + j * cell}
                    y={padT + i * cell}
                    width={cell - 1}
                    height={cell - 1}
                    fill={colorFor(r)}
                    stroke={isHover ? '#fff' : 'transparent'}
                    strokeWidth={isHover ? 1.2 : 0}
                  />
                  <text
                    x={padL + j * cell + cell / 2}
                    y={padT + i * cell + cell / 2 + 3}
                    fontSize="9"
                    fill={Math.abs(r) > 0.45 ? '#0b1220' : '#cbd5e1'}
                    textAnchor="middle"
                    fontFamily="ui-monospace"
                    pointerEvents="none"
                  >
                    {r.toFixed(2)}
                  </text>
                </g>
              );
            }),
          )}
        </svg>

        {hover && (
          <div className="pointer-events-none absolute right-2 top-2 w-56 rounded-lg border border-ink-700 bg-ink-950/95 p-3 shadow-glow">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-400">
              Pair
            </div>
            <div className="mt-1 text-sm text-white">
              {INPUTS[hover.i].label} <span className="text-slate-500">×</span>{' '}
              {INPUTS[hover.j].label}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[11px]">
              <span className="text-slate-500">empirical ρ</span>
              <span className="text-right text-amber-300">
                {empiricalCorr[hover.i][hover.j].toFixed(3)}
              </span>
              <span className="text-slate-500">target ρ</span>
              <span className="text-right text-slate-300">
                {CORR[hover.i][hover.j].toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Section 5: Tornado
// ---------------------------------------------------------------------------
function TornadoPanel() {
  const rows = useMemo(() => tornado.slice(0, 10), []);
  const W = 800;
  const rowH = 32;
  const gap = 8;
  const padT = 26;
  const padB = 22;
  const padL = 170;
  const padR = 80;
  const innerW = W - padL - padR;

  const baseMargin = 11.0;
  const allValues = rows.flatMap((r) => [r.low, r.high]);
  const maxAbs = Math.max(...allValues.map((v) => Math.abs(v - baseMargin)));
  const xMid = padL + innerW / 2;
  const xScale = innerW / 2 / maxAbs;
  const H = padT + rows.length * (rowH + gap) + padB;

  return (
    <Panel
      vizId="margin-montecarlo:tornado"
      title={`Sensitivity tornado · top ${rows.length} drivers of margin`}
      subtitle={`±1σ swing in $/bbl margin from base (${fmtBbl(baseMargin)})`}
      icon={<AlertTriangle className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Tornado">
        <rect x={padL} y={padT - 4} width={innerW} height={H - padT - padB + 4} fill="rgba(7,11,20,0.4)" />
        {/* mid axis */}
        <line x1={xMid} x2={xMid} y1={padT - 4} y2={H - padB + 2} stroke="#22d3ee" strokeOpacity="0.5" strokeDasharray="4 3" />

        {/* x grid */}
        {[-6, -4, -2, 0, 2, 4, 6].map((g) => {
          if (Math.abs(g) > maxAbs) return null;
          const x = xMid + g * xScale;
          return (
            <g key={g}>
              <line x1={x} x2={x} y1={padT - 4} y2={H - padB + 2} stroke="#101a31" strokeDasharray="2 4" />
              <text x={x} y={padT - 8} textAnchor="middle" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
                {g === 0 ? '0' : g > 0 ? `+$${g}` : `−$${Math.abs(g)}`}
              </text>
            </g>
          );
        })}

        {/* rows */}
        {rows.map((t, i) => {
          const y = padT + i * (rowH + gap);
          const lowDelta = t.low - baseMargin;
          const highDelta = t.high - baseMargin;
          const xLow = xMid + lowDelta * xScale;
          const xHigh = xMid + highDelta * xScale;
          // separate "negative side" + "positive side" rectangles correctly
          const negX = Math.min(xMid, xLow, xHigh);
          const negW = Math.max(0, xMid - negX);
          const posX = xMid;
          const posW = Math.max(0, Math.max(xLow, xHigh) - xMid);

          return (
            <g key={t.id}>
              {/* label */}
              <text x={padL - 10} y={y + rowH / 2 + 4} textAnchor="end" fontSize="11" fill="#cbd5e1">
                {t.label}
              </text>
              <text x={padL - 10} y={y + rowH / 2 + 16} textAnchor="end" fontSize="9" fill="#64748b" fontFamily="ui-monospace">
                {t.lowVal} → {t.highVal}
              </text>
              {/* negative bar */}
              {negW > 0 && (
                <rect x={negX} y={y} width={negW} height={rowH} fill="#ef4444" fillOpacity="0.65" />
              )}
              {/* positive bar */}
              {posW > 0 && (
                <rect x={posX} y={y} width={posW} height={rowH} fill="#22d3ee" fillOpacity="0.7" />
              )}
              {/* end value labels */}
              <text x={Math.min(xLow, xHigh) - 4} y={y + rowH / 2 + 4} textAnchor="end" fontSize="10" fill="#fecaca" fontFamily="ui-monospace">
                {fmtBbl(Math.min(t.low, t.high))}
              </text>
              <text x={Math.max(xLow, xHigh) + 4} y={y + rowH / 2 + 4} fontSize="10" fill="#a5f3fc" fontFamily="ui-monospace">
                {fmtBbl(Math.max(t.low, t.high))}
              </text>
            </g>
          );
        })}

        <text x={xMid} y={H - 4} textAnchor="middle" fontSize="10" fill="#94a3b8">
          Margin deviation from base ($/bbl)
        </text>
      </svg>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Section 6: Percentile cards
// ---------------------------------------------------------------------------
function PercentileCards() {
  return (
    <Panel
      vizId="margin-montecarlo:percentile-cards"
      title="Scenario percentile cards"
      subtitle="Realized margin and 3 most-extreme input drivers per percentile"
      icon={<Activity className="h-4 w-4" />}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {percentileCards.map((c) => (
          <PercentileCardTile key={c.label} card={c} />
        ))}
      </div>
    </Panel>
  );
}

function PercentileCardTile({ card }: { card: PercentileCard }) {
  const isLossSide = card.margin < 0;
  const tone =
    card.p <= 0.05
      ? 'border-danger/40 bg-danger/5'
      : card.p <= 0.25
        ? 'border-warn/40 bg-warn/5'
        : card.p >= 0.95
          ? 'border-accent-400/40 bg-accent-400/5'
          : 'border-ink-700 bg-ink-900/40';

  const marginColor = isLossSide ? '#ef4444' : card.p >= 0.75 ? '#22d3ee' : '#fbbf24';

  return (
    <div className={`rounded-lg border p-3 ${tone}`}>
      <div className="flex items-baseline justify-between">
        <div className="text-[10px] uppercase tracking-[0.2em] text-slate-400">
          {card.label}
        </div>
        <div className="text-[10px] text-slate-500">p={card.p.toFixed(2)}</div>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5 font-mono">
        <span className="text-2xl" style={{ color: marginColor }}>
          {fmtBbl(card.margin)}
        </span>
        <span className="text-[11px] text-slate-400">/bbl</span>
      </div>
      <div className="mt-2 space-y-1.5 border-t border-ink-700/60 pt-2">
        <div className="text-[9px] uppercase tracking-[0.18em] text-slate-500">drivers</div>
        {card.drivers.map((d) => {
          const sign = d.z >= 0 ? '+' : '−';
          const zColor = Math.abs(d.z) > 1.5 ? '#ef4444' : Math.abs(d.z) > 0.7 ? '#fbbf24' : '#94a3b8';
          const contribColor = d.contribution >= 0 ? '#10b981' : '#ef4444';
          return (
            <div key={d.id} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-300">{d.label}</span>
              <span className="flex items-center gap-2 font-mono">
                <span style={{ color: zColor }}>
                  {sign}
                  {Math.abs(d.z).toFixed(2)}σ
                </span>
                <span className="text-slate-500">{d.value}</span>
                <span style={{ color: contribColor }}>
                  {d.contribution >= 0 ? '+' : '−'}
                  ${Math.abs(d.contribution).toFixed(2)}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
