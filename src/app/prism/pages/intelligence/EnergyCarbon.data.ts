// Deterministic synthetic data for the Energy & Carbon Intelligence prototype.
// Pure functions, seeded mulberry32 PRNG, no React, no external deps.

// ------------------------------- TYPES --------------------------------------

export type Status = 'ok' | 'warn' | 'danger' | 'neutral';

export type FuelType = 'RFG' | 'NG' | 'FuelOil' | 'Electricity';

export interface Kpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior period
  status: Status;
  spark: number[];
  icon: 'zap' | 'battery' | 'leaf' | 'flame' | 'thermometer';
}

export interface SankeyNode {
  id: string;
  label: string;
  sub?: string;
  col: 0 | 1; // fuels (0) -> consumers (1)
  y: number;
  height: number;
  totalMmbtuHr: number;
  kind: 'fuel' | 'consumer';
}

export interface SankeyLink {
  from: string;
  to: string;
  mmbtuHr: number;
  fuel: FuelType;
}

export interface FuelMixPoint {
  day: number;
  parts: Record<FuelType, number>; // fractions summing to ~1
}

export interface HeatmapCell {
  unit: string;
  shift: number; // 0..N-1
  deviation: number; // kBTU/bbl deviation from target (signed)
}

export interface CarbonPoint {
  day: number;
  scope1: number; // t/d
  scope2: number; // t/d
  target: number; // total target t/d
  band: number; // ± uncertainty (t/d)
}

export interface LeverRow {
  key: string;
  label: string;
  unit: string;
  savingsUsdPerYr: number;
  savingsTPerYr: number;
  payback: string;
  difficulty: 'low' | 'med' | 'high';
}

export interface FurnacePoint {
  id: string;
  unit: string;
  efficiency: number; // %
  firingRate: number; // % of capacity
  duty: number; // MMBTU/hr
  status: Status;
}

// ------------------------------- COLORS -------------------------------------

export const FUEL_COLORS: Record<FuelType, string> = {
  RFG: '#fbbf24', // amber-400 (primary)
  NG: '#22d3ee', // accent-400
  FuelOil: '#a78bfa', // violet
  Electricity: '#34d399', // emerald
};

export const FUEL_LABELS: Record<FuelType, string> = {
  RFG: 'Refinery fuel gas',
  NG: 'Natural gas',
  FuelOil: 'Fuel oil',
  Electricity: 'Electricity',
};

export const STATUS_COLOR: Record<Status, string> = {
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  neutral: '#94a3b8',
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

const between = (rng: () => number, lo: number, hi: number) => lo + (hi - lo) * rng();

// ------------------------------- KPI STRIP ----------------------------------

export function buildKpis(seed = 11): Kpi[] {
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
      key: 'intensity',
      label: 'Energy intensity',
      value: '78.4',
      unit: 'kBTU/bbl',
      delta: -2.1,
      status: 'ok',
      spark: trend(82, -0.18, 1.2),
      icon: 'zap',
    },
    {
      key: 'fuel-cost',
      label: 'Fuel-gas cost',
      value: '$3.42',
      unit: '/MMBTU',
      delta: +4.2,
      status: 'warn',
      spark: trend(3.0, 0.018, 0.08),
      icon: 'flame',
    },
    {
      key: 'scope1',
      label: 'Scope 1 emissions',
      value: '9,840',
      unit: 't/d',
      delta: -1.4,
      status: 'ok',
      spark: trend(10200, -8, 90),
      icon: 'leaf',
    },
    {
      key: 'scope2',
      label: 'Scope 2 emissions',
      value: '1,420',
      unit: 't/d',
      delta: +0.8,
      status: 'neutral',
      spark: trend(1380, 1.2, 25),
      icon: 'leaf',
    },
    {
      key: 'power',
      label: 'Electricity price',
      value: '$54',
      unit: '/MWh',
      delta: +6.8,
      status: 'warn',
      spark: trend(48, 0.22, 1.6),
      icon: 'battery',
    },
    {
      key: 'gap',
      label: 'Target gap',
      value: '+3.6',
      unit: '%',
      delta: -0.4,
      status: 'danger',
      spark: trend(4.4, -0.03, 0.18),
      icon: 'thermometer',
    },
  ];
}

// ------------------------------- SANKEY -------------------------------------

interface SankeyGraph {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export function buildSankey(seed = 23): SankeyGraph {
  const rng = makeRng(seed);

  const fuels: { id: string; label: string; sub?: string }[] = [
    { id: 'f-rfg', label: 'Refinery fuel gas', sub: '~68% mix' },
    { id: 'f-ng', label: 'Natural gas', sub: 'tie-line import' },
    { id: 'f-oil', label: 'Fuel oil', sub: 'backup / start-up' },
    { id: 'f-elec', label: 'Electricity', sub: 'grid import' },
  ];

  const consumers: { id: string; label: string; sub?: string }[] = [
    { id: 'c-cdu-h', label: 'CDU fired heater', sub: 'F-101' },
    { id: 'c-vdu-h', label: 'VDU fired heater', sub: 'F-201' },
    { id: 'c-fcc-h', label: 'FCC reactor heater', sub: 'F-301' },
    { id: 'c-hcu-h', label: 'HCU charge heater', sub: 'F-401' },
    { id: 'c-ref-h', label: 'Reformer heaters', sub: 'F-501/502' },
    { id: 'c-coker-h', label: 'Coker heater', sub: 'F-601' },
    { id: 'c-boilers', label: 'Utility boilers', sub: 'B-1/2/3' },
    { id: 'c-motors', label: 'Motors & drives', sub: 'pumps + compressors' },
  ];

  const place = (
    items: { id: string; label: string; sub?: string }[],
    col: 0 | 1,
  ): SankeyNode[] => {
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
      totalMmbtuHr: 0,
      kind: col === 0 ? 'fuel' : 'consumer',
    }));
  };

  const nodes: SankeyNode[] = [...place(fuels, 0), ...place(consumers, 1)];

  // Affinity: each fuel mostly feeds certain consumers.
  // RFG: most fired heaters; NG: boilers + supplemental; FuelOil: backup boilers + coker; Electricity: motors.
  const affinity: Record<FuelType, string[]> = {
    RFG: ['c-cdu-h', 'c-vdu-h', 'c-fcc-h', 'c-hcu-h', 'c-ref-h', 'c-coker-h', 'c-boilers'],
    NG: ['c-boilers', 'c-cdu-h', 'c-ref-h', 'c-hcu-h'],
    FuelOil: ['c-boilers', 'c-coker-h'],
    Electricity: ['c-motors'],
  };
  const fuelById: Record<string, FuelType> = {
    'f-rfg': 'RFG',
    'f-ng': 'NG',
    'f-oil': 'FuelOil',
    'f-elec': 'Electricity',
  };

  const links: SankeyLink[] = [];
  fuels.forEach((f) => {
    const fuel = fuelById[f.id];
    const targets = affinity[fuel];
    targets.forEach((cid) => {
      // RFG carries the largest flows
      const base =
        fuel === 'RFG'
          ? between(rng, 90, 280)
          : fuel === 'NG'
          ? between(rng, 30, 120)
          : fuel === 'FuelOil'
          ? between(rng, 20, 70)
          : between(rng, 80, 180);
      links.push({
        from: f.id,
        to: cid,
        mmbtuHr: Math.round(base),
        fuel,
      });
    });
  });

  // Tally totals on both sides for label rendering.
  const totalsOut = new Map<string, number>();
  const totalsIn = new Map<string, number>();
  links.forEach((l) => {
    totalsOut.set(l.from, (totalsOut.get(l.from) ?? 0) + l.mmbtuHr);
    totalsIn.set(l.to, (totalsIn.get(l.to) ?? 0) + l.mmbtuHr);
  });
  nodes.forEach((n) => {
    n.totalMmbtuHr = (n.col === 0 ? totalsOut.get(n.id) : totalsIn.get(n.id)) ?? 0;
  });

  return { nodes, links };
}

// ----------------------------- FUEL MIX STACK -------------------------------

export function buildFuelMix(seed = 41, days = 30): FuelMixPoint[] {
  const rng = makeRng(seed);
  const out: FuelMixPoint[] = [];
  // Base mix with RFG dominant per spec (60–75%).
  let base: Record<FuelType, number> = { RFG: 0.68, NG: 0.18, FuelOil: 0.06, Electricity: 0.08 };
  for (let d = 0; d < days; d++) {
    if (d === 12) base = { RFG: 0.72, NG: 0.14, FuelOil: 0.05, Electricity: 0.09 };
    if (d === 22) base = { RFG: 0.62, NG: 0.22, FuelOil: 0.08, Electricity: 0.08 };
    const noisy: Record<FuelType, number> = {
      RFG: Math.max(0.6, Math.min(0.75, base.RFG + (rng() - 0.5) * 0.04)),
      NG: Math.max(0, base.NG + (rng() - 0.5) * 0.03),
      FuelOil: Math.max(0, base.FuelOil + (rng() - 0.5) * 0.02),
      Electricity: Math.max(0, base.Electricity + (rng() - 0.5) * 0.02),
    };
    const sum = noisy.RFG + noisy.NG + noisy.FuelOil + noisy.Electricity;
    out.push({
      day: d,
      parts: {
        RFG: noisy.RFG / sum,
        NG: noisy.NG / sum,
        FuelOil: noisy.FuelOil / sum,
        Electricity: noisy.Electricity / sum,
      },
    });
  }
  return out;
}

// ----------------------------- HEATMAP --------------------------------------

export const HEATMAP_UNITS = ['CDU', 'VDU', 'FCC', 'HCU', 'Reformer', 'Coker', 'Hydrogen'] as const;
export const HEATMAP_DAYS = 14;

export function buildHeatmap(seed = 59): HeatmapCell[] {
  const rng = makeRng(seed);
  const cells: HeatmapCell[] = [];
  // Each unit has its own bias so the rows look distinctive.
  const bias: Record<string, number> = {
    CDU: 0.4,
    VDU: -0.2,
    FCC: 1.6,
    HCU: 0.8,
    Reformer: 1.2,
    Coker: 2.0,
    Hydrogen: -0.8,
  };
  HEATMAP_UNITS.forEach((u) => {
    for (let s = 0; s < HEATMAP_DAYS; s++) {
      const dev = bias[u] + (rng() - 0.5) * 5.5; // kBTU/bbl deviation
      cells.push({ unit: u, shift: s, deviation: +dev.toFixed(2) });
    }
  });
  return cells;
}

// ----------------------------- CARBON TRAJECTORY ----------------------------

export function buildCarbon(seed = 73, days = 90): CarbonPoint[] {
  const rng = makeRng(seed);
  const out: CarbonPoint[] = [];
  // Scope 1 6000–14000 t/d range; aim slightly under target with some variance.
  let s1 = 11_400;
  let s2 = 1_460;
  for (let d = 0; d < days; d++) {
    s1 += (rng() - 0.5) * 280;
    s1 = Math.max(6_000, Math.min(14_000, s1));
    s2 += (rng() - 0.5) * 60;
    s2 = Math.max(900, Math.min(2_100, s2));
    // Target descends linearly from 13_000 toward 11_500.
    const target = 13_000 - (1500 * d) / days;
    const band = 380 + 80 * Math.sin(d / 9);
    out.push({
      day: d,
      scope1: Math.round(s1),
      scope2: Math.round(s2),
      target: Math.round(target),
      band: Math.round(band),
    });
  }
  return out;
}

// ----------------------------- LEVERS ---------------------------------------

export function buildLevers(): LeverRow[] {
  return [
    {
      key: 'o2-trim',
      label: 'Excess-O2 reduction (heaters)',
      unit: 'CDU + Reformer',
      savingsUsdPerYr: 4_120_000,
      savingsTPerYr: 18_400,
      payback: '< 3 mo',
      difficulty: 'low',
    },
    {
      key: 'fcc-slide',
      label: 'FCC slide-valve & catalyst tune',
      unit: 'FCC',
      savingsUsdPerYr: 3_280_000,
      savingsTPerYr: 14_900,
      payback: '4 mo',
      difficulty: 'med',
    },
    {
      key: 'fired-tune',
      label: 'Fired-heater airside tune-up',
      unit: 'All fired heaters',
      savingsUsdPerYr: 2_640_000,
      savingsTPerYr: 11_700,
      payback: '6 mo',
      difficulty: 'low',
    },
    {
      key: 'steam-trap',
      label: 'Steam-trap survey + repair',
      unit: 'Site-wide',
      savingsUsdPerYr: 1_980_000,
      savingsTPerYr: 8_900,
      payback: '< 6 mo',
      difficulty: 'low',
    },
    {
      key: 'boiler-eff',
      label: 'Boiler efficiency campaign',
      unit: 'B-1/2/3',
      savingsUsdPerYr: 1_640_000,
      savingsTPerYr: 7_300,
      payback: '8 mo',
      difficulty: 'med',
    },
    {
      key: 'vfd',
      label: 'Motor VFD retrofits',
      unit: 'Pumps & blowers',
      savingsUsdPerYr: 1_120_000,
      savingsTPerYr: 3_600,
      payback: '14 mo',
      difficulty: 'med',
    },
    {
      key: 'igv',
      label: 'IGV adjustment (air blowers)',
      unit: 'FCC + boilers',
      savingsUsdPerYr: 720_000,
      savingsTPerYr: 2_500,
      payback: '< 3 mo',
      difficulty: 'low',
    },
    {
      key: 'lighting',
      label: 'LED lighting retrofit',
      unit: 'Site-wide',
      savingsUsdPerYr: 280_000,
      savingsTPerYr: 720,
      payback: '18 mo',
      difficulty: 'low',
    },
  ];
}

// ----------------------------- FURNACE SCATTER ------------------------------

export function buildFurnaces(seed = 89): FurnacePoint[] {
  const rng = makeRng(seed);
  const presets: { id: string; unit: string; effMid: number; fireMid: number; duty: number }[] = [
    { id: 'F-101', unit: 'CDU', effMid: 86, fireMid: 78, duty: 320 },
    { id: 'F-201', unit: 'VDU', effMid: 88, fireMid: 64, duty: 180 },
    { id: 'F-301', unit: 'FCC', effMid: 81, fireMid: 92, duty: 410 },
    { id: 'F-401', unit: 'HCU', effMid: 84, fireMid: 70, duty: 240 },
    { id: 'F-501', unit: 'Reformer A', effMid: 79, fireMid: 88, duty: 300 },
    { id: 'F-502', unit: 'Reformer B', effMid: 83, fireMid: 60, duty: 210 },
    { id: 'F-601', unit: 'Coker', effMid: 77, fireMid: 82, duty: 270 },
    { id: 'F-701', unit: 'Hydrogen reformer', effMid: 89, fireMid: 74, duty: 360 },
    { id: 'F-702', unit: 'Aux boiler', effMid: 85, fireMid: 55, duty: 140 },
  ];
  return presets.map((p) => {
    const eff = +(p.effMid + (rng() - 0.5) * 4).toFixed(1);
    const fire = +(p.fireMid + (rng() - 0.5) * 8).toFixed(0);
    const status: Status = eff < 80 ? 'danger' : eff < 84 ? 'warn' : 'ok';
    return {
      id: p.id,
      unit: p.unit,
      efficiency: eff,
      firingRate: fire,
      duty: p.duty,
      status,
    };
  });
}

// ----------------------------- FORMATTERS -----------------------------------

export const fmtUsd = (v: number) => {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return `$${v.toFixed(0)}`;
};

export const fmtTons = (v: number) => {
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k t`;
  return `${v.toFixed(0)} t`;
};
