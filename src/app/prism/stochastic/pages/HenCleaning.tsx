import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Flame,
  Gauge,
  Layers,
  LineChart,
  ListChecks,
  Minus,
  Sparkles,
  Thermometer,
  TrendingDown,
  Wrench,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  HORIZON_WEEKS,
  NOW_WEEK,
  constraints,
  exchangers,
  fmtUsd,
  foulingSeries,
  foulingTint,
  ganttBars,
  kpis,
  priorityColor,
  statusColor,
  waterfall,
  type ConstraintRow,
  type Exchanger,
  type GanttBar,
  type HenKpi,
  type WaterfallStep,
} from './HenCleaning.data';

const HEN_CLEANING_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="hen-cleaning-kpi-strip"]',
    title: 'HEN cleaning KPIs',
    narration:
      "Six headline tiles size the opportunity at a glance: tracked exchangers, the count flagged fouled, annualised recovery if every shell is cleaned on time, the cleaning bill to capture it, and the current versus optimiser mean time between cleans. When the optimiser's MTB is shorter than current, the network is being cleaned too rarely.",
  },
  {
    selector: '[data-voice-tour="hen-cleaning-preheat-train"]',
    title: 'Crude pre-heat train schematic',
    narration:
      'The pre-heat train laid out as it plumbs, from cold crude on the left to the CDU furnace on the right. Each shell is tinted by fouling severity — cyan when clean, amber as it dirties, rose when it is starving the train of duty. Hover any shell for live duty, terminal ΔT, fouling resistance, and days since the last clean.',
  },
  {
    selector: '[data-voice-tour="hen-cleaning-fouling-growth"]',
    title: 'Fouling growth model',
    narration:
      "Each line is one exchanger's fouling resistance creeping upward over time. The vertical drops are cleaning events that reset the shell to a near-clean baseline. The dashed red line at the top is the cap above which duty loss becomes intolerable, and the slope of each curve tells you how aggressively that shell fouls.",
  },
  {
    selector: '[data-voice-tour="hen-cleaning-q-vs-dt"]',
    title: 'Q vs ΔT lost-duty gap',
    narration:
      "Each tile is one exchanger plotted on the same axes — heat duty horizontal, terminal ΔT vertical. The cyan dot is the clean operating point; the amber dot is where the shell sits today. The shaded rose rectangle between them is the lost-duty gap — the heat we should be capturing but aren't.",
  },
  {
    selector: '[data-voice-tour="hen-cleaning-cleaning-gantt"]',
    title: 'Cleaning schedule — 26-week horizon',
    narration:
      "The optimiser's recommended cleaning calendar across twenty-six weeks. Solid bars are the scheduled cleans coloured by priority — red high, amber medium, cyan low. The dashed amber rectangles are slack windows in which a clean can slip without material value loss. The cyan NOW line marks today, and the dollar value on the right is the recovered margin per clean.",
  },
  {
    selector: '[data-voice-tour="hen-cleaning-revenue-waterfall"]',
    title: 'Revenue waterfall',
    narration:
      'The dollar story of executing the schedule. The red bar on the left is the current annualised duty loss we are eating with no action. Cyan bars are the recovery from each clean, with the top six broken out individually. The amber bar is the cleaning cost. The final green bar is the net horizon benefit — what the plan is worth.',
  },
  {
    selector: '[data-voice-tour="hen-cleaning-binding-constraints"]',
    title: 'Binding constraints',
    narration:
      'These are the limits the optimiser is pressing against — crew availability, downtime budget, allowable pressure drop, and so on. The binding percentage and shadow value tell you which constraint is most valuable to relax. A row at one hundred percent binding with a high shadow value is the single most valuable thing to negotiate with planning.',
  },
];

export function HenCleaning() {
  return (
    <PageScaffold
      title="HEN Cleaning Scheduler — MINLP"
      subtitle="When to clean which exchanger: fouling-driven duty loss vs. cleaning cost and downstream impact."
      headerActions={<VoiceTourButton steps={HEN_CLEANING_TOUR_STEPS} />}
    >
      <div className="space-y-5">
        <StochasticRoiBanner />
        <div data-voice-tour="hen-cleaning-kpi-strip">
          <KpiStrip />
        </div>
        <div data-voice-tour="hen-cleaning-preheat-train">
          <PreheatTrain />
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div data-voice-tour="hen-cleaning-fouling-growth" className="xl:col-span-2">
            <FoulingGrowthChart />
          </div>
          <div data-voice-tour="hen-cleaning-q-vs-dt">
            <QvsDtPanel />
          </div>
        </div>
        <div data-voice-tour="hen-cleaning-cleaning-gantt">
          <CleaningGantt />
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div data-voice-tour="hen-cleaning-revenue-waterfall" className="xl:col-span-2">
            <RevenueWaterfall />
          </div>
          <div data-voice-tour="hen-cleaning-binding-constraints">
            <ConstraintsPanel />
          </div>
        </div>
      </div>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
function KpiStrip() {
  return (
    <Panel
      vizId="hen-cleaning:kpi-strip"
      title="HEN Cleaning KPIs"
      subtitle="Tracked exchangers · fouled count · annual recovery · cleaning cost · MTB"
      icon={<Gauge className="h-4 w-4" />}
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <KpiTile key={k.id} k={k} />
        ))}
      </div>
    </Panel>
  );
}

function KpiTile({ k }: { k: HenKpi }) {
  const tone =
    k.tone === 'ok'
      ? 'text-ok'
      : k.tone === 'warn'
        ? 'text-warn'
        : k.tone === 'danger'
          ? 'text-danger'
          : 'text-slate-300';
  const Trend = k.delta > 0.5 ? ArrowUpRight : k.delta < -0.5 ? ArrowDownRight : Minus;
  const goodUp = k.id !== 'fouled' && k.id !== 'cost' && k.id !== 'curMtb';
  const deltaUp = k.delta >= 0;
  const trendTone =
    deltaUp === goodUp ? 'text-ok' : k.tone === 'danger' ? 'text-danger' : 'text-warn';
  const Icon =
    k.id === 'tracked'
      ? Layers
      : k.id === 'fouled'
        ? Flame
        : k.id === 'recovery'
          ? Sparkles
          : k.id === 'cost'
            ? Wrench
            : k.id === 'optMtb'
              ? CalendarClock
              : Gauge;

  // Sparkline
  const W = 200;
  const H = 36;
  const min = Math.min(...k.spark);
  const max = Math.max(...k.spark);
  const span = max - min || 1;
  const stroke =
    k.tone === 'ok'
      ? '#10b981'
      : k.tone === 'warn'
        ? '#f59e0b'
        : k.tone === 'danger'
          ? '#ef4444'
          : '#22d3ee';
  const path = k.spark
    .map((v, i) => {
      const x = (i / (k.spark.length - 1)) * W;
      const y = H - ((v - min) / span) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const area = `${path} L${W} ${H} L0 ${H} Z`;

  return (
    <div className="panel panel-hover relative overflow-hidden p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <Icon className="h-3.5 w-3.5 text-slate-500" />
          {k.label}
        </div>
        <span className={`flex items-center gap-0.5 text-[11px] font-medium ${trendTone}`}>
          <Trend className="h-3 w-3" />
          {Math.abs(k.delta).toFixed(1)}%
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className={`font-mono text-2xl font-semibold ${tone}`}>{k.value}</span>
        {k.unit && <span className="text-xs text-slate-400">{k.unit}</span>}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        width="100%"
        height={36}
        className="mt-2"
      >
        <path d={area} fill={stroke} fillOpacity="0.08" />
        <path d={path} fill="none" stroke={stroke} strokeWidth="1.5" />
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Pre-heat train schematic
// ---------------------------------------------------------------------------
function PreheatTrain() {
  const [hover, setHover] = useState<string | null>(null);
  const W = 1200;
  const H = 240;
  const padL = 24;
  const padR = 24;
  const padT = 80;
  const N = exchangers.length;
  const slot = (W - padL - padR) / N;
  const exW = slot * 0.72;
  const exH = 64;
  const yMid = padT + exH / 2;

  const hoveredEx = hover ? exchangers.find((e) => e.id === hover) : null;

  return (
    <Panel
      vizId="hen-cleaning:preheat-train"
      title="Crude Pre-heat Train"
      subtitle={`Cold crude → desalter → CDU furnace · ${N} shells, color = fouling severity`}
      icon={<Thermometer className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <span>clean</span>
          <span
            className="block h-1.5 w-32 rounded"
            style={{
              background:
                'linear-gradient(90deg, #22d3ee 0%, #fbbf24 55%, #ef4444 100%)',
            }}
          />
          <span>fouled</span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={240}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Crude line (top) */}
        <line
          x1={padL}
          x2={W - padR}
          y1={yMid}
          y2={yMid}
          stroke="#243155"
          strokeWidth="3"
        />
        {/* Endpoints */}
        <g transform={`translate(${padL - 10}, ${yMid})`}>
          <circle r="8" fill="#0e1626" stroke="#22d3ee" strokeWidth="1.5" />
          <text y="22" fontSize="9" fill="#22d3ee" textAnchor="middle">
            crude
          </text>
        </g>
        <g transform={`translate(${W - padR + 10}, ${yMid})`}>
          <circle r="8" fill="#0e1626" stroke="#fbbf24" strokeWidth="1.5" />
          <text y="22" fontSize="9" fill="#fbbf24" textAnchor="middle">
            CDU
          </text>
        </g>

        {exchangers.map((ex, i) => {
          const cx = padL + slot * (i + 0.5);
          const x = cx - exW / 2;
          const tint = foulingTint(ex.Rf, ex.RfMax);
          const isHover = hover === ex.id;
          const fr = (ex.Rf / ex.RfMax) * 100;
          return (
            <g
              key={ex.id}
              onMouseEnter={() => setHover(ex.id)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Hot side label above */}
              <text
                x={cx}
                y={padT - 56}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
              >
                {ex.service}
              </text>
              {/* Hot side stub (down from top) */}
              <line
                x1={cx}
                x2={cx}
                y1={padT - 44}
                y2={padT}
                stroke={tint}
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
              {/* Shell body */}
              <rect
                x={x}
                y={padT}
                width={exW}
                height={exH}
                rx={10}
                fill={tint}
                fillOpacity={isHover ? 0.32 : 0.18}
                stroke={tint}
                strokeOpacity={isHover ? 1 : 0.7}
                strokeWidth={isHover ? 2 : 1.4}
              />
              {/* Tube bundle hatch */}
              {[0.3, 0.5, 0.7].map((p) => (
                <line
                  key={p}
                  x1={x + 6}
                  x2={x + exW - 6}
                  y1={padT + exH * p}
                  y2={padT + exH * p}
                  stroke={tint}
                  strokeOpacity="0.4"
                  strokeWidth="0.8"
                />
              ))}
              <text
                x={cx}
                y={padT + 18}
                textAnchor="middle"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                fill="#f8fafc"
              >
                {ex.id}
              </text>
              <text
                x={cx}
                y={padT + 34}
                textAnchor="middle"
                fontSize="9"
                fill="#cbd5e1"
              >
                Q {ex.currentQ.toFixed(1)} MW
              </text>
              <text
                x={cx}
                y={padT + 48}
                textAnchor="middle"
                fontSize="9"
                fill="#cbd5e1"
              >
                ΔT {ex.currentDT.toFixed(0)}°C
              </text>
              {/* Foul flag pip */}
              {ex.fouledFlag && (
                <circle
                  cx={x + exW - 8}
                  cy={padT + 8}
                  r="4"
                  fill="#ef4444"
                  stroke="#0b1220"
                  strokeWidth="1.2"
                />
              )}
              {/* Rf bar below */}
              <rect
                x={x}
                y={padT + exH + 8}
                width={exW}
                height="4"
                rx="1.5"
                fill="#1a2542"
              />
              <rect
                x={x}
                y={padT + exH + 8}
                width={(exW * fr) / 100}
                height="4"
                rx="1.5"
                fill={tint}
              />
              <text
                x={cx}
                y={padT + exH + 24}
                textAnchor="middle"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
                fill="#64748b"
              >
                Rf {(ex.Rf * 1000).toFixed(2)}m
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center justify-between rounded border border-ink-700 bg-ink-850/60 px-3 py-2 text-xs">
        {hoveredEx ? (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: foulingTint(hoveredEx.Rf, hoveredEx.RfMax) }}
              />
              <span className="font-mono font-semibold text-slate-100">
                {hoveredEx.id}
              </span>
              <span className="text-slate-400">{hoveredEx.service}</span>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400">
              <span>
                Q <span className="text-slate-200">{hoveredEx.currentQ.toFixed(2)} MW</span>{' '}
                <span className="text-slate-600">
                  / clean {hoveredEx.cleanQ.toFixed(2)}
                </span>
              </span>
              <span>
                ΔT{' '}
                <span className="text-slate-200">{hoveredEx.currentDT.toFixed(1)}°C</span>{' '}
                <span className="text-slate-600">
                  / target {hoveredEx.targetDT.toFixed(1)}°C
                </span>
              </span>
              <span>
                Rf{' '}
                <span className="text-slate-200">
                  {(hoveredEx.Rf * 1000).toFixed(3)}
                </span>{' '}
                m²K/W
              </span>
              <span>
                Days since clean{' '}
                <span className="text-slate-200">{hoveredEx.daysSinceClean}</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="text-slate-500">Hover any exchanger for live duty / ΔT / Rf detail.</div>
        )}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 3. Q vs ΔT operating-point panel (one mini-chart per exchanger, grid)
// ---------------------------------------------------------------------------
function QvsDtPanel() {
  return (
    <Panel
      vizId="hen-cleaning:q-vs-dt"
      className="h-full"
      title="Q vs ΔT · Lost-duty Gap"
      subtitle="Clean (cyan) vs current (amber) operating point per exchanger"
      icon={<TrendingDown className="h-4 w-4" />}
    >
      <div className="grid grid-cols-3 gap-2">
        {exchangers.map((ex) => (
          <QdtMini key={ex.id} ex={ex} />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-full bg-[#22d3ee]" /> clean baseline
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-2 rounded-full bg-[#fbbf24]" /> current (fouled)
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="block h-2 w-3 rounded-sm bg-[#ef4444]/30" /> lost-duty gap
        </span>
      </div>
    </Panel>
  );
}

function QdtMini({ ex }: { ex: Exchanger }) {
  const W = 140;
  const H = 86;
  const padL = 22;
  const padR = 6;
  const padT = 6;
  const padB = 16;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const qMax = ex.cleanQ * 1.1;
  const dtMax = ex.cleanDT * 1.1;

  const x = (q: number) => padL + (q / qMax) * innerW;
  const y = (dt: number) => padT + (1 - dt / dtMax) * innerH;

  // Operating "curve": Q ~= UA * dT, so on Q/dT plane both clean & current
  // sit on rays through origin. Plot lines from origin through each point.
  const cleanX = x(ex.cleanQ);
  const cleanY = y(ex.cleanDT);
  const curX = x(ex.currentQ);
  const curY = y(ex.currentDT);
  const ox = padL;
  const oy = padT + innerH;

  const gapPath = `M${curX} ${curY} L${cleanX} ${cleanY} L${cleanX} ${oy} L${curX} ${oy} Z`;

  return (
    <div className="rounded border border-ink-700 bg-ink-950/40 p-1.5">
      <div className="flex items-center justify-between text-[9px] text-slate-500">
        <span className="font-mono text-slate-300">{ex.id}</span>
        <span>{ex.fouledFlag && <span className="text-danger">fouled</span>}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {/* Axes */}
        <line x1={padL} x2={padL} y1={padT} y2={padT + innerH} stroke="#243155" />
        <line
          x1={padL}
          x2={padL + innerW}
          y1={padT + innerH}
          y2={padT + innerH}
          stroke="#243155"
        />
        {/* Gap area */}
        <path d={gapPath} fill="#ef4444" fillOpacity="0.2" />
        {/* Clean operating ray */}
        <line x1={ox} y1={oy} x2={cleanX} y2={cleanY} stroke="#22d3ee" strokeOpacity="0.6" />
        {/* Current operating ray */}
        <line x1={ox} y1={oy} x2={curX} y2={curY} stroke="#fbbf24" strokeOpacity="0.7" />
        {/* Points */}
        <circle cx={cleanX} cy={cleanY} r="3" fill="#22d3ee" />
        <circle cx={curX} cy={curY} r="3" fill="#fbbf24" />
        {/* Labels */}
        <text x={padL - 3} y={padT + 8} fontSize="7" fill="#64748b" textAnchor="end">
          ΔT
        </text>
        <text
          x={padL + innerW}
          y={padT + innerH + 11}
          fontSize="7"
          fill="#64748b"
          textAnchor="end"
        >
          Q
        </text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. Fouling growth model · multi-line, with cleaning resets
// ---------------------------------------------------------------------------
function FoulingGrowthChart() {
  const [hover, setHover] = useState<string | null>(null);
  const W = 880;
  const H = 320;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const N = foulingSeries[0]?.points.length ?? 0;
  const rfMax = 0.0022;
  const xT = (t: number) => padL + (t / Math.max(1, N - 1)) * innerW;
  const yRf = (rf: number) => padT + (1 - rf / rfMax) * innerH;

  return (
    <Panel
      vizId="hen-cleaning:fouling-growth"
      className="h-full"
      title="Fouling Growth Model"
      subtitle="Rf(t) m²K/W · 240 days · cleaning events shown as drop-resets"
      icon={<LineChart className="h-4 w-4" />}
      right={
        <div className="font-mono text-[10px] text-slate-500">
          {hover ?? 'hover legend or line'}
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Y gridlines (Rf) */}
        {[0, 0.0005, 0.001, 0.0015, 0.002].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={yRf(g)} y2={yRf(g)} stroke="#1a2542" />
            <text
              x={padL - 6}
              y={yRf(g) + 3}
              textAnchor="end"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fill="#475569"
            >
              {g.toFixed(4)}
            </text>
          </g>
        ))}
        {/* X gridlines (days) */}
        {[0, 60, 120, 180, 240].map((d) => (
          <g key={d}>
            <line
              x1={xT(d)}
              x2={xT(d)}
              y1={padT}
              y2={padT + innerH}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <text
              x={xT(d)}
              y={H - 18}
              textAnchor="middle"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fill="#475569"
            >
              d-{240 - d}
            </text>
          </g>
        ))}
        <text x={12} y={padT + innerH / 2} textAnchor="middle" fontSize="10" fill="#64748b"
          transform={`rotate(-90, 12, ${padT + innerH / 2})`}
        >
          Rf · m²K/W
        </text>
        {/* Rf cap */}
        <line
          x1={padL}
          x2={W - padR}
          y1={yRf(rfMax)}
          y2={yRf(rfMax)}
          stroke="#ef4444"
          strokeOpacity="0.6"
          strokeDasharray="4 3"
        />
        <text x={W - padR - 4} y={yRf(rfMax) - 4} fontSize="9" fill="#ef4444" textAnchor="end">
          Rf cap
        </text>

        {/* Lines (split into segments at cleaning resets) */}
        {foulingSeries.map((s) => {
          const dim = hover && hover !== s.id ? 0.18 : 1.0;
          const stroke = s.color;
          // Build path with M at each cleaning reset
          let d = '';
          s.points.forEach((p, i) => {
            const cmd = i === 0 || s.cleanings.includes(i) ? 'M' : 'L';
            d += `${cmd}${xT(p.t).toFixed(1)} ${yRf(p.rf).toFixed(1)} `;
          });
          return (
            <g key={s.id} opacity={dim}>
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth={hover === s.id ? 2 : 1.1}
                strokeOpacity={hover === s.id ? 1 : 0.85}
              />
              {s.cleanings.map((t) => (
                <circle
                  key={`${s.id}-${t}`}
                  cx={xT(t)}
                  cy={yRf(0.00012)}
                  r={hover === s.id ? 3 : 2}
                  fill={stroke}
                  stroke="#0b1220"
                  strokeWidth="1"
                />
              ))}
              {/* end marker */}
              <circle
                cx={xT(N - 1)}
                cy={yRf(s.points[N - 1].rf)}
                r={hover === s.id ? 4 : 2.5}
                fill={stroke}
                stroke="#0b1220"
                strokeWidth="1.2"
              />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
        {foulingSeries.map((s) => (
          <button
            key={s.id}
            type="button"
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(null)}
            className="inline-flex items-center gap-1 rounded border border-ink-700 bg-ink-850/60 px-1.5 py-0.5 text-slate-300 transition hover:border-amber-400/40"
          >
            <span
              className="inline-block h-2 w-2 rounded-sm"
              style={{ background: s.color }}
            />
            <span className="font-mono">{s.id}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 5. Cleaning schedule Gantt (rows = exchangers, cols = next 26 weeks)
// ---------------------------------------------------------------------------
function CleaningGantt() {
  const [hover, setHover] = useState<string | null>(null);
  const W = 1200;
  const rowH = 22;
  const padL = 90;
  const padR = 12;
  const padT = 28;
  const padB = 18;
  const H = padT + rowH * exchangers.length + padB;
  const innerW = W - padL - padR;
  const colW = innerW / HORIZON_WEEKS;

  const stats = useMemo(() => {
    const high = ganttBars.filter((b) => b.priority === 'high').length;
    const within4 = ganttBars.filter((b) => b.startWeek <= 4).length;
    return { high, within4 };
  }, []);

  return (
    <Panel
      vizId="hen-cleaning:cleaning-gantt"
      title="Cleaning Schedule · 26-week Horizon"
      subtitle={`${stats.within4} cleans in next 4 weeks · ${stats.high} high-priority`}
      icon={<CalendarClock className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-500">
          <LegendDot color="#ef4444" label="high" />
          <LegendDot color="#fbbf24" label="med" />
          <LegendDot color="#22d3ee" label="low" />
          <span className="ml-2 inline-flex items-center gap-1">
            <span className="block h-2 w-3 rounded-sm border border-amber-400/40 bg-amber-400/10" />{' '}
            slack window
          </span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Week ticks */}
        {Array.from({ length: HORIZON_WEEKS + 1 }, (_, i) => i).map((w) => {
          const xx = padL + colW * w;
          const major = w % 4 === 0;
          return (
            <g key={w}>
              <line
                x1={xx}
                x2={xx}
                y1={padT - 6}
                y2={padT + rowH * exchangers.length}
                stroke={major ? '#243155' : '#1a2542'}
                strokeOpacity={major ? 0.85 : 0.6}
              />
              {major && (
                <text
                  x={xx}
                  y={padT - 10}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#64748b"
                >
                  W+{w}
                </text>
              )}
            </g>
          );
        })}
        {/* "Now" line */}
        <line
          x1={padL + colW * NOW_WEEK}
          x2={padL + colW * NOW_WEEK}
          y1={padT - 12}
          y2={padT + rowH * exchangers.length}
          stroke="#22d3ee"
          strokeWidth="1.5"
        />
        <text
          x={padL + colW * NOW_WEEK + 4}
          y={padT - 14}
          fontSize="9"
          fill="#22d3ee"
          fontWeight="600"
        >
          NOW
        </text>

        {ganttBars.map((bar, i) => {
          const ex = exchangers[i];
          const y = padT + rowH * i;
          const slackX = padL + colW * bar.slackStart;
          const slackW = colW * (bar.slackEnd - bar.slackStart);
          const barX = padL + colW * bar.startWeek;
          const barW = colW * bar.durationWeeks;
          const color = priorityColor(bar.priority);
          const isHover = hover === bar.exchangerId;
          return (
            <g
              key={bar.exchangerId}
              onMouseEnter={() => setHover(bar.exchangerId)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              {i % 2 === 1 && (
                <rect
                  x={padL}
                  y={y}
                  width={innerW}
                  height={rowH}
                  fill="#0e1626"
                  fillOpacity="0.4"
                />
              )}
              <text
                x={padL - 8}
                y={y + rowH / 2 + 3}
                textAnchor="end"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={isHover ? '#fbbf24' : '#cbd5e1'}
              >
                {bar.exchangerId}
              </text>
              {/* Slack window */}
              <rect
                x={slackX}
                y={y + 4}
                width={slackW}
                height={rowH - 8}
                rx={3}
                fill="#fbbf24"
                fillOpacity="0.08"
                stroke="#fbbf24"
                strokeOpacity="0.35"
                strokeDasharray="3 3"
              />
              {/* Scheduled bar */}
              <rect
                x={barX}
                y={y + 4}
                width={Math.max(2, barW)}
                height={rowH - 8}
                rx={3}
                fill={color}
                fillOpacity={isHover ? 1 : 0.85}
                stroke={color}
                strokeOpacity="1"
              />
              <text
                x={barX + barW / 2}
                y={y + rowH / 2 + 3}
                textAnchor="middle"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
                fill="#0b1220"
                fontWeight="700"
              >
                {bar.durationWeeks}w
              </text>
              {/* recovery $ at right */}
              <text
                x={W - padR}
                y={y + rowH / 2 + 3}
                textAnchor="end"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fill={isHover ? color : '#64748b'}
              >
                {fmtUsd(ex.recoveryUsd)}
              </text>
            </g>
          );
        })}
      </svg>
      <HoverGanttPanel
        bar={hover ? ganttBars.find((b) => b.exchangerId === hover) : undefined}
      />
    </Panel>
  );
}

function HoverGanttPanel({ bar }: { bar?: GanttBar }) {
  if (!bar) {
    return (
      <div className="mt-2 rounded border border-ink-700 bg-ink-850/40 px-3 py-2 text-xs text-slate-500">
        Hover any row for slack window and shadow value detail.
      </div>
    );
  }
  const ex = exchangers.find((e) => e.id === bar.exchangerId);
  if (!ex) return null;
  const color = priorityColor(bar.priority);
  return (
    <div className="mt-2 flex items-center justify-between rounded border border-ink-700 bg-ink-850/60 px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        <span className="font-mono font-semibold text-slate-100">{bar.exchangerId}</span>
        <span className="text-slate-400">{ex.service}</span>
      </div>
      <div className="flex items-center gap-4 font-mono text-[11px] text-slate-400">
        <span>
          start <span className="text-slate-200">W+{bar.startWeek}</span>
        </span>
        <span>
          duration <span className="text-slate-200">{bar.durationWeeks}w</span>
        </span>
        <span>
          slack{' '}
          <span className="text-slate-200">
            W+{bar.slackStart}-W+{bar.slackEnd}
          </span>
        </span>
        <span>
          recovery <span className="text-amber-300">{fmtUsd(ex.recoveryUsd)}</span>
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
// 6. Revenue waterfall
// ---------------------------------------------------------------------------
function RevenueWaterfall() {
  const W = 880;
  const H = 320;
  const padL = 56;
  const padR = 16;
  const padT = 26;
  const padB = 88;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const n = waterfall.length;
  const colW = innerW / n;
  const barW = colW * 0.62;

  // Compute running sums (treat 'net' as final absolute bar from 0).
  let running = 0;
  const placed: {
    step: WaterfallStep;
    base: number;
    top: number;
    color: string;
    label: string;
    value: number;
  }[] = [];
  waterfall.forEach((s) => {
    if (s.kind === 'net') {
      placed.push({
        step: s,
        base: 0,
        top: s.value,
        color: s.value >= 0 ? '#10b981' : '#ef4444',
        label: s.label,
        value: s.value,
      });
    } else {
      const base = running;
      const top = running + s.value;
      const color =
        s.kind === 'loss'
          ? '#ef4444'
          : s.kind === 'cost'
            ? '#f59e0b'
            : '#22d3ee';
      placed.push({ step: s, base, top, color, label: s.label, value: s.value });
      running = top;
    }
  });

  const allVals = placed.flatMap((p) => [p.base, p.top, 0]);
  const yMin = Math.min(...allVals) * 1.05;
  const yMax = Math.max(...allVals) * 1.05;
  const yScale = (v: number) =>
    padT + (1 - (v - yMin) / Math.max(1, yMax - yMin)) * innerH;

  const gridSteps = 5;
  const ticks = Array.from({ length: gridSteps + 1 }, (_, i) =>
    yMin + ((yMax - yMin) * i) / gridSteps,
  );

  return (
    <Panel
      vizId="hen-cleaning:revenue-waterfall"
      className="h-full"
      title="Revenue Waterfall"
      subtitle="Current loss → top-6 individual cleans → rest → cleaning cost → net"
      icon={<Sparkles className="h-4 w-4" />}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Y grid */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={yScale(t)} y2={yScale(t)} stroke="#1a2542" />
            <text
              x={padL - 6}
              y={yScale(t) + 3}
              textAnchor="end"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
              fill="#475569"
            >
              {fmtUsd(t)}
            </text>
          </g>
        ))}
        {/* Zero baseline */}
        <line
          x1={padL}
          x2={W - padR}
          y1={yScale(0)}
          y2={yScale(0)}
          stroke="#475569"
          strokeOpacity="0.7"
          strokeDasharray="3 3"
        />
        {/* Bars + connectors */}
        {placed.map((p, i) => {
          const cx = padL + colW * (i + 0.5);
          const x0 = cx - barW / 2;
          const yTop = yScale(Math.max(p.base, p.top));
          const yBot = yScale(Math.min(p.base, p.top));
          const h = Math.max(2, yBot - yTop);
          const isNet = p.step.kind === 'net';
          const next = placed[i + 1];
          return (
            <g key={p.label}>
              {next && !isNet && next.step.kind !== 'net' && (
                <line
                  x1={cx + barW / 2}
                  x2={cx + colW - barW / 2}
                  y1={yScale(p.top)}
                  y2={yScale(p.top)}
                  stroke="#475569"
                  strokeDasharray="2 3"
                  strokeOpacity="0.6"
                />
              )}
              <rect
                x={x0}
                y={yTop}
                width={barW}
                height={h}
                rx={3}
                fill={p.color}
                fillOpacity={isNet ? 0.9 : 0.65}
                stroke={p.color}
                strokeOpacity="1"
              />
              <text
                x={cx}
                y={yTop - 4}
                textAnchor="middle"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
                fill={p.color}
              >
                {fmtUsd(p.value)}
              </text>
              <text
                x={cx}
                y={padT + innerH + 14}
                textAnchor="middle"
                fontSize="9"
                fill="#94a3b8"
              >
                <tspan x={cx} dy="0">
                  {p.label.split(' · ')[0]}
                </tspan>
                {p.label.includes(' · ') && (
                  <tspan x={cx} dy="11" fill="#64748b" fontFamily="JetBrains Mono, monospace">
                    {p.label.split(' · ')[1]}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-[10px] text-slate-500">
        <LegendDot color="#ef4444" label="loss" />
        <LegendDot color="#22d3ee" label="recovered" />
        <LegendDot color="#f59e0b" label="cost" />
        <LegendDot color="#10b981" label="net saved" />
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 7. Constraint binding panel
// ---------------------------------------------------------------------------
function ConstraintsPanel() {
  return (
    <Panel
      vizId="hen-cleaning:binding-constraints"
      className="h-full"
      title="Binding Constraints"
      subtitle="Dual / shadow value indicates $ unlocked per unit relaxed"
      icon={<ListChecks className="h-4 w-4" />}
    >
      <div className="space-y-2">
        {constraints.map((c) => (
          <ConstraintRowItem key={c.id} c={c} />
        ))}
      </div>
      <div className="mt-3 rounded border border-ink-700 bg-ink-850/60 p-3 text-[11px] text-slate-400">
        <span className="text-slate-300">Solver note:</span> 4 of 5 listed constraints are active
        in the incumbent. Crew availability dominates — shadow cost{' '}
        <span className="font-mono text-amber-300">$41.5k</span> per additional crew-week unlocked.
      </div>
    </Panel>
  );
}

function ConstraintRowItem({ c }: { c: ConstraintRow }) {
  const color = statusColor(c.status);
  const pct = Math.round(c.bindingPct * 100);
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850/40 p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[12px] font-medium text-slate-100">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: color, boxShadow: `0 0 0 3px ${color}22` }}
            />
            {c.label}
            <span
              className="rounded-full border px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider"
              style={{
                color,
                borderColor: `${color}55`,
                background: `${color}11`,
              }}
            >
              {c.status}
            </span>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-500">{c.detail}</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-sm" style={{ color }}>
            {pct}%
          </div>
          <div className="text-[10px] text-slate-500">binding</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
          <div
            className="h-full rounded-full"
            style={{ width: `${pct}%`, background: color }}
          />
        </div>
        <div className="w-20 text-right font-mono text-[11px] text-slate-300">
          {fmtUsd(c.shadowUsd)}/wk
        </div>
      </div>
    </div>
  );
}
