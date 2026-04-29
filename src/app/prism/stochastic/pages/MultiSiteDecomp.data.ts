// =============================================================================
// MultiSiteDecomp.data.ts
// Deterministic synthetic data for the Multi-Site Lagrangian Decomposition
// prototype. mulberry32 PRNG keeps every render reproducible.
//
// Real footprint anchor: seven MPC refineries (filter type === 'refinery'
// from facilities.data.ts), reduced to a coordinated subset with
// representative throughput, regional latitude/longitude, and
// site-specific cross-site flows for the master-subproblem example.
// =============================================================================

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------

export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng: () => number, lo: number, hi: number) => lo + (hi - lo) * rng();

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type SiteId =
  | 'galveston-bay'
  | 'garyville'
  | 'catlettsburg'
  | 'robinson'
  | 'detroit'
  | 'los-angeles'
  | 'st-paul-park';

export interface Site {
  id: SiteId;
  short: string;
  name: string;
  state: string;
  /** Lat/lng for CONUS map projection. */
  lat: number;
  lng: number;
  /** Nameplate capacity in kbpd. */
  capKbpd: number;
  /** Currently used capacity in kbpd at converged solution. */
  flowKbpd: number;
  /** Constrained capacity (post-decomposition feasibility) in kbpd. */
  constrainedKbpd: number;
  region: 'gulf-coast' | 'midwest' | 'west-coast';
}

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface FlowEdge {
  from: SiteId;
  to: SiteId;
  /** Flow in kbpd. */
  kbpd: number;
  /** Resource carried — crude pool, hydrogen, jet, products. */
  kind: 'crude' | 'h2' | 'jet' | 'products';
}

export interface IterationPoint {
  iter: number;
  masterBound: number; // upper bound (relaxation, decreasing)
  bestFeasible: number; // lower bound (feasible, increasing)
  gapPct: number;
}

export interface SiteSolution {
  site: SiteId;
  slateUsd: number; // $/bbl margin
  throughputKbpd: number;
  sentKbbl: number;
  receivedKbbl: number;
  dualPriceUsd: number; // $/bbl on shared resource
  convergedAt: number; // master iter at which dual stabilized
}

export interface MultiplierSeries {
  resource: 'crude' | 'h2' | 'jet' | 'products';
  label: string;
  series: number[];
  final: number;
}

export interface SankeyNode {
  id: string;
  label: string;
  col: 0 | 1 | 2;
  totalKbpd: number;
  y: number;
  height: number;
  kind: 'site' | 'pool';
}

export interface SankeyLink {
  from: string;
  to: string;
  kbpd: number;
  resource: 'crude' | 'h2' | 'jet' | 'products';
  /** Compared to siloed solve, change in shared volume. Positive = uplift. */
  upliftKbpd: number;
}

// ---------------------------------------------------------------------------
// Static MPC refinery anchors (seven sites, type === 'refinery').
// Coordinates rounded; throughput aligned with public 10-K capacities.
// ---------------------------------------------------------------------------

const SITE_BASE: Omit<Site, 'flowKbpd' | 'constrainedKbpd'>[] = [
  { id: 'galveston-bay', short: 'GBR', name: 'Galveston Bay', state: 'TX', lat: 29.37, lng: -94.93, capKbpd: 593, region: 'gulf-coast' },
  { id: 'garyville',    short: 'GVL', name: 'Garyville',     state: 'LA', lat: 30.05, lng: -90.63, capKbpd: 596, region: 'gulf-coast' },
  { id: 'catlettsburg', short: 'CAT', name: 'Catlettsburg',  state: 'KY', lat: 38.40, lng: -82.61, capKbpd: 291, region: 'midwest' },
  { id: 'robinson',     short: 'ROB', name: 'Robinson',      state: 'IL', lat: 39.00, lng: -87.73, capKbpd: 253, region: 'midwest' },
  { id: 'detroit',      short: 'DET', name: 'Detroit',       state: 'MI', lat: 42.29, lng: -83.16, capKbpd: 140, region: 'midwest' },
  { id: 'los-angeles',  short: 'LAR', name: 'Los Angeles',   state: 'CA', lat: 33.80, lng: -118.26, capKbpd: 365, region: 'west-coast' },
  { id: 'st-paul-park', short: 'SPP', name: 'St. Paul Park', state: 'MN', lat: 44.84, lng: -93.00, capKbpd: 105, region: 'midwest' },
];

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

export function buildSites(seed = 0xa11): Site[] {
  const rng = mulberry32(seed);
  return SITE_BASE.map((s) => {
    const flow = s.capKbpd * between(rng, 0.86, 0.97);
    const constrained = s.capKbpd * between(rng, 0.92, 1.0);
    return {
      ...s,
      flowKbpd: Math.round(flow),
      constrainedKbpd: Math.round(constrained),
    };
  });
}

const TOTAL_CAPACITY = SITE_BASE.reduce((s, x) => s + x.capKbpd, 0); // ~2,343 kbpd

export function buildKpis(seed = 0xb02): KpiSpark[] {
  const rng = mulberry32(seed);
  const trend = (start: number, drift: number, vol: number, n = 24, monotone: 0 | -1 | 1 = 0) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < n; i++) {
      const noise = (rng() - 0.5) * vol;
      v += drift + (monotone === 0 ? noise : Math.abs(noise) * monotone);
      out.push(v);
    }
    return out;
  };

  return [
    {
      key: 'sites',
      label: 'Sites in master',
      value: '7',
      unit: 'refineries',
      delta: 0,
      status: 'neutral',
      spark: trend(7, 0, 0),
    },
    {
      key: 'iters',
      label: 'Master iterations',
      value: '42',
      unit: '/ 60 cap',
      delta: -8.7,
      status: 'ok',
      spark: trend(60, -0.4, 1.5, 24, -1),
    },
    {
      key: 'gap',
      label: 'Duality gap',
      value: '0.27',
      unit: '%',
      delta: -94.6,
      status: 'ok',
      spark: trend(5.0, -0.18, 0.12, 24, -1),
    },
    {
      key: 'margin',
      label: 'Enterprise margin',
      value: '$14.82M',
      unit: '/d',
      delta: +6.2,
      status: 'ok',
      spark: trend(13.6, 0.04, 0.18),
    },
    {
      key: 'flows',
      label: 'Intra-system flows',
      value: '0.42',
      unit: 'MMbpd',
      delta: +18.3,
      status: 'ok',
      spark: trend(0.36, 0.002, 0.014),
    },
    {
      key: 'time',
      label: 'Coordination time',
      value: '8.4',
      unit: 'min',
      delta: -22.1,
      status: 'ok',
      spark: trend(11.6, -0.08, 0.18, 24, -1),
    },
  ];
}

// ---------------------------------------------------------------------------
// Cross-site flows (for the map). Use canonical hub-style flows: gulf coast
// pushes barrels to midwest sites; H2 exchange between Garyville and
// Catlettsburg; LAR sends jet to El Paso-style midwest re-route.
// ---------------------------------------------------------------------------

export function buildFlows(seed = 0xc03): FlowEdge[] {
  const rng = mulberry32(seed);
  const r = (lo: number, hi: number) => Math.round(between(rng, lo, hi));
  return [
    { from: 'galveston-bay', to: 'catlettsburg', kbpd: r(45, 65), kind: 'crude' },
    { from: 'galveston-bay', to: 'robinson',     kbpd: r(35, 55), kind: 'crude' },
    { from: 'garyville',     to: 'catlettsburg', kbpd: r(20, 35), kind: 'crude' },
    { from: 'garyville',     to: 'detroit',      kbpd: r(15, 28), kind: 'crude' },
    { from: 'catlettsburg',  to: 'garyville',    kbpd: r(8, 16),  kind: 'h2' },
    { from: 'robinson',      to: 'st-paul-park', kbpd: r(10, 22), kind: 'products' },
    { from: 'detroit',       to: 'robinson',     kbpd: r(6, 14),  kind: 'jet' },
    { from: 'los-angeles',   to: 'galveston-bay',kbpd: r(12, 22), kind: 'jet' },
    { from: 'st-paul-park',  to: 'detroit',      kbpd: r(5, 12),  kind: 'products' },
  ];
}

// ---------------------------------------------------------------------------
// Master-subproblem schematic — for visual layout
// ---------------------------------------------------------------------------

export interface MasterSchematic {
  width: number;
  height: number;
  master: { x: number; y: number; r: number; iter: number; cap: number };
  subs: Array<{
    id: SiteId;
    label: string;
    x: number;
    y: number;
    /** "Cost" the master sends down (price). */
    priceDown: number;
    /** "Quantity" the site sends up (dual response). */
    qtyUp: number;
    converged: boolean;
  }>;
}

export function buildSchematic(seed = 0xd04): MasterSchematic {
  const rng = mulberry32(seed);
  const W = 1100;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2 + 8;
  const R = 132;

  const subs = SITE_BASE.map((s, i) => {
    const angle = (i / SITE_BASE.length) * Math.PI * 2 - Math.PI / 2;
    return {
      id: s.id,
      label: s.short,
      x: cx + Math.cos(angle) * R,
      y: cy + Math.sin(angle) * R * 0.85,
      priceDown: Math.round(between(rng, 38, 72) * 10) / 10,
      qtyUp: Math.round(between(rng, 6, 28)),
      converged: rng() > 0.18,
    };
  });

  return {
    width: W,
    height: H,
    master: { x: cx, y: cy, r: 56, iter: 42, cap: 60 },
    subs,
  };
}

// ---------------------------------------------------------------------------
// Coordination iterates — master upper bound trends down; best feasible
// trends up; both meet near 14.8M$/d at iter ~42.
// ---------------------------------------------------------------------------

export function buildIterates(seed = 0xe05): IterationPoint[] {
  const rng = mulberry32(seed);
  const N = 45;
  const finalObj = 14.82; // M$/d
  const startGap = 0.05; // 5%
  const out: IterationPoint[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    // Exponential gap closure 5% -> 0.27%
    const gap = Math.max(0.0027, startGap * Math.exp(-2.85 * t)) + (rng() - 0.5) * 0.0008;
    const masterBound = finalObj * (1 + Math.max(0, gap)) + (rng() - 0.5) * 0.05;
    const bestFeasible = finalObj * (1 - Math.max(0, gap) * 0.6) + (rng() - 0.5) * 0.04;
    out.push({
      iter: i,
      masterBound: Math.round(masterBound * 1000) / 1000,
      bestFeasible: Math.round(bestFeasible * 1000) / 1000,
      gapPct: Math.round(gap * 10000) / 100,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Per-site solution table
// ---------------------------------------------------------------------------

export function buildSiteSolutions(seed = 0xf06): SiteSolution[] {
  const rng = mulberry32(seed);
  return SITE_BASE.map((s, i) => {
    const slate = Math.round(between(rng, 4, 8) * 100) / 100;
    const throughput = Math.round(s.capKbpd * between(rng, 0.86, 0.97));
    const sent = Math.round(between(rng, 8, 65));
    const received = Math.round(between(rng, 4, 55));
    const dual = Math.round(between(rng, 38, 72) * 10) / 10;
    const converged = 18 + Math.round(rng() * 22) + i; // dispersion across iters
    return {
      site: s.id,
      slateUsd: slate,
      throughputKbpd: throughput,
      sentKbbl: sent,
      receivedKbbl: received,
      dualPriceUsd: dual,
      convergedAt: converged,
    };
  });
}

// ---------------------------------------------------------------------------
// Lagrangian-multiplier evolution. Four shared resources, 45 iters.
// Each settles to a stable mid-range price after oscillating early.
// ---------------------------------------------------------------------------

export function buildMultipliers(seed = 0x1107): MultiplierSeries[] {
  const N = 45;
  const defs: Array<{ resource: MultiplierSeries['resource']; label: string; start: number; final: number; vol: number }> = [
    { resource: 'crude', label: 'Cross-site crude pool ($/bbl)', start: 78, final: 58.4, vol: 5.5 },
    { resource: 'h2',    label: 'Hydrogen exchange ($/Mscf)',   start: 22, final: 14.7, vol: 2.0 },
    { resource: 'products', label: 'Product re-route ($/bbl)',  start: 12, final: 7.9,  vol: 1.4 },
    { resource: 'jet',   label: 'Jet allocation ($/bbl)',       start: 18, final: 11.2, vol: 1.8 },
  ];

  return defs.map((d, di) => {
    const rng = mulberry32(seed + di * 17);
    const series: number[] = [];
    let v = d.start;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const target = d.start + (d.final - d.start) * (1 - Math.exp(-2.4 * t));
      // gradually approach target with damped oscillation
      const damping = Math.exp(-3.0 * t);
      v = target + Math.sin(i * 0.8 + di) * d.vol * damping + (rng() - 0.5) * d.vol * damping * 0.5;
      series.push(Math.round(v * 100) / 100);
    }
    return { resource: d.resource, label: d.label, series, final: d.final };
  });
}

// ---------------------------------------------------------------------------
// Allocation Sankey — sites push barrels into shared pools, then the
// pools redistribute. Compare with siloed solution by tagging each link
// with an upliftKbpd attribute.
// ---------------------------------------------------------------------------

export interface SankeyModel {
  nodes: SankeyNode[];
  links: SankeyLink[];
  width: number;
  height: number;
  totalLeft: number;
  upliftUsdPerBbl: number;
}

export function buildSankey(seed = 0x1208): SankeyModel {
  const rng = mulberry32(seed);
  const r = (lo: number, hi: number) => Math.round(between(rng, lo, hi));

  const W = 1100;
  const H = 480;

  // Three columns: left = source sites, mid = pools, right = receiving sites
  const sites = SITE_BASE;

  // Left flows (site → pool)
  const leftFlows: SankeyLink[] = [
    { from: 'galveston-bay', to: 'crude-pool', kbpd: r(85, 110), resource: 'crude', upliftKbpd: r(18, 32) },
    { from: 'garyville',     to: 'crude-pool', kbpd: r(75, 95),  resource: 'crude', upliftKbpd: r(14, 22) },
    { from: 'los-angeles',   to: 'crude-pool', kbpd: r(35, 55),  resource: 'crude', upliftKbpd: r(6, 14) },
    { from: 'catlettsburg',  to: 'h2-exchange',kbpd: r(8, 16),   resource: 'h2',    upliftKbpd: r(2, 6) },
    { from: 'garyville',     to: 'h2-exchange',kbpd: r(6, 12),   resource: 'h2',    upliftKbpd: r(1, 4) },
    { from: 'robinson',      to: 'product-rebal', kbpd: r(20, 32), resource: 'products', upliftKbpd: r(5, 10) },
    { from: 'detroit',       to: 'product-rebal', kbpd: r(8, 16), resource: 'jet', upliftKbpd: r(2, 6) },
    { from: 'st-paul-park',  to: 'product-rebal', kbpd: r(6, 12), resource: 'products', upliftKbpd: r(1, 4) },
  ];

  // Right flows (pool → site)
  const rightFlows: SankeyLink[] = [
    { from: 'crude-pool',     to: 'catlettsburg', kbpd: r(60, 85),  resource: 'crude', upliftKbpd: r(12, 22) },
    { from: 'crude-pool',     to: 'robinson',     kbpd: r(55, 75),  resource: 'crude', upliftKbpd: r(11, 18) },
    { from: 'crude-pool',     to: 'detroit',      kbpd: r(40, 60),  resource: 'crude', upliftKbpd: r(6, 12) },
    { from: 'crude-pool',     to: 'st-paul-park', kbpd: r(28, 42),  resource: 'crude', upliftKbpd: r(3, 8) },
    { from: 'h2-exchange',    to: 'galveston-bay',kbpd: r(8, 14),   resource: 'h2',    upliftKbpd: r(1, 5) },
    { from: 'h2-exchange',    to: 'los-angeles',  kbpd: r(4, 10),   resource: 'h2',    upliftKbpd: r(1, 3) },
    { from: 'product-rebal',  to: 'detroit',      kbpd: r(10, 18),  resource: 'jet',   upliftKbpd: r(2, 5) },
    { from: 'product-rebal',  to: 'galveston-bay',kbpd: r(8, 16),   resource: 'products', upliftKbpd: r(1, 4) },
    { from: 'product-rebal',  to: 'los-angeles',  kbpd: r(6, 14),   resource: 'jet',   upliftKbpd: r(1, 3) },
  ];

  // Compute node totals & vertical layout
  const colHeights = [H - 60, H - 60, H - 60];

  // Left column nodes
  const leftTotals = new Map<string, number>();
  leftFlows.forEach((l) => leftTotals.set(l.from, (leftTotals.get(l.from) ?? 0) + l.kbpd));
  const leftSites = sites.filter((s) => leftTotals.has(s.id));
  const sumLeft = Array.from(leftTotals.values()).reduce((a, b) => a + b, 0);
  const gapL = 6;
  let yL = 30;
  const leftNodes: SankeyNode[] = leftSites.map((s) => {
    const t = leftTotals.get(s.id)!;
    const h = (t / sumLeft) * (colHeights[0] - gapL * (leftSites.length - 1));
    const node: SankeyNode = { id: s.id, label: s.short, col: 0, totalKbpd: t, y: yL, height: h, kind: 'site' };
    yL += h + gapL;
    return node;
  });

  // Mid-column nodes (pools)
  const pools = ['crude-pool', 'h2-exchange', 'product-rebal'];
  const poolLabels: Record<string, string> = {
    'crude-pool': 'Shared crude pool',
    'h2-exchange': 'H2 exchange',
    'product-rebal': 'Product rebal',
  };
  const midTotals = new Map<string, number>();
  leftFlows.forEach((l) => midTotals.set(l.to, (midTotals.get(l.to) ?? 0) + l.kbpd));
  const sumMid = Array.from(midTotals.values()).reduce((a, b) => a + b, 0);
  const gapM = 18;
  let yM = 30;
  const midNodes: SankeyNode[] = pools.map((p) => {
    const t = midTotals.get(p) ?? 1;
    const h = (t / sumMid) * (colHeights[1] - gapM * (pools.length - 1));
    const node: SankeyNode = { id: p, label: poolLabels[p], col: 1, totalKbpd: t, y: yM, height: h, kind: 'pool' };
    yM += h + gapM;
    return node;
  });

  // Right column nodes
  const rightTotals = new Map<string, number>();
  rightFlows.forEach((l) => rightTotals.set(l.to, (rightTotals.get(l.to) ?? 0) + l.kbpd));
  const rightSites = sites.filter((s) => rightTotals.has(s.id));
  const sumRight = Array.from(rightTotals.values()).reduce((a, b) => a + b, 0);
  const gapR = 6;
  let yR = 30;
  const rightNodes: SankeyNode[] = rightSites.map((s) => {
    const t = rightTotals.get(s.id)!;
    const h = (t / sumRight) * (colHeights[2] - gapR * (rightSites.length - 1));
    const node: SankeyNode = { id: s.id, label: s.short, col: 2, totalKbpd: t, y: yR, height: h, kind: 'site' };
    yR += h + gapR;
    return node;
  });

  // x positions are baked into col index; col 0/1/2 -> colXs[c]
  // attach x via mutation on a fresh shape so consumer can read
  const allNodes: SankeyNode[] = [...leftNodes, ...midNodes, ...rightNodes].map((n) => ({
    ...n,
    // we keep the col index; consumer maps col -> x using colXs
  }));

  // Static top-line uplift in $/bbl vs siloed (between 0.4 and 1.1 per spec)
  const upliftUsdPerBbl = 0.74;

  return {
    nodes: allNodes,
    links: [...leftFlows, ...rightFlows],
    width: W,
    height: H,
    totalLeft: sumLeft,
    upliftUsdPerBbl,
  };
}

// ---------------------------------------------------------------------------
// Color palette
// ---------------------------------------------------------------------------

export const RESOURCE_COLOR: Record<'crude' | 'h2' | 'jet' | 'products', string> = {
  crude: '#fbbf24', // amber-400 primary
  h2: '#22d3ee',    // accent / cyan
  jet: '#a78bfa',   // violet
  products: '#34d399', // emerald
};

export const SANKEY_COL_X = [120, 550, 980] as const;
export const TOTAL_NAMEPLATE_KBPD = TOTAL_CAPACITY;
