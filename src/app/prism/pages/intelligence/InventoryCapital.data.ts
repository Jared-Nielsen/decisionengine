/**
 * Deterministic synthetic data for the Inventory & Working Capital
 * Optimization prototype. All values are derived from a seeded mulberry32
 * PRNG so reloads produce identical dashboards.
 *
 * Pure functions. No React, no external deps.
 */

// ---------------------------------------------------------------------------
// Seeded PRNG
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
const pick = <T,>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------
export type Product =
  | 'crude'
  | 'gasoline'
  | 'diesel'
  | 'jet'
  | 'distillate';

export const PRODUCT_LABEL: Record<Product, string> = {
  crude: 'Crude',
  gasoline: 'Gasoline',
  diesel: 'Diesel',
  jet: 'Jet',
  distillate: 'Distillate',
};

export const PRODUCT_COLOR: Record<Product, string> = {
  crude: '#a78bfa',      // violet
  gasoline: '#fbbf24',   // amber-400 primary
  diesel: '#22d3ee',     // accent-400 secondary
  jet: '#f472b6',        // pink
  distillate: '#34d399', // emerald
};

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface KpiCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;     // signed % vs prior period
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];   // 24 sparkline points
  hint: string;
}

function makeSpark(rng: () => number, base: number, vol: number, drift: number, n = 24): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < n; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export function buildKpis(seed = 0x1f55e1): KpiCard[] {
  const rng = mulberry32(seed);
  return [
    {
      id: 'wc-tied',
      label: 'Working Capital Tied',
      value: '$2.18B',
      delta: -1.4,
      tone: 'ok',
      spark: makeSpark(rng, 2.20, 0.05, -0.005),
      hint: 'volume × price + carry',
    },
    {
      id: 'doi',
      label: 'Days of Inventory',
      value: '11.4',
      unit: 'd',
      delta: -0.6,
      tone: 'ok',
      spark: makeSpark(rng, 12.2, 0.5, -0.04),
      hint: 'all products, weighted',
    },
    {
      id: 'tank-util',
      label: 'Tank Utilization',
      value: '74',
      unit: '%',
      delta: 2.1,
      tone: 'neutral',
      spark: makeSpark(rng, 70, 1.4, 0.18),
      hint: 'fill / safe capacity',
    },
    {
      id: 'term-cov',
      label: 'Term-Volume Coverage',
      value: '93',
      unit: '%',
      delta: -1.2,
      tone: 'warn',
      spark: makeSpark(rng, 95, 1.0, -0.08),
      hint: 'next 8 weeks',
    },
    {
      id: 'release',
      label: 'Capital Released (Potential)',
      value: '$182M',
      delta: 4.6,
      tone: 'ok',
      spark: makeSpark(rng, 160, 6, 1.0),
      hint: 'optimizer levers, 18 mo',
    },
    {
      id: 'demurrage',
      label: 'Demurrage YTD',
      value: '$11.7M',
      delta: 8.3,
      tone: 'danger',
      spark: makeSpark(rng, 9, 0.6, 0.12),
      hint: 'cumulative laytime over',
    },
  ];
}

// ---------------------------------------------------------------------------
// Tank farm
// ---------------------------------------------------------------------------
export interface Tank {
  id: string;
  product: Product;
  capacityKbbl: number; // 50–700
  fillPct: number;      // 0–100
  daysOfCover: number;  // 4–18
  flag: 'ok' | 'low' | 'high'; // operational flag
}

const TANK_PRESETS: Array<{ id: string; product: Product }> = [
  { id: 'TK-101', product: 'crude' },
  { id: 'TK-102', product: 'crude' },
  { id: 'TK-103', product: 'crude' },
  { id: 'TK-104', product: 'crude' },
  { id: 'TK-201', product: 'gasoline' },
  { id: 'TK-202', product: 'gasoline' },
  { id: 'TK-203', product: 'gasoline' },
  { id: 'TK-301', product: 'diesel' },
  { id: 'TK-302', product: 'diesel' },
  { id: 'TK-303', product: 'diesel' },
  { id: 'TK-401', product: 'jet' },
  { id: 'TK-402', product: 'jet' },
  { id: 'TK-501', product: 'distillate' },
  { id: 'TK-502', product: 'distillate' },
  { id: 'TK-503', product: 'distillate' },
  { id: 'TK-504', product: 'distillate' },
];

export function buildTanks(seed = 0x21a7c0): Tank[] {
  const rng = mulberry32(seed);
  return TANK_PRESETS.map((p) => {
    // Crude tanks tend larger; jet smaller.
    let capRange: [number, number] = [120, 500];
    if (p.product === 'crude') capRange = [350, 700];
    else if (p.product === 'gasoline') capRange = [200, 550];
    else if (p.product === 'diesel') capRange = [180, 480];
    else if (p.product === 'jet') capRange = [60, 220];
    else if (p.product === 'distillate') capRange = [50, 380];

    const capacityKbbl = Math.round(between(rng, capRange[0], capRange[1]) / 5) * 5;
    const fillPct = Math.round(between(rng, 22, 96));
    const daysOfCover = +between(rng, 4, 18).toFixed(1);
    const flag: Tank['flag'] = fillPct < 28 ? 'low' : fillPct > 90 ? 'high' : 'ok';
    return { id: p.id, product: p.product, capacityKbbl, fillPct, daysOfCover, flag };
  });
}

// ---------------------------------------------------------------------------
// DOI trend (90-day multi-line)
// ---------------------------------------------------------------------------
export interface DoiTrend {
  days: number;          // total days in series
  target: { lo: number; hi: number };
  series: Array<{
    key: 'crude' | 'intermediate' | 'finished';
    label: string;
    color: string;
    values: number[];
  }>;
}

export function buildDoiTrend(seed = 0x2cf701, days = 90): DoiTrend {
  const rng = mulberry32(seed);
  const make = (start: number, drift: number, vol: number): number[] => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < days; i += 1) {
      v += drift + (rng() - 0.5) * vol;
      // soft mean-revert to keep within a sensible band
      v = v + (start - v) * 0.04;
      out.push(+v.toFixed(2));
    }
    return out;
  };
  return {
    days,
    target: { lo: 8, hi: 14 },
    series: [
      { key: 'crude', label: 'Crude', color: PRODUCT_COLOR.crude, values: make(11.2, -0.01, 0.45) },
      { key: 'intermediate', label: 'Intermediate', color: '#22d3ee', values: make(9.8, 0.005, 0.35) },
      { key: 'finished', label: 'Finished', color: '#fbbf24', values: make(13.4, 0.008, 0.5) },
    ],
  };
}

// ---------------------------------------------------------------------------
// Inventory aging heatmap
// ---------------------------------------------------------------------------
export interface AgingCell {
  product: Product;
  bucket: '0-7' | '7-14' | '14-30' | '30-60' | '60+';
  volumeKbbl: number;
  flagged: boolean;
}

export const AGING_BUCKETS: Array<AgingCell['bucket']> = ['0-7', '7-14', '14-30', '30-60', '60+'];

export function buildAging(seed = 0x37d2b9): AgingCell[] {
  const rng = mulberry32(seed);
  const products: Product[] = ['crude', 'gasoline', 'diesel', 'jet', 'distillate'];
  // Most volume in fresh buckets; smaller tail in 30-60 / 60+.
  const profile: Record<AgingCell['bucket'], [number, number]> = {
    '0-7': [800, 2400],
    '7-14': [600, 1800],
    '14-30': [300, 1100],
    '30-60': [80, 520],
    '60+': [20, 240],
  };
  const out: AgingCell[] = [];
  products.forEach((product) => {
    AGING_BUCKETS.forEach((bucket) => {
      const [lo, hi] = profile[bucket];
      const volumeKbbl = Math.round(between(rng, lo, hi) / 10) * 10;
      const flagged = (bucket === '30-60' && volumeKbbl > 380) || (bucket === '60+' && volumeKbbl > 140);
      out.push({ product, bucket, volumeKbbl, flagged });
    });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Capital-release waterfall
// ---------------------------------------------------------------------------
export interface WaterfallStep {
  label: string;
  value: number; // signed $M; first/last entries are totals
  kind: 'total' | 'positive' | 'negative';
  hint?: string;
}

export function buildWaterfall(): WaterfallStep[] {
  // Convention: positive lever values represent capital RELEASED (i.e. WC reduction).
  // Bars draw downward from running total to running total - value.
  return [
    { label: 'Current WC', value: 2180, kind: 'total', hint: '$2.18B tied' },
    { label: 'Slow-mover liquidation', value: 38, kind: 'positive', hint: '60+ day product clearance' },
    { label: 'Tank-bottom recovery', value: 22, kind: 'positive', hint: 'heel rebalance / blendable' },
    { label: 'In-transit reduction', value: 47, kind: 'positive', hint: 'tighter nominations' },
    { label: 'Shorten DSO', value: 31, kind: 'positive', hint: '38 → 32 days outstanding' },
    { label: 'Terms negotiation', value: 26, kind: 'positive', hint: 'extend DPO 4 days' },
    { label: 'Lot consolidation', value: 18, kind: 'positive', hint: 'LIFO/FIFO optimization' },
    { label: 'Optimized WC', value: 1998, kind: 'total', hint: '−$182M (−8.4%)' },
  ];
}

// ---------------------------------------------------------------------------
// Term obligation calendar
// ---------------------------------------------------------------------------
export interface ObligationRow {
  id: string;
  party: string;
  side: 'supplier' | 'customer';
  product: Product;
  weekly: Array<{
    week: number;          // 0..7
    volumeKbbl: number;    // expected delivery / lift
    risk: 'on-track' | 'at-risk' | 'breach';
  }>;
}

export function buildObligations(seed = 0x4498aa): ObligationRow[] {
  const rng = mulberry32(seed);
  const presets: Array<Pick<ObligationRow, 'id' | 'party' | 'side' | 'product'>> = [
    { id: 'o-1', party: 'Saharan Crude SA', side: 'supplier', product: 'crude' },
    { id: 'o-2', party: 'Hardisty Term Co.', side: 'supplier', product: 'crude' },
    { id: 'o-3', party: 'Bakken Pipeline Tr.', side: 'supplier', product: 'crude' },
    { id: 'o-4', party: 'Midwest Distrib.', side: 'customer', product: 'gasoline' },
    { id: 'o-5', party: 'Atlantic Logistics', side: 'customer', product: 'diesel' },
    { id: 'o-6', party: 'JFK Fuel Consortium', side: 'customer', product: 'jet' },
    { id: 'o-7', party: 'Northeast Heating', side: 'customer', product: 'distillate' },
    { id: 'o-8', party: 'Gulf Marine Bunkers', side: 'customer', product: 'distillate' },
  ];
  const risks: ObligationRow['weekly'][number]['risk'][] = [
    'on-track', 'on-track', 'on-track', 'on-track', 'at-risk', 'breach',
  ];
  return presets.map((p) => {
    const weekly: ObligationRow['weekly'] = [];
    for (let w = 0; w < 8; w += 1) {
      const baseVol = p.side === 'supplier' ? between(rng, 280, 720) : between(rng, 140, 460);
      weekly.push({
        week: w,
        volumeKbbl: Math.round(baseVol / 5) * 5,
        risk: pick(rng, risks),
      });
    }
    return { ...p, weekly };
  });
}

// ---------------------------------------------------------------------------
// Demand vs Supply forecast (30-day stacked area)
// ---------------------------------------------------------------------------
export interface ForecastDay {
  day: number;       // 0..29
  production: number;   // kbbl/d
  receipts: number;     // kbbl/d
  sales: number;        // kbbl/d
  commitments: number;  // kbbl/d
}

export function buildForecast(seed = 0x5fa20c, days = 30): ForecastDay[] {
  const rng = mulberry32(seed);
  const out: ForecastDay[] = [];
  let prod = 580;
  let rec = 220;
  let sales = 540;
  let comm = 280;
  for (let d = 0; d < days; d += 1) {
    prod += (rng() - 0.5) * 18;
    rec += (rng() - 0.5) * 30;
    sales += (rng() - 0.5) * 22;
    comm += (rng() - 0.5) * 18;
    // create a deliberate "gap" mid-window for visual interest
    if (d > 14 && d < 20) {
      rec -= 8;
      comm += 6;
    }
    out.push({
      day: d,
      production: Math.max(380, Math.round(prod)),
      receipts: Math.max(80, Math.round(rec)),
      sales: Math.max(380, Math.round(sales)),
      commitments: Math.max(160, Math.round(comm)),
    });
  }
  return out;
}
