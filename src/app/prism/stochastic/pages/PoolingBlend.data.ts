// Deterministic seeded data generators for the Pooling Problem prototype.
// The pooling problem is the classic non-linear blending headache: you have
// quality-bearing source streams that have to flow through intermediate
// pools (whose blended qualities are themselves variables) before being sent
// to finished products. The composition of the pool depends on the flows in
// and the qualities going out depend on the composition — that is the
// bilinear coupling that makes the problem non-convex.
//
// We synthesise a realistic-looking solve using mulberry32 so the UI is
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

// ---------- Sources, pools, products -------------------------------------

export type SourceId =
  | 'reformate'
  | 'fcc'
  | 'alky'
  | 'lsr'
  | 'butane'
  | 'ethanol';

export type PoolId = 'premium' | 'midgrade' | 'regular';
export type ProductId = 'rbob93' | 'rbob91' | 'rbob89' | 'rbob87';

export interface Source {
  id: SourceId;
  name: string;
  short: string;
  octane: number; // (R+M)/2
  rvp: number; // psi
  sulfur: number; // ppm
  benzene: number; // vol %
  cost: number; // $/bbl
  available: number; // bbl/d
}

// Source qualities are tuned to span the spec'd scales:
//   octane 87..93, RVP 6.5..14, S 5..30 ppm.
export const sources: Source[] = [
  {
    id: 'reformate',
    name: 'Reformate',
    short: 'REF',
    octane: 93.0,
    rvp: 6.6,
    sulfur: 5,
    benzene: 4.6,
    cost: 92.4,
    available: 28_500,
  },
  {
    id: 'fcc',
    name: 'FCC Gasoline',
    short: 'FCC',
    octane: 88.4,
    rvp: 8.4,
    sulfur: 28,
    benzene: 0.9,
    cost: 81.7,
    available: 36_000,
  },
  {
    id: 'alky',
    name: 'Alkylate',
    short: 'ALK',
    octane: 92.7,
    rvp: 7.0,
    sulfur: 6,
    benzene: 0.0,
    cost: 104.2,
    available: 18_000,
  },
  {
    id: 'lsr',
    name: 'Light Naphtha (LSR)',
    short: 'LSR',
    octane: 87.2,
    rvp: 12.6,
    sulfur: 14,
    benzene: 0.4,
    cost: 74.5,
    available: 9_500,
  },
  {
    id: 'butane',
    name: 'n-Butane',
    short: 'BUT',
    octane: 91.5,
    rvp: 13.8,
    sulfur: 8,
    benzene: 0.0,
    cost: 62.0,
    available: 5_200,
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    short: 'ETH',
    octane: 92.6,
    rvp: 11.0,
    sulfur: 5,
    benzene: 0.0,
    cost: 95.5,
    available: 7_800,
  },
];

export interface Pool {
  id: PoolId;
  name: string;
  short: string;
  // Converged pool qualities (mass-weighted).
  octane: number;
  rvp: number;
  sulfur: number;
  benzene: number;
  totalFlow: number; // bbl/d
}

export interface Product {
  id: ProductId;
  name: string;
  short: string;
  // Spec targets (gasoline grade structure).
  octaneMin: number;
  rvpMax: number;
  sulfurMax: number;
  benzeneMax: number;
  t50Max: number;
  t90Max: number;
  // Realised solve outputs.
  octane: number;
  rvp: number;
  sulfur: number;
  benzene: number;
  t50: number;
  t90: number;
  flow: number; // bbl/d
  price: number; // $/bbl
}

// ---------- Source -> Pool flows -----------------------------------------

export interface SourcePoolFlow {
  source: SourceId;
  pool: PoolId;
  flow: number; // bbl/d
}

// Premium gets the high-octane streams; regular gets the cheap streams;
// midgrade pulls from both.
export const sourceToPool: SourcePoolFlow[] = [
  // Reformate: heavy into premium and midgrade.
  { source: 'reformate', pool: 'premium', flow: 14_800 },
  { source: 'reformate', pool: 'midgrade', flow: 9_400 },
  { source: 'reformate', pool: 'regular', flow: 3_900 },
  // FCC: bulk of regular and midgrade.
  { source: 'fcc', pool: 'premium', flow: 4_600 },
  { source: 'fcc', pool: 'midgrade', flow: 12_800 },
  { source: 'fcc', pool: 'regular', flow: 17_200 },
  // Alkylate: octane premium driver.
  { source: 'alky', pool: 'premium', flow: 9_800 },
  { source: 'alky', pool: 'midgrade', flow: 5_200 },
  { source: 'alky', pool: 'regular', flow: 2_600 },
  // LSR: regular only (low octane).
  { source: 'lsr', pool: 'midgrade', flow: 1_400 },
  { source: 'lsr', pool: 'regular', flow: 7_500 },
  // Butane: small, vapor-pressure tuner (winter).
  { source: 'butane', pool: 'premium', flow: 800 },
  { source: 'butane', pool: 'midgrade', flow: 1_300 },
  { source: 'butane', pool: 'regular', flow: 2_700 },
  // Ethanol: E10 mandate, ~10% across all products.
  { source: 'ethanol', pool: 'premium', flow: 2_400 },
  { source: 'ethanol', pool: 'midgrade', flow: 2_500 },
  { source: 'ethanol', pool: 'regular', flow: 2_900 },
];

// Helper: compute pool composition shares.
export function poolComposition(pool: PoolId): { source: SourceId; pct: number }[] {
  const inflows = sourceToPool.filter((f) => f.pool === pool);
  const total = inflows.reduce((a, b) => a + b.flow, 0) || 1;
  return inflows.map((f) => ({ source: f.source, pct: f.flow / total }));
}

// Compute mass-weighted converged pool qualities from the source list.
function computePool(id: PoolId, name: string, short: string): Pool {
  const comp = poolComposition(id);
  const lookup = new Map(sources.map((s) => [s.id, s]));
  let oct = 0, sul = 0, bz = 0, rvpIdx = 0;
  for (const c of comp) {
    const s = lookup.get(c.source)!;
    oct += s.octane * c.pct;
    sul += s.sulfur * c.pct;
    bz += s.benzene * c.pct;
    rvpIdx += c.pct * Math.pow(s.rvp, 1.25);
  }
  const totalFlow = sourceToPool.filter((f) => f.pool === id).reduce((a, b) => a + b.flow, 0);
  return {
    id,
    name,
    short,
    octane: +oct.toFixed(2),
    rvp: +Math.pow(rvpIdx, 1 / 1.25).toFixed(2),
    sulfur: +sul.toFixed(1),
    benzene: +bz.toFixed(2),
    totalFlow,
  };
}

export const pools: Pool[] = [
  computePool('premium', 'Premium pool', 'PREM'),
  computePool('midgrade', 'Midgrade pool', 'MID'),
  computePool('regular', 'Regular pool', 'REG'),
];

// ---------- Pool -> Product flows ----------------------------------------

export interface PoolProductFlow {
  pool: PoolId;
  product: ProductId;
  flow: number; // bbl/d
}

export const poolToProduct: PoolProductFlow[] = [
  // RBOB 93 — premium with a touch of midgrade.
  { pool: 'premium', product: 'rbob93', flow: 14_500 },
  { pool: 'midgrade', product: 'rbob93', flow: 1_300 },
  // RBOB 91 — premium-leaning blend.
  { pool: 'premium', product: 'rbob91', flow: 10_400 },
  { pool: 'midgrade', product: 'rbob91', flow: 6_800 },
  // RBOB 89 — true midgrade with a dash of regular.
  { pool: 'midgrade', product: 'rbob89', flow: 18_900 },
  { pool: 'regular', product: 'rbob89', flow: 4_900 },
  // RBOB 87 — bulk regular plus a bit of midgrade.
  { pool: 'regular', product: 'rbob87', flow: 28_400 },
  { pool: 'midgrade', product: 'rbob87', flow: 5_500 },
  { pool: 'premium', product: 'rbob87', flow: 1_800 },
];

function computeProduct(
  id: ProductId,
  name: string,
  short: string,
  spec: {
    octaneMin: number;
    rvpMax: number;
    sulfurMax: number;
    benzeneMax: number;
    t50Max: number;
    t90Max: number;
  },
  price: number,
  t50Real: number,
  t90Real: number,
): Product {
  const inflows = poolToProduct.filter((f) => f.product === id);
  const total = inflows.reduce((a, b) => a + b.flow, 0) || 1;
  const lookup = new Map(pools.map((p) => [p.id, p]));
  let oct = 0, sul = 0, bz = 0, rvpIdx = 0;
  for (const f of inflows) {
    const p = lookup.get(f.pool)!;
    const w = f.flow / total;
    oct += p.octane * w;
    sul += p.sulfur * w;
    bz += p.benzene * w;
    rvpIdx += w * Math.pow(p.rvp, 1.25);
  }
  return {
    id,
    name,
    short,
    octaneMin: spec.octaneMin,
    rvpMax: spec.rvpMax,
    sulfurMax: spec.sulfurMax,
    benzeneMax: spec.benzeneMax,
    t50Max: spec.t50Max,
    t90Max: spec.t90Max,
    octane: +oct.toFixed(2),
    rvp: +Math.pow(rvpIdx, 1 / 1.25).toFixed(2),
    sulfur: +sul.toFixed(1),
    benzene: +bz.toFixed(2),
    t50: t50Real,
    t90: t90Real,
    flow: total,
    price,
  };
}

export const products: Product[] = [
  computeProduct(
    'rbob93',
    'RBOB 93 Premium',
    '93',
    { octaneMin: 93, rvpMax: 7.0, sulfurMax: 10, benzeneMax: 0.62, t50Max: 110, t90Max: 165 },
    102.4,
    102,
    158,
  ),
  computeProduct(
    'rbob91',
    'RBOB 91 Mid-Premium',
    '91',
    { octaneMin: 91, rvpMax: 7.4, sulfurMax: 10, benzeneMax: 0.62, t50Max: 112, t90Max: 168 },
    96.8,
    104,
    160,
  ),
  computeProduct(
    'rbob89',
    'RBOB 89 Midgrade',
    '89',
    { octaneMin: 89, rvpMax: 7.8, sulfurMax: 10, benzeneMax: 0.62, t50Max: 114, t90Max: 170 },
    91.5,
    106,
    162,
  ),
  computeProduct(
    'rbob87',
    'RBOB 87 Regular',
    '87',
    { octaneMin: 87, rvpMax: 8.0, sulfurMax: 10, benzeneMax: 0.62, t50Max: 116, t90Max: 172 },
    87.2,
    108,
    164,
  ),
];

// ---------- Edge derivations for the Sankey ------------------------------

export function edgeQualities(source: SourceId, pool: PoolId) {
  const s = sources.find((x) => x.id === source)!;
  const p = pools.find((x) => x.id === pool)!;
  const flow = sourceToPool.find((f) => f.source === source && f.pool === pool)?.flow ?? 0;
  return {
    flow,
    octane: s.octane,
    rvp: s.rvp,
    sulfur: s.sulfur,
    benzene: s.benzene,
    poolOctane: p.octane,
    poolRvp: p.rvp,
  };
}

// ---------- KPI strip ----------------------------------------------------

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
    label: 'Quality pools',
    value: '3',
    unit: 'PREM · MID · REG',
    trend: spark(11, 3, 0),
    delta: 0,
    tone: 'accent',
    hint: 'Active intermediate pools tracked in the recursive LP.',
  },
  {
    label: 'Products',
    value: '4',
    unit: 'RBOB 87/89/91/93',
    trend: spark(13, 4, 0),
    delta: 0,
    tone: 'accent',
    hint: 'Finished gasoline grades produced from the pool network.',
  },
  {
    label: 'Qualities tracked',
    value: '6',
    unit: 'octane · RVP · S · Bz · T50 · T90',
    trend: spark(17, 6, 0),
    delta: 0,
    tone: 'accent',
    hint: 'Quality attributes propagated through every pool and product.',
  },
  {
    label: 'Octane giveaway',
    value: '$11.4k',
    unit: '/d recovered',
    trend: spark(23, 11.2, 0.8),
    delta: 14.6,
    tone: 'ok',
    hint: 'Revenue captured from tightening (R+M)/2 to spec across the four products.',
  },
  {
    label: 'RVP giveaway',
    value: '$3.9k',
    unit: '/d recovered',
    trend: spark(29, 3.7, 0.5),
    delta: 8.7,
    tone: 'ok',
    hint: 'Saving on butane/LSR vapor-pressure giveaway after recursive solve.',
  },
  {
    label: 'Sulfur giveaway',
    value: '$2.1k',
    unit: '/d recovered',
    trend: spark(31, 2.0, 0.3),
    delta: 5.4,
    tone: 'ok',
    hint: 'Headroom captured from FCC desulfurization decisions.',
  },
  {
    label: 'Recursion iters',
    value: '9',
    unit: 'to converge',
    trend: spark(37, 9, 1.4),
    delta: -10.0,
    tone: 'accent',
    hint: 'LP passes until pool-quality estimates settle within tolerance.',
  },
  {
    label: '$/bbl uplift',
    value: '$0.84',
    unit: 'vs single-pass LP',
    trend: spark(41, 0.78, 0.06),
    delta: 7.7,
    tone: 'ok',
    hint: 'Margin uplift of recursive pooling LP over a flat linear-blending LP.',
  },
];

// ---------- Recursion convergence ----------------------------------------

export interface IterationPoint {
  iter: number;
  premOctane: number;
  midOctane: number;
  regOctane: number;
  premRvp: number;
  midRvp: number;
  regRvp: number;
  residual: number; // bilinear-constraint residual, log scale
  cost: number; // objective value (negated for maximisation)
}

// Build a synthetic but plausible recursion trace with damped oscillation
// converging to the steady-state pool qualities computed above.
export function buildIterations(seed = 101, iters = 9): IterationPoint[] {
  const rand = rng(seed);
  const target = pools.reduce(
    (acc, p) => {
      acc[p.id] = p;
      return acc;
    },
    {} as Record<PoolId, Pool>,
  );

  const out: IterationPoint[] = [];
  // Initial guesses: deliberately off so we can see the recursion settle.
  let prem = { o: 89.6, p: 7.4 };
  let mid = { o: 88.0, p: 8.2 };
  let reg = { o: 86.2, p: 9.4 };
  let residual = 0.42;
  let cost = -12_400; // maximisation, displayed as positive uplift

  for (let i = 0; i < iters; i++) {
    // Dampening factor — early passes overshoot, later passes converge fast.
    const damp = Math.pow(0.55, i) * (0.85 + 0.3 * rand());
    prem = {
      o: prem.o + (target.premium.octane - prem.o) * (0.7 - damp * 0.2) + (rand() - 0.5) * damp * 0.08,
      p: prem.p + (target.premium.rvp - prem.p) * (0.6 - damp * 0.2) + (rand() - 0.5) * damp * 0.04,
    };
    mid = {
      o: mid.o + (target.midgrade.octane - mid.o) * (0.65 - damp * 0.2) + (rand() - 0.5) * damp * 0.07,
      p: mid.p + (target.midgrade.rvp - mid.p) * (0.55 - damp * 0.2) + (rand() - 0.5) * damp * 0.04,
    };
    reg = {
      o: reg.o + (target.regular.octane - reg.o) * (0.6 - damp * 0.2) + (rand() - 0.5) * damp * 0.06,
      p: reg.p + (target.regular.rvp - reg.p) * (0.5 - damp * 0.2) + (rand() - 0.5) * damp * 0.04,
    };
    residual = Math.max(1e-4, residual * (0.34 + rand() * 0.18));
    cost += (i === 0 ? 4200 : 850 / (i + 1)) + (rand() - 0.5) * 60;
    out.push({
      iter: i + 1,
      premOctane: +prem.o.toFixed(3),
      midOctane: +mid.o.toFixed(3),
      regOctane: +reg.o.toFixed(3),
      premRvp: +prem.p.toFixed(3),
      midRvp: +mid.p.toFixed(3),
      regRvp: +reg.p.toFixed(3),
      residual: +residual.toFixed(5),
      cost: +cost.toFixed(0),
    });
  }
  // Pin the final iteration exactly to the mass-weighted target.
  const last = out[out.length - 1];
  last.premOctane = target.premium.octane;
  last.midOctane = target.midgrade.octane;
  last.regOctane = target.regular.octane;
  last.premRvp = target.premium.rvp;
  last.midRvp = target.midgrade.rvp;
  last.regRvp = target.regular.rvp;
  last.residual = 8e-5;
  return out;
}

// ---------- Spec compliance scorecard ------------------------------------

export type SpecKey = 'octane' | 'rvp' | 'sulfur' | 'benzene' | 't50' | 't90';

export interface SpecCellResult {
  product: ProductId;
  spec: SpecKey;
  value: number;
  limit: number;
  kind: 'min' | 'max';
  margin: number; // signed margin to limit (positive = inside spec)
  pass: boolean;
}

export function buildScorecard(): SpecCellResult[] {
  const cells: SpecCellResult[] = [];
  for (const p of products) {
    cells.push({
      product: p.id,
      spec: 'octane',
      value: p.octane,
      limit: p.octaneMin,
      kind: 'min',
      margin: +(p.octane - p.octaneMin).toFixed(2),
      pass: p.octane >= p.octaneMin,
    });
    cells.push({
      product: p.id,
      spec: 'rvp',
      value: p.rvp,
      limit: p.rvpMax,
      kind: 'max',
      margin: +(p.rvpMax - p.rvp).toFixed(2),
      pass: p.rvp <= p.rvpMax,
    });
    cells.push({
      product: p.id,
      spec: 'sulfur',
      value: p.sulfur,
      limit: p.sulfurMax,
      kind: 'max',
      margin: +(p.sulfurMax - p.sulfur).toFixed(1),
      pass: p.sulfur <= p.sulfurMax,
    });
    cells.push({
      product: p.id,
      spec: 'benzene',
      value: p.benzene,
      limit: p.benzeneMax,
      kind: 'max',
      margin: +(p.benzeneMax - p.benzene).toFixed(2),
      pass: p.benzene <= p.benzeneMax,
    });
    cells.push({
      product: p.id,
      spec: 't50',
      value: p.t50,
      limit: p.t50Max,
      kind: 'max',
      margin: +(p.t50Max - p.t50).toFixed(0),
      pass: p.t50 <= p.t50Max,
    });
    cells.push({
      product: p.id,
      spec: 't90',
      value: p.t90,
      limit: p.t90Max,
      kind: 'max',
      margin: +(p.t90Max - p.t90).toFixed(0),
      pass: p.t90 <= p.t90Max,
    });
  }
  return cells;
}

// ---------- Recipe stack: source share per product -----------------------

export interface RecipeShare {
  product: ProductId;
  source: SourceId;
  pct: number; // 0..1 of finished volume
}

// Multiply pool composition by pool->product share to get the implied
// source-to-product recipe.  This is the recipe a planner sees once the
// pooling LP has converged.
export function buildRecipes(): RecipeShare[] {
  const out: RecipeShare[] = [];
  for (const p of products) {
    const inflows = poolToProduct.filter((f) => f.product === p.id);
    const total = inflows.reduce((a, b) => a + b.flow, 0) || 1;
    const map = new Map<SourceId, number>();
    for (const inflow of inflows) {
      const w = inflow.flow / total;
      const comp = poolComposition(inflow.pool);
      for (const c of comp) {
        map.set(c.source, (map.get(c.source) ?? 0) + w * c.pct);
      }
    }
    for (const [source, pct] of map.entries()) {
      out.push({ product: p.id, source, pct: +pct.toFixed(4) });
    }
  }
  return out;
}

// ---------- Helpers ------------------------------------------------------

export const SOURCE_COLORS: Record<SourceId, string> = {
  reformate: '#fbbf24',
  fcc: '#22d3ee',
  alky: '#a78bfa',
  lsr: '#f472b6',
  butane: '#34d399',
  ethanol: '#facc15',
};

export const POOL_COLORS: Record<PoolId, { fill: string; ring: string }> = {
  premium: { fill: '#7c2d12', ring: '#fb923c' },
  midgrade: { fill: '#854d0e', ring: '#f59e0b' },
  regular: { fill: '#3f3f46', ring: '#a1a1aa' },
};

export const PRODUCT_COLORS: Record<ProductId, string> = {
  rbob93: '#fb923c',
  rbob91: '#facc15',
  rbob89: '#a3e635',
  rbob87: '#94a3b8',
};

export const formatBbl = (n: number) => {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${Math.round(n)}`;
};
