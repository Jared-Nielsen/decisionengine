// Deterministic synthetic data for the Crude Scheduling & Trading Integration prototype.
// Pure functions, no React, no external deps. Seeded PRNG keeps every render stable.

export type CrudeGrade = 'WTI' | 'WCS' | 'Bakken' | 'Mars' | 'ANS' | 'Saharan';

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior period
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface FlowNode {
  id: string;
  label: string;
  sub?: string;
  col: 0 | 1 | 2 | 3; // sources -> tanks -> banks -> CDU
  y: number;
  height: number;
  totalBpd: number;
}

export interface FlowLink {
  from: string;
  to: string;
  bpd: number;
  grade: CrudeGrade;
}

export interface VesselArrival {
  id: string;
  vessel: string;
  berth: string;
  grade: CrudeGrade;
  parcelKbbl: number; // thousand barrels
  etaDay: number; // 0..14
  durationDays: number;
  status: 'on-time' | 'delayed' | 'at-risk' | 'discharging';
  demurrageRate: number; // $/day
  laytimeUsedPct: number;
}

export interface RailTrain {
  id: string;
  origin: string;
  destination: string;
  grade: CrudeGrade;
  volumeKbbl: number;
  etaDay: number;
  status: 'rolling' | 'staged' | 'delayed' | 'unloading';
  routeKey: 'bakken' | 'wcs' | 'permian';
}

export interface SpreadSeries {
  pair: string;
  series: number[]; // 60 daily points
  current: number;
  mean60: number;
}

export interface ScenarioCol {
  key: string;
  label: string;
  tone: 'base' | 'optimized' | 'stress';
  slateCostPerBbl: number;
  marginPerBbl: number;
  demurrageMUsd: number;
  daysOfCover: number;
  notes: string[];
}

export interface WaterfallStep {
  label: string;
  value: number; // $/bbl signed contribution; first and last entries are totals
  kind: 'total' | 'positive' | 'negative';
}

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

const between = (rng: () => number, lo: number, hi: number) => lo + (hi - lo) * rng();
const pick = <T>(rng: () => number, arr: T[]): T => arr[Math.floor(rng() * arr.length)];

// ------------------------------- COLORS -------------------------------------

export const GRADE_COLORS: Record<CrudeGrade, string> = {
  WTI: '#22d3ee', // cyan
  WCS: '#a78bfa', // violet (heavy)
  Bakken: '#34d399', // emerald (light sweet)
  Mars: '#f59e0b', // amber (medium sour)
  ANS: '#f472b6', // pink
  Saharan: '#fb7185', // rose (light sweet imported)
};

export const STATUS_COLORS = {
  'on-time': '#10b981',
  delayed: '#f59e0b',
  'at-risk': '#ef4444',
  discharging: '#22d3ee',
  rolling: '#22d3ee',
  staged: '#94a3b8',
  unloading: '#10b981',
} as const;

// ------------------------------- KPI STRIP ----------------------------------

export function buildKpis(seed = 7): KpiSpark[] {
  const rng = makeRng(seed);
  const trend = (start: number, drift: number, vol: number) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < 24; i++) {
      v += drift + (rng() - 0.5) * vol;
      out.push(v);
    }
    return out;
  };

  return [
    {
      key: 'days-cover',
      label: 'Tank-bottoms days of cover',
      value: '4.6',
      unit: 'd',
      delta: -0.3,
      status: 'warn',
      spark: trend(6.1, -0.06, 0.25),
    },
    {
      key: 'dock-util',
      label: 'Dock utilization',
      value: '82',
      unit: '%',
      delta: +3.4,
      status: 'ok',
      spark: trend(70, 0.45, 4),
    },
    {
      key: 'demurrage',
      label: 'Demurrage exposure',
      value: '$1.84M',
      delta: +12.1,
      status: 'danger',
      spark: trend(0.9, 0.04, 0.12),
    },
    {
      key: 'slate-gap',
      label: 'Slate optimization gap',
      value: '$0.42',
      unit: '/bbl',
      delta: -0.08,
      status: 'warn',
      spark: trend(0.55, -0.005, 0.04),
    },
    {
      key: 'pnl-delta',
      label: 'Trading P&L Δ vs plan',
      value: '+$3.2M',
      delta: +1.6,
      status: 'ok',
      spark: trend(1.8, 0.06, 0.3),
    },
    {
      key: 'noms',
      label: 'Cargo nominations',
      value: '14 / 6',
      unit: 'appr / pend',
      delta: +0,
      status: 'neutral',
      spark: trend(12, 0.08, 0.5),
    },
  ];
}

// ------------------------------- TANK FLOW ----------------------------------

export interface FlowGraph {
  nodes: FlowNode[];
  links: FlowLink[];
}

export function buildFlow(seed = 17): FlowGraph {
  const rng = makeRng(seed);

  const sources = [
    { id: 'src-dock-a', label: 'Dock A (VLCC)', sub: 'Mars / Saharan', grade: 'Mars' as CrudeGrade },
    { id: 'src-dock-b', label: 'Dock B (Aframax)', sub: 'WCS imports', grade: 'WCS' as CrudeGrade },
    { id: 'src-pipe', label: 'Pipeline injection', sub: 'WTI / Bakken', grade: 'WTI' as CrudeGrade },
    { id: 'src-rail', label: 'Crude-by-rail', sub: 'Bakken / WCS', grade: 'Bakken' as CrudeGrade },
  ];

  const tanks = [
    { id: 't-401', label: 'TK-401', sub: 'sweet light' },
    { id: 't-402', label: 'TK-402', sub: 'sour medium' },
    { id: 't-403', label: 'TK-403', sub: 'heavy sour' },
    { id: 't-404', label: 'TK-404', sub: 'segregated' },
  ];

  const banks = [
    { id: 'bk-1', label: 'Bank 1', sub: 'CDU-1 charge' },
    { id: 'bk-2', label: 'Bank 2', sub: 'CDU-2 charge' },
  ];

  const cdus = [
    { id: 'cdu-1', label: 'CDU-1', sub: '210 kbpd' },
    { id: 'cdu-2', label: 'CDU-2', sub: '165 kbpd' },
  ];

  const place = (items: { id: string; label: string; sub?: string }[], col: 0 | 1 | 2 | 3): FlowNode[] => {
    const total = items.length;
    const top = 30;
    const bottom = 460;
    const usable = bottom - top;
    const rowH = usable / total;
    return items.map((it, i) => ({
      id: it.id,
      label: it.label,
      sub: it.sub,
      col,
      y: top + i * rowH + 6,
      height: rowH - 14,
      totalBpd: 0,
    }));
  };

  const nodes: FlowNode[] = [
    ...place(sources, 0),
    ...place(tanks, 1),
    ...place(banks, 2),
    ...place(cdus, 3),
  ];

  // sources -> tanks (each source feeds 1-2 tanks)
  const links: FlowLink[] = [];
  const sourceGradeMap: Record<string, CrudeGrade[]> = {
    'src-dock-a': ['Mars', 'Saharan'],
    'src-dock-b': ['WCS', 'ANS'],
    'src-pipe': ['WTI', 'Bakken'],
    'src-rail': ['Bakken', 'WCS'],
  };
  const tankAffinity: Record<string, CrudeGrade[]> = {
    't-401': ['WTI', 'Bakken', 'Saharan'],
    't-402': ['Mars', 'ANS'],
    't-403': ['WCS'],
    't-404': ['Bakken', 'WTI'],
  };

  sources.forEach((s) => {
    const grades = sourceGradeMap[s.id];
    grades.forEach((g) => {
      const candidateTanks = tanks.filter((t) => tankAffinity[t.id].includes(g));
      const tank = candidateTanks.length ? pick(rng, candidateTanks) : pick(rng, tanks);
      links.push({
        from: s.id,
        to: tank.id,
        bpd: Math.round(between(rng, 35_000, 110_000) / 1000) * 1000,
        grade: g,
      });
    });
  });

  // tanks -> banks
  tanks.forEach((t, i) => {
    const bank = banks[i % banks.length];
    const incomingGrades = links.filter((l) => l.to === t.id).map((l) => l.grade);
    const grade = incomingGrades.length ? incomingGrades[0] : 'WTI';
    links.push({
      from: t.id,
      to: bank.id,
      bpd: Math.round(between(rng, 60_000, 140_000) / 1000) * 1000,
      grade,
    });
  });

  // banks -> CDUs
  banks.forEach((b, i) => {
    const cdu = cdus[i];
    links.push({
      from: b.id,
      to: cdu.id,
      bpd: Math.round(between(rng, 160_000, 220_000) / 1000) * 1000,
      grade: 'WTI',
    });
  });

  // tally totals on the destination side for label rendering
  const totalIn = new Map<string, number>();
  links.forEach((l) => totalIn.set(l.to, (totalIn.get(l.to) ?? 0) + l.bpd));
  nodes.forEach((n) => {
    n.totalBpd = totalIn.get(n.id) ?? 0;
    if (n.col === 0) {
      const out = links.filter((l) => l.from === n.id).reduce((s, l) => s + l.bpd, 0);
      n.totalBpd = out;
    }
  });

  return { nodes, links };
}

// ----------------------------- VESSEL ARRIVALS ------------------------------

export function buildVessels(seed = 31): VesselArrival[] {
  const rng = makeRng(seed);
  const berths = ['Dock A', 'Dock B', 'Dock C', 'Lightering'];
  const names = [
    'M/T Tarpon Star',
    'M/T Olympus',
    'M/T Iron Fjord',
    'M/T Calypso',
    'M/T Northern Star',
    'M/T Atlantic Pride',
    'M/T Saharan Falcon',
    'M/T Cape Henry',
    'M/T Nordic Veritas',
    'M/T Hudson Bay',
    'M/T Aurora',
    'M/T Polaris',
  ];
  const grades: CrudeGrade[] = ['WTI', 'WCS', 'Bakken', 'Mars', 'ANS', 'Saharan'];
  const statuses: VesselArrival['status'][] = ['on-time', 'on-time', 'on-time', 'delayed', 'at-risk', 'discharging'];

  const vessels: VesselArrival[] = [];
  for (let i = 0; i < 11; i++) {
    const eta = +between(rng, 0.2, 13.2).toFixed(1);
    const dur = +between(rng, 2, 5).toFixed(1);
    vessels.push({
      id: `v-${i}`,
      vessel: names[i % names.length],
      berth: berths[i % berths.length],
      grade: pick(rng, grades),
      parcelKbbl: Math.round(between(rng, 200, 1200) / 25) * 25,
      etaDay: eta,
      durationDays: dur,
      status: pick(rng, statuses),
      demurrageRate: Math.round(between(rng, 40_000, 80_000) / 1000) * 1000,
      laytimeUsedPct: Math.round(between(rng, 10, 95)),
    });
  }
  return vessels.sort((a, b) => a.etaDay - b.etaDay);
}

// ----------------------------- SLATE STACKED --------------------------------

export interface SlatePoint {
  day: number;
  parts: Record<CrudeGrade, number>;
}

export function buildSlate(seed = 53): SlatePoint[] {
  const rng = makeRng(seed);
  const out: SlatePoint[] = [];
  // base composition with smooth daily perturbation, plus a deliberate "switch" on day 7
  let base: Record<CrudeGrade, number> = { WCS: 0.40, Bakken: 0.25, WTI: 0.20, Mars: 0.08, ANS: 0.04, Saharan: 0.03 };
  for (let d = 0; d < 14; d++) {
    if (d === 7) base = { WCS: 0.30, Bakken: 0.22, WTI: 0.28, Mars: 0.10, ANS: 0.06, Saharan: 0.04 };
    const noisy = (Object.keys(base) as CrudeGrade[]).reduce<Record<CrudeGrade, number>>((acc, g) => {
      acc[g] = Math.max(0, base[g] + (rng() - 0.5) * 0.04);
      return acc;
    }, { WTI: 0, WCS: 0, Bakken: 0, Mars: 0, ANS: 0, Saharan: 0 });
    const sum = Object.values(noisy).reduce((s, v) => s + v, 0);
    (Object.keys(noisy) as CrudeGrade[]).forEach((g) => (noisy[g] = noisy[g] / sum));
    out.push({ day: d, parts: noisy });
  }
  return out;
}

// ------------------------------ WATERFALL -----------------------------------

export function buildWaterfall(): WaterfallStep[] {
  return [
    { label: 'Plan baseline', value: 12.40, kind: 'total' },
    { label: 'Cargo basis', value: +0.85, kind: 'positive' },
    { label: 'Blending uplift', value: +0.62, kind: 'positive' },
    { label: 'Hedge roll', value: +0.18, kind: 'positive' },
    { label: 'Demurrage drag', value: -0.41, kind: 'negative' },
    { label: 'Slate switch cost', value: -0.22, kind: 'negative' },
    { label: 'Realized', value: 13.42, kind: 'total' },
  ];
}

// -------------------------------- RAIL --------------------------------------

export function buildRail(seed = 71): RailTrain[] {
  const rng = makeRng(seed);
  const rows: RailTrain[] = [];
  const presets: Array<{ origin: string; routeKey: RailTrain['routeKey']; grade: CrudeGrade }> = [
    { origin: 'Stanley, ND', routeKey: 'bakken', grade: 'Bakken' },
    { origin: 'Tioga, ND', routeKey: 'bakken', grade: 'Bakken' },
    { origin: 'Hardisty, AB', routeKey: 'wcs', grade: 'WCS' },
    { origin: 'Edmonton, AB', routeKey: 'wcs', grade: 'WCS' },
    { origin: 'Midland, TX', routeKey: 'permian', grade: 'WTI' },
    { origin: 'Three Rivers, TX', routeKey: 'permian', grade: 'WTI' },
    { origin: 'Stanley, ND', routeKey: 'bakken', grade: 'Bakken' },
  ];
  const statuses: RailTrain['status'][] = ['rolling', 'rolling', 'staged', 'delayed', 'unloading'];
  presets.forEach((p, i) => {
    rows.push({
      id: `r-${i}`,
      origin: p.origin,
      destination: 'Refinery yard',
      grade: p.grade,
      volumeKbbl: Math.round(between(rng, 60, 75)),
      etaDay: +between(rng, 0.5, 9).toFixed(1),
      status: pick(rng, statuses),
      routeKey: p.routeKey,
    });
  });
  return rows.sort((a, b) => a.etaDay - b.etaDay);
}

// ------------------------------ SPREADS -------------------------------------

export function buildSpreads(seed = 97): SpreadSeries[] {
  const rng = makeRng(seed);
  const make = (pair: string, mid: number, vol: number, drift: number): SpreadSeries => {
    const series: number[] = [];
    let v = mid;
    for (let i = 0; i < 60; i++) {
      v += drift + (rng() - 0.5) * vol;
      series.push(+v.toFixed(2));
    }
    const mean60 = series.reduce((s, x) => s + x, 0) / series.length;
    return { pair, series, current: series[series.length - 1], mean60: +mean60.toFixed(2) };
  };
  return [
    make('WTI–Brent', -2.4, 0.4, 0.01),
    make('WCS–WTI', -14.2, 0.7, -0.04),
    make('LLS–WTI', +1.6, 0.3, -0.005),
    make('Mars–WTI', +0.9, 0.35, 0.012),
    make('Bakken–WTI', -0.6, 0.25, 0.004),
  ];
}

// ----------------------------- SCENARIOS ------------------------------------

export function buildScenarios(): ScenarioCol[] {
  return [
    {
      key: 'current',
      label: 'Current Plan',
      tone: 'base',
      slateCostPerBbl: 71.40,
      marginPerBbl: 12.40,
      demurrageMUsd: 1.84,
      daysOfCover: 4.6,
      notes: ['Locked vessel lineup', 'Hedge book aligned to plan', 'No slot swaps applied'],
    },
    {
      key: 'optimized',
      label: 'Optimized Plan',
      tone: 'optimized',
      slateCostPerBbl: 70.62,
      marginPerBbl: 13.42,
      demurrageMUsd: 1.18,
      daysOfCover: 5.1,
      notes: ['Swap cargo C-7 → C-9 (save $0.22/bbl)', 'Re-segregate TK-404 to Bakken', 'Defer 1 unit-train 24h'],
    },
    {
      key: 'stress',
      label: 'Stress (Hurricane)',
      tone: 'stress',
      slateCostPerBbl: 72.85,
      marginPerBbl: 9.10,
      demurrageMUsd: 3.95,
      daysOfCover: 3.2,
      notes: ['Dock A closed 48h', 'Pipeline curtailed 30%', 'Increase rail throughput'],
    },
  ];
}
