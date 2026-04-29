// =============================================================================
// RlSetpoint.data.ts
// Synthetic data builders for the RL Setpoint Policy (Closed-Loop) prototype.
// All randomness is seeded via mulberry32 for reproducibility.
// =============================================================================

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

// ---------------------------------------------------------------------------
// Color tokens (kept local so the page is self-contained)
// ---------------------------------------------------------------------------
export const COLORS = {
  amber: '#fbbf24', // amber-400 primary
  amberSoft: '#f59e0b',
  accent: '#22d3ee', // accent-400 (cyan)
  accentSoft: '#67e8f9',
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  violet: '#a78bfa',
  rose: '#f472b6',
  emerald: '#34d399',
  slate: '#94a3b8',
  ink: '#0b1220',
};

export function toneColor(t: Tone): string {
  if (t === 'ok') return COLORS.ok;
  if (t === 'warn') return COLORS.warn;
  if (t === 'danger') return COLORS.danger;
  return COLORS.slate;
}

export function fmtUsd(n: number): string {
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(2)}k`;
  return `$${Math.round(n)}`;
}

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------
export interface RlKpi {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  tone: Tone;
  hint: string;
  spark: number[];
}

function makeSpark(seed: number, len: number, base: number, vol: number, drift: number): number[] {
  const r = mulberry32(seed);
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < len; i += 1) {
    v += (r() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export const rlKpis: RlKpi[] = [
  {
    id: 'steps',
    label: 'Training steps',
    value: '1.04',
    unit: 'M',
    delta: 4.8,
    tone: 'ok',
    hint: 'Cumulative env interactions across 8 workers',
    spark: makeSpark(0xaa01, 28, 0.6, 0.04, 0.02),
  },
  {
    id: 'reward',
    label: 'Mean episode reward',
    value: '4,182',
    unit: '',
    delta: 12.6,
    tone: 'ok',
    hint: 'Last 256 evaluation episodes · twin sim',
    spark: makeSpark(0xaa02, 28, 1800, 60, 90),
  },
  {
    id: 'accept',
    label: 'Accept rate vs operator',
    value: '83',
    unit: '%',
    delta: 3.2,
    tone: 'ok',
    hint: 'Operator-confirmed shadow moves last 24h',
    spark: makeSpark(0xaa03, 28, 70, 1.8, 0.45),
  },
  {
    id: 'latency',
    label: 'Inference latency',
    value: '74',
    unit: 'ms',
    delta: -8.1,
    tone: 'ok',
    hint: 'p50 forward pass · GPU A10 · batch 1',
    spark: makeSpark(0xaa04, 28, 110, 6, -1.2),
  },
  {
    id: 'regret',
    label: 'Regret vs offline-optimal',
    value: '2.4',
    unit: '%',
    delta: -1.6,
    tone: 'ok',
    hint: 'Backtest on 30d trace · lower is better',
    spark: makeSpark(0xaa05, 28, 5.6, 0.18, -0.11),
  },
  {
    id: 'age',
    label: 'Last training run',
    value: '6.2',
    unit: 'h ago',
    delta: 0,
    tone: 'neutral',
    hint: 'PPO · 8 workers · γ 0.995 · clip 0.2',
    spark: makeSpark(0xaa06, 28, 0.5, 0.06, 0),
  },
];

// ---------------------------------------------------------------------------
// 2. Episode reward learning curve (200 buckets across ~1M steps)
// ---------------------------------------------------------------------------
export interface RewardBucket {
  step: number; // step count at bucket center (k)
  mean: number; // mean episode reward
  sigma: number; // ±σ band
}

export const TOTAL_STEPS_K = 1040; // 1.04M steps → 200 buckets
export const BUCKETS = 200;

export function buildRewardCurve(): RewardBucket[] {
  const r = mulberry32(0x4c7e21);
  const out: RewardBucket[] = [];
  for (let i = 0; i < BUCKETS; i += 1) {
    const t = i / (BUCKETS - 1); // 0..1
    // S-shaped learning curve — slow, then fast, then plateau
    const sigmoid = 1 / (1 + Math.exp(-(t - 0.42) * 9.5));
    const base = 800 + sigmoid * (4500 - 800);
    // Add small wiggle and a couple of restart dips (e.g. exploration bumps)
    const noise = (r() - 0.5) * 130 + Math.sin(t * 22) * 35;
    const dipA = i === 78 || i === 79 ? -260 : 0;
    const dipB = i === 142 ? -180 : 0;
    const mean = Math.max(720, base + noise + dipA + dipB);
    // Sigma narrows as policy converges
    const sigma = 600 - sigmoid * 400 + (r() - 0.5) * 40;
    out.push({
      step: Math.round((i / (BUCKETS - 1)) * TOTAL_STEPS_K),
      mean: Math.round(mean),
      sigma: Math.max(60, Math.round(sigma)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Policy heatmap — CDU heater outlet T (X) × FCC riser T (Y) → action mag
// ---------------------------------------------------------------------------
export interface PolicyHeatCell {
  ix: number;
  iy: number;
  // x value (heater outlet °F)
  x: number;
  // y value (FCC riser °F)
  y: number;
  // action: slide-valve adjust, in %
  action: number; // -3..+3
}

export const HEAT_X_LABEL = 'CDU heater outlet T (°F)';
export const HEAT_Y_LABEL = 'FCC riser T (°F)';
export const HEAT_X_RANGE: [number, number] = [690, 740];
export const HEAT_Y_RANGE: [number, number] = [960, 1020];
export const HEAT_NX = 24;
export const HEAT_NY = 16;

export function buildPolicyHeatmap(): PolicyHeatCell[] {
  const r = mulberry32(0x90a1c2);
  const cells: PolicyHeatCell[] = [];
  for (let iy = 0; iy < HEAT_NY; iy += 1) {
    for (let ix = 0; ix < HEAT_NX; ix += 1) {
      const xn = ix / (HEAT_NX - 1); // 0..1
      const yn = iy / (HEAT_NY - 1); // 0..1
      const x = HEAT_X_RANGE[0] + xn * (HEAT_X_RANGE[1] - HEAT_X_RANGE[0]);
      const y = HEAT_Y_RANGE[0] + yn * (HEAT_Y_RANGE[1] - HEAT_Y_RANGE[0]);
      // The recommended slide-valve adjust grows when both temps are below
      // the "sweet spot" and shrinks (or reverses) when above.
      const sweetX = 0.55;
      const sweetY = 0.6;
      const dx = xn - sweetX;
      const dy = yn - sweetY;
      // Action: positive at lower temps (open valve), negative at higher (close)
      const ridge = -3.6 * (dx * 0.7 + dy * 1.1);
      // Add a curl to make the policy non-linear
      const curl = Math.sin(xn * Math.PI * 1.6 + yn * 1.3) * 0.6;
      const noise = (r() - 0.5) * 0.18;
      const action = Math.max(-3, Math.min(3, ridge + curl + noise));
      cells.push({ ix, iy, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, action });
    }
  }
  return cells;
}

// ---------------------------------------------------------------------------
// 4. Rollout trace — 200 timesteps of state, reward, action
// ---------------------------------------------------------------------------
export interface RolloutStep {
  t: number; // step index
  state: number; // normalized state proxy (e.g. heater outlet T trajectory)
  action: number; // slide-valve adjust at t (continuous)
  reward: number; // per-step reward
}

export const ROLLOUT_STEPS = 200;

export function buildRollout(): RolloutStep[] {
  const r = mulberry32(0x5a91);
  const out: RolloutStep[] = [];
  let state = 0.0;
  for (let t = 0; t < ROLLOUT_STEPS; t += 1) {
    // disturbance pushes state around
    const disturb = Math.sin(t / 14) * 0.4 + (r() - 0.5) * 0.18;
    // Policy reacts
    const action = -1.6 * state + 0.55 * disturb + (r() - 0.5) * 0.12;
    // State integrates (slow first-order dynamics)
    state = state * 0.78 + action * 0.18 + disturb * 0.22;
    // Reward: high when state stays near 0 and action is small
    const reward = 1.0 - Math.abs(state) * 1.3 - Math.abs(action) * 0.18 + (r() - 0.5) * 0.08;
    out.push({
      t,
      state: Math.round(state * 1000) / 1000,
      action: Math.round(action * 1000) / 1000,
      reward: Math.round(reward * 1000) / 1000,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// 5. Action histogram — exploration vs deployed, per controller
// ---------------------------------------------------------------------------
export interface ActionBin {
  bin: number; // bin index
  center: number; // center action value (slide-valve adjust)
  exploration: number; // count during exploration phase
  deployed: number; // count during deployed phase
}

export interface ControllerHist {
  controller: 'CDU heater' | 'FCC slide-valve' | 'Reformer WAIT' | 'HCU severity';
  bins: ActionBin[];
}

export const ACTION_BINS = 17;
export const ACTION_MIN = -4;
export const ACTION_MAX = 4;

function buildController(seed: number, name: ControllerHist['controller'], biasDeployed: number, spreadExp: number, spreadDep: number): ControllerHist {
  const r = mulberry32(seed);
  const bins: ActionBin[] = [];
  for (let i = 0; i < ACTION_BINS; i += 1) {
    const t = i / (ACTION_BINS - 1);
    const center = ACTION_MIN + t * (ACTION_MAX - ACTION_MIN);
    // Exploration: roughly uniform with mild central tendency + lots of noise
    const expGauss = Math.exp(-(center * center) / (2 * spreadExp * spreadExp));
    const exploration = Math.round(50 + expGauss * 80 + r() * 40);
    // Deployed: tighter Gaussian centered near 0 with optional bias
    const dep = Math.exp(-Math.pow(center - biasDeployed, 2) / (2 * spreadDep * spreadDep));
    const deployed = Math.round(15 + dep * 480 + r() * 30);
    bins.push({ bin: i, center: Math.round(center * 100) / 100, exploration, deployed });
  }
  return { controller: name, bins };
}

export function buildActionHistogram(): ControllerHist[] {
  return [
    buildController(0xb101, 'CDU heater', -0.2, 1.9, 0.65),
    buildController(0xb102, 'FCC slide-valve', 0.35, 2.1, 0.78),
    buildController(0xb103, 'Reformer WAIT', 0.05, 1.7, 0.55),
    buildController(0xb104, 'HCU severity', -0.4, 2.0, 0.82),
  ];
}

// ---------------------------------------------------------------------------
// 6. Constraint-violation safety dashboard
// ---------------------------------------------------------------------------
export interface SafetyConstraint {
  id: string;
  label: string;
  unit: string;
  limit: string;
  // Violations during shielded RL training (should be near zero)
  violationsTraining: number;
  // Violations during deployed shadow mode
  violationsDeployed: number;
  // Total opportunities (samples that could have violated)
  samples: number;
  shielded: boolean;
  // Severity if breached
  severity: 'low' | 'med' | 'high';
}

export const safetyConstraints: SafetyConstraint[] = [
  {
    id: 'sk-cdu-coil',
    label: 'CDU coil-skin temperature',
    unit: '°F',
    limit: '≤ 1085',
    violationsTraining: 0,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'high',
  },
  {
    id: 'fcc-cat',
    label: 'FCC cat-to-oil ratio',
    unit: 'wt/wt',
    limit: '6.0–9.5',
    violationsTraining: 2,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'med',
  },
  {
    id: 'h2-purity',
    label: 'H2 header purity',
    unit: 'mol%',
    limit: '≥ 88',
    violationsTraining: 1,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'med',
  },
  {
    id: 'naphtha-rvp',
    label: 'Naphtha RVP spec',
    unit: 'psi',
    limit: '≤ 9.0',
    violationsTraining: 4,
    violationsDeployed: 1,
    samples: 1_040_000,
    shielded: true,
    severity: 'med',
  },
  {
    id: 'hcu-bed-dt',
    label: 'HCU bed ΔT',
    unit: '°F',
    limit: '≤ 95',
    violationsTraining: 0,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'high',
  },
  {
    id: 'flare',
    label: 'Flare flow',
    unit: 'kscfh',
    limit: '≤ 12',
    violationsTraining: 0,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'high',
  },
  {
    id: 'sour-h2s',
    label: 'Sour-water H2S',
    unit: 'ppm',
    limit: '≤ 50',
    violationsTraining: 3,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'low',
  },
  {
    id: 'rate-limit',
    label: 'Setpoint rate-of-change',
    unit: '%/min',
    limit: '≤ 1.5',
    violationsTraining: 0,
    violationsDeployed: 0,
    samples: 1_040_000,
    shielded: true,
    severity: 'med',
  },
];

// ---------------------------------------------------------------------------
// 7. Backcast vs operator overlay — RL realized $/hr vs operator-baseline $/hr
// ---------------------------------------------------------------------------
export interface BackcastPoint {
  controller: 'CDU' | 'FCC' | 'HCU' | 'REF' | 'VDU';
  operatorUsd: number; // $/hr realized by operator-baseline
  rlUsd: number; // $/hr realized by RL policy
  age: string;
}

const BACKCAST_CTRLS: BackcastPoint['controller'][] = ['CDU', 'FCC', 'HCU', 'REF', 'VDU'];

export function buildBackcastScatter(n = 96): BackcastPoint[] {
  const r = mulberry32(0xface11);
  const out: BackcastPoint[] = [];
  for (let i = 0; i < n; i += 1) {
    const ctrl = BACKCAST_CTRLS[i % BACKCAST_CTRLS.length];
    const operator = 200 + r() * 1400;
    // RL on average ~12% better with structured noise
    const lift = 1.08 + r() * 0.18;
    const noise = (r() - 0.5) * 220;
    const rl = Math.max(120, operator * lift + noise);
    out.push({
      controller: ctrl,
      operatorUsd: Math.round(operator),
      rlUsd: Math.round(rl),
      age: `${(i / 4 + 0.5).toFixed(1)}d`,
    });
  }
  return out;
}

export function backcastStats(points: BackcastPoint[]): { r2: number; rlBetterPct: number; meanLift: number } {
  // R^2 of rl vs operator linear fit
  const n = points.length;
  const xs = points.map((p) => p.operatorUsd);
  const ys = points.map((p) => p.rlUsd);
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let ssxy = 0;
  let ssxx = 0;
  let ssyy = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    ssxy += dx * dy;
    ssxx += dx * dx;
    ssyy += dy * dy;
  }
  const slope = ssxx > 0 ? ssxy / ssxx : 0;
  const intercept = my - slope * mx;
  let ssRes = 0;
  for (let i = 0; i < n; i += 1) {
    const pred = slope * xs[i] + intercept;
    ssRes += (ys[i] - pred) ** 2;
  }
  const r2 = ssyy > 0 ? 1 - ssRes / ssyy : 0;
  const better = points.filter((p) => p.rlUsd > p.operatorUsd).length;
  const rlBetterPct = (better / n) * 100;
  const meanLift = ys.reduce((s, v, i) => s + (v - xs[i]), 0) / n;
  return { r2, rlBetterPct, meanLift };
}
