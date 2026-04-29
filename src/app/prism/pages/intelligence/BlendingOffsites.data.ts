// Deterministic seeded data generators for the Blending & Offsites page.
// All numbers are synthesized from a small mulberry32 PRNG so the UI is
// stable across renders without any chart libraries.

export type Rng = () => number;

export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r = (a: number, b: number, rand: Rng) => a + (b - a) * rand();

// ---------- Components ---------------------------------------------------

export interface Component {
  id: string;
  name: string;
  short: string;
  ron: number; // research octane
  mon: number; // motor octane
  rvp: number; // psi
  sulfur: number; // ppm
  density: number; // kg/m3
  benzene: number; // vol %
  aromatic: number; // vol %
  olefin: number; // vol %
  cost: number; // $/bbl
  available: number; // bbl on hand
}

export const components: Component[] = [
  {
    id: 'reformate',
    name: 'Reformate',
    short: 'REF',
    ron: 99.5, mon: 88.4, rvp: 3.2, sulfur: 1, density: 808,
    benzene: 4.8, aromatic: 64, olefin: 1.2, cost: 92.4, available: 84_000,
  },
  {
    id: 'fcc',
    name: 'FCC Gasoline',
    short: 'FCC',
    ron: 91.8, mon: 80.3, rvp: 8.4, sulfur: 26, density: 740,
    benzene: 0.9, aromatic: 28, olefin: 21, cost: 81.7, available: 142_000,
  },
  {
    id: 'alky',
    name: 'Alkylate',
    short: 'ALK',
    ron: 95.0, mon: 92.7, rvp: 4.8, sulfur: 1, density: 706,
    benzene: 0.0, aromatic: 1, olefin: 0.5, cost: 104.2, available: 56_000,
  },
  {
    id: 'lsr',
    name: 'Light Naphtha (LSR)',
    short: 'LSR',
    ron: 70.4, mon: 68.9, rvp: 12.6, sulfur: 4, density: 660,
    benzene: 0.4, aromatic: 4, olefin: 1.0, cost: 74.5, available: 38_000,
  },
  {
    id: 'butane',
    name: 'n-Butane',
    short: 'BUT',
    ron: 93.8, mon: 89.6, rvp: 52.0, sulfur: 0, density: 584,
    benzene: 0, aromatic: 0, olefin: 0, cost: 62.0, available: 18_000,
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    short: 'ETH',
    ron: 109, mon: 90, rvp: 18.0, sulfur: 0, density: 789,
    benzene: 0, aromatic: 0, olefin: 0, cost: 95.5, available: 22_000,
  },
  {
    id: 'isomerate',
    name: 'Isomerate',
    short: 'ISO',
    ron: 87.5, mon: 84.0, rvp: 13.5, sulfur: 1, density: 645,
    benzene: 0.2, aromatic: 2, olefin: 0.4, cost: 88.0, available: 31_000,
  },
  {
    id: 'hcn',
    name: 'Heavy Cat Naphtha',
    short: 'HCN',
    ron: 94.0, mon: 82.5, rvp: 1.4, sulfur: 14, density: 815,
    benzene: 0.5, aromatic: 52, olefin: 9, cost: 86.0, available: 47_000,
  },
];

// ---------- Optimized recipe ---------------------------------------------

export interface RecipeSlice {
  componentId: string;
  pct: number; // share 0-1
}

export interface BlendSpec {
  product: string;
  ronMin: number;
  monMin: number;
  octaneMin: number; // (R+M)/2
  rvpMax: number;
  sulfurMax: number;
  benzeneMax: number;
  aromaticMax: number;
  olefinMax: number;
}

export const targetSpec: BlendSpec = {
  product: 'RBOB 87 Summer',
  ronMin: 91.0,
  monMin: 82.6,
  octaneMin: 87.0,
  rvpMax: 7.2,
  sulfurMax: 10,
  benzeneMax: 0.62,
  aromaticMax: 35,
  olefinMax: 18,
};

export const recipe: RecipeSlice[] = [
  { componentId: 'fcc', pct: 0.42 },
  { componentId: 'reformate', pct: 0.22 },
  { componentId: 'alky', pct: 0.16 },
  { componentId: 'isomerate', pct: 0.09 },
  { componentId: 'butane', pct: 0.04 },
  { componentId: 'ethanol', pct: 0.10 }, // E10 mandate
  { componentId: 'lsr', pct: 0.0 },
  { componentId: 'hcn', pct: 0.0 }, // discretionary
];

// Linear blending model — a deliberate simplification used for the prototype.
// RVP uses Reid-blend index; octane is volume-weighted (good enough for UI).
export interface PredictedProperties {
  ron: number;
  mon: number;
  octane: number;
  rvp: number;
  sulfur: number;
  benzene: number;
  aromatic: number;
  olefin: number;
  cost: number;
  density: number;
}

export function predict(slices: RecipeSlice[], comps: Component[] = components): PredictedProperties {
  const lookup = new Map(comps.map((c) => [c.id, c]));
  let ron = 0, mon = 0, sulfur = 0, benzene = 0, aromatic = 0, olefin = 0, cost = 0, density = 0;
  let rvpIdx = 0; // sum of c_i * RVP_i^1.25 (Chevron-style index)
  let total = 0;
  for (const s of slices) {
    const c = lookup.get(s.componentId);
    if (!c) continue;
    ron += c.ron * s.pct;
    mon += c.mon * s.pct;
    sulfur += c.sulfur * s.pct;
    benzene += c.benzene * s.pct;
    aromatic += c.aromatic * s.pct;
    olefin += c.olefin * s.pct;
    cost += c.cost * s.pct;
    density += c.density * s.pct;
    rvpIdx += s.pct * Math.pow(c.rvp, 1.25);
    total += s.pct;
  }
  const t = total || 1;
  return {
    ron: ron / t,
    mon: mon / t,
    octane: (ron + mon) / 2 / t,
    rvp: Math.pow(rvpIdx / t, 1 / 1.25),
    sulfur: sulfur / t,
    benzene: benzene / t,
    aromatic: aromatic / t,
    olefin: olefin / t,
    cost: cost / t,
    density: density / t,
  };
}

// ---------- KPIs and sparklines ------------------------------------------

export interface KpiPoint {
  label: string;
  value: string;
  unit?: string;
  trend: number[];
  delta: number; // signed % change
  tone: 'ok' | 'warn' | 'danger' | 'accent';
  hint: string;
}

function spark(seed: number, base: number, amp: number, n = 30): number[] {
  const rand = rng(seed);
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < n; i++) {
    v += (rand() - 0.5) * amp;
    v = Math.max(0, base + (v - base) * 0.85);
    out.push(v);
  }
  return out;
}

export const kpis: KpiPoint[] = [
  {
    label: 'Octane Giveaway',
    value: '0.21',
    unit: '(R+M)/2 above spec',
    trend: spark(11, 0.34, 0.05),
    delta: -18.6,
    tone: 'ok',
    hint: 'Volume-weighted excess octane vs sales spec, last 7 days',
  },
  {
    label: 'RVP Giveaway',
    value: '0.13',
    unit: 'psi below max',
    trend: spark(13, 0.28, 0.04),
    delta: -9.2,
    tone: 'ok',
    hint: 'Headroom to summer RVP cap — lower is better, 0 is optimal',
  },
  {
    label: 'Sulfur Margin',
    value: '3.1',
    unit: 'ppm to spec',
    trend: spark(17, 4.0, 0.5),
    delta: 4.4,
    tone: 'accent',
    hint: 'Average headroom against 10 ppm Tier-3 spec',
  },
  {
    label: 'Optimizer Hit-Rate',
    value: '94.7',
    unit: '% recipes solved < 30 s',
    trend: spark(19, 92, 1.5),
    delta: 1.8,
    tone: 'accent',
    hint: 'Share of recipes returning a feasible solve within 30 s SLA',
  },
  {
    label: '$/bbl Recovered',
    value: '$0.46',
    unit: 'vs last-period giveaway',
    trend: spark(23, 0.4, 0.05),
    delta: 12.1,
    tone: 'ok',
    hint: 'Margin captured back from giveaway reduction this month',
  },
  {
    label: 'Tank Utilization',
    value: '73',
    unit: '% live capacity',
    trend: spark(29, 71, 2),
    delta: 2.7,
    tone: 'warn',
    hint: 'Composite tank fill across gasoline, distillate, jet pools',
  },
];

// ---------- Tank farm ----------------------------------------------------

export type TankProduct = 'crude' | 'gasoline' | 'diesel' | 'jet' | 'distillate' | 'intermediate';

export interface Tank {
  id: string;
  product: TankProduct;
  capacity: number; // bbl
  level: number; // 0-1
  flowIn: number; // bbl/h
  flowOut: number; // bbl/h
  certReady: boolean;
  notes?: string;
}

export function buildTanks(seed = 7): Tank[] {
  const rand = rng(seed);
  const products: TankProduct[] = ['crude', 'gasoline', 'diesel', 'jet', 'distillate', 'intermediate'];
  const tanks: Tank[] = [];
  for (let i = 0; i < 16; i++) {
    const product = products[i % products.length];
    const capacity = Math.round(r(80, 480, rand) * 1000);
    const level = +r(0.18, 0.94, rand).toFixed(2);
    const flowIn = rand() > 0.6 ? Math.round(r(0, 6500, rand)) : 0;
    const flowOut = rand() > 0.55 ? Math.round(r(0, 5800, rand)) : 0;
    tanks.push({
      id: `T-${(101 + i).toString()}`,
      product,
      capacity,
      level,
      flowIn,
      flowOut,
      certReady: rand() > 0.55 && product !== 'crude' && product !== 'intermediate',
      notes: rand() > 0.85 ? 'sample pulled' : undefined,
    });
  }
  return tanks;
}

// ---------- Movement timeline -------------------------------------------

export interface Movement {
  id: string;
  line: string;
  start: number; // hours from now (0-24)
  end: number;
  product: string;
  rate: number; // bbl/h
  source: string;
  destination: string;
  status: 'scheduled' | 'active' | 'queued';
}

export const lines = [
  'Pipeline 6"',
  'Pipeline 12"',
  'Pump P-201',
  'Pump P-202',
  'Pump P-305',
  'Header H-A',
  'Header H-B',
  'Marine Berth 1',
];

export function buildMovements(seed = 31): Movement[] {
  const rand = rng(seed);
  const products = ['RBOB 87', 'RBOB 91', 'ULSD #2', 'Jet A', 'Crude WTI', 'Alkylate', 'Reformate'];
  const sources = ['T-101', 'T-104', 'T-110', 'T-114', 'FCC Rundown', 'CDU-1 Rundown', 'Reformer'];
  const dests = ['T-103', 'T-107', 'T-112', 'Berth 1', 'Pipeline TX', 'Truck Rack', 'Blender BL-2'];
  const out: Movement[] = [];
  for (let i = 0; i < 14; i++) {
    const start = +r(0, 22, rand).toFixed(1);
    const dur = +r(1.2, 4.8, rand).toFixed(1);
    const status: Movement['status'] = start < 1 ? 'active' : rand() > 0.7 ? 'queued' : 'scheduled';
    out.push({
      id: `M-${500 + i}`,
      line: lines[i % lines.length],
      start,
      end: Math.min(24, start + dur),
      product: products[Math.floor(rand() * products.length)],
      rate: Math.round(r(1500, 6500, rand)),
      source: sources[Math.floor(rand() * sources.length)],
      destination: dests[Math.floor(rand() * dests.length)],
      status,
    });
  }
  return out.sort((a, b) => a.start - b.start);
}

// ---------- Giveaway trend (30 days) ------------------------------------

export interface TrendSeries {
  octane: number[];
  rvp: number[];
  sulfur: number[]; // headroom ppm
}

export function buildTrend(seed = 51, days = 30): TrendSeries {
  const ro = rng(seed);
  const rr = rng(seed + 1);
  const rs = rng(seed + 2);
  const octane: number[] = [];
  const rvpArr: number[] = [];
  const sulfur: number[] = [];
  let o = 0.45, p = 0.32, s = 4.2;
  for (let i = 0; i < days; i++) {
    o += (ro() - 0.55) * 0.05; o = Math.max(0.05, Math.min(0.85, o));
    p += (rr() - 0.55) * 0.04; p = Math.max(0.05, Math.min(0.7, p));
    s += (rs() - 0.5) * 0.6; s = Math.max(0.5, Math.min(8, s));
    octane.push(+o.toFixed(3));
    rvpArr.push(+p.toFixed(3));
    sulfur.push(+s.toFixed(2));
  }
  return { octane, rvp: rvpArr, sulfur };
}

// ---------- Spec violation forecast --------------------------------------

export interface SpecCell {
  grade: string;
  day: number; // 0..6
  margin: number; // negative = violation risk
  risk: number; // 0..1
}

export const grades = ['RBOB 87 Sum', 'RBOB 91 Sum', 'CBOB 87', 'ULSD #2', 'Jet A', 'No.6 FO'];

export function buildForecast(seed = 73): SpecCell[] {
  const rand = rng(seed);
  const cells: SpecCell[] = [];
  for (let g = 0; g < grades.length; g++) {
    let bias = (rand() - 0.5) * 0.6;
    for (let d = 0; d < 7; d++) {
      bias += (rand() - 0.5) * 0.15;
      const margin = +(0.45 + bias + (rand() - 0.5) * 0.4).toFixed(2);
      const risk = Math.max(0, Math.min(1, 0.4 - margin));
      cells.push({ grade: grades[g], day: d, margin, risk });
    }
  }
  return cells;
}

export const formatBbl = (n: number) => {
  if (n >= 1000) return `${(n / 1000).toFixed(0)}k`;
  return `${Math.round(n)}`;
};
