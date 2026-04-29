/**
 * Deterministic synthetic data for the Production Accounting & Reconciliation
 * prototype. Values come from a seeded mulberry32 PRNG so the visuals stay
 * stable across reloads.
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

const rand = mulberry32(0xb411a);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface KpiCard {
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

export const kpis: KpiCard[] = [
  {
    id: 'closure',
    label: 'Balance closure',
    value: '99.62',
    unit: '%',
    delta: 0.18,
    tone: 'ok',
    spark: makeSpark(99.4, 0.08, 0.005),
  },
  {
    id: 'gap',
    label: 'Allocation gap',
    value: '742',
    unit: 'bbl/d',
    delta: -12.4,
    tone: 'warn',
    spark: makeSpark(820, 80, -3),
  },
  {
    id: 'certified',
    label: 'Streams certified',
    value: '88.5',
    unit: '%',
    delta: 2.6,
    tone: 'ok',
    spark: makeSpark(85, 1.1, 0.12),
  },
  {
    id: 'days',
    label: 'Days to close',
    value: '3.4',
    unit: 'd',
    delta: -8.1,
    tone: 'ok',
    spark: makeSpark(4.2, 0.18, -0.04),
  },
  {
    id: 'custody',
    label: 'Custody mismatches',
    value: '6',
    delta: 20.0,
    tone: 'warn',
    spark: makeSpark(4, 0.9, 0.08),
  },
  {
    id: 'auditor',
    label: 'Auditor exceptions',
    value: '14',
    delta: -6.7,
    tone: 'danger',
    spark: makeSpark(18, 1.4, -0.2),
  },
];

// ---------------------------------------------------------------------------
// Mass-balance Sankey
// ---------------------------------------------------------------------------
export interface SankeyNode {
  id: string;
  label: string;
  layer: 0 | 1 | 2;       // 0 = feed, 1 = unit, 2 = product
  value: number;          // bbl/day
  tone: 'feed' | 'unit' | 'product' | 'loss';
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;          // bbl/day
}

export const sankeyNodes: SankeyNode[] = [
  // Feeds
  { id: 'crude',  label: 'Crude',         layer: 0, value: 240000, tone: 'feed' },
  { id: 'lpg',    label: 'LPG',           layer: 0, value:  18000, tone: 'feed' },
  { id: 'mkup',   label: 'Makeup H2',     layer: 0, value:   6500, tone: 'feed' },
  // Units
  { id: 'cdu',    label: 'CDU',           layer: 1, value: 240000, tone: 'unit' },
  { id: 'fcc',    label: 'FCC',           layer: 1, value:  78000, tone: 'unit' },
  { id: 'hcu',    label: 'HCU',           layer: 1, value:  62000, tone: 'unit' },
  { id: 'cok',    label: 'Coker',         layer: 1, value:  34000, tone: 'unit' },
  { id: 'rfg',    label: 'Reformer',      layer: 1, value:  50500, tone: 'unit' },
  // Products
  { id: 'gas',    label: 'Gasoline',      layer: 2, value:  92000, tone: 'product' },
  { id: 'die',    label: 'Diesel',        layer: 2, value:  78000, tone: 'product' },
  { id: 'jet',    label: 'Jet',           layer: 2, value:  31000, tone: 'product' },
  { id: 'asp',    label: 'Asphalt',       layer: 2, value:  14000, tone: 'product' },
  { id: 'coke',   label: 'Coke',          layer: 2, value:   9500, tone: 'product' },
  { id: 'fg',     label: 'Fuel Gas',      layer: 2, value:  29000, tone: 'product' },
  { id: 'loss',   label: 'Losses',        layer: 2, value:   1240, tone: 'loss' },
];

export const sankeyLinks: SankeyLink[] = [
  // Feeds → CDU
  { source: 'crude', target: 'cdu', value: 240000 },
  // CDU → downstream
  { source: 'cdu', target: 'fcc', value: 78000 },
  { source: 'cdu', target: 'hcu', value: 62000 },
  { source: 'cdu', target: 'cok', value: 34000 },
  { source: 'cdu', target: 'rfg', value: 50500 },
  { source: 'cdu', target: 'die', value: 14000 },
  { source: 'cdu', target: 'asp', value: 1500 },
  // LPG → Reformer/FuelGas
  { source: 'lpg',  target: 'rfg', value: 11000 },
  { source: 'lpg',  target: 'fg',  value: 7000 },
  // Makeup H2 → HCU
  { source: 'mkup', target: 'hcu', value: 6500 },
  // FCC products
  { source: 'fcc', target: 'gas', value: 41000 },
  { source: 'fcc', target: 'die', value: 19000 },
  { source: 'fcc', target: 'fg',  value: 11000 },
  { source: 'fcc', target: 'loss', value: 320 },
  { source: 'fcc', target: 'coke', value: 6680 },
  // HCU products
  { source: 'hcu', target: 'die', value: 33000 },
  { source: 'hcu', target: 'jet', value: 24000 },
  { source: 'hcu', target: 'gas', value: 4000 },
  { source: 'hcu', target: 'loss', value: 280 },
  { source: 'hcu', target: 'fg',  value: 1220 },
  // Coker products
  { source: 'cok', target: 'gas', value: 9000 },
  { source: 'cok', target: 'die', value: 12000 },
  { source: 'cok', target: 'asp', value: 4500 },
  { source: 'cok', target: 'coke', value: 2820 },
  { source: 'cok', target: 'fg',  value: 5380 },
  { source: 'cok', target: 'loss', value: 300 },
  // Reformer products
  { source: 'rfg', target: 'gas', value: 38000 },
  { source: 'rfg', target: 'jet', value: 7000 },
  { source: 'rfg', target: 'fg',  value: 4400 },
  { source: 'rfg', target: 'asp', value: 800 },
  { source: 'rfg', target: 'loss', value: 340 },
  { source: 'rfg', target: 'coke', value: 0 },
  // close out leftovers
  { source: 'rfg', target: 'die', value: 0 },
];

// Imbalance band: fed in vs out delta in bbl/day
export const sankeyImbalanceBbl = 1240;
export const sankeyTotalIn = 240000 + 18000 + 6500;
export const sankeyTotalOut = 92000 + 78000 + 31000 + 14000 + 9500 + 29000 + 1240;

// ---------------------------------------------------------------------------
// Allocation waterfall
// ---------------------------------------------------------------------------
export interface WaterfallStep {
  id: string;
  label: string;
  delta: number;          // signed contribution in kbbl
  kind: 'start' | 'pos' | 'neg' | 'sub' | 'end';
}

export const waterfall: WaterfallStep[] = [
  { id: 'gross',  label: 'Gross production',     delta: 264500, kind: 'start' },
  { id: 'rcv',    label: 'Receipts adj.',        delta:  +2300, kind: 'pos' },
  { id: 'meter',  label: 'Meter proving',        delta:  -1450, kind: 'neg' },
  { id: 'temp',   label: 'Temperature corr.',    delta:   -820, kind: 'neg' },
  { id: 'bsw',    label: 'BS&W deduction',       delta:   -610, kind: 'neg' },
  { id: 'unacc',  label: 'Unaccounted losses',   delta:  -1240, kind: 'neg' },
  { id: 'tax',    label: 'Tax/severance volume', delta:   -380, kind: 'neg' },
  { id: 'net',    label: 'Certified net',        delta: 262300, kind: 'end' },
];

// ---------------------------------------------------------------------------
// Reconciliation variance heatmap (rows = streams, cols = days)
// ---------------------------------------------------------------------------
export const heatStreams = [
  'Gasoline',
  'Diesel',
  'Jet',
  'LPG',
  'Asphalt',
  'Coke',
  'Fuel Gas',
  'Crude in',
] as const;

export type HeatStream = (typeof heatStreams)[number];

export interface VarianceCell {
  stream: HeatStream;
  day: number;            // 0..13 (most recent = 13)
  variancePct: number;    // signed %
}

export const varianceHeatmap: VarianceCell[] = (() => {
  const out: VarianceCell[] = [];
  heatStreams.forEach((stream, si) => {
    let v = (rng() - 0.5) * 0.4;
    for (let d = 0; d < 14; d += 1) {
      // small random walk; some streams drift hotter
      const bias = si === 4 ? 0.04 : si === 6 ? -0.03 : 0;
      v += (rng() - 0.5) * 0.25 + bias;
      // occasional spikes
      if (rng() < 0.08) v += (rng() - 0.5) * 1.3;
      out.push({ stream, day: d, variancePct: +v.toFixed(3) });
    }
  });
  return out;
})();

export const varianceThresholdPct = 0.6;

// ---------------------------------------------------------------------------
// Daily closure trend
// ---------------------------------------------------------------------------
export interface ClosurePoint {
  day: number;            // 0..59 (most recent = 59)
  closurePct: number;     // %
}

export const closureTrend: ClosurePoint[] = (() => {
  const out: ClosurePoint[] = [];
  let v = 99.45;
  for (let d = 0; d < 60; d += 1) {
    v += (rng() - 0.5) * 0.16;
    // gentle improvement drift after day 25
    if (d > 25) v += 0.012;
    if (rng() < 0.05) v -= 0.32;
    v = Math.max(99.0, Math.min(99.92, v));
    out.push({ day: d, closurePct: +v.toFixed(3) });
  }
  return out;
})();

export const closureTargetLow = 99.4;
export const closureTargetHigh = 99.8;

// ---------------------------------------------------------------------------
// Net yield by unit
// ---------------------------------------------------------------------------
export interface UnitYield {
  unit: string;
  yieldPct: number;
  targetPct: number;
}

export const unitYields: UnitYield[] = [
  { unit: 'CDU',      yieldPct: 98.2, targetPct: 98.6 },
  { unit: 'FCC',      yieldPct: 76.4, targetPct: 75.8 },
  { unit: 'HCU',      yieldPct: 92.8, targetPct: 92.5 },
  { unit: 'Coker',    yieldPct: 64.1, targetPct: 65.4 },
  { unit: 'Reformer', yieldPct: 88.7, targetPct: 87.9 },
];

// ---------------------------------------------------------------------------
// Custody-transfer tickets
// ---------------------------------------------------------------------------
export type CustodyStatus = 'cleared' | 'pending' | 'flagged';

export interface CustodyTicket {
  id: string;
  stream: string;
  partner: string;
  grossBbl: number;
  netBbl: number;
  bswPct: number;
  tempCorrBbl: number;
  status: CustodyStatus;
}

const partners = ['Marathon', 'Phillips 66', 'Valero', 'Buckeye', 'Magellan', 'Enbridge', 'Plains', 'Energy Transfer'];
const streams = ['Gasoline', 'Diesel', 'Jet', 'Crude', 'LPG', 'Asphalt'];

export const custodyTickets: CustodyTicket[] = (() => {
  const out: CustodyTicket[] = [];
  for (let i = 0; i < 8; i += 1) {
    const gross = Math.round(between(8000, 42000));
    const bsw = +between(0.05, 0.6).toFixed(2);
    const tempDelta = -Math.round(gross * between(0.001, 0.004));
    const net = gross + tempDelta - Math.round(gross * (bsw / 100));
    const status: CustodyStatus =
      i === 1 ? 'flagged' : i === 4 ? 'pending' : i === 6 ? 'flagged' : 'cleared';
    out.push({
      id: `CT-${(8421 + i).toString()}`,
      stream: streams[i % streams.length],
      partner: partners[i % partners.length],
      grossBbl: gross,
      netBbl: net,
      bswPct: bsw,
      tempCorrBbl: tempDelta,
      status,
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function toneAccent(tone: KpiCard['tone']): string {
  if (tone === 'ok') return '#10b981';
  if (tone === 'warn') return '#f59e0b';
  if (tone === 'danger') return '#ef4444';
  return '#94a3b8';
}

export function statusColor(s: CustodyStatus): string {
  if (s === 'cleared') return '#10b981';
  if (s === 'pending') return '#f59e0b';
  return '#ef4444';
}

export function varianceColor(absPct: number): string {
  // 0..2% gradient: cool → amber → red
  if (absPct <= 0.15) return 'rgba(34, 211, 238, 0.18)';
  if (absPct <= 0.3)  return 'rgba(34, 211, 238, 0.38)';
  if (absPct <= 0.45) return 'rgba(132, 204, 22, 0.45)';
  if (absPct <= 0.6)  return 'rgba(245, 158, 11, 0.55)';
  if (absPct <= 0.9)  return 'rgba(249, 115, 22, 0.7)';
  return 'rgba(239, 68, 68, 0.82)';
}

export function nodeColor(tone: SankeyNode['tone']): string {
  if (tone === 'feed') return '#22d3ee';
  if (tone === 'unit') return '#fbbf24';
  if (tone === 'product') return '#a78bfa';
  return '#ef4444';
}

export function fmtBbl(n: number): string {
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toFixed(0);
}

export function fmtSigned(n: number): string {
  return (n >= 0 ? '+' : '') + n.toFixed(2);
}

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
export function buildKpis(seed?: number): KpiCard[] {
  if (seed === undefined) return kpis;
  const r = mulberry32(seed);
  const sp = (base: number, vol: number, drift: number) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < 24; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  return [
    { id: 'closure', label: 'Balance closure', value: '99.62', unit: '%', delta: 0.18, tone: 'ok', spark: sp(99.4, 0.08, 0.005) },
    { id: 'gap', label: 'Allocation gap', value: '742', unit: 'bbl/d', delta: -12.4, tone: 'warn', spark: sp(820, 80, -3) },
    { id: 'certified', label: 'Streams certified', value: '88.5', unit: '%', delta: 2.6, tone: 'ok', spark: sp(85, 1.1, 0.12) },
    { id: 'days', label: 'Days to close', value: '3.4', unit: 'd', delta: -8.1, tone: 'ok', spark: sp(4.2, 0.18, -0.04) },
    { id: 'custody', label: 'Custody mismatches', value: '6', delta: 20.0, tone: 'warn', spark: sp(4, 0.9, 0.08) },
    { id: 'auditor', label: 'Auditor exceptions', value: '14', delta: -6.7, tone: 'danger', spark: sp(18, 1.4, -0.2) },
  ];
}

export function buildVarianceHeatmap(seed?: number): VarianceCell[] {
  if (seed === undefined) return varianceHeatmap;
  const r = mulberry32(seed);
  const out: VarianceCell[] = [];
  heatStreams.forEach((stream, si) => {
    let v = (r() - 0.5) * 0.4;
    for (let d = 0; d < 14; d += 1) {
      const bias = si === 4 ? 0.04 : si === 6 ? -0.03 : 0;
      v += (r() - 0.5) * 0.25 + bias;
      if (r() < 0.08) v += (r() - 0.5) * 1.3;
      out.push({ stream, day: d, variancePct: +v.toFixed(3) });
    }
  });
  return out;
}

export function buildClosureTrend(seed?: number): ClosurePoint[] {
  if (seed === undefined) return closureTrend;
  const r = mulberry32(seed);
  const out: ClosurePoint[] = [];
  let v = 99.45;
  for (let d = 0; d < 60; d += 1) {
    v += (r() - 0.5) * 0.16;
    if (d > 25) v += 0.012;
    if (r() < 0.05) v -= 0.32;
    v = Math.max(99.0, Math.min(99.92, v));
    out.push({ day: d, closurePct: +v.toFixed(3) });
  }
  return out;
}

export function buildCustodyTickets(seed?: number): CustodyTicket[] {
  if (seed === undefined) return custodyTickets;
  const r = mulberry32(seed);
  const btw2 = (a: number, b: number) => a + r() * (b - a);
  const out: CustodyTicket[] = [];
  for (let i = 0; i < 8; i += 1) {
    const gross = Math.round(btw2(8000, 42000));
    const bsw = +btw2(0.05, 0.6).toFixed(2);
    const tempDelta = -Math.round(gross * btw2(0.001, 0.004));
    const net = gross + tempDelta - Math.round(gross * (bsw / 100));
    const status: CustodyStatus =
      i === 1 ? 'flagged' : i === 4 ? 'pending' : i === 6 ? 'flagged' : 'cleared';
    out.push({
      id: `CT-${(8421 + i).toString()}`,
      stream: streams[i % streams.length],
      partner: partners[i % partners.length],
      grossBbl: gross,
      netBbl: net,
      bswPct: bsw,
      tempCorrBbl: tempDelta,
      status,
    });
  }
  return out;
}
