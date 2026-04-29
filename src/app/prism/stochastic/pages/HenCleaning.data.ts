/**
 * Deterministic synthetic data for the HEN Cleaning Scheduler (MINLP)
 * prototype. All values come from a seeded mulberry32 PRNG so the prototype
 * stays bit-identical across reloads.
 *
 * Scales (per the brief):
 *  - 12 exchangers
 *  - fouling resistance: 0.0001 - 0.002 m^2.K/W
 *  - recovery per clean: $80k - $1.2M
 *  - MTBClean: 60 - 180 days
 */

// ---------------------------------------------------------------------------
// Seeded PRNG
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

const rand = mulberry32(0xfee10);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

// ---------------------------------------------------------------------------
// Fleet of exchangers (12)
// ---------------------------------------------------------------------------
export interface Exchanger {
  id: string;
  service: string;          // hot/cold side label
  position: number;         // 1..12 in the train
  cleanQ: number;           // baseline duty MW
  currentQ: number;         // fouled duty MW
  cleanDT: number;          // baseline ΔT, deg C
  currentDT: number;        // current ΔT, deg C
  targetDT: number;         // target/spec ΔT
  Rf: number;               // current fouling resistance m2.K/W (0.0001 - 0.002)
  RfMax: number;            // soft cap
  daysSinceClean: number;
  mtbClean: number;         // optimal MTBClean days
  recoveryUsd: number;      // $ recovered per clean
  priority: 'high' | 'med' | 'low';
  fouledFlag: boolean;      // true if ΔT is < target by > 15%
}

const SERVICES = [
  'Crude / Naphtha OH',
  'Crude / Kero PA',
  'Crude / Diesel PA',
  'Crude / AGO PA',
  'Crude / Resid',
  'Desalter pre',
  'Crude / VR-1',
  'Crude / VR-2',
  'Crude / HVGO',
  'Crude / LVGO',
  'Crude / Slop wax',
  'Crude / Furnace pre',
];

function buildExchangers(): Exchanger[] {
  const list: Exchanger[] = [];
  for (let i = 0; i < 12; i += 1) {
    const cleanQ = between(8, 28);                          // MW
    const cleanDT = between(28, 62);                        // deg C
    const Rf = between(0.0001, 0.002);                      // m2.K/W
    const fouledFrac = Math.min(0.45, Rf * 250);            // 0..0.45 loss
    const currentQ = cleanQ * (1 - fouledFrac);
    const currentDT = cleanDT * (1 - fouledFrac * 0.9);
    const targetDT = cleanDT * 0.9;                         // spec is ~10% off clean
    const fouledFlag = currentDT < targetDT * 0.85;         // 15% below target
    const daysSinceClean = Math.round(between(20, 220));
    const mtbClean = Math.round(between(60, 180));
    const recoveryUsd = Math.round(between(80_000, 1_200_000));
    const priority: Exchanger['priority'] =
      Rf > 0.0014 ? 'high' : Rf > 0.0008 ? 'med' : 'low';

    list.push({
      id: `E-${101 + i}`,
      service: SERVICES[i],
      position: i + 1,
      cleanQ,
      currentQ,
      cleanDT,
      currentDT,
      targetDT,
      Rf,
      RfMax: 0.0022,
      daysSinceClean,
      mtbClean,
      recoveryUsd,
      priority,
      fouledFlag,
    });
  }
  return list;
}

export const exchangers: Exchanger[] = buildExchangers();

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface HenKpi {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

function makeSpark(base: number, vol: number, drift: number): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < 24; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

const fouledCount = exchangers.filter((e) => e.fouledFlag).length;
const totalRecovery = exchangers.reduce((a, e) => a + e.recoveryUsd, 0);
const meanOptMtb = Math.round(
  exchangers.reduce((a, e) => a + e.mtbClean, 0) / exchangers.length,
);
const meanCurrentMtb = Math.round(
  exchangers.reduce((a, e) => a + e.daysSinceClean, 0) / exchangers.length,
);
const scheduleCostUsd = 1_840_000;

export const kpis: HenKpi[] = [
  {
    id: 'tracked',
    label: 'Exchangers tracked',
    value: `${exchangers.length}`,
    unit: 'units',
    delta: 0,
    tone: 'neutral',
    spark: makeSpark(12, 0.05, 0),
  },
  {
    id: 'fouled',
    label: 'Fouled (ΔT < target -15%)',
    value: `${fouledCount}`,
    unit: 'units',
    delta: 12.5,
    tone: fouledCount > 4 ? 'danger' : fouledCount > 2 ? 'warn' : 'ok',
    spark: makeSpark(fouledCount + 1, 0.4, 0.02),
  },
  {
    id: 'recovery',
    label: 'Recovery potential',
    value: `$${(totalRecovery / 1_000_000).toFixed(1)}M`,
    unit: '/yr',
    delta: 8.2,
    tone: 'ok',
    spark: makeSpark(6.2, 0.4, 0.04),
  },
  {
    id: 'cost',
    label: 'Schedule cost',
    value: `$${(scheduleCostUsd / 1_000_000).toFixed(2)}M`,
    unit: '/yr',
    delta: -3.1,
    tone: 'warn',
    spark: makeSpark(1.8, 0.06, -0.005),
  },
  {
    id: 'optMtb',
    label: 'Optimal MTBClean',
    value: `${meanOptMtb}`,
    unit: 'days',
    delta: 4.4,
    tone: 'ok',
    spark: makeSpark(meanOptMtb, 4, 0.4),
  },
  {
    id: 'curMtb',
    label: 'Current MTBClean',
    value: `${meanCurrentMtb}`,
    unit: 'days',
    delta: -6.2,
    tone: meanCurrentMtb > meanOptMtb * 1.1 ? 'danger' : 'warn',
    spark: makeSpark(meanCurrentMtb, 5, -0.3),
  },
];

// ---------------------------------------------------------------------------
// Fouling growth curves (per exchanger, 0..now days)
// ---------------------------------------------------------------------------
export interface FoulingSeries {
  id: string;
  color: string;
  points: { t: number; rf: number }[];   // t in days
  cleanings: number[];                   // day indices where clean event happened
}

const PALETTE = [
  '#fbbf24', // amber-400
  '#22d3ee', // accent-400
  '#a78bfa',
  '#f472b6',
  '#34d399',
  '#fb923c',
  '#60a5fa',
  '#facc15',
  '#f87171',
  '#4ade80',
  '#c084fc',
  '#22c55e',
];

function buildFouling(): FoulingSeries[] {
  const N = 240;                          // days back
  return exchangers.map((ex, idx) => {
    const points: { t: number; rf: number }[] = [];
    const cleanings: number[] = [];
    let rf = 0.0001;
    const growth = (ex.Rf / Math.max(20, ex.daysSinceClean)) * 0.85;   // per-day
    let lastClean = -Math.round(between(40, 90));
    for (let t = 0; t < N; t += 1) {
      // Cleaning every ~mtbClean days backwards (with jitter).
      if (t - lastClean > ex.mtbClean + (rng() - 0.5) * 30 && t < N - ex.daysSinceClean) {
        rf = 0.00012;
        cleanings.push(t);
        lastClean = t;
      }
      // Asymptotic growth toward Rf cap.
      const cap = ex.RfMax;
      rf = rf + growth * (1 - rf / cap) + (rng() - 0.5) * 0.00002;
      rf = Math.max(0.0001, Math.min(cap, rf));
      points.push({ t, rf });
    }
    // The series should land near its current Rf at t=N-1.
    const last = points[N - 1].rf;
    const scale = ex.Rf / Math.max(1e-6, last);
    points.forEach((p) => {
      p.rf = Math.max(0.0001, Math.min(ex.RfMax, p.rf * scale));
    });
    return {
      id: ex.id,
      color: PALETTE[idx % PALETTE.length],
      points,
      cleanings,
    };
  });
}

export const foulingSeries: FoulingSeries[] = buildFouling();

// ---------------------------------------------------------------------------
// Cleaning Gantt schedule (next 26 weeks)
// ---------------------------------------------------------------------------
export interface GanttBar {
  exchangerId: string;
  startWeek: number;        // 0..26
  durationWeeks: number;    // 1..2
  priority: 'high' | 'med' | 'low';
  slackStart: number;       // earliest week
  slackEnd: number;         // latest week
}

function buildGantt(): GanttBar[] {
  const out: GanttBar[] = [];
  exchangers.forEach((ex) => {
    const weeksUntilClean = Math.max(
      1,
      Math.round((ex.mtbClean - ex.daysSinceClean) / 7),
    );
    const start = Math.min(25, Math.max(0, weeksUntilClean));
    const dur = ex.priority === 'high' ? 2 : 1;
    const slackStart = Math.max(0, start - 2);
    const slackEnd = Math.min(26, start + dur + 3);
    out.push({
      exchangerId: ex.id,
      startWeek: start,
      durationWeeks: dur,
      priority: ex.priority,
      slackStart,
      slackEnd,
    });
  });
  return out;
}

export const ganttBars: GanttBar[] = buildGantt();
export const NOW_WEEK = 0;
export const HORIZON_WEEKS = 26;

// ---------------------------------------------------------------------------
// Revenue waterfall
// ---------------------------------------------------------------------------
export interface WaterfallStep {
  label: string;
  value: number;            // USD; negative = cost / loss
  kind: 'loss' | 'recover' | 'cost' | 'net';
}

function buildWaterfall(): WaterfallStep[] {
  const sorted = [...exchangers].sort((a, b) => b.recoveryUsd - a.recoveryUsd);
  const top = sorted.slice(0, 6);
  const restRecovery = sorted.slice(6).reduce((a, e) => a + e.recoveryUsd, 0);
  const currentLoss = -totalRecovery * 1.05;
  const steps: WaterfallStep[] = [
    { label: 'Current loss', value: currentLoss, kind: 'loss' },
  ];
  top.forEach((e, i) => {
    steps.push({
      label: `Clean ${i + 1} · ${e.id}`,
      value: e.recoveryUsd,
      kind: 'recover',
    });
  });
  steps.push({
    label: `Cleans 7-12 (rest)`,
    value: restRecovery,
    kind: 'recover',
  });
  steps.push({ label: 'Cleaning cost', value: -scheduleCostUsd, kind: 'cost' });
  // Net is the running sum of everything above, but tagged as 'net'.
  const net = steps.reduce((a, s) => a + s.value, 0);
  steps.push({ label: 'Net $/yr saved', value: net, kind: 'net' });
  return steps;
}

export const waterfall: WaterfallStep[] = buildWaterfall();

// ---------------------------------------------------------------------------
// Constraint binding panel
// ---------------------------------------------------------------------------
export interface ConstraintRow {
  id: string;
  label: string;
  detail: string;
  bindingPct: number;       // 0..1, how tight
  shadowUsd: number;        // dual / $ per unit relaxed
  type: 'crew' | 'moc' | 'ride-through' | 'turnaround';
  status: 'binding' | 'tight' | 'slack';
}

export const constraints: ConstraintRow[] = [
  {
    id: 'crew',
    label: 'Crew availability',
    detail: '2 boilermaker crews · max 1 hot-cleaning per week',
    bindingPct: 0.96,
    shadowUsd: 41_500,
    type: 'crew',
    status: 'binding',
  },
  {
    id: 'moc-iso',
    label: 'Exchanger isolation MOC',
    detail: 'Block-valve isolation requires PHA review · 14d lead',
    bindingPct: 0.84,
    shadowUsd: 18_200,
    type: 'moc',
    status: 'binding',
  },
  {
    id: 'ride',
    label: 'Downstream ride-through',
    detail: 'CDU furnace inlet must hold > 215 °C during clean',
    bindingPct: 0.78,
    shadowUsd: 9_800,
    type: 'ride-through',
    status: 'tight',
  },
  {
    id: 'ta',
    label: 'Refinery turnaround alignment',
    detail: 'CDU TA window 2026-Q3 · 4 cleans deferred into TA',
    bindingPct: 0.62,
    shadowUsd: 5_200,
    type: 'turnaround',
    status: 'tight',
  },
  {
    id: 'crew-ot',
    label: 'Crew overtime cap',
    detail: 'Max 12 hot-cleans/quarter w/o contractor surge',
    bindingPct: 0.41,
    shadowUsd: 1_400,
    type: 'crew',
    status: 'slack',
  },
];

// ---------------------------------------------------------------------------
// Status / palette helpers
// ---------------------------------------------------------------------------
export function priorityColor(p: 'high' | 'med' | 'low'): string {
  if (p === 'high') return '#ef4444';
  if (p === 'med') return '#fbbf24';
  return '#22d3ee';
}

export function foulingTint(rf: number, rfMax: number): string {
  const t = Math.max(0, Math.min(1, rf / rfMax));
  // Clean (cyan) -> amber -> red
  if (t < 0.5) {
    const tt = t / 0.5;
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
    return `rgb(${lerp(0x22, 0xfb)},${lerp(0xd3, 0xbf)},${lerp(0xee, 0x24)})`;
  }
  const tt = (t - 0.5) / 0.5;
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
  return `rgb(${lerp(0xfb, 0xef)},${lerp(0xbf, 0x44)},${lerp(0x24, 0x44)})`;
}

export function statusColor(s: ConstraintRow['status']): string {
  if (s === 'binding') return '#ef4444';
  if (s === 'tight') return '#fbbf24';
  return '#22d3ee';
}

export const fmtUsd = (v: number): string => {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${v < 0 ? '-' : ''}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${v < 0 ? '-' : ''}$${(abs / 1_000).toFixed(0)}k`;
  return `${v < 0 ? '-' : ''}$${abs.toFixed(0)}`;
};
