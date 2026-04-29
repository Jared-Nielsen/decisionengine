/**
 * Deterministic synthetic data for the Decarbonization & Transition Simulator
 * prototype. All values are generated from a seeded mulberry32 PRNG so the
 * dashboard renders identically across reloads.
 *
 * Realistic scales:
 *   - Refinery Scope 1:        ~1-4 MtCO2e / yr
 *   - MAC range:               -$50 to +$300 / tCO2
 *   - Project CapEx:           $50M - $2B
 *   - Project EIRR:            6 - 18 %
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

const rand = mulberry32(0xdeca7b);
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
  delta: number;          // signed % change vs prior period
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
  hint?: string;
}

function makeSpark(base: number, vol: number, drift: number, n = 28): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < n; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export const kpis: KpiCard[] = [
  {
    id: 'scope1',
    label: 'Scope 1 emissions',
    value: '2.84',
    unit: 'MtCO2e/yr',
    delta: -3.2,
    tone: 'ok',
    spark: makeSpark(3.05, 0.04, -0.008),
    hint: 'rolling 12-mo',
  },
  {
    id: 'scope2',
    label: 'Scope 2 emissions',
    value: '0.61',
    unit: 'MtCO2e/yr',
    delta: -8.4,
    tone: 'ok',
    spark: makeSpark(0.78, 0.02, -0.006),
    hint: 'grid + steam',
  },
  {
    id: 'target',
    label: '2030 target progress',
    value: '42',
    unit: '%',
    delta: 6.1,
    tone: 'ok',
    spark: makeSpark(28, 0.6, 0.5),
    hint: '−40% vs 2019 baseline',
  },
  {
    id: 'mac',
    label: 'Avg abatement spend',
    value: '$78',
    unit: '/tCO2',
    delta: -2.4,
    tone: 'ok',
    spark: makeSpark(86, 1.8, -0.3),
    hint: 'sanctioned portfolio',
  },
  {
    id: 'flight',
    label: 'Projects in flight',
    value: '11',
    unit: 'sanctioned',
    delta: 22.0,
    tone: 'ok',
    spark: makeSpark(7, 0.6, 0.15),
    hint: '$1.6B committed',
  },
  {
    id: 'residual',
    label: 'Residual emissions @2050',
    value: '0.74',
    unit: 'MtCO2e',
    delta: -1.9,
    tone: 'warn',
    spark: makeSpark(1.0, 0.02, -0.01),
    hint: 'requires offsets',
  },
];

// ---------------------------------------------------------------------------
// MACC — marginal abatement cost curve
// ---------------------------------------------------------------------------
export type Lever =
  | 'efficiency'
  | 'electrification'
  | 'fuel-switch'
  | 'biofeed'
  | 'hydrogen'
  | 'capture'
  | 'offsets';

export interface MaccProject {
  id: string;
  name: string;
  lever: Lever;
  abatement: number;     // MtCO2e/yr
  mac: number;           // $/tCO2 (negative = net savings)
  capexMm: number;       // $MM
  npvMm: number;
  eirr: number;          // % EIRR
  fid: string;           // FID date string
  status: 'sanctioned' | 'feed' | 'concept' | 'screening' | 'on-hold';
}

export const leverColors: Record<Lever, string> = {
  efficiency: '#10b981',
  electrification: '#22d3ee',
  'fuel-switch': '#a78bfa',
  biofeed: '#84cc16',
  hydrogen: '#60a5fa',
  capture: '#f59e0b',
  offsets: '#f472b6',
};

export const leverLabel: Record<Lever, string> = {
  efficiency: 'Efficiency',
  electrification: 'Electrification',
  'fuel-switch': 'Fuel switch',
  biofeed: 'Biofeed',
  hydrogen: 'Hydrogen',
  capture: 'CCS / capture',
  offsets: 'Nature offsets',
};

const projectSeed: Array<Omit<MaccProject, 'npvMm' | 'eirr' | 'fid' | 'status'> & {
  status: MaccProject['status'];
}> = [
  { id: 'EE-01', name: 'CDU heat-integration retrofit', lever: 'efficiency', abatement: 0.22, mac: -42, capexMm: 68, status: 'sanctioned' },
  { id: 'EE-02', name: 'Steam-system rebalance', lever: 'efficiency', abatement: 0.14, mac: -22, capexMm: 42, status: 'sanctioned' },
  { id: 'EL-01', name: 'Electric drives — boiler MDP', lever: 'electrification', abatement: 0.18, mac: 12, capexMm: 95, status: 'feed' },
  { id: 'EL-02', name: 'Electrified process heaters Phase I', lever: 'electrification', abatement: 0.31, mac: 48, capexMm: 220, status: 'feed' },
  { id: 'FS-01', name: 'Refinery-gas-to-fuel-gas re-route', lever: 'fuel-switch', abatement: 0.09, mac: -8, capexMm: 31, status: 'sanctioned' },
  { id: 'BF-01', name: 'Renewable diesel co-processing', lever: 'biofeed', abatement: 0.26, mac: 65, capexMm: 310, status: 'sanctioned' },
  { id: 'BF-02', name: 'Standalone RD train', lever: 'biofeed', abatement: 0.42, mac: 92, capexMm: 980, status: 'concept' },
  { id: 'BF-03', name: 'SAF demonstration unit', lever: 'biofeed', abatement: 0.11, mac: 156, capexMm: 240, status: 'screening' },
  { id: 'H2-01', name: 'Blue H2 + ATR + CCS Phase I', lever: 'hydrogen', abatement: 0.36, mac: 88, capexMm: 1240, status: 'feed' },
  { id: 'H2-02', name: 'Green H2 electrolyzer 50 MW', lever: 'hydrogen', abatement: 0.14, mac: 215, capexMm: 380, status: 'screening' },
  { id: 'CC-01', name: 'FCC post-combustion capture', lever: 'capture', abatement: 0.48, mac: 118, capexMm: 1620, status: 'concept' },
  { id: 'CC-02', name: 'Hydrogen-plant CO2 capture', lever: 'capture', abatement: 0.31, mac: 74, capexMm: 540, status: 'feed' },
  { id: 'OF-01', name: 'Forestry portfolio (verified)', lever: 'offsets', abatement: 0.08, mac: 22, capexMm: 60, status: 'sanctioned' },
  { id: 'OF-02', name: 'DAC offtake (long-dated)', lever: 'offsets', abatement: 0.05, mac: 285, capexMm: 110, status: 'on-hold' },
];

export const maccProjects: MaccProject[] = projectSeed
  .map((p) => {
    const npvMm = +(((-p.mac * p.abatement * 25) - p.capexMm * 0.45 + (p.lever === 'efficiency' ? 80 : 0)) + between(-30, 110)).toFixed(1);
    const eirr = +between(6, 18).toFixed(1);
    const year = 2025 + Math.floor(rng() * 6);
    const month = 1 + Math.floor(rng() * 12);
    const fid = `${year}-${String(month).padStart(2, '0')}`;
    return { ...p, npvMm, eirr, fid };
  })
  .sort((a, b) => a.mac - b.mac);

// pre-compute cumulative-x positions for the MACC bars
export interface MaccBar extends MaccProject {
  xStart: number;
  xEnd: number;
}

export const maccBars: MaccBar[] = (() => {
  let cursor = 0;
  return maccProjects.map((p) => {
    const xStart = cursor;
    cursor += p.abatement;
    return { ...p, xStart, xEnd: cursor };
  });
})();

export const maccTotals = {
  abatement: +maccBars[maccBars.length - 1].xEnd.toFixed(2),
  capexMm: +maccProjects.reduce((s, p) => s + p.capexMm, 0).toFixed(0),
  weightedMac:
    +(
      maccProjects.reduce((s, p) => s + p.mac * p.abatement, 0) /
      maccProjects.reduce((s, p) => s + p.abatement, 0)
    ).toFixed(1),
};

// ---------------------------------------------------------------------------
// Pathway radar
// ---------------------------------------------------------------------------
export interface RadarPathway {
  id: string;
  name: string;
  color: string;
  /** Six axes: CapEx (lower=better → flipped), OpEx, Abatement, Maturity, Risk (lower=better → flipped), Speed. Values 0..1. */
  scores: [number, number, number, number, number, number];
}

export const radarAxes = ['CapEx', 'OpEx', 'Abatement', 'Maturity', 'Risk', 'Speed'] as const;

export const radarPathways: RadarPathway[] = [
  { id: 'ccs',  name: 'CCS',                color: '#f59e0b', scores: [0.25, 0.55, 0.92, 0.55, 0.45, 0.4] },
  { id: 'h2b',  name: 'Blue H2',            color: '#60a5fa', scores: [0.35, 0.6,  0.78, 0.65, 0.55, 0.5] },
  { id: 'bio',  name: 'Biofeed',            color: '#84cc16', scores: [0.6,  0.7,  0.55, 0.85, 0.7,  0.8] },
  { id: 'rd',   name: 'Renewable Diesel',   color: '#22d3ee', scores: [0.55, 0.65, 0.65, 0.78, 0.65, 0.85] },
  { id: 'elec', name: 'Electrification',    color: '#a78bfa', scores: [0.5,  0.5,  0.7,  0.6,  0.62, 0.55] },
];

// ---------------------------------------------------------------------------
// Sankey: sources → levers → residual
// ---------------------------------------------------------------------------
export interface SankeyNode {
  id: string;
  label: string;
  col: 0 | 1 | 2;
  value: number;          // MtCO2e/yr
  color: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;          // MtCO2e/yr
}

export const sankeyNodes: SankeyNode[] = [
  // Sources
  { id: 'cdu',     label: 'CDU + VDU',          col: 0, value: 0.78, color: '#f59e0b' },
  { id: 'fcc',     label: 'FCC',                col: 0, value: 0.94, color: '#f97316' },
  { id: 'h2plant', label: 'Hydrogen plant',     col: 0, value: 0.68, color: '#fb923c' },
  { id: 'boilers', label: 'Boilers + heaters',  col: 0, value: 0.52, color: '#fbbf24' },
  { id: 'power',   label: 'Power imports',      col: 0, value: 0.32, color: '#fde047' },
  // Levers
  { id: 'capture', label: 'Capture (CCS)',      col: 1, value: 0,    color: '#f59e0b' },
  { id: 'switch',  label: 'Fuel / feed switch', col: 1, value: 0,    color: '#a78bfa' },
  { id: 'eff',     label: 'Efficiency',         col: 1, value: 0,    color: '#10b981' },
  { id: 'electr',  label: 'Electrification',    col: 1, value: 0,    color: '#22d3ee' },
  // Residual + offsets
  { id: 'residual', label: 'Residual 2050', col: 2, value: 0, color: '#ef4444' },
  { id: 'offsets',  label: 'Offsets / DAC',  col: 2, value: 0, color: '#f472b6' },
];

export const sankeyLinks: SankeyLink[] = [
  // CDU + VDU
  { source: 'cdu', target: 'eff',     value: 0.32 },
  { source: 'cdu', target: 'electr',  value: 0.18 },
  { source: 'cdu', target: 'residual',value: 0.28 },
  // FCC — biggest source, mostly capture
  { source: 'fcc', target: 'capture', value: 0.46 },
  { source: 'fcc', target: 'switch',  value: 0.18 },
  { source: 'fcc', target: 'residual',value: 0.30 },
  // Hydrogen plant
  { source: 'h2plant', target: 'capture', value: 0.40 },
  { source: 'h2plant', target: 'switch',  value: 0.20 },
  { source: 'h2plant', target: 'residual',value: 0.08 },
  // Boilers
  { source: 'boilers', target: 'eff',     value: 0.18 },
  { source: 'boilers', target: 'switch',  value: 0.20 },
  { source: 'boilers', target: 'electr',  value: 0.08 },
  { source: 'boilers', target: 'residual',value: 0.06 },
  // Power
  { source: 'power', target: 'electr',  value: 0.20 },
  { source: 'power', target: 'residual',value: 0.12 },
  // Levers → outcome
  { source: 'capture', target: 'residual',value: 0.10 },
  { source: 'capture', target: 'offsets', value: 0.08 },
  { source: 'switch',  target: 'residual',value: 0.06 },
  { source: 'eff',     target: 'residual',value: 0.04 },
  { source: 'electr',  target: 'residual',value: 0.05 },
];

// ---------------------------------------------------------------------------
// CO2e trajectory 2020–2050
// ---------------------------------------------------------------------------
export interface TrajectoryPoint {
  year: number;
  bau: number;        // business-as-usual MtCO2e/yr
  base: number;       // base plan
  accel: number;      // accelerated plan
  sbtLine: number;    // science-based target glidepath
  baseHi: number;
  baseLo: number;
}

export const trajectory: TrajectoryPoint[] = (() => {
  const out: TrajectoryPoint[] = [];
  const start = 2020;
  const end = 2050;
  const baseline = 4.1;       // MtCO2e/yr in 2019/2020
  for (let y = start; y <= end; y += 1) {
    const t = (y - start) / (end - start);
    // BAU: drifts up gradually
    const bau = baseline + (rng() - 0.5) * 0.04 + t * 0.4;
    // SBT: linear glidepath to ~0.4 MtCO2e by 2050
    const sbtLine = baseline - t * (baseline - 0.4);
    // base plan: late ramp, ends at ~1.2 Mt
    const baseDecay = 1 - Math.pow(1 - t, 1.5);
    const base = baseline - baseDecay * (baseline - 1.2) + (rng() - 0.5) * 0.06;
    // accelerated: earlier action
    const accelDecay = 1 - Math.pow(1 - t, 0.85);
    const accel = baseline - accelDecay * (baseline - 0.55) + (rng() - 0.5) * 0.05;
    // uncertainty band on base plan widens with horizon
    const band = 0.18 + t * 0.55;
    out.push({
      year: y,
      bau: +bau.toFixed(3),
      base: +base.toFixed(3),
      accel: +accel.toFixed(3),
      sbtLine: +sbtLine.toFixed(3),
      baseHi: +(base + band).toFixed(3),
      baseLo: +Math.max(0.2, base - band).toFixed(3),
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Project portfolio table — derived from MACC seed
// ---------------------------------------------------------------------------
export type PortfolioStatus = MaccProject['status'];

export const statusColor: Record<PortfolioStatus, string> = {
  sanctioned: '#10b981',
  feed: '#22d3ee',
  concept: '#a78bfa',
  screening: '#f59e0b',
  'on-hold': '#ef4444',
};

export const statusLabel: Record<PortfolioStatus, string> = {
  sanctioned: 'Sanctioned',
  feed: 'FEED',
  concept: 'Concept',
  screening: 'Screening',
  'on-hold': 'On hold',
};

// ---------------------------------------------------------------------------
// Sensitivity tornado — top inputs by impact on portfolio NPV
// ---------------------------------------------------------------------------
export interface TornadoInput {
  id: string;
  label: string;
  unit: string;
  low: number;            // NPV impact $MM at low case
  high: number;           // NPV impact $MM at high case
  range: string;          // e.g. "$30 - $120 / tCO2"
}

export const tornado: TornadoInput[] = [
  { id: 'cprice',  label: 'Carbon price',          unit: '$/tCO2',  low: -380, high: 520, range: '$30 → $140' },
  { id: 'gas',     label: 'Natural-gas price',     unit: '$/MMBtu', low: -310, high: 280, range: '$2.50 → $7.00' },
  { id: 'h2cost',  label: 'Green H2 LCOH',         unit: '$/kg',    low: -220, high: 250, range: '$2.50 → $6.00' },
  { id: 'reg',     label: 'Regulatory pace',       unit: 'index',   low: -185, high: 220, range: 'slow → fast' },
  { id: 'rin',     label: 'RIN / LCFS credits',    unit: '$/RIN',   low: -160, high: 195, range: '$0.80 → $2.20' },
  { id: 'capex',   label: 'CCS CapEx escalation',  unit: '%',       low: -150, high: 130, range: '−15% → +30%' },
  { id: 'feed',    label: 'Biofeed availability',  unit: 'kbpd',    low: -110, high: 140, range: '8 → 22' },
  { id: 'wacc',    label: 'WACC',                  unit: '%',       low: -95,  high: 105, range: '6.5% → 9.5%' },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function fmtMoney(mm: number): string {
  if (Math.abs(mm) >= 1000) return `$${(mm / 1000).toFixed(2)}B`;
  return `$${mm.toFixed(0)}M`;
}

export function fmtSignedMoney(mm: number): string {
  const sign = mm < 0 ? '−' : '+';
  return `${sign}${fmtMoney(Math.abs(mm))}`;
}

export function macColor(mac: number): string {
  if (mac < 0) return '#10b981';
  if (mac < 50) return '#22d3ee';
  if (mac < 120) return '#f59e0b';
  if (mac < 220) return '#f97316';
  return '#ef4444';
}

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
export function buildKpis(seed?: number): KpiCard[] {
  if (seed === undefined) return kpis;
  const r = mulberry32(seed);
  const sp = (base: number, vol: number, drift: number, n = 28) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < n; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  return [
    { id: 'scope1', label: 'Scope 1 emissions', value: '2.84', unit: 'MtCO2e/yr', delta: -3.2, tone: 'ok', spark: sp(3.05, 0.04, -0.008), hint: 'rolling 12-mo' },
    { id: 'scope2', label: 'Scope 2 emissions', value: '0.61', unit: 'MtCO2e/yr', delta: -8.4, tone: 'ok', spark: sp(0.78, 0.02, -0.006), hint: 'grid + steam' },
    { id: 'target', label: '2030 target progress', value: '42', unit: '%', delta: 6.1, tone: 'ok', spark: sp(28, 0.6, 0.5), hint: '−40% vs 2019 baseline' },
    { id: 'mac', label: 'Avg abatement spend', value: '$78', unit: '/tCO2', delta: -2.4, tone: 'ok', spark: sp(86, 1.8, -0.3), hint: 'sanctioned portfolio' },
    { id: 'flight', label: 'Projects in flight', value: '11', unit: 'sanctioned', delta: 22.0, tone: 'ok', spark: sp(7, 0.6, 0.15), hint: '$1.6B committed' },
    { id: 'residual', label: 'Residual emissions @2050', value: '0.74', unit: 'MtCO2e', delta: -1.9, tone: 'warn', spark: sp(1.0, 0.02, -0.01), hint: 'requires offsets' },
  ];
}

export interface MaccBuild {
  projects: MaccProject[];
  bars: MaccBar[];
  totals: { abatement: number; capexMm: number; weightedMac: number };
}

export function buildMacc(seed?: number): MaccBuild {
  if (seed === undefined) {
    return { projects: maccProjects, bars: maccBars, totals: maccTotals };
  }
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const projects: MaccProject[] = projectSeed
    .map((p) => {
      const npvMm = +(((-p.mac * p.abatement * 25) - p.capexMm * 0.45 + (p.lever === 'efficiency' ? 80 : 0)) + btw(-30, 110)).toFixed(1);
      const eirr = +btw(6, 18).toFixed(1);
      const year = 2025 + Math.floor(r() * 6);
      const month = 1 + Math.floor(r() * 12);
      const fid = `${year}-${String(month).padStart(2, '0')}`;
      return { ...p, npvMm, eirr, fid };
    })
    .sort((a, b) => a.mac - b.mac);
  let cursor = 0;
  const bars: MaccBar[] = projects.map((p) => {
    const xStart = cursor;
    cursor += p.abatement;
    return { ...p, xStart, xEnd: cursor };
  });
  const totals = {
    abatement: +bars[bars.length - 1].xEnd.toFixed(2),
    capexMm: +projects.reduce((s, p) => s + p.capexMm, 0).toFixed(0),
    weightedMac: +(
      projects.reduce((s, p) => s + p.mac * p.abatement, 0) /
      projects.reduce((s, p) => s + p.abatement, 0)
    ).toFixed(1),
  };
  return { projects, bars, totals };
}

export function buildTrajectory(seed?: number): TrajectoryPoint[] {
  if (seed === undefined) return trajectory;
  const r = mulberry32(seed);
  const out: TrajectoryPoint[] = [];
  const start = 2020;
  const end = 2050;
  const baseline = 4.1;
  for (let y = start; y <= end; y += 1) {
    const t = (y - start) / (end - start);
    const bau = baseline + (r() - 0.5) * 0.04 + t * 0.4;
    const sbtLine = baseline - t * (baseline - 0.4);
    const baseDecay = 1 - Math.pow(1 - t, 1.5);
    const base = baseline - baseDecay * (baseline - 1.2) + (r() - 0.5) * 0.06;
    const accelDecay = 1 - Math.pow(1 - t, 0.85);
    const accel = baseline - accelDecay * (baseline - 0.55) + (r() - 0.5) * 0.05;
    const band = 0.18 + t * 0.55;
    out.push({
      year: y,
      bau: +bau.toFixed(3),
      base: +base.toFixed(3),
      accel: +accel.toFixed(3),
      sbtLine: +sbtLine.toFixed(3),
      baseHi: +(base + band).toFixed(3),
      baseLo: +Math.max(0.2, base - band).toFixed(3),
    });
  }
  return out;
}
