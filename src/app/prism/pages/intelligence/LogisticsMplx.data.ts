// Deterministic synthetic data for the Integrated Logistics & MPLX prototype.
// Pure functions; seeded mulberry32 PRNG for stable visuals every render.

export type Mode = 'pipeline' | 'marine' | 'rail' | 'truck';

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior period
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface PipelineNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  kind: 'origin' | 'hub' | 'terminal' | 'refinery' | 'export';
}

export interface PipelineEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  capacityKbpd: number;
  flowKbpd: number;
}

export interface PipelineSchematic {
  width: number;
  height: number;
  nodes: PipelineNode[];
  edges: PipelineEdge[];
}

export interface Vessel {
  id: string;
  vessel: string;
  berth: string;
  parcelKbbl: number;
  grade: string;
  etaDay: number; // 0..14
  durationDays: number;
  status: 'on-time' | 'delayed' | 'at-risk' | 'discharging' | 'departed';
  demurrageRate: number; // $/day
  laytimeUsedPct: number;
}

export interface RailTrain {
  id: string;
  origin: string;
  originXY: [number, number];
  destination: string;
  destXY: [number, number];
  progress: number; // 0..1 along route
  grade: string;
  carloads: number;
  etaHours: number;
  status: 'rolling' | 'staged' | 'delayed' | 'unloading';
}

export interface ModeSlice {
  mode: Mode;
  bblShare: number; // 0..1
  costPerBbl: number;
  totalKbbl: number;
}

export interface ModeCostStack {
  mode: Mode;
  parts: { label: string; value: number }[]; // $ contributions
}

export interface HeatRow {
  asset: string;
  capacityKbpd: number;
  hours: number[]; // length 24, utilization 0..1.1
}

export interface OnTimeSeries {
  mode: Mode;
  series: number[]; // 60 daily on-time %
  current: number;
  target: number;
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

export const MODE_COLORS: Record<Mode, string> = {
  pipeline: '#fbbf24', // amber-400
  marine: '#22d3ee', // accent
  rail: '#a78bfa', // violet
  truck: '#34d399', // emerald
};

export const STATUS_COLORS = {
  'on-time': '#10b981',
  delayed: '#f59e0b',
  'at-risk': '#ef4444',
  discharging: '#22d3ee',
  departed: '#94a3b8',
  rolling: '#22d3ee',
  staged: '#94a3b8',
  unloading: '#10b981',
} as const;

export function utilizationColor(util: number): string {
  // < 0.6 ok, 0.6-0.85 watch, 0.85-0.98 hot, > 0.98 critical
  if (util >= 0.98) return '#ef4444';
  if (util >= 0.85) return '#f59e0b';
  if (util >= 0.6) return '#fbbf24';
  return '#22d3ee';
}

// ------------------------------- KPI STRIP ----------------------------------

export function buildKpis(seed = 11): KpiSpark[] {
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
      key: 'throughput-util',
      label: 'Throughput utilization',
      value: '87.4',
      unit: '%',
      delta: +1.8,
      status: 'ok',
      spark: trend(82, 0.18, 1.2),
    },
    {
      key: 'demurrage',
      label: 'Weighted demurrage exposure',
      value: '$2.41M',
      delta: +14.2,
      status: 'danger',
      spark: trend(1.6, 0.04, 0.18),
    },
    {
      key: 'on-time',
      label: 'On-time deliveries',
      value: '92.6',
      unit: '%',
      delta: -0.7,
      status: 'warn',
      spark: trend(94, -0.06, 0.5),
    },
    {
      key: 'cap-locked',
      label: 'Capacity locked (firm)',
      value: '78',
      unit: '%',
      delta: +2.4,
      status: 'ok',
      spark: trend(72, 0.18, 0.9),
    },
    {
      key: 'mode-mix',
      label: 'Mode-mix cost',
      value: '$3.62',
      unit: '/bbl',
      delta: -1.1,
      status: 'ok',
      spark: trend(3.85, -0.008, 0.06),
    },
    {
      key: 'line-pack',
      label: 'Line-pack inventory',
      value: '4.82',
      unit: 'M bbl',
      delta: +0.6,
      status: 'neutral',
      spark: trend(4.6, 0.008, 0.06),
    },
  ];
}

// ----------------------------- PIPELINE SCHEMATIC ---------------------------

export function buildPipelineSchematic(seed = 23): PipelineSchematic {
  const rng = makeRng(seed);
  const W = 1100;
  const H = 460;

  const nodes: PipelineNode[] = [
    // origins / fields
    { id: 'cushing', label: 'Cushing', sub: 'WTI hub', x: 130, y: 110, kind: 'hub' },
    { id: 'patoka', label: 'Patoka', sub: 'IL crude hub', x: 410, y: 90, kind: 'hub' },
    { id: 'wood-river', label: 'Wood River', sub: 'refinery', x: 360, y: 200, kind: 'refinery' },
    { id: 'catlettsburg', label: 'Catlettsburg', sub: 'refinery', x: 720, y: 130, kind: 'refinery' },
    { id: 'robinson', label: 'Robinson', sub: 'refinery', x: 540, y: 175, kind: 'refinery' },
    { id: 'garyville', label: 'Garyville', sub: 'refinery', x: 470, y: 380, kind: 'refinery' },
    { id: 'memphis', label: 'Memphis', sub: 'terminal', x: 620, y: 320, kind: 'terminal' },
    { id: 'lake-charles', label: 'Lake Charles', sub: 'GoM hub', x: 320, y: 410, kind: 'hub' },
    { id: 'ho-ho-east', label: 'Ho-Ho East', sub: 'Houma', x: 650, y: 410, kind: 'hub' },
    { id: 'st-james', label: 'St. James', sub: 'LA hub', x: 540, y: 410, kind: 'hub' },
    { id: 'galveston', label: 'Galveston', sub: 'export dock', x: 200, y: 410, kind: 'export' },
    { id: 'detroit', label: 'Detroit', sub: 'refinery', x: 870, y: 200, kind: 'refinery' },
    { id: 'speedway', label: 'Findlay HQ', sub: 'logistics ops', x: 870, y: 290, kind: 'terminal' },
    { id: 'capwood', label: 'Capwood', sub: 'pipeline tie-in', x: 460, y: 280, kind: 'hub' },
    { id: 'mid-valley', label: 'Mid-Valley', sub: 'pipeline tie-in', x: 740, y: 240, kind: 'hub' },
  ];

  const mk = (
    id: string,
    from: string,
    to: string,
    label: string,
    cap: number,
    flowMin: number,
    flowMax: number,
  ): PipelineEdge => ({
    id,
    from,
    to,
    label,
    capacityKbpd: cap,
    flowKbpd: Math.round(between(rng, flowMin, flowMax)),
  });

  const edges: PipelineEdge[] = [
    mk('cushing-patoka', 'cushing', 'patoka', 'Ozark', 360, 240, 340),
    mk('patoka-wood', 'patoka', 'wood-river', 'Wood River sys', 240, 140, 220),
    mk('patoka-robinson', 'patoka', 'robinson', 'Patoka–Robinson', 200, 110, 195),
    mk('robinson-catlett', 'robinson', 'catlettsburg', 'Robinson–CB', 180, 90, 170),
    mk('mid-valley', 'patoka', 'mid-valley', 'Mid-Valley', 240, 130, 230),
    mk('mid-valley-detroit', 'mid-valley', 'detroit', 'MV–Detroit', 220, 110, 210),
    mk('mid-valley-cb', 'mid-valley', 'catlettsburg', 'MV–Catlettsburg', 200, 90, 190),
    mk('capwood', 'wood-river', 'capwood', 'Capwood', 110, 50, 100),
    mk('capwood-rob', 'capwood', 'robinson', 'Capwood–Rob', 100, 40, 95),
    mk('garyville-memphis', 'garyville', 'memphis', 'Garyville–Memphis', 320, 180, 305),
    mk('memphis-cb', 'memphis', 'catlettsburg', 'Memphis–CB', 200, 90, 175),
    mk('ho-ho-stj', 'ho-ho-east', 'st-james', 'Ho-Ho West leg', 800, 480, 760),
    mk('stj-garyville', 'st-james', 'garyville', 'St James–Garyville', 500, 280, 470),
    mk('lc-stj', 'lake-charles', 'st-james', 'LOOP capwood', 400, 180, 360),
    mk('cushing-galveston', 'cushing', 'galveston', 'TexStar export', 600, 320, 580),
    mk('detroit-speedway', 'detroit', 'speedway', 'Findlay tie', 140, 70, 130),
  ];

  return { width: W, height: H, nodes, edges };
}

// ----------------------------- VESSEL SCHEDULE ------------------------------

export function buildVessels(seed = 41): Vessel[] {
  const rng = makeRng(seed);
  const berths = ['Garyville-1', 'Garyville-2', 'St. James-A', 'St. James-B', 'LOOP-Sea', 'Texas City'];
  const names = [
    'M/T Sabine Sun',
    'M/T Bayou Crest',
    'M/T Mississippi Star',
    'M/T Atlantic Pride',
    'M/T Gulf Crown',
    'M/T Cape Diamond',
    'M/T Houston Trader',
    'M/T Northern Lights',
    'M/T Patoka Voyager',
    'M/T Mid-Valley Pride',
    'M/T Findlay Spirit',
    'M/T Crescent Bay',
    'M/T Calypso',
    'M/T Polar Star',
  ];
  const grades = ['WTI', 'WCS', 'Mars', 'ANS', 'LLS', 'Bakken', 'Bonny Light'];
  const statuses: Vessel['status'][] = [
    'on-time',
    'on-time',
    'on-time',
    'discharging',
    'delayed',
    'at-risk',
    'departed',
  ];

  const out: Vessel[] = [];
  for (let i = 0; i < 14; i++) {
    const eta = +between(rng, -1.5, 13).toFixed(1);
    const dur = +between(rng, 1.4, 4.2).toFixed(1);
    out.push({
      id: `v-${i}`,
      vessel: names[i % names.length],
      berth: berths[i % berths.length],
      parcelKbbl: Math.round(between(rng, 100, 1200) / 25) * 25,
      grade: pick(rng, grades),
      etaDay: eta,
      durationDays: dur,
      status: pick(rng, statuses),
      demurrageRate: Math.round(between(rng, 40_000, 80_000) / 1000) * 1000,
      laytimeUsedPct: Math.round(between(rng, 5, 95)),
    });
  }
  return out.sort((a, b) => a.etaDay - b.etaDay);
}

// --------------------------------- RAIL -------------------------------------

export function buildRail(seed = 53): { trains: RailTrain[]; mapW: number; mapH: number } {
  const rng = makeRng(seed);
  const mapW = 760;
  const mapH = 320;

  const cities: Record<string, [number, number]> = {
    'Stanley, ND': [180, 70],
    'Hardisty, AB': [120, 30],
    'Edmonton, AB': [110, 22],
    'Midland, TX': [240, 230],
    'Three Rivers, TX': [260, 260],
    'Patoka, IL': [430, 130],
    Galveston: [310, 270],
    Findlay: [540, 130],
    Detroit: [560, 95],
    Catlettsburg: [560, 160],
    Garyville: [430, 260],
    Memphis: [410, 200],
    'Wood River': [395, 145],
  };

  const presets: Array<{ origin: keyof typeof cities; dest: keyof typeof cities; grade: string }> = [
    { origin: 'Stanley, ND', dest: 'Patoka, IL', grade: 'Bakken' },
    { origin: 'Hardisty, AB', dest: 'Wood River', grade: 'WCS' },
    { origin: 'Edmonton, AB', dest: 'Detroit', grade: 'WCS' },
    { origin: 'Midland, TX', dest: 'Garyville', grade: 'WTI' },
    { origin: 'Three Rivers, TX', dest: 'Memphis', grade: 'WTI' },
    { origin: 'Stanley, ND', dest: 'Catlettsburg', grade: 'Bakken' },
    { origin: 'Edmonton, AB', dest: 'Findlay', grade: 'WCS' },
    { origin: 'Midland, TX', dest: 'Galveston', grade: 'WTI' },
  ];
  const statuses: RailTrain['status'][] = ['rolling', 'rolling', 'rolling', 'staged', 'delayed', 'unloading'];

  const trains: RailTrain[] = presets.map((p, i) => {
    const origin = cities[p.origin];
    const dest = cities[p.dest];
    return {
      id: `r-${i}`,
      origin: p.origin,
      originXY: origin,
      destination: p.dest,
      destXY: dest,
      progress: +between(rng, 0.05, 0.95).toFixed(2),
      grade: p.grade,
      carloads: Math.round(between(rng, 80, 118)),
      etaHours: +between(rng, 4, 72).toFixed(1),
      status: pick(rng, statuses),
    };
  });
  return { trains, mapW, mapH };
}

// ------------------------------ MODE MIX ------------------------------------

export function buildModeMix(): { slices: ModeSlice[]; cost: ModeCostStack[] } {
  const slices: ModeSlice[] = [
    { mode: 'pipeline', bblShare: 0.62, costPerBbl: 1.85, totalKbbl: 4_320 },
    { mode: 'marine', bblShare: 0.22, costPerBbl: 4.40, totalKbbl: 1_530 },
    { mode: 'rail', bblShare: 0.10, costPerBbl: 8.20, totalKbbl: 696 },
    { mode: 'truck', bblShare: 0.06, costPerBbl: 11.10, totalKbbl: 418 },
  ];

  const cost: ModeCostStack[] = [
    {
      mode: 'pipeline',
      parts: [
        { label: 'Tariff', value: 1.10 },
        { label: 'Power', value: 0.42 },
        { label: 'Loss & shrinkage', value: 0.18 },
        { label: 'Capacity rights', value: 0.15 },
      ],
    },
    {
      mode: 'marine',
      parts: [
        { label: 'Charter', value: 2.40 },
        { label: 'Demurrage', value: 0.85 },
        { label: 'Port fees', value: 0.65 },
        { label: 'Lightering', value: 0.50 },
      ],
    },
    {
      mode: 'rail',
      parts: [
        { label: 'Lease', value: 3.80 },
        { label: 'Tariff', value: 2.60 },
        { label: 'Switching', value: 1.10 },
        { label: 'Demurrage', value: 0.70 },
      ],
    },
    {
      mode: 'truck',
      parts: [
        { label: 'Linehaul', value: 6.20 },
        { label: 'Driver', value: 2.80 },
        { label: 'Fuel surcharge', value: 1.50 },
        { label: 'Detention', value: 0.60 },
      ],
    },
  ];

  return { slices, cost };
}

// ----------------------------- CONSTRAINT HEAT ------------------------------

export function buildHeat(seed = 67): HeatRow[] {
  const rng = makeRng(seed);
  const assets: { asset: string; cap: number; base: number; vol: number }[] = [
    { asset: 'Ozark (Cushing→Patoka)', cap: 360, base: 0.78, vol: 0.06 },
    { asset: 'Patoka–Robinson', cap: 200, base: 0.72, vol: 0.08 },
    { asset: 'Mid-Valley Mainline', cap: 240, base: 0.82, vol: 0.05 },
    { asset: 'Capwood', cap: 110, base: 0.92, vol: 0.05 },
    { asset: 'Garyville–Memphis', cap: 320, base: 0.88, vol: 0.05 },
    { asset: 'Ho-Ho West leg', cap: 800, base: 0.76, vol: 0.08 },
    { asset: 'St James–Garyville', cap: 500, base: 0.81, vol: 0.07 },
    { asset: 'TexStar export', cap: 600, base: 0.65, vol: 0.10 },
    { asset: 'Findlay tie-in', cap: 140, base: 0.55, vol: 0.12 },
    { asset: 'Memphis–Catlettsburg', cap: 200, base: 0.86, vol: 0.06 },
  ];

  return assets.map((a) => {
    const hours: number[] = [];
    let v = a.base;
    for (let h = 0; h < 24; h++) {
      v += (rng() - 0.5) * a.vol;
      // diurnal pulse — mid-day load
      const pulse = 0.06 * Math.sin((h / 24) * Math.PI * 2 - 1.2);
      const u = Math.max(0.25, Math.min(1.08, v + pulse));
      hours.push(+u.toFixed(3));
    }
    return { asset: a.asset, capacityKbpd: a.cap, hours };
  });
}

// ------------------------------ ON-TIME TREND -------------------------------

export function buildOnTime(seed = 89): OnTimeSeries[] {
  const rng = makeRng(seed);
  const make = (mode: Mode, mid: number, vol: number, drift: number, target: number): OnTimeSeries => {
    const series: number[] = [];
    let v = mid;
    for (let i = 0; i < 60; i++) {
      v += drift + (rng() - 0.5) * vol;
      v = Math.max(70, Math.min(99.5, v));
      series.push(+v.toFixed(2));
    }
    return { mode, series, current: series[series.length - 1], target };
  };
  return [
    make('pipeline', 96, 0.6, 0.005, 97),
    make('marine', 88, 1.6, -0.04, 92),
    make('rail', 84, 1.9, 0.02, 88),
    make('truck', 91, 1.2, 0.01, 94),
  ];
}
