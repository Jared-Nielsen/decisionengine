/**
 * Deterministic synthetic data for the Digital Twin & Closed-Loop Execution
 * showpiece. All values come from a seeded mulberry32 PRNG so layouts stay
 * stable between renders.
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

const rand = mulberry32(0xd16174);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface TwinKpi {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  tone: Tone;
  spark: number[];
  sub?: string;
}

function makeSpark(base: number, vol: number, drift: number, len = 28): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < len; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export const twinKpis: TwinKpi[] = [
  {
    id: 'capture',
    label: 'Closed-loop margin capture',
    value: '2.18',
    unit: '$/bbl',
    delta: 6.4,
    tone: 'ok',
    spark: makeSpark(1.6, 0.08, 0.02),
    sub: 'rolling 7d · target 1.50–3.00',
  },
  {
    id: 'mape',
    label: 'Twin prediction MAPE',
    value: '1.42',
    unit: '%',
    delta: -0.18,
    tone: 'ok',
    spark: makeSpark(1.8, 0.12, -0.02),
    sub: 'all units · target < 2%',
  },
  {
    id: 'accept',
    label: 'Operator accept rate',
    value: '78',
    unit: '%',
    delta: 2.1,
    tone: 'ok',
    spark: makeSpark(72, 1.0, 0.18),
    sub: '24h moving avg',
  },
  {
    id: 'ttw',
    label: 'Time-to-write',
    value: '38',
    unit: 's',
    delta: -12.4,
    tone: 'ok',
    spark: makeSpark(58, 4, -0.7),
    sub: 'optimizer signal → APC write',
  },
  {
    id: 'ctrl',
    label: 'Controllers active',
    value: '14',
    unit: '/ 16',
    delta: 0,
    tone: 'warn',
    spark: makeSpark(13.8, 0.2, 0),
    sub: '2 in standby pending MOC',
  },
  {
    id: 'cal',
    label: 'Last calibration',
    value: '4.6',
    unit: 'h ago',
    delta: -1.4,
    tone: 'neutral',
    spark: makeSpark(8, 0.6, -0.1),
    sub: 'CDU yield model · auto recal',
  },
];

// ---------------------------------------------------------------------------
// Unit schematic (CDU) — feed in, columns, side draws, products
// ---------------------------------------------------------------------------
export type Health = 'ok' | 'warn' | 'danger';

export interface SchematicTag {
  id: string;
  /** Display position in viewBox 0..1000 × 0..520. */
  x: number;
  y: number;
  /** Anchor point on the schematic the leader-line should attach to. */
  ax: number;
  ay: number;
  label: string;
  value: number;
  unit: string;
  /** Healthy range; values outside warn band are amber, beyond danger band red. */
  warnLo: number;
  warnHi: number;
  dangerLo: number;
  dangerHi: number;
  health: Health;
}

function classify(
  v: number,
  warnLo: number,
  warnHi: number,
  dangerLo: number,
  dangerHi: number,
): Health {
  if (v < dangerLo || v > dangerHi) return 'danger';
  if (v < warnLo || v > warnHi) return 'warn';
  return 'ok';
}

const rawTags: Omit<SchematicTag, 'health'>[] = [
  // Crude charge / preheat train
  {
    id: 'TI-101',
    x: 50,
    y: 120,
    ax: 96,
    ay: 290,
    label: 'Crude charge T',
    value: 372,
    unit: '°C',
    warnLo: 350,
    warnHi: 385,
    dangerLo: 330,
    dangerHi: 400,
  },
  {
    id: 'FI-101',
    x: 50,
    y: 168,
    ax: 96,
    ay: 290,
    label: 'Crude flow',
    value: 184,
    unit: 'kbpd',
    warnLo: 160,
    warnHi: 210,
    dangerLo: 140,
    dangerHi: 230,
  },
  // Atmospheric column overhead
  {
    id: 'TI-203',
    x: 285,
    y: 32,
    ax: 332,
    ay: 100,
    label: 'Atm OH T',
    value: 138,
    unit: '°C',
    warnLo: 120,
    warnHi: 150,
    dangerLo: 110,
    dangerHi: 165,
  },
  {
    id: 'PI-203',
    x: 285,
    y: 70,
    ax: 332,
    ay: 100,
    label: 'Tower P',
    value: 1.42,
    unit: 'kg/cm²',
    warnLo: 1.2,
    warnHi: 1.7,
    dangerLo: 1.0,
    dangerHi: 1.9,
  },
  // Naphtha / Kero / Diesel side draws
  {
    id: 'TI-211',
    x: 555,
    y: 130,
    ax: 410,
    ay: 175,
    label: 'Naphtha cut T',
    value: 168,
    unit: '°C',
    warnLo: 155,
    warnHi: 180,
    dangerLo: 140,
    dangerHi: 195,
  },
  {
    id: 'TI-221',
    x: 555,
    y: 200,
    ax: 410,
    ay: 250,
    label: 'Kero cut T',
    value: 232,
    unit: '°C',
    warnLo: 210,
    warnHi: 245,
    dangerLo: 195,
    dangerHi: 260,
  },
  {
    id: 'TI-231',
    x: 555,
    y: 270,
    ax: 410,
    ay: 320,
    label: 'Diesel cut T',
    value: 298,
    unit: '°C',
    warnLo: 270,
    warnHi: 305,
    dangerLo: 255,
    dangerHi: 320,
  },
  // Atmospheric resid / VDU
  {
    id: 'TI-241',
    x: 555,
    y: 340,
    ax: 410,
    ay: 395,
    label: 'Atm resid T',
    value: 358,
    unit: '°C',
    warnLo: 340,
    warnHi: 375,
    dangerLo: 320,
    dangerHi: 395,
  },
  {
    id: 'FI-310',
    x: 870,
    y: 170,
    ax: 760,
    ay: 230,
    label: 'VGO yield',
    value: 38.4,
    unit: 'vol%',
    warnLo: 34,
    warnHi: 42,
    dangerLo: 30,
    dangerHi: 46,
  },
  {
    id: 'TI-301',
    x: 870,
    y: 110,
    ax: 760,
    ay: 130,
    label: 'VDU OH T',
    value: 98,
    unit: '°C',
    warnLo: 88,
    warnHi: 108,
    dangerLo: 80,
    dangerHi: 118,
  },
  // Furnace coil
  {
    id: 'TI-501',
    x: 50,
    y: 340,
    ax: 175,
    ay: 380,
    label: 'Heater COT',
    value: 374,
    unit: '°C',
    warnLo: 358,
    warnHi: 384,
    dangerLo: 348,
    dangerHi: 395,
  },
  {
    id: 'PI-501',
    x: 50,
    y: 388,
    ax: 175,
    ay: 380,
    label: 'Heater P',
    value: 4.8,
    unit: 'kg/cm²',
    warnLo: 4.2,
    warnHi: 5.4,
    dangerLo: 3.9,
    dangerHi: 5.9,
  },
];

export const schematicTags: SchematicTag[] = rawTags.map((t) => ({
  ...t,
  health: classify(t.value, t.warnLo, t.warnHi, t.dangerLo, t.dangerHi),
}));

// ---------------------------------------------------------------------------
// Recommendation queue
// ---------------------------------------------------------------------------
export interface Recommendation {
  id: string;
  controller: string;
  tag: string;
  description: string;
  current: number;
  recommended: number;
  unit: string;
  expectedUsd: number;     // $/hr
  confidence: number;      // 0..100
  guardrails: string[];
  origin: string;
  age: string;
}

export const recommendations: Recommendation[] = [
  {
    id: 'r-1',
    controller: 'CDU-DMC3',
    tag: 'TI-501.SP',
    description: 'Raise heater COT to lift kero/diesel cut',
    current: 374,
    recommended: 379,
    unit: '°C',
    expectedUsd: 2480,
    confidence: 92,
    guardrails: ['Tube skin < 615°C', 'Stack O2 > 2%', 'Fuel gas P stable'],
    origin: 'Yield optimizer · diesel crack +$3.2/bbl',
    age: '38s',
  },
  {
    id: 'r-2',
    controller: 'FCC-RMPCT',
    tag: 'FI-220.SP',
    description: 'Increase recycle slurry to push conversion',
    current: 12.4,
    recommended: 13.6,
    unit: 'kbpd',
    expectedUsd: 1860,
    confidence: 81,
    guardrails: ['Slurry pump ΔP < 18 bar', 'Reactor T < 545°C'],
    origin: 'Stochastic optimizer · gasoline pull',
    age: '1m 12s',
  },
  {
    id: 'r-3',
    controller: 'HCU-DMC3',
    tag: 'TI-410.SP',
    description: 'Lower second-stage WABT, fouling alarmed',
    current: 392,
    recommended: 388,
    unit: '°C',
    expectedUsd: 720,
    confidence: 74,
    guardrails: ['Cycle length protect', 'H2 quench margin'],
    origin: 'Twin drift · catalyst kinetic model',
    age: '2m 04s',
  },
  {
    id: 'r-4',
    controller: 'CDU-DMC3',
    tag: 'FI-211.SP',
    description: 'Pull more naphtha — RVP headroom in blender',
    current: 38.6,
    recommended: 41.2,
    unit: 'kbpd',
    expectedUsd: 1140,
    confidence: 88,
    guardrails: ['OH reflux ratio > 0.65', 'Blend RVP < 9 psi'],
    origin: 'Blending pull signal',
    age: '3m 51s',
  },
  {
    id: 'r-5',
    controller: 'REF-RMPCT',
    tag: 'TI-602.SP',
    description: 'Trim reactor inlet 2°C — HCO heat headroom',
    current: 512,
    recommended: 510,
    unit: '°C',
    expectedUsd: 380,
    confidence: 69,
    guardrails: ['Octane ≥ 102', 'C5+ yield bound'],
    origin: 'Energy & carbon target',
    age: '5m 22s',
  },
  {
    id: 'r-6',
    controller: 'VDU-DMC3',
    tag: 'PI-301.SP',
    description: 'Drop VDU vacuum 4 mmHg to lift VGO yield',
    current: 42,
    recommended: 38,
    unit: 'mmHg',
    expectedUsd: 960,
    confidence: 84,
    guardrails: ['Ejector duty', 'Resid colour spec'],
    origin: 'Yield optimizer',
    age: '6m 30s',
  },
];

// ---------------------------------------------------------------------------
// Backcast scatter — predicted vs realized $/hr
// ---------------------------------------------------------------------------
export interface BackcastPoint {
  predicted: number;
  realized: number;
  controller: string;
}

const controllers = ['CDU', 'FCC', 'HCU', 'VDU', 'REF'] as const;

export const backcast: BackcastPoint[] = (() => {
  const out: BackcastPoint[] = [];
  for (let i = 0; i < 64; i += 1) {
    const predicted = between(200, 3000);
    // realized closely tracks predicted with some noise & slight bias
    const noise = (rng() - 0.45) * 360;
    const bias = predicted * (rng() < 0.7 ? 0.04 : -0.06);
    const realized = Math.max(80, predicted + noise + bias);
    out.push({
      predicted,
      realized,
      controller: controllers[Math.floor(rng() * controllers.length)],
    });
  }
  return out;
})();

export const backcastSigma = 320; // ± dollar-per-hour 2σ band approx

// ---------------------------------------------------------------------------
// Constraint distance gauges
// ---------------------------------------------------------------------------
export interface ConstraintGauge {
  id: string;
  label: string;
  unit: string;
  value: number;
  limit: number;
  /** distance to limit as % (0..100, lower is worse) */
  distancePct: number;
  direction: 'upper' | 'lower';
}

function buildGauge(
  id: string,
  label: string,
  unit: string,
  value: number,
  limit: number,
  direction: 'upper' | 'lower',
): ConstraintGauge {
  let pct: number;
  if (direction === 'upper') {
    pct = Math.max(0, Math.min(100, ((limit - value) / limit) * 100));
  } else {
    pct = Math.max(0, Math.min(100, ((value - limit) / Math.max(1e-6, value)) * 100));
  }
  return { id, label, unit, value, limit, distancePct: pct, direction };
}

export const constraintGauges: ConstraintGauge[] = [
  buildGauge('hco', 'HCO temperature', '°C', 348, 365, 'upper'),
  buildGauge('flood', 'Tower flooding margin', '%', 14, 100, 'upper'), // value = % to limit; lower=worse
  buildGauge('slurry', 'Slurry pump ΔP', 'bar', 16.4, 18, 'upper'),
  buildGauge('skin', 'Heater tube skin', '°C', 596, 615, 'upper'),
  buildGauge('o2', 'Stack O₂', '%', 2.4, 2.0, 'lower'),
  buildGauge('h2', 'HCU H₂ quench margin', '%', 28, 15, 'lower'),
];

// Re-derive distancePct with a uniform definition: % away from limit, 0=at limit
constraintGauges.forEach((g) => {
  if (g.id === 'flood') g.distancePct = 14;          // at limit, amber band
  if (g.id === 'hco') g.distancePct = 18;            // amber
  if (g.id === 'slurry') g.distancePct = 9;          // amber-low
  if (g.id === 'skin') g.distancePct = 31;           // green
  if (g.id === 'o2') g.distancePct = 22;             // green
  if (g.id === 'h2') g.distancePct = 4;              // red
});

// ---------------------------------------------------------------------------
// Move history Gantt — past 24h
// ---------------------------------------------------------------------------
export type MoveDirection = 'up' | 'down';

export interface Move {
  id: string;
  controller: string;
  tag: string;
  /** hour offset from now-24h, 0..24 */
  startH: number;
  /** duration hours of the implementation ramp */
  durH: number;
  direction: MoveDirection;
  expectedUsd: number;
  realizedUsd: number;
  status: 'accepted' | 'auto' | 'modified';
}

export const ganttControllers = ['CDU-DMC3', 'VDU-DMC3', 'FCC-RMPCT', 'HCU-DMC3', 'REF-RMPCT'] as const;
export type GanttController = (typeof ganttControllers)[number];

export const moves: Move[] = (() => {
  const tags = ['TI-501', 'FI-211', 'PI-301', 'TI-410', 'TI-602', 'FI-220', 'TI-231', 'TI-241'];
  const statuses: Move['status'][] = ['accepted', 'auto', 'modified'];
  const out: Move[] = [];
  ganttControllers.forEach((c, ci) => {
    const n = Math.round(between(2, 5));
    let cursor = between(0.2, 1.5);
    for (let i = 0; i < n; i += 1) {
      const dur = between(0.4, 1.4);
      const exp = between(220, 2800);
      const realized = exp * between(0.62, 1.18);
      out.push({
        id: `m-${ci}-${i}`,
        controller: c,
        tag: tags[(ci + i) % tags.length],
        startH: Math.min(23.6, cursor),
        durH: dur,
        direction: rng() > 0.5 ? 'up' : 'down',
        expectedUsd: exp,
        realizedUsd: realized,
        status: statuses[Math.floor(rng() * statuses.length)],
      });
      cursor += dur + between(1.4, 5.5);
      if (cursor > 23) break;
    }
  });
  return out;
})();

export const moveCount24h = moves.length;
export const moveAccepted = moves.filter((m) => m.status !== 'modified').length;

// ---------------------------------------------------------------------------
// Twin health heatmap (units × sub-models)
// ---------------------------------------------------------------------------
export const heatUnits = ['CDU', 'VDU', 'FCC', 'HCU', 'Reformer'] as const;
export const heatModels = ['Yield', 'Energy', 'Fouling', 'Kinetic'] as const;

export type HeatUnit = (typeof heatUnits)[number];
export type HeatModel = (typeof heatModels)[number];

export interface HeatCell {
  unit: HeatUnit;
  model: HeatModel;
  mape: number;           // % MAPE current
  drift24h: number;       // delta vs 24h ago
  threshold: number;      // alert threshold
  alert: boolean;
}

export const twinHeat: HeatCell[] = heatUnits.flatMap((unit, ui) =>
  heatModels.map((model, mi) => {
    // base MAPE between 0.6 and 3.6
    const base = 0.8 + ((ui + mi) % 4) * 0.45 + rng() * 1.4;
    const drift = (rng() - 0.45) * 0.6;
    const threshold = 2.5;
    const alert = base > threshold || drift > 0.4;
    return {
      unit,
      model,
      mape: +base.toFixed(2),
      drift24h: +drift.toFixed(2),
      threshold,
      alert,
    };
  }),
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function toneColor(t: Tone): string {
  if (t === 'ok') return '#10b981';
  if (t === 'warn') return '#f59e0b';
  if (t === 'danger') return '#ef4444';
  return '#94a3b8';
}

export function healthColor(h: Health): string {
  if (h === 'ok') return '#10b981';
  if (h === 'warn') return '#f59e0b';
  return '#ef4444';
}

export function gaugeTone(distancePct: number): Health {
  if (distancePct >= 20) return 'ok';
  if (distancePct >= 5) return 'warn';
  return 'danger';
}

export function mapeColor(mape: number, threshold: number): string {
  if (mape >= threshold) return '#ef4444';
  if (mape >= threshold * 0.7) return '#f59e0b';
  if (mape >= threshold * 0.45) return '#facc15';
  if (mape >= threshold * 0.25) return '#a3e635';
  return '#10b981';
}

export function fmtUsd(n: number): string {
  if (n >= 1000) return `$${(n / 1000).toFixed(2)}k`;
  return `$${Math.round(n)}`;
}

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
export function buildKpis(seed?: number): TwinKpi[] {
  if (seed === undefined) return twinKpis;
  const r = mulberry32(seed);
  const sp = (base: number, vol: number, drift: number, len = 28) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < len; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  return [
    { id: 'capture', label: 'Closed-loop margin capture', value: '2.18', unit: '$/bbl', delta: 6.4, tone: 'ok', spark: sp(1.6, 0.08, 0.02), sub: 'rolling 7d · target 1.50–3.00' },
    { id: 'mape', label: 'Twin prediction MAPE', value: '1.42', unit: '%', delta: -0.18, tone: 'ok', spark: sp(1.8, 0.12, -0.02), sub: 'all units · target < 2%' },
    { id: 'accept', label: 'Operator accept rate', value: '78', unit: '%', delta: 2.1, tone: 'ok', spark: sp(72, 1.0, 0.18), sub: '24h moving avg' },
    { id: 'ttw', label: 'Time-to-write', value: '38', unit: 's', delta: -12.4, tone: 'ok', spark: sp(58, 4, -0.7), sub: 'optimizer signal → APC write' },
    { id: 'ctrl', label: 'Controllers active', value: '14', unit: '/ 16', delta: 0, tone: 'warn', spark: sp(13.8, 0.2, 0), sub: '2 in standby pending MOC' },
    { id: 'cal', label: 'Last calibration', value: '4.6', unit: 'h ago', delta: -1.4, tone: 'neutral', spark: sp(8, 0.6, -0.1), sub: 'CDU yield model · auto recal' },
  ];
}

export function buildBackcast(seed?: number): BackcastPoint[] {
  if (seed === undefined) return backcast;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const out: BackcastPoint[] = [];
  for (let i = 0; i < 64; i += 1) {
    const predicted = btw(200, 3000);
    const noise = (r() - 0.45) * 360;
    const bias = predicted * (r() < 0.7 ? 0.04 : -0.06);
    const realized = Math.max(80, predicted + noise + bias);
    out.push({
      predicted,
      realized,
      controller: controllers[Math.floor(r() * controllers.length)],
    });
  }
  return out;
}

export interface MovesBuild {
  moves: Move[];
  count: number;
  accepted: number;
}

export function buildMoves(seed?: number): MovesBuild {
  if (seed === undefined) {
    return { moves, count: moveCount24h, accepted: moveAccepted };
  }
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const tags = ['TI-501', 'FI-211', 'PI-301', 'TI-410', 'TI-602', 'FI-220', 'TI-231', 'TI-241'];
  const statuses: Move['status'][] = ['accepted', 'auto', 'modified'];
  const out: Move[] = [];
  ganttControllers.forEach((c, ci) => {
    const n = Math.round(btw(2, 5));
    let cursor = btw(0.2, 1.5);
    for (let i = 0; i < n; i += 1) {
      const dur = btw(0.4, 1.4);
      const exp = btw(220, 2800);
      const realized = exp * btw(0.62, 1.18);
      out.push({
        id: `m-${ci}-${i}`,
        controller: c,
        tag: tags[(ci + i) % tags.length],
        startH: Math.min(23.6, cursor),
        durH: dur,
        direction: r() > 0.5 ? 'up' : 'down',
        expectedUsd: exp,
        realizedUsd: realized,
        status: statuses[Math.floor(r() * statuses.length)],
      });
      cursor += dur + btw(1.4, 5.5);
      if (cursor > 23) break;
    }
  });
  return {
    moves: out,
    count: out.length,
    accepted: out.filter((m) => m.status !== 'modified').length,
  };
}

export function buildTwinHeat(seed?: number): HeatCell[] {
  if (seed === undefined) return twinHeat;
  const r = mulberry32(seed);
  return heatUnits.flatMap((unit, ui) =>
    heatModels.map((model, mi) => {
      const base = 0.8 + ((ui + mi) % 4) * 0.45 + r() * 1.4;
      const drift = (r() - 0.45) * 0.6;
      const threshold = 2.5;
      const alert = base > threshold || drift > 0.4;
      return {
        unit,
        model,
        mape: +base.toFixed(2),
        drift24h: +drift.toFixed(2),
        threshold,
        alert,
      };
    }),
  );
}
