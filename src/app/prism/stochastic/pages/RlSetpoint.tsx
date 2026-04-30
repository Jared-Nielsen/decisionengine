import { useMemo } from 'react';
import { Activity, ArrowDown, ArrowUp, Cpu, ShieldCheck, Sparkles } from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  ACTION_BINS,
  ACTION_MAX,
  ACTION_MIN,
  BUCKETS,
  COLORS,
  HEAT_NX,
  HEAT_NY,
  HEAT_X_LABEL,
  HEAT_X_RANGE,
  HEAT_Y_LABEL,
  HEAT_Y_RANGE,
  ROLLOUT_STEPS,
  TOTAL_STEPS_K,
  type ActionBin,
  type BackcastPoint,
  type ControllerHist,
  type PolicyHeatCell,
  type RewardBucket,
  type RlKpi,
  type RolloutStep,
  type SafetyConstraint,
  backcastStats,
  buildActionHistogram,
  buildBackcastScatter,
  buildPolicyHeatmap,
  buildRewardCurve,
  buildRollout,
  fmtUsd,
  rlKpis,
  safetyConstraints,
  toneColor,
} from './RlSetpoint.data';

// ---------------------------------------------------------------------------
// Voice tour steps
// ---------------------------------------------------------------------------
const RL_SETPOINT_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="rl-setpoint-kpi-strip"]',
    title: 'RL KPI strip',
    narration:
      "Six headline tiles summarise the closed-loop policy: episodic return in the twin, inference latency, constraint violation rate, shield-clamp share, and the lift over the operator baseline. Sparklines show the recent training trend and tones map to the standard ok and warn bands.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-reward-curve"]',
    title: 'Episode reward learning curve',
    narration:
      "The mean episodic return across training, with a shaded plus-or-minus one-sigma band. A healthy run climbs early, narrows the band, and plateaus well above the operator baseline. The dashed cyan marker shows where epsilon decay flips the agent from exploration into exploitation.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-policy-heatmap"]',
    title: 'Policy heatmap',
    narration:
      "A two-dimensional state slice — typically severity by cat-to-oil — coloured by the recommended action. Amber means open the slide valve, cyan means close it, and the ringed dot marks the sweet spot the policy associates with the highest expected reward.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-rollout-trace"]',
    title: 'Rollout trace',
    narration:
      "A play-by-play of one deterministic rollout in the twin: state, action, and per-step reward overlaid across two hundred steps. Smooth state, modest action moves, and reward holding near its ceiling are all signs of a well-behaved policy.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-action-histogram"]',
    title: 'Action histogram',
    narration:
      "For each controller, the violet bars are the action distribution during exploration and the amber bars are the deployed distribution. Deployed bars typically narrow and centre near the optimum, evidencing convergence; bars stuck at the rails would indicate a saturating control.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-safety-dashboard"]',
    title: 'Safety dashboard',
    narration:
      "Every hard Process Safety constraint listed as one row: amber for training violations, red for deployed, green pill for zero in the window. The check icon confirms the shielding service is active and projecting unsafe proposals onto the nearest feasible action.",
  },
  {
    selector: '[data-voice-tour="rl-setpoint-backcast-overlay"]',
    title: 'Backcast vs operator overlay',
    narration:
      "Every dot is a historical move replayed two ways: operator-baseline value on the x-axis, RL-policy value on the y-axis. The dashed cyan parity line is the threshold — mass above it is the headline credibility evidence that the policy beats the operator.",
  },
];

// ---------------------------------------------------------------------------
// Top-level page
// ---------------------------------------------------------------------------
export function RlSetpoint() {
  return (
    <PageScaffold
      title="RL Setpoint Policy (Closed-Loop)"
      subtitle="Twin-trained policy that converts optimizer targets into APC-safe setpoint moves."
      highlight
      headerActions={<VoiceTourButton steps={RL_SETPOINT_TOUR_STEPS} />}
    >
      <div className="flex flex-col gap-4">
        <StochasticRoiBanner />
        <div data-voice-tour="rl-setpoint-kpi-strip">
          <KpiStrip />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr]">
          <div data-voice-tour="rl-setpoint-reward-curve">
            <RewardCurve />
          </div>
          <div data-voice-tour="rl-setpoint-policy-heatmap">
            <PolicyHeatmap />
          </div>
        </div>
        <div data-voice-tour="rl-setpoint-rollout-trace">
          <RolloutTrace />
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.2fr_1fr]">
          <div data-voice-tour="rl-setpoint-action-histogram">
            <ActionHistogram />
          </div>
          <div data-voice-tour="rl-setpoint-safety-dashboard">
            <SafetyDashboard />
          </div>
        </div>
        <div data-voice-tour="rl-setpoint-backcast-overlay">
          <BackcastOverlay />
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {rlKpis.map((k) => (
        <KpiCard key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: RlKpi }) {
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
            style={{ color: kpi.tone === 'danger' ? COLORS.danger : deltaUp ? COLORS.ok : COLORS.slate }}
          >
            {deltaUp ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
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
      {kpi.hint && <div className="mt-1 truncate text-[10px] text-slate-500">{kpi.hint}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Reward learning curve with ±σ band
// ---------------------------------------------------------------------------
function RewardCurve() {
  const data = useMemo<RewardBucket[]>(() => buildRewardCurve(), []);
  const W = 720;
  const H = 320;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const lo = 600;
  const hi = 4800;
  const xAt = (i: number) => padL + (i / Math.max(1, BUCKETS - 1)) * innerW;
  const yAt = (v: number) => padT + innerH - ((v - lo) / (hi - lo)) * innerH;

  const meanPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${yAt(d.mean).toFixed(1)}`)
    .join(' ');

  // ±σ band as a closed polygon
  const bandTop = data.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.mean + d.sigma).toFixed(1)}`).join(' ');
  const bandBot = [...data]
    .reverse()
    .map((d, i) => {
      const idx = data.length - 1 - i;
      return `${xAt(idx).toFixed(1)},${yAt(d.mean - d.sigma).toFixed(1)}`;
    })
    .join(' ');
  const bandPath = `${bandTop} ${bandBot}`;

  // Y ticks
  const yTicks = [800, 1600, 2400, 3200, 4000, 4800];
  // X ticks at 0, 200k, 400k, 600k, 800k, 1M
  const xTicks = [0, 200, 400, 600, 800, 1000];

  return (
    <Panel
      vizId="rl-setpoint:reward-curve"
      title="Episode reward learning curve"
      subtitle={`PPO · ${BUCKETS} buckets across ${TOTAL_STEPS_K.toLocaleString()}k env steps · shaded ±σ band`}
      icon={<Sparkles className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span>μ {data[data.length - 1].mean.toLocaleString()}</span>
          <span className="text-amber-300">σ {data[data.length - 1].sigma.toLocaleString()}</span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[320px] w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Gridlines */}
        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={yAt(t)}
              y2={yAt(t)}
              stroke="#1a2542"
              strokeOpacity="0.7"
            />
            <text
              x={padL - 8}
              y={yAt(t) + 3}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {t.toLocaleString()}
            </text>
          </g>
        ))}
        {xTicks.map((kSteps) => {
          const idx = (kSteps / TOTAL_STEPS_K) * (BUCKETS - 1);
          return (
            <g key={`x-${kSteps}`}>
              <line
                x1={xAt(idx)}
                x2={xAt(idx)}
                y1={padT}
                y2={padT + innerH}
                stroke="#1a2542"
                strokeOpacity="0.55"
              />
              <text
                x={xAt(idx)}
                y={padT + innerH + 14}
                fontSize="9"
                fill="#64748b"
                textAnchor="middle"
                fontFamily="ui-monospace"
              >
                {kSteps === 0 ? '0' : kSteps >= 1000 ? `${(kSteps / 1000).toFixed(1)}M` : `${kSteps}k`}
              </text>
            </g>
          );
        })}

        {/* ±σ band */}
        <polygon points={bandPath} fill={COLORS.amber} fillOpacity="0.14" />

        {/* Mean curve */}
        <path d={meanPath} fill="none" stroke={COLORS.amber} strokeWidth="1.8" strokeLinejoin="round" />

        {/* Phase markers */}
        <g>
          {/* Exploration → Exploitation transition near step 420k */}
          <line
            x1={xAt((420 / TOTAL_STEPS_K) * (BUCKETS - 1))}
            x2={xAt((420 / TOTAL_STEPS_K) * (BUCKETS - 1))}
            y1={padT}
            y2={padT + innerH}
            stroke={COLORS.accent}
            strokeOpacity="0.55"
            strokeDasharray="4 3"
          />
          <text
            x={xAt((420 / TOTAL_STEPS_K) * (BUCKETS - 1)) + 6}
            y={padT + 12}
            fontSize="10"
            fill={COLORS.accent}
            fontFamily="ui-monospace"
          >
            ε-decay
          </text>
        </g>

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          training steps
        </text>
        <text
          x={-(padT + innerH / 2)}
          y="14"
          transform="rotate(-90)"
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          episode reward
        </text>
      </svg>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 3. Policy heatmap — 2D state slice → recommended action
// ---------------------------------------------------------------------------
function PolicyHeatmap() {
  const cells = useMemo<PolicyHeatCell[]>(() => buildPolicyHeatmap(), []);
  const W = 460;
  const padL = 60;
  const padR = 70; // colorbar
  const padT = 20;
  const padB = 42;
  const cellW = (W - padL - padR) / HEAT_NX;
  const cellH = 14;
  const H = padT + HEAT_NY * cellH + padB;
  const innerH = HEAT_NY * cellH;

  function colorFor(action: number): string {
    // Diverging amber (positive: open) / accent (negative: close)
    const norm = Math.max(-1, Math.min(1, action / 3));
    if (norm >= 0) {
      const a = 0.15 + norm * 0.85;
      return `rgba(251,191,36,${a})`;
    }
    const a = 0.15 + Math.abs(norm) * 0.85;
    return `rgba(34,211,238,${a})`;
  }

  const xTicks = [HEAT_X_RANGE[0], (HEAT_X_RANGE[0] + HEAT_X_RANGE[1]) / 2, HEAT_X_RANGE[1]];
  const yTicks = [HEAT_Y_RANGE[0], (HEAT_Y_RANGE[0] + HEAT_Y_RANGE[1]) / 2, HEAT_Y_RANGE[1]];

  return (
    <Panel
      vizId="rl-setpoint:policy-heatmap"
      title="Policy heatmap"
      subtitle="Action recommendation across 2D state slice · color = slide-valve adjust (%)"
      icon={<Cpu className="h-4 w-4" />}
      right={
        <span className="font-mono text-[10px] text-slate-400">
          {HEAT_NX} × {HEAT_NY} grid · π(a|s)
        </span>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[300px] w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Cells */}
        {cells.map((c) => {
          const x = padL + c.ix * cellW;
          // Higher iy displayed higher up (invert)
          const y = padT + (HEAT_NY - 1 - c.iy) * cellH;
          return (
            <rect
              key={`${c.ix}-${c.iy}`}
              x={x}
              y={y}
              width={cellW + 0.3}
              height={cellH + 0.3}
              fill={colorFor(c.action)}
            >
              <title>
                {HEAT_X_LABEL.split(' ')[0]} {c.x} · FCC {c.y} · action {c.action.toFixed(2)}%
              </title>
            </rect>
          );
        })}

        {/* Sweet-spot star (max reward region) */}
        <g>
          <circle
            cx={padL + 0.55 * (HEAT_NX * cellW)}
            cy={padT + (1 - 0.6) * innerH}
            r="6"
            fill="none"
            stroke={COLORS.amber}
            strokeWidth="1.4"
          />
          <circle
            cx={padL + 0.55 * (HEAT_NX * cellW)}
            cy={padT + (1 - 0.6) * innerH}
            r="2"
            fill={COLORS.amber}
          />
        </g>

        {/* X axis */}
        {xTicks.map((t, i) => (
          <text
            key={`xt-${i}`}
            x={padL + (i / 2) * (HEAT_NX * cellW)}
            y={padT + innerH + 14}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace"
          >
            {t.toFixed(0)}
          </text>
        ))}
        <text
          x={padL + (HEAT_NX * cellW) / 2}
          y={H - 8}
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          {HEAT_X_LABEL}
        </text>

        {/* Y axis */}
        {yTicks.map((t, i) => (
          <text
            key={`yt-${i}`}
            x={padL - 6}
            y={padT + innerH - (i / 2) * innerH + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace"
          >
            {t.toFixed(0)}
          </text>
        ))}
        <text
          x={-(padT + innerH / 2)}
          y="12"
          transform="rotate(-90)"
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          {HEAT_Y_LABEL}
        </text>

        {/* Colorbar */}
        <g transform={`translate(${W - padR + 14}, ${padT})`}>
          <defs>
            <linearGradient id="rl-cbar" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={COLORS.amber} stopOpacity="1" />
              <stop offset="50%" stopColor="#1a2542" stopOpacity="0.25" />
              <stop offset="100%" stopColor={COLORS.accent} stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="14" height={innerH} fill="url(#rl-cbar)" rx="3" />
          <text x="20" y="4" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
            +3%
          </text>
          <text x="20" y={innerH / 2 + 3} fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
            0
          </text>
          <text x="20" y={innerH + 4} fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
            -3%
          </text>
        </g>
      </svg>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// 4. Rollout trace — state, reward, action over 200 steps
// ---------------------------------------------------------------------------
function RolloutTrace() {
  const data = useMemo<RolloutStep[]>(() => buildRollout(), []);
  const W = 980;
  const H = 280;
  const padL = 60;
  const padR = 80;
  const padT = 18;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xAt = (t: number) => padL + (t / Math.max(1, ROLLOUT_STEPS - 1)) * innerW;

  const stateLo = -1.4;
  const stateHi = 1.4;
  const yState = (v: number) => padT + innerH - ((v - stateLo) / (stateHi - stateLo)) * innerH;
  const yAction = (v: number) => padT + innerH - ((v - stateLo) / (stateHi - stateLo)) * innerH;

  const rewardLo = -0.8;
  const rewardHi = 1.4;
  const yReward = (v: number) => padT + innerH - ((v - rewardLo) / (rewardHi - rewardLo)) * innerH;

  const path = (key: 'state' | 'action' | 'reward', y: (v: number) => number) =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${y(d[key]).toFixed(1)}`)
      .join(' ');

  const stateP = path('state', yState);
  const actionP = path('action', yAction);
  const rewardP = path('reward', yReward);

  // X ticks every 25 steps
  const xTicks = [0, 25, 50, 75, 100, 125, 150, 175, 199];
  const stateTicks = [-1.0, -0.5, 0, 0.5, 1.0];

  return (
    <Panel
      vizId="rl-setpoint:rollout-trace"
      title="Rollout trace"
      subtitle={`Sampled deterministic rollout · ${ROLLOUT_STEPS} steps · state, action, reward overlay`}
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <Legend dot={COLORS.accent} label="state" />
          <Legend dot={COLORS.amber} label="action" />
          <Legend dot={COLORS.ok} label="reward" />
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[280px] w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Gridlines */}
        {stateTicks.map((t) => (
          <g key={`st-${t}`}>
            <line
              x1={padL}
              x2={padL + innerW}
              y1={yState(t)}
              y2={yState(t)}
              stroke="#1a2542"
              strokeOpacity="0.7"
            />
            <text
              x={padL - 8}
              y={yState(t) + 3}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={`xt-${t}`}>
            <line
              x1={xAt(t)}
              x2={xAt(t)}
              y1={padT}
              y2={padT + innerH}
              stroke="#1a2542"
              strokeOpacity="0.4"
            />
            <text
              x={xAt(t)}
              y={padT + innerH + 14}
              fontSize="9"
              fill="#64748b"
              textAnchor="middle"
              fontFamily="ui-monospace"
            >
              {t}
            </text>
          </g>
        ))}

        {/* Action shaded area for visual emphasis */}
        <path
          d={`${actionP} L${xAt(ROLLOUT_STEPS - 1).toFixed(1)} ${yState(0).toFixed(1)} L${xAt(0).toFixed(1)} ${yState(0).toFixed(1)} Z`}
          fill={COLORS.amber}
          fillOpacity="0.07"
        />

        {/* Reward dotted */}
        <path d={rewardP} fill="none" stroke={COLORS.ok} strokeWidth="1.2" strokeOpacity="0.85" strokeDasharray="3 3" />
        {/* Action */}
        <path d={actionP} fill="none" stroke={COLORS.amber} strokeWidth="1.4" strokeOpacity="0.95" />
        {/* State */}
        <path d={stateP} fill="none" stroke={COLORS.accent} strokeWidth="1.6" />

        {/* Right axis for reward */}
        <g>
          <line x1={padL + innerW} x2={padL + innerW} y1={padT} y2={padT + innerH} stroke="#1a2542" strokeOpacity="0.7" />
          {[0, 0.5, 1.0].map((v) => (
            <g key={`rt-${v}`}>
              <line
                x1={padL + innerW}
                x2={padL + innerW + 4}
                y1={yReward(v)}
                y2={yReward(v)}
                stroke="#475569"
              />
              <text
                x={padL + innerW + 8}
                y={yReward(v) + 3}
                fontSize="9"
                fill={COLORS.ok}
                fontFamily="ui-monospace"
              >
                r {v.toFixed(1)}
              </text>
            </g>
          ))}
        </g>

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          step
        </text>
        <text
          x={-(padT + innerH / 2)}
          y="14"
          transform="rotate(-90)"
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          state · action (norm)
        </text>
      </svg>
    </Panel>
  );
}

function Legend({ dot, label }: { dot: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="h-2 w-2 rounded-full" style={{ background: dot }} />
      <span>{label}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// 5. Action histogram — exploration vs deployed per controller
// ---------------------------------------------------------------------------
function ActionHistogram() {
  const data = useMemo<ControllerHist[]>(() => buildActionHistogram(), []);

  return (
    <Panel
      vizId="rl-setpoint:action-histogram"
      title="Action histogram"
      subtitle="Per-controller distribution of taken actions · exploration phase vs deployed"
      icon={<Sparkles className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <Legend dot={COLORS.violet} label="exploration" />
          <Legend dot={COLORS.amber} label="deployed" />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {data.map((c) => (
          <ControllerHistChart key={c.controller} c={c} />
        ))}
      </div>
    </Panel>
  );
}

function ControllerHistChart({ c }: { c: ControllerHist }) {
  const W = 320;
  const H = 140;
  const padL = 32;
  const padR = 8;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxCount = useMemo(
    () => Math.max(...c.bins.flatMap((b: ActionBin) => [b.exploration, b.deployed])),
    [c],
  );
  const barW = innerW / ACTION_BINS;
  const yAt = (v: number) => padT + innerH - (v / Math.max(1, maxCount)) * innerH;
  const xAt = (i: number) => padL + i * barW;

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-850/60 p-2">
      <div className="flex items-center justify-between px-1">
        <div className="text-[11px] font-semibold text-slate-200">{c.controller}</div>
        <div className="font-mono text-[9.5px] text-slate-500">{ACTION_BINS} bins · {ACTION_MIN}…{ACTION_MAX}%</div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* zero line */}
        <line
          x1={padL + innerW / 2}
          x2={padL + innerW / 2}
          y1={padT}
          y2={padT + innerH}
          stroke="#33416d"
          strokeOpacity="0.55"
          strokeDasharray="2 3"
        />

        {/* Bars: exploration behind, deployed in front (slightly narrower) */}
        {c.bins.map((b: ActionBin, i: number) => {
          const x = xAt(i);
          const yE = yAt(b.exploration);
          const yD = yAt(b.deployed);
          return (
            <g key={i}>
              <rect
                x={x + 1}
                y={yE}
                width={barW - 2}
                height={padT + innerH - yE}
                fill={COLORS.violet}
                fillOpacity="0.35"
              />
              <rect
                x={x + 3}
                y={yD}
                width={Math.max(1, barW - 6)}
                height={padT + innerH - yD}
                fill={COLORS.amber}
                fillOpacity="0.85"
              />
            </g>
          );
        })}

        {/* X axis ticks */}
        {[ACTION_MIN, ACTION_MIN / 2, 0, ACTION_MAX / 2, ACTION_MAX].map((v, i) => (
          <text
            key={`xh-${i}`}
            x={padL + ((v - ACTION_MIN) / (ACTION_MAX - ACTION_MIN)) * innerW}
            y={padT + innerH + 14}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace"
          >
            {v}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. Constraint-violation safety dashboard
// ---------------------------------------------------------------------------
function SafetyDashboard() {
  const total = safetyConstraints.reduce((s, c) => s + c.violationsTraining + c.violationsDeployed, 0);
  const samples = safetyConstraints.reduce((s, c) => s + c.samples, 0);
  const rate = (total / samples) * 1e6; // per million

  return (
    <Panel
      vizId="rl-setpoint:safety-dashboard"
      title="Safety constraints — violation counts"
      subtitle="Shielded RL · hard constraints from Process Safety enforced via action projection"
      icon={<ShieldCheck className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
            {total} total
          </span>
          <span className="text-slate-500">{rate.toFixed(2)} per 1M samples</span>
        </div>
      }
    >
      <SafetyChart constraints={safetyConstraints} />
    </Panel>
  );
}

function SafetyChart({ constraints }: { constraints: SafetyConstraint[] }) {
  const W = 460;
  const rowH = 36;
  const padL = 170;
  const padR = 20;
  const padT = 12;
  const innerW = W - padL - padR;
  const H = padT + constraints.length * rowH + 18;
  // Per-row barmax (training+deployed). We use a log-ish scale because most are 0.
  const maxCount = Math.max(4, ...constraints.map((c) => c.violationsTraining + c.violationsDeployed));

  const xAt = (n: number) => padL + (n / maxCount) * innerW;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

      {/* X axis ticks */}
      {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
        const v = t * maxCount;
        return (
          <g key={`sx-${i}`}>
            <line
              x1={xAt(v)}
              x2={xAt(v)}
              y1={padT}
              y2={H - 14}
              stroke="#1a2542"
              strokeOpacity="0.55"
            />
            <text
              x={xAt(v)}
              y={H - 4}
              fontSize="9"
              fill="#64748b"
              textAnchor="middle"
              fontFamily="ui-monospace"
            >
              {Math.round(v)}
            </text>
          </g>
        );
      })}

      {constraints.map((c, ri) => {
        const yTop = padT + ri * rowH;
        const yMid = yTop + rowH / 2;
        const trainW = xAt(c.violationsTraining) - padL;
        const depW = xAt(c.violationsDeployed) - padL;
        const sevColor =
          c.severity === 'high' ? COLORS.danger : c.severity === 'med' ? COLORS.warn : COLORS.slate;
        const totalViol = c.violationsTraining + c.violationsDeployed;
        return (
          <g key={c.id}>
            <text
              x={padL - 10}
              y={yMid - 2}
              fontSize="10.5"
              fill="#cbd5e1"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {c.label}
            </text>
            <text
              x={padL - 10}
              y={yMid + 11}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {c.limit} {c.unit}
            </text>

            {/* Severity dot */}
            <circle cx={padL - 158} cy={yMid - 6} r="3.5" fill={sevColor} />

            {/* Bar background */}
            <rect
              x={padL}
              y={yMid - 6}
              width={innerW}
              height="12"
              fill="#0b1220"
              fillOpacity="0.5"
              rx="2"
            />

            {/* Training bar (warn) */}
            {c.violationsTraining > 0 ? (
              <rect
                x={padL}
                y={yMid - 6}
                width={Math.max(1, trainW)}
                height="12"
                fill={COLORS.warn}
                fillOpacity="0.85"
                rx="2"
              />
            ) : null}
            {/* Deployed bar (danger) — stacked next to training */}
            {c.violationsDeployed > 0 ? (
              <rect
                x={padL + Math.max(0, trainW)}
                y={yMid - 6}
                width={Math.max(1, depW)}
                height="12"
                fill={COLORS.danger}
                fillOpacity="0.85"
                rx="2"
              />
            ) : null}

            {/* Zero indicator */}
            {totalViol === 0 && (
              <g>
                <rect
                  x={padL + 2}
                  y={yMid - 6}
                  width="38"
                  height="12"
                  rx="3"
                  fill={COLORS.ok}
                  fillOpacity="0.18"
                  stroke={COLORS.ok}
                  strokeOpacity="0.55"
                />
                <text
                  x={padL + 21}
                  y={yMid + 3}
                  fontSize="9"
                  fill={COLORS.ok}
                  textAnchor="middle"
                  fontFamily="ui-monospace"
                >
                  0
                </text>
              </g>
            )}

            {/* Count label */}
            {totalViol > 0 && (
              <text
                x={Math.max(padL + 4, padL + Math.max(trainW, 0) + Math.max(depW, 0) + 6)}
                y={yMid + 3}
                fontSize="10"
                fill="#f8fafc"
                fontFamily="ui-monospace"
              >
                {c.violationsTraining}t · {c.violationsDeployed}d
              </text>
            )}

            {/* Shielded check icon */}
            {c.shielded && (
              <g transform={`translate(${W - 16}, ${yMid - 4})`}>
                <circle cx="0" cy="0" r="6" fill={COLORS.ok} fillOpacity="0.18" stroke={COLORS.ok} strokeOpacity="0.6" />
                <path d="M -2.6 0 L -0.6 2 L 2.6 -2" fill="none" stroke={COLORS.ok} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}

      {/* Legend row */}
      <g transform={`translate(${padL}, ${padT - 2})`}>
        <rect x="0" y="0" width="9" height="9" fill={COLORS.warn} />
        <text x="13" y="8" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
          training
        </text>
        <rect x="74" y="0" width="9" height="9" fill={COLORS.danger} />
        <text x="87" y="8" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
          deployed
        </text>
        <rect x="148" y="0" width="9" height="9" fill={COLORS.ok} fillOpacity="0.45" stroke={COLORS.ok} strokeOpacity="0.6" />
        <text x="161" y="8" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
          zero / shielded
        </text>
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 7. Backcast vs operator overlay
// ---------------------------------------------------------------------------
function BackcastOverlay() {
  const points = useMemo<BackcastPoint[]>(() => buildBackcastScatter(), []);
  const stats = useMemo(() => backcastStats(points), [points]);
  const W = 980;
  const H = 360;
  const padL = 60;
  const padR = 20;
  const padT = 18;
  const padB = 40;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const all = points.flatMap((p) => [p.operatorUsd, p.rlUsd]);
  const lo = Math.floor(Math.min(...all) / 200) * 200;
  const hi = Math.ceil(Math.max(...all) / 200) * 200;
  const xAt = (v: number) => padL + ((v - lo) / Math.max(1, hi - lo)) * innerW;
  const yAt = (v: number) => padT + innerH - ((v - lo) / Math.max(1, hi - lo)) * innerH;

  const ticks = Array.from({ length: 6 }).map((_, i) => lo + ((hi - lo) * i) / 5);

  const colorByCtrl: Record<BackcastPoint['controller'], string> = {
    CDU: COLORS.accent,
    FCC: COLORS.violet,
    HCU: COLORS.emerald,
    REF: COLORS.rose,
    VDU: COLORS.amber,
  };

  // 1:1 line + best fit line
  const linePath = `M ${xAt(lo)} ${yAt(lo)} L ${xAt(hi)} ${yAt(hi)}`;

  return (
    <Panel
      vizId="rl-setpoint:backcast-overlay"
      title="Backcast vs operator overlay"
      subtitle="Per-move realized $/hr · RL policy vs operator-baseline · y = x is parity"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
          <span>R² {stats.r2.toFixed(3)}</span>
          <span className="text-emerald-300">RL better {stats.rlBetterPct.toFixed(0)}%</span>
          <span className="text-amber-300">μ lift {fmtUsd(stats.meanLift)}/hr</span>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[360px] w-full">
        <rect x="0" y="0" width={W} height={H} fill="rgba(7,11,20,0.4)" />

        {/* Gridlines + ticks */}
        {ticks.map((t, i) => (
          <g key={`bg-${i}`}>
            <line
              x1={xAt(t)}
              x2={xAt(t)}
              y1={padT}
              y2={padT + innerH}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <line
              x1={padL}
              x2={padL + innerW}
              y1={yAt(t)}
              y2={yAt(t)}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <text
              x={xAt(t)}
              y={padT + innerH + 14}
              fontSize="9"
              fill="#64748b"
              textAnchor="middle"
              fontFamily="ui-monospace"
            >
              {fmtUsd(t)}
            </text>
            <text
              x={padL - 8}
              y={yAt(t) + 3}
              fontSize="9"
              fill="#64748b"
              textAnchor="end"
              fontFamily="ui-monospace"
            >
              {fmtUsd(t)}
            </text>
          </g>
        ))}

        {/* Above-line shaded region (RL > operator) */}
        <polygon
          points={`${xAt(lo)},${yAt(lo)} ${xAt(hi)},${yAt(hi)} ${xAt(lo)},${yAt(hi)}`}
          fill={COLORS.amber}
          fillOpacity="0.04"
        />

        {/* 1:1 reference line */}
        <path d={linePath} stroke={COLORS.accent} strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="5 4" />

        {/* Connection lines from each point to operator x = realized y on parity (lift indicators) */}
        {points.map((p, i) => (
          <line
            key={`l-${i}`}
            x1={xAt(p.operatorUsd)}
            y1={yAt(p.operatorUsd)}
            x2={xAt(p.operatorUsd)}
            y2={yAt(p.rlUsd)}
            stroke={p.rlUsd >= p.operatorUsd ? COLORS.ok : COLORS.danger}
            strokeOpacity="0.18"
            strokeWidth="0.9"
          />
        ))}

        {/* Points */}
        {points.map((p, i) => (
          <circle
            key={`p-${i}`}
            cx={xAt(p.operatorUsd)}
            cy={yAt(p.rlUsd)}
            r="3.4"
            fill={colorByCtrl[p.controller]}
            fillOpacity="0.85"
            stroke={COLORS.ink}
            strokeWidth="0.8"
          >
            <title>
              {p.controller} · operator {fmtUsd(p.operatorUsd)}/hr · RL {fmtUsd(p.rlUsd)}/hr · {p.age}
            </title>
          </circle>
        ))}

        {/* Axis labels */}
        <text x={padL + innerW / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          operator-baseline realized $/hr
        </text>
        <text
          x={-(padT + innerH / 2)}
          y="14"
          transform="rotate(-90)"
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
        >
          RL-policy realized $/hr
        </text>

        {/* Legend */}
        <g transform={`translate(${padL + 12}, ${padT + 8})`}>
          {(Object.keys(colorByCtrl) as BackcastPoint['controller'][]).map((k, i) => (
            <g key={k} transform={`translate(${i * 56}, 0)`}>
              <circle cx="3" cy="3" r="3" fill={colorByCtrl[k]} />
              <text x="10" y="6" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
                {k}
              </text>
            </g>
          ))}
        </g>

        {/* Annotation: above-line callout */}
        <g transform={`translate(${padL + innerW - 200}, ${padT + 10})`}>
          <rect x="0" y="0" width="190" height="44" rx="6" fill="rgba(11,18,32,0.7)" stroke={COLORS.amber} strokeOpacity="0.4" />
          <text x="10" y="18" fontSize="10" fill={COLORS.amber} fontFamily="ui-monospace">
            ▲ above 1:1 → RL outperforms
          </text>
          <text x="10" y="34" fontSize="9" fill="#94a3b8" fontFamily="ui-monospace">
            shielded · n={points.length} moves
          </text>
        </g>
      </svg>
    </Panel>
  );
}
