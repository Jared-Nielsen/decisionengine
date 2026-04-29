// Deterministic synthetic data for the Hydrogen Network MINLP prototype.
// Pure functions, seeded mulberry32 PRNG, no React, no external deps.
//
// Models a refinery hydrogen system as a directed network of producers
// (SMR, catalytic reformer PSA tail, recycle), purifiers (PSA), and
// consumers (HCR, NHT, DHT, GHT, CCR fuel offtake) with vents/fuel sinks.
// Scales: H2 demand 80–150 MMscfd, SMR cap 100 MMscfd, purities 75–99.9%,
// pressures 200–2500 psi.

// ------------------------------- TYPES --------------------------------------

export type Status = 'ok' | 'warn' | 'danger' | 'neutral';

export interface Kpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior period
  status: Status;
  spark: number[];
  icon: 'network' | 'activity' | 'zap' | 'wind';
}

// Network graph
export type NodeKind = 'source' | 'purifier' | 'consumer' | 'sink';

export interface H2Node {
  id: string;
  label: string;
  sub?: string;
  kind: NodeKind;
  x: number;
  y: number;
  flow: number; // MMscfd flowing through (sum of in or out, whichever is larger)
  purity: number; // mole% H2
  pressure: number; // psi
}

export interface H2Edge {
  id: string;
  from: string;
  to: string;
  flow: number; // MMscfd
  purity: number; // mole% H2
}

// Pinch composite curves: cumulative flow on x, purity on y.
export interface PinchPoint {
  flow: number; // cumulative MMscfd
  purity: number; // mole%
}

export interface PinchCurves {
  source: PinchPoint[]; // sources sorted by purity desc → cumulative
  sink: PinchPoint[]; // sinks sorted by purity req desc → cumulative
  pinch: { flow: number; purity: number };
  surplus: number; // MMscfd excess at pinch (surplus → vent / fuel)
  shortfall: number; // MMscfd shortfall (must come from fresh)
}

// Feasible polytope (purity × pressure)
export interface PolyVertex {
  purity: number; // mole%
  pressure: number; // psi
}

export interface FeasibleRegion {
  vertices: PolyVertex[]; // CCW polygon in (purity, pressure)
  current: PolyVertex;
  optimum: PolyVertex;
  envelope: { purity: [number, number]; pressure: [number, number] };
}

// Allocation matrix
export interface AllocationCell {
  source: string;
  consumer: string;
  flow: number; // MMscfd assigned (0 if not connected)
  slack: number; // MMscfd unused capacity vs link cap
  purity: number;
}

export interface AllocationTable {
  sources: { id: string; label: string; supply: number; purity: number }[];
  consumers: { id: string; label: string; demand: number; minPurity: number }[];
  cells: AllocationCell[];
}

// PSA cycle (8-min cycle, 4 beds)
export type PsaState =
  | 'adsorb'
  | 'pressurize'
  | 'equalize'
  | 'blowdown'
  | 'purge'
  | 'repressure';

export interface PsaSegment {
  bed: number; // 1..4
  state: PsaState;
  start: number; // minutes from cycle start
  end: number;
}

// Cost decomposition
export interface CostBar {
  key: string;
  label: string;
  baseline: number; // $ /day
  optimized: number; // $ /day
  unit?: string;
}

// ------------------------------- COLORS -------------------------------------

export const STATUS_COLOR: Record<Status, string> = {
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  neutral: '#94a3b8',
};

export const NODE_KIND_COLOR: Record<NodeKind, string> = {
  source: '#fbbf24', // amber-400 primary
  purifier: '#22d3ee', // accent-400 secondary
  consumer: '#a78bfa', // violet
  sink: '#64748b', // slate
};

// Purity → color (low purity rust → high purity bright cyan/amber).
export function purityColor(p: number): string {
  // 75 .. 99.9 -> rust .. amber .. cyan
  const t = Math.max(0, Math.min(1, (p - 75) / (99.9 - 75)));
  if (t < 0.5) {
    const tt = t / 0.5;
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
    // #b45309 (rust) → #fbbf24 (amber-400)
    return `rgb(${lerp(0xb4, 0xfb)},${lerp(0x53, 0xbf)},${lerp(0x09, 0x24)})`;
  } else {
    const tt = (t - 0.5) / 0.5;
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
    // #fbbf24 (amber-400) → #22d3ee (cyan-400)
    return `rgb(${lerp(0xfb, 0x22)},${lerp(0xbf, 0xd3)},${lerp(0x24, 0xee)})`;
  }
}

export const PSA_STATE_COLOR: Record<PsaState, string> = {
  adsorb: '#fbbf24', // amber-400
  pressurize: '#22d3ee', // accent-400
  equalize: '#a78bfa', // violet
  blowdown: '#f97316', // orange
  purge: '#94a3b8', // slate
  repressure: '#34d399', // emerald
};

export const PSA_STATE_LABEL: Record<PsaState, string> = {
  adsorb: 'Adsorbing',
  pressurize: 'Pressurizing',
  equalize: 'Equalizing',
  blowdown: 'Blowdown',
  purge: 'Purge',
  repressure: 'Repressure',
};

// ------------------------------- PRNG ---------------------------------------

/** Mulberry32 — deterministic, fast, good enough for visuals. */
export function makeRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------- KPI STRIP ----------------------------------

export function buildKpis(seed = 17): Kpi[] {
  const rng = makeRng(seed);
  const trend = (start: number, drift: number, vol: number, n = 24) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < n; i++) {
      v += drift + (rng() - 0.5) * vol;
      out.push(v);
    }
    return out;
  };

  return [
    {
      key: 'h2-prod',
      label: 'H2 produced',
      value: '128.4',
      unit: 'MMscfd',
      delta: +1.8,
      status: 'ok',
      spark: trend(124, 0.18, 1.4),
      icon: 'network',
    },
    {
      key: 'h2-cons',
      label: 'H2 consumed',
      value: '121.7',
      unit: 'MMscfd',
      delta: +0.6,
      status: 'ok',
      spark: trend(118, 0.16, 1.2),
      icon: 'activity',
    },
    {
      key: 'recovery',
      label: 'Recovery',
      value: '94.8',
      unit: '%',
      delta: +2.4,
      status: 'ok',
      spark: trend(92.0, 0.12, 0.4),
      icon: 'activity',
    },
    {
      key: 'vent-avoided',
      label: 'Fuel-gas dump avoided',
      value: '6.3',
      unit: 'MMscfd',
      delta: +18.2,
      status: 'ok',
      spark: trend(4.8, 0.06, 0.5),
      icon: 'wind',
    },
    {
      key: 'kwh-saved',
      label: 'Electricity equiv saved',
      value: '11,840',
      unit: 'kWh/d',
      delta: +7.4,
      status: 'ok',
      spark: trend(10500, 60, 220),
      icon: 'zap',
    },
    {
      key: 'uplift',
      label: '$/d uplift',
      value: '$48,600',
      unit: '/day',
      delta: +12.1,
      status: 'ok',
      spark: trend(42000, 280, 800),
      icon: 'zap',
    },
  ];
}

// ------------------------------- NETWORK GRAPH -------------------------------

export interface H2Network {
  nodes: H2Node[];
  edges: H2Edge[];
}

export function buildNetwork(seed = 31): H2Network {
  const rng = makeRng(seed);

  // Layout: 4 columns
  // col 0 (sources): SMR, CCR-PSA tail, Recycle (HCR off-gas)
  // col 1 (purifier): PSA
  // col 2 (consumers): HCR, NHT, DHT, GHT
  // col 3 (sinks): Fuel header, Vent stack
  const nodes: H2Node[] = [
    // Sources
    { id: 's-smr', label: 'SMR', sub: 'Steam-methane reformer', kind: 'source', x: 60, y: 90, flow: 96, purity: 99.6, pressure: 350 },
    { id: 's-ccr', label: 'CCR PSA tail', sub: 'Reformer net gas', kind: 'source', x: 60, y: 230, flow: 38, purity: 86.4, pressure: 280 },
    { id: 's-rec', label: 'HCR recycle', sub: 'Recycle compressor', kind: 'source', x: 60, y: 370, flow: 22, purity: 78.5, pressure: 1900 },
    // Purifier
    { id: 'p-psa', label: 'PSA', sub: '4-bed cycle', kind: 'purifier', x: 320, y: 230, flow: 60, purity: 99.4, pressure: 320 },
    // Consumers
    { id: 'c-hcr', label: 'HCR', sub: 'Hydrocracker', kind: 'consumer', x: 600, y: 80, flow: 64, purity: 92.1, pressure: 2200 },
    { id: 'c-nht', label: 'NHT', sub: 'Naphtha HDT', kind: 'consumer', x: 600, y: 180, flow: 18, purity: 88.5, pressure: 480 },
    { id: 'c-dht', label: 'DHT', sub: 'Diesel HDT', kind: 'consumer', x: 600, y: 280, flow: 26, purity: 90.0, pressure: 950 },
    { id: 'c-ght', label: 'GHT', sub: 'Gasoil HDT', kind: 'consumer', x: 600, y: 380, flow: 14, purity: 87.2, pressure: 720 },
    // Sinks
    { id: 'k-fuel', label: 'Fuel header', sub: 'to fired heaters', kind: 'sink', x: 880, y: 160, flow: 8, purity: 70, pressure: 50 },
    { id: 'k-vent', label: 'Vent / flare', sub: 'safety relief', kind: 'sink', x: 880, y: 320, flow: 1.6, purity: 65, pressure: 14 },
  ];

  const e = (id: string, from: string, to: string, flow: number, purity: number): H2Edge => ({
    id,
    from,
    to,
    flow: +flow.toFixed(1),
    purity: +purity.toFixed(1),
  });

  // Add small jitter for visual realism (deterministic).
  const jit = (v: number, mag: number) => +(v + (rng() - 0.5) * mag).toFixed(1);

  const edges: H2Edge[] = [
    // SMR is high-purity, splits to HCR + PSA bypass + NHT topup
    e('e1', 's-smr', 'c-hcr', jit(48, 2), 99.6),
    e('e2', 's-smr', 'p-psa', jit(28, 1.2), 99.6),
    e('e3', 's-smr', 'c-nht', jit(12, 1), 99.6),
    e('e4', 's-smr', 'c-dht', jit(8, 1), 99.6),
    // CCR tail mostly goes to PSA (purification) and DHT/GHT directly
    e('e5', 's-ccr', 'p-psa', jit(20, 1.2), 86.4),
    e('e6', 's-ccr', 'c-dht', jit(10, 0.8), 86.4),
    e('e7', 's-ccr', 'c-ght', jit(8, 0.6), 86.4),
    // HCR recycle → returns to HCR
    e('e8', 's-rec', 'c-hcr', jit(16, 1), 78.5),
    e('e9', 's-rec', 'k-fuel', jit(6, 0.5), 78.5),
    // PSA → HCR (high purity), GHT, NHT
    e('e10', 'p-psa', 'c-hcr', jit(34, 1.5), 99.4),
    e('e11', 'p-psa', 'c-nht', jit(8, 0.6), 99.4),
    e('e12', 'p-psa', 'c-ght', jit(6, 0.5), 99.4),
    // PSA → vent (small)
    e('e13', 'p-psa', 'k-vent', jit(1.6, 0.3), 35),
    // Consumer off-gas to fuel
    e('e14', 'c-hcr', 'k-fuel', jit(2, 0.3), 75),
  ];

  return { nodes, edges };
}

// ------------------------------- PINCH --------------------------------------

export function buildPinch(seed = 43): PinchCurves {
  const rng = makeRng(seed);
  // Source streams (purity, flow MMscfd)
  const rawSources: { purity: number; flow: number }[] = [
    { purity: 99.6, flow: 96 + (rng() - 0.5) * 2 }, // SMR
    { purity: 99.4, flow: 60 + (rng() - 0.5) * 2 }, // PSA product (counted as source after purification)
    { purity: 86.4, flow: 38 + (rng() - 0.5) * 1.5 }, // CCR tail
    { purity: 78.5, flow: 22 + (rng() - 0.5) * 1 }, // HCR recycle
  ];
  // Sink streams (min purity required, flow demanded)
  const rawSinks: { purity: number; flow: number }[] = [
    { purity: 92.1, flow: 64 }, // HCR
    { purity: 90.0, flow: 26 }, // DHT
    { purity: 88.5, flow: 18 }, // NHT
    { purity: 87.2, flow: 14 }, // GHT
    { purity: 80.0, flow: 8 }, // fuel offtake (low spec)
  ];

  // Sort sources by purity desc, sinks by purity-required desc, build cumulative.
  const sortedSrc = [...rawSources].sort((a, b) => b.purity - a.purity);
  const sortedSnk = [...rawSinks].sort((a, b) => b.purity - a.purity);

  const cumulate = (arr: { purity: number; flow: number }[]): PinchPoint[] => {
    const pts: PinchPoint[] = [{ flow: 0, purity: arr[0].purity }];
    let cum = 0;
    for (const s of arr) {
      cum += s.flow;
      pts.push({ flow: +cum.toFixed(2), purity: s.purity });
    }
    return pts;
  };

  const source = cumulate(sortedSrc);
  const sink = cumulate(sortedSnk);

  // Pinch: smallest gap between source and sink curves at common flow.
  // For visuals we pick the inflection where sink purity drops below source supply
  // (around the HCR/DHT boundary).
  const totalSink = sortedSnk.reduce((s, x) => s + x.flow, 0);
  const totalSrc = sortedSrc.reduce((s, x) => s + x.flow, 0);
  const pinchFlow = sortedSnk[0].flow + sortedSnk[1].flow; // after HCR + DHT
  const pinchPurity = sortedSnk[1].purity;

  return {
    source,
    sink,
    pinch: { flow: +pinchFlow.toFixed(1), purity: +pinchPurity.toFixed(1) },
    surplus: +(totalSrc - totalSink).toFixed(1),
    shortfall: 0,
  };
}

// ------------------------------- FEASIBLE REGION ----------------------------

export function buildFeasibleRegion(): FeasibleRegion {
  // Polygon in (purity %, pressure psi) representing operable HCR makeup envelope.
  // Constraints:
  //  - purity ≥ 88% (catalyst aging floor)
  //  - purity ≤ 99.5% (PSA product cap)
  //  - pressure ≥ 1800 psi (min for hydrocracking)
  //  - pressure ≤ 2400 psi (mech design)
  //  - sloped recycle compressor curve: pressure ≤ 2700 - 8*(99.5-purity)*15
  //    simplified as a chamfer cutting the upper-right corner.
  const vertices: PolyVertex[] = [
    { purity: 88, pressure: 1800 },
    { purity: 99.5, pressure: 1800 },
    { purity: 99.5, pressure: 2400 },
    { purity: 94, pressure: 2400 },
    { purity: 88, pressure: 2150 }, // chamfered (recycle-compressor head limit)
  ];
  return {
    vertices,
    current: { purity: 91.4, pressure: 2050 },
    optimum: { purity: 95.8, pressure: 2280 },
    envelope: { purity: [85, 100], pressure: [1700, 2500] },
  };
}

// ------------------------------- ALLOCATION TABLE ---------------------------

export function buildAllocation(): AllocationTable {
  const sources = [
    { id: 'SMR', label: 'SMR', supply: 96, purity: 99.6 },
    { id: 'PSA', label: 'PSA product', supply: 60, purity: 99.4 },
    { id: 'CCR', label: 'CCR tail', supply: 38, purity: 86.4 },
    { id: 'REC', label: 'HCR recycle', supply: 22, purity: 78.5 },
  ];
  const consumers = [
    { id: 'HCR', label: 'HCR', demand: 64, minPurity: 92 },
    { id: 'DHT', label: 'DHT', demand: 26, minPurity: 90 },
    { id: 'NHT', label: 'NHT', demand: 18, minPurity: 88 },
    { id: 'GHT', label: 'GHT', demand: 14, minPurity: 87 },
    { id: 'CCR-FUEL', label: 'Fuel hdr', demand: 8, minPurity: 70 },
  ];
  // Hand-tuned allocation roughly matching network edges.
  const M: Record<string, Record<string, number>> = {
    SMR: { HCR: 48, DHT: 8, NHT: 12, GHT: 0, 'CCR-FUEL': 0 },
    PSA: { HCR: 34, DHT: 6, NHT: 8, GHT: 6, 'CCR-FUEL': 0 },
    CCR: { HCR: 0, DHT: 10, NHT: 0, GHT: 8, 'CCR-FUEL': 6 },
    REC: { HCR: 16, DHT: 0, NHT: 0, GHT: 0, 'CCR-FUEL': 6 },
  };
  const linkCap: Record<string, Record<string, number>> = {
    SMR: { HCR: 60, DHT: 14, NHT: 18, GHT: 8, 'CCR-FUEL': 4 },
    PSA: { HCR: 40, DHT: 10, NHT: 12, GHT: 10, 'CCR-FUEL': 4 },
    CCR: { HCR: 6, DHT: 14, NHT: 6, GHT: 12, 'CCR-FUEL': 8 },
    REC: { HCR: 22, DHT: 4, NHT: 4, GHT: 4, 'CCR-FUEL': 8 },
  };
  const cells: AllocationCell[] = [];
  sources.forEach((s) => {
    consumers.forEach((c) => {
      const flow = M[s.id][c.id] ?? 0;
      const cap = linkCap[s.id][c.id] ?? 0;
      cells.push({
        source: s.id,
        consumer: c.id,
        flow,
        slack: Math.max(0, +(cap - flow).toFixed(1)),
        purity: s.purity,
      });
    });
  });
  return { sources, consumers, cells };
}

// ------------------------------- PSA CYCLE ----------------------------------

/**
 * 4-bed PSA cycle, 8-minute total, 2-min slot per bed phase rotation.
 * Phases (simplified Skarstrom + equalizations): adsorb (4) → equalize (1) →
 * blowdown (0.5) → purge (1) → equalize-up (0.5) → repressure (1).
 * Each bed is offset by 2 minutes.
 */
export function buildPsaCycle(): PsaSegment[] {
  const cycle: { state: PsaState; dur: number }[] = [
    { state: 'adsorb', dur: 4 },
    { state: 'equalize', dur: 0.5 },
    { state: 'blowdown', dur: 0.5 },
    { state: 'purge', dur: 1 },
    { state: 'equalize', dur: 0.5 },
    { state: 'repressure', dur: 1 },
    { state: 'pressurize', dur: 0.5 },
  ];
  // Total = 8 min
  const total = 8;
  const segments: PsaSegment[] = [];
  for (let bed = 1; bed <= 4; bed++) {
    const offset = (bed - 1) * 2; // bed phase offset
    let cursor = -offset; // shift backward so slots align across beds
    for (const seg of cycle) {
      let start = cursor;
      let end = cursor + seg.dur;
      // wrap into [0, total]
      if (end <= 0) {
        cursor = end;
        continue;
      }
      if (start < 0 && end > 0) {
        // split: tail goes to start of cycle window from 0
        segments.push({ bed, state: seg.state, start: 0, end: +end.toFixed(2) });
        cursor = end;
        continue;
      }
      if (start >= total) {
        cursor = end;
        continue;
      }
      if (end > total) {
        segments.push({ bed, state: seg.state, start: +start.toFixed(2), end: total });
        // and a head wrap to 0
        const headEnd = +(end - total).toFixed(2);
        if (headEnd > 0) {
          segments.push({ bed, state: seg.state, start: 0, end: headEnd });
        }
        cursor = end;
        continue;
      }
      segments.push({ bed, state: seg.state, start: +start.toFixed(2), end: +end.toFixed(2) });
      cursor = end;
    }
  }
  return segments;
}

export const PSA_CYCLE_MINUTES = 8;

// ------------------------------- COST DECOMPOSITION -------------------------

export function buildCostDecomp(): CostBar[] {
  return [
    {
      key: 'smr-feed',
      label: 'SMR feed gas',
      baseline: 184_400,
      optimized: 168_200,
      unit: '$/d',
    },
    {
      key: 'psa-recovery',
      label: 'PSA recovery loss',
      baseline: 28_900,
      optimized: 14_200,
      unit: '$/d',
    },
    {
      key: 'recycle-compr',
      label: 'Recycle compression',
      baseline: 22_400,
      optimized: 19_600,
      unit: '$/d',
    },
    {
      key: 'vented',
      label: 'Vented / flared losses',
      baseline: 12_800,
      optimized: 3_400,
      unit: '$/d',
    },
    {
      key: 'fuel-credit',
      label: 'Fuel-credit value',
      baseline: -8_200,
      optimized: -10_400,
      unit: '$/d',
    },
  ];
}

// ------------------------------- FORMATTERS ---------------------------------

export const fmtUsd = (v: number) => {
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(2)}M`;
  if (a >= 1_000) return `${sign}$${(a / 1_000).toFixed(1)}k`;
  return `${sign}$${a.toFixed(0)}`;
};

export const fmtFlow = (v: number) => `${v.toFixed(1)} MMscfd`;
export const fmtPurity = (v: number) => `${v.toFixed(1)}%`;
export const fmtPsi = (v: number) => `${v.toFixed(0)} psi`;
