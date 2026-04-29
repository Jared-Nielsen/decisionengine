// Deterministic synthetic data for the Feedstock Intelligence prototype.
// Pure functions, no React, no external deps. Mulberry32 PRNG keeps every render stable.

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

// ------------------------------- TYPES --------------------------------------

export type CrudeKey = 'WCS' | 'Bakken' | 'WTI' | 'Mars' | 'Maya' | 'LLS' | 'Brent' | 'ANS';

export type Region = 'Canada' | 'US Bakken' | 'US Permian' | 'US Gulf' | 'Mexico' | 'N Sea';

export interface CrudeAssay {
  key: CrudeKey;
  label: string;
  region: Region;
  apiGravity: number;          // 18 - 42
  sulfurWtPct: number;         // 0.1 - 4
  tan: number;                 // 0 - 3
  conradson: number;           // 1 - 12 wt%
  niV: number;                 // 5 - 250 ppm
  lightEndsPct: number;        // C1-C4 vol%
  distillatePct: number;       // 350-650F vol%
  residPct: number;            // 1050F+ vol%
  pricePerBbl: number;         // 70 - 90 $/bbl delivered
  marginUpliftPerBbl: number;  // -3 to +6 $/bbl
  availableKbbl: number;       // 200 - 4000 kbbl
  contractedPct: number;       // 0 - 100
  color: string;
}

export interface KpiTile {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta?: number;
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface SpreadSeries {
  pair: string;
  series: number[];
  current: number;
  mean60: number;
}

export interface HeatCell {
  rowIdx: number;
  colIdx: number;
  bpd: number;
}

export interface OptionalityNode {
  id: string;
  label: string;
  sub?: string;
  col: 0 | 1 | 2 | 3;
  y: number;
  uplift?: number; // realized $/bbl uplift on terminal nodes
}

export interface OptionalityLink {
  from: string;
  to: string;
  bpd: number;
  uplift: number; // $/bbl
}

export interface OptionalityGraph {
  nodes: OptionalityNode[];
  links: OptionalityLink[];
}

// ------------------------------- COLORS -------------------------------------

export const REGION_COLOR: Record<Region, string> = {
  Canada: '#a78bfa',
  'US Bakken': '#34d399',
  'US Permian': '#22d3ee',
  'US Gulf': '#f59e0b',
  Mexico: '#fb7185',
  'N Sea': '#f472b6',
};

export const CRUDE_COLOR: Record<CrudeKey, string> = {
  WCS: '#a78bfa',
  Bakken: '#34d399',
  WTI: '#22d3ee',
  Mars: '#f59e0b',
  Maya: '#fb7185',
  LLS: '#f97316',
  Brent: '#f472b6',
  ANS: '#facc15',
};

// ------------------------------- ASSAYS -------------------------------------

const ASSAY_BASE: Array<Omit<CrudeAssay, 'pricePerBbl' | 'marginUpliftPerBbl' | 'availableKbbl' | 'contractedPct' | 'color'>> = [
  // WCS - heavy sour Canadian
  {
    key: 'WCS', label: 'Western Canadian Select', region: 'Canada',
    apiGravity: 20.5, sulfurWtPct: 3.4, tan: 1.1, conradson: 10.5, niV: 200,
    lightEndsPct: 1.6, distillatePct: 22, residPct: 38,
  },
  // Bakken - light sweet shale
  {
    key: 'Bakken', label: 'Bakken Sweet', region: 'US Bakken',
    apiGravity: 41.5, sulfurWtPct: 0.18, tan: 0.05, conradson: 1.4, niV: 8,
    lightEndsPct: 7.5, distillatePct: 32, residPct: 6,
  },
  // WTI - light sweet
  {
    key: 'WTI', label: 'WTI Midland', region: 'US Permian',
    apiGravity: 39.0, sulfurWtPct: 0.32, tan: 0.10, conradson: 2.1, niV: 12,
    lightEndsPct: 6.4, distillatePct: 30, residPct: 9,
  },
  // Mars - medium sour Gulf
  {
    key: 'Mars', label: 'Mars Blend', region: 'US Gulf',
    apiGravity: 28.5, sulfurWtPct: 1.95, tan: 0.45, conradson: 5.2, niV: 65,
    lightEndsPct: 3.8, distillatePct: 28, residPct: 22,
  },
  // Maya - heavy sour Mexican
  {
    key: 'Maya', label: 'Maya', region: 'Mexico',
    apiGravity: 21.8, sulfurWtPct: 3.6, tan: 0.55, conradson: 11.0, niV: 235,
    lightEndsPct: 1.9, distillatePct: 23, residPct: 36,
  },
  // LLS - light sweet Gulf
  {
    key: 'LLS', label: 'Light Louisiana Sweet', region: 'US Gulf',
    apiGravity: 38.0, sulfurWtPct: 0.40, tan: 0.18, conradson: 2.5, niV: 18,
    lightEndsPct: 5.5, distillatePct: 31, residPct: 11,
  },
  // Brent - light sweet North Sea
  {
    key: 'Brent', label: 'Brent', region: 'N Sea',
    apiGravity: 37.5, sulfurWtPct: 0.42, tan: 0.20, conradson: 2.8, niV: 22,
    lightEndsPct: 5.2, distillatePct: 30, residPct: 12,
  },
  // ANS - medium Alaska
  {
    key: 'ANS', label: 'Alaska North Slope', region: 'US Gulf',
    apiGravity: 31.5, sulfurWtPct: 1.10, tan: 0.30, conradson: 4.0, niV: 35,
    lightEndsPct: 4.2, distillatePct: 29, residPct: 19,
  },
];

export function buildAssays(seed = 11): CrudeAssay[] {
  const rng = makeRng(seed);
  return ASSAY_BASE.map((a) => {
    // price scaled lightly by API and sulfur
    const basePrice = 78 + (a.apiGravity - 30) * 0.35 - a.sulfurWtPct * 1.2;
    const price = +(basePrice + between(rng, -2.0, 2.0)).toFixed(2);
    // margin uplift: lights with cheap landed cost win, heavies with deep discount also win
    const upliftCore = a.apiGravity > 35 ? between(rng, 0.4, 3.5) : between(rng, -1.0, 4.5);
    const uplift = +upliftCore.toFixed(2);
    const avail = Math.round(between(rng, 250, 3800) / 25) * 25;
    const contracted = Math.round(between(rng, 30, 92));
    return {
      ...a,
      pricePerBbl: Math.max(70, Math.min(90, price)),
      marginUpliftPerBbl: uplift,
      availableKbbl: avail,
      contractedPct: contracted,
      color: CRUDE_COLOR[a.key],
    };
  });
}

// ------------------------------- KPI STRIP ----------------------------------

function trend(rng: () => number, start: number, drift: number, vol: number, n = 24): number[] {
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    v += drift + (rng() - 0.5) * vol;
    out.push(+v.toFixed(3));
  }
  return out;
}

export function buildKpis(assays: CrudeAssay[], seed = 23): KpiTile[] {
  const rng = makeRng(seed);
  const totalVol = assays.reduce((s, a) => s + a.availableKbbl, 0);
  const wPrice = assays.reduce((s, a) => s + a.pricePerBbl * a.availableKbbl, 0) / totalVol;
  const wApi = assays.reduce((s, a) => s + a.apiGravity * a.availableKbbl, 0) / totalVol;
  const wSulfur = assays.reduce((s, a) => s + a.sulfurWtPct * a.availableKbbl, 0) / totalVol;
  const optionalityKbbl = totalVol;
  const wContracted = assays.reduce((s, a) => s + a.contractedPct * a.availableKbbl, 0) / totalVol;

  return [
    {
      key: 'slate-cost',
      label: 'Weighted slate cost',
      value: wPrice.toFixed(2),
      unit: '$/bbl',
      delta: -0.42,
      status: 'ok',
      spark: trend(rng, wPrice, -0.02, 0.18),
    },
    {
      key: 'slate-api',
      label: 'Slate API gravity',
      value: wApi.toFixed(1),
      unit: '°API',
      delta: +0.6,
      status: 'neutral',
      spark: trend(rng, wApi, 0.01, 0.12),
    },
    {
      key: 'slate-sulfur',
      label: 'Slate sulfur',
      value: wSulfur.toFixed(2),
      unit: 'wt%',
      delta: -0.05,
      status: 'ok',
      spark: trend(rng, wSulfur, -0.003, 0.04),
    },
    {
      key: 'optionality',
      label: 'Available optionality',
      value: (optionalityKbbl / 1000).toFixed(1),
      unit: 'Mbbl',
      delta: +5.4,
      status: 'ok',
      spark: trend(rng, optionalityKbbl / 1000, 0.04, 0.25),
    },
    {
      key: 'price-diff',
      label: 'Price Δ vs plan',
      value: '-$0.78',
      unit: '/bbl',
      delta: -0.78,
      status: 'ok',
      spark: trend(rng, -0.4, -0.01, 0.12),
    },
    {
      key: 'contract-mix',
      label: 'Contracted vs spot',
      value: `${Math.round(wContracted)} / ${Math.round(100 - wContracted)}`,
      unit: '%',
      delta: -2.2,
      status: 'warn',
      spark: trend(rng, wContracted, -0.03, 0.5),
    },
  ];
}

// --------------------------- DISTILLATION TBP -------------------------------

/** Returns cumulative wt% off vs temperature (F) for a given crude.
 *  Synthetic curve shape driven by API gravity and resid fraction.
 */
export function buildTbpCurve(crude: CrudeAssay, points = 22): { tF: number; cum: number }[] {
  // approximate IBP based on light ends; FBP at ~1300F
  const ibp = 60 + (40 - crude.apiGravity) * 4;            // lighter -> lower IBP
  const fbp = 1300;
  const heaviness = (40 - crude.apiGravity) / 22;          // 0 light .. ~1 heavy
  const out: { tF: number; cum: number }[] = [];
  for (let i = 0; i < points; i++) {
    const x = i / (points - 1); // 0..1
    const t = ibp + (fbp - ibp) * x;
    // S-curve that pushes heavier crude's mass to higher temperatures
    const shift = 0.18 * heaviness;
    const k = 4.5 + heaviness * 1.2;
    const xs = Math.max(0, Math.min(1, x - shift + 0.05));
    const cum = 1 / (1 + Math.exp(-k * (xs - 0.5))); // 0..1
    out.push({ tF: +t.toFixed(0), cum: +Math.min(1, cum).toFixed(4) });
  }
  // ensure monotonic 0..1 across span
  return out;
}

// ----------------------------- HEATMAP --------------------------------------

export const HEATMAP_ROWS = ['Bakken', 'Permian', 'Canadian heavy', 'GoM', 'Imports'];
export const HEATMAP_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildHeatmap(seed = 41): HeatCell[] {
  const rng = makeRng(seed);
  const out: HeatCell[] = [];
  // base profile per row (bpd in thousands)
  const baseRow = [110, 95, 130, 70, 55];
  const seasonal = [0.95, 0.92, 1.0, 1.05, 1.1, 1.18, 1.22, 1.18, 1.08, 1.02, 0.98, 0.94]; // summer peak
  for (let r = 0; r < HEATMAP_ROWS.length; r++) {
    for (let c = 0; c < HEATMAP_MONTHS.length; c++) {
      const noise = 1 + (rng() - 0.5) * 0.18;
      const v = Math.round(baseRow[r] * seasonal[c] * noise);
      out.push({ rowIdx: r, colIdx: c, bpd: v });
    }
  }
  return out;
}

// ----------------------------- SPREADS --------------------------------------

export function buildSpreads(seed = 97): SpreadSeries[] {
  const rng = makeRng(seed);
  const make = (pair: string, mid: number, vol: number, drift: number): SpreadSeries => {
    const series: number[] = [];
    let v = mid;
    for (let i = 0; i < 60; i++) {
      v += drift + (rng() - 0.5) * vol;
      // clamp to -8..+5
      v = Math.max(-8, Math.min(5, v));
      series.push(+v.toFixed(2));
    }
    const mean60 = series.reduce((s, x) => s + x, 0) / series.length;
    return { pair, series, current: series[series.length - 1], mean60: +mean60.toFixed(2) };
  };
  return [
    make('Brent–WTI', +1.2, 0.30, -0.01),
    make('WCS–WTI', -6.8, 0.55, -0.02),
    make('Bakken–WTI', -0.5, 0.22, +0.005),
    make('LLS–WTI', +1.4, 0.25, -0.004),
    make('Maya–WTI', -4.6, 0.45, +0.02),
    make('Mars–WTI', +0.6, 0.30, +0.012),
  ];
}

// --------------------------- OPTIONALITY GRAPH ------------------------------

export function buildOptionality(seed = 113): OptionalityGraph {
  const rng = makeRng(seed);

  const crudes: { id: string; label: string; sub: string }[] = [
    { id: 'c-wcs', label: 'WCS', sub: 'Hardisty hub' },
    { id: 'c-bakken', label: 'Bakken', sub: 'Stanley pad' },
    { id: 'c-wti', label: 'WTI', sub: 'Midland' },
    { id: 'c-mars', label: 'Mars', sub: 'GoM platform' },
    { id: 'c-maya', label: 'Maya', sub: 'Cayo Arcas' },
  ];

  const carriers: { id: string; label: string; sub: string }[] = [
    { id: 'k-rail', label: 'Unit train', sub: 'BNSF · CP' },
    { id: 'k-pipe', label: 'Pipeline', sub: 'KXL · Seaway' },
    { id: 'k-vlcc', label: 'VLCC', sub: 'STS lightering' },
    { id: 'k-aframax', label: 'Aframax', sub: 'direct dock' },
  ];

  const terminals: { id: string; label: string; sub: string }[] = [
    { id: 't-stl', label: 'St James', sub: 'LA terminal' },
    { id: 't-cush', label: 'Cushing', sub: 'OK hub' },
    { id: 't-pat', label: 'Patoka', sub: 'IL hub' },
    { id: 't-lws', label: 'LOOP', sub: 'offshore SPM' },
  ];

  const refineries: { id: string; label: string; sub: string }[] = [
    { id: 'r-glmt', label: 'Galveston Bay', sub: '631 kbpd' },
    { id: 'r-rob', label: 'Robinson', sub: '253 kbpd' },
    { id: 'r-cat', label: 'Catlettsburg', sub: '291 kbpd' },
  ];

  const place = (items: { id: string; label: string; sub: string }[], col: 0 | 1 | 2 | 3): OptionalityNode[] => {
    const top = 24;
    const bottom = 380;
    const usable = bottom - top;
    const step = usable / Math.max(1, items.length);
    return items.map((it, i) => ({
      id: it.id, label: it.label, sub: it.sub, col,
      y: top + step * i + step / 2,
    }));
  };

  const nodes: OptionalityNode[] = [
    ...place(crudes, 0),
    ...place(carriers, 1),
    ...place(terminals, 2),
    ...place(refineries, 3),
  ];

  // crude -> carrier affinity
  const affinity: Record<string, string[]> = {
    'c-wcs': ['k-rail', 'k-pipe'],
    'c-bakken': ['k-rail', 'k-pipe'],
    'c-wti': ['k-pipe', 'k-aframax'],
    'c-mars': ['k-vlcc', 'k-aframax'],
    'c-maya': ['k-vlcc', 'k-aframax'],
  };

  const links: OptionalityLink[] = [];
  crudes.forEach((c) => {
    affinity[c.id].forEach((kid) => {
      links.push({
        from: c.id, to: kid,
        bpd: Math.round(between(rng, 25, 90)) * 1000,
        uplift: +between(rng, -0.4, 1.6).toFixed(2),
      });
    });
  });
  carriers.forEach((k) => {
    // each carrier -> 1-2 terminals
    const targets = terminals.filter(() => rng() > 0.45).slice(0, 2);
    const chosen = targets.length ? targets : [terminals[Math.floor(rng() * terminals.length)]];
    chosen.forEach((t) => {
      links.push({
        from: k.id, to: t.id,
        bpd: Math.round(between(rng, 30, 110)) * 1000,
        uplift: +between(rng, -0.2, 1.2).toFixed(2),
      });
    });
  });
  terminals.forEach((t) => {
    refineries.forEach((r) => {
      if (rng() > 0.45) {
        links.push({
          from: t.id, to: r.id,
          bpd: Math.round(between(rng, 35, 130)) * 1000,
          uplift: +between(rng, 0.1, 2.4).toFixed(2),
        });
      }
    });
  });

  // ensure each refinery has at least one inbound
  refineries.forEach((r) => {
    if (!links.some((l) => l.to === r.id)) {
      links.push({
        from: terminals[0].id, to: r.id,
        bpd: 60_000, uplift: +between(rng, 0.4, 1.8).toFixed(2),
      });
    }
  });

  // attach realized uplift on terminal/refinery nodes (mean of inbound)
  nodes.forEach((n) => {
    if (n.col >= 2) {
      const inbound = links.filter((l) => l.to === n.id);
      if (inbound.length) {
        n.uplift = +(inbound.reduce((s, l) => s + l.uplift, 0) / inbound.length).toFixed(2);
      }
    }
  });

  return { nodes, links };
}

// ----------------------------- RADAR HELPERS --------------------------------

/** Normalize an assay onto an 8-axis radar (0..1 on each axis).
 *  Axis order matches RADAR_AXES below.
 */
export const RADAR_AXES = [
  { key: 'api', label: 'API', min: 18, max: 42, invert: false },
  { key: 's', label: 'S wt%', min: 0.1, max: 4, invert: false },
  { key: 'tan', label: 'TAN', min: 0, max: 3, invert: false },
  { key: 'ccr', label: 'Conradson C', min: 1, max: 12, invert: false },
  { key: 'niv', label: 'Ni+V', min: 5, max: 250, invert: false },
  { key: 'le', label: 'Light ends', min: 1, max: 8, invert: false },
  { key: 'dist', label: 'Distillate', min: 20, max: 35, invert: false },
  { key: 'resid', label: 'Resid', min: 4, max: 40, invert: false },
] as const;

export function radarValues(crude: CrudeAssay): number[] {
  const raw = [
    crude.apiGravity,
    crude.sulfurWtPct,
    crude.tan,
    crude.conradson,
    crude.niV,
    crude.lightEndsPct,
    crude.distillatePct,
    crude.residPct,
  ];
  return raw.map((v, i) => {
    const ax = RADAR_AXES[i];
    const norm = (v - ax.min) / Math.max(1e-6, ax.max - ax.min);
    return Math.max(0, Math.min(1, norm));
  });
}
