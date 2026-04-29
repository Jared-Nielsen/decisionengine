// =============================================================================
// CrudeTransportNetwork — synthesised dataset.
//
// 13 MPC refineries + 8 supply nodes (basins, marine docks, rail terminals)
// connected by a sparse pipeline + marine + rail network. Per-site detail and
// per-edge detail are computed deterministically so the popups are stable
// between renders.
// =============================================================================

export type SupplyKind = 'basin' | 'marine' | 'rail';
export type Mode = 'pipeline' | 'marine' | 'rail';

export interface SiteNode {
  id: string;
  name: string;
  short: string;
  state: string;
  lat: number;
  lng: number;
  capacityKbpd: number;
  /** crude inventory days-of-cover. */
  daysCover: number;
  /** Realised slate composition (sums to 100). */
  slate: Array<{ grade: string; pct: number; color: string }>;
  /** Inbound shipments scheduled in the next 30 days. */
  inbound: Array<{
    eta: string;
    grade: string;
    kbbl: number;
    mode: Mode;
    source: string;
  }>;
  /** Stochastic recommendation triggered when a re-route would lift margin. */
  recommendation?: {
    description: string;
    upliftUsdPerDay: number;
    confidencePct: number;
  };
  /** Tone for the badge ring on the map (driven by daysCover). */
  tone: 'ok' | 'warn' | 'danger';
}

export interface SupplyNode {
  id: string;
  name: string;
  short: string;
  kind: SupplyKind;
  lat: number;
  lng: number;
  /** Spot price differential to WTI ($/bbl). */
  diffToWti: number;
  /** Daily availability (kbpd). */
  availabilityKbpd: number;
  notes: string;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  mode: Mode;
  capacityKbpd: number;
  flowKbpd: number;
  /** Delivered cost (transport only, $/bbl). */
  costUsdPerBbl: number;
  /** Optional outage / scheduled event note. */
  status: 'ok' | 'maintenance' | 'derated' | 'outage';
  notes?: string;
}

export const SITES: SiteNode[] = [
  {
    id: 'galveston-bay', name: 'Galveston Bay', short: 'GBR', state: 'TX',
    lat: 29.4, lng: -94.95, capacityKbpd: 593, daysCover: 7.4,
    slate: [
      { grade: 'WTI', pct: 38, color: '#fbbf24' },
      { grade: 'Mars', pct: 22, color: '#f97316' },
      { grade: 'Maya', pct: 16, color: '#a855f7' },
      { grade: 'LLS', pct: 14, color: '#22d3ee' },
      { grade: 'Bakken', pct: 10, color: '#34d399' },
    ],
    inbound: [
      { eta: '2026-05-02', grade: 'WTI',    kbbl: 320, mode: 'pipeline', source: 'permian-basin' },
      { eta: '2026-05-04', grade: 'Mars',   kbbl: 480, mode: 'marine',   source: 'houston-marine' },
      { eta: '2026-05-09', grade: 'Maya',   kbbl: 600, mode: 'marine',   source: 'houston-marine' },
      { eta: '2026-05-12', grade: 'Bakken', kbbl: 280, mode: 'rail',     source: 'beaumont-rail' },
    ],
    recommendation: {
      description: 'Swap 5 kbpd MPLX-WTI → marine LLS (Houston dock 4) — Brent diff favours light sweet for next 11 days.',
      upliftUsdPerDay: 31_500,
      confidencePct: 78,
    },
    tone: 'ok',
  },
  {
    id: 'garyville', name: 'Garyville', short: 'GVL', state: 'LA',
    lat: 30.06, lng: -90.62, capacityKbpd: 596, daysCover: 5.8,
    slate: [
      { grade: 'LLS', pct: 30, color: '#22d3ee' },
      { grade: 'Mars', pct: 26, color: '#f97316' },
      { grade: 'Maya', pct: 18, color: '#a855f7' },
      { grade: 'WTI', pct: 16, color: '#fbbf24' },
      { grade: 'Eagle Ford', pct: 10, color: '#84cc16' },
    ],
    inbound: [
      { eta: '2026-05-01', grade: 'LLS',  kbbl: 360, mode: 'marine',   source: 'st-james-marine' },
      { eta: '2026-05-03', grade: 'Mars', kbbl: 540, mode: 'marine',   source: 'st-james-marine' },
      { eta: '2026-05-08', grade: 'Maya', kbbl: 600, mode: 'marine',   source: 'st-james-marine' },
    ],
    recommendation: {
      description: 'Defer one LLS cargo by 4 days — dock-4 weather window opens; saves $0.85/bbl demurrage.',
      upliftUsdPerDay: 18_700,
      confidencePct: 71,
    },
    tone: 'warn',
  },
  {
    id: 'robinson', name: 'Robinson', short: 'RBN', state: 'IL',
    lat: 39.0, lng: -87.74, capacityKbpd: 253, daysCover: 9.1,
    slate: [
      { grade: 'WTI', pct: 44, color: '#fbbf24' },
      { grade: 'Bakken', pct: 28, color: '#34d399' },
      { grade: 'Western Canadian', pct: 18, color: '#a855f7' },
      { grade: 'Mars', pct: 10, color: '#f97316' },
    ],
    inbound: [
      { eta: '2026-05-02', grade: 'Bakken', kbbl: 200, mode: 'pipeline', source: 'cushing-hub' },
      { eta: '2026-05-06', grade: 'WCS',    kbbl: 240, mode: 'pipeline', source: 'patoka-hub' },
    ],
    tone: 'ok',
  },
  {
    id: 'catlettsburg', name: 'Catlettsburg', short: 'CTB', state: 'KY',
    lat: 38.4, lng: -82.61, capacityKbpd: 277, daysCover: 6.2,
    slate: [
      { grade: 'WTI', pct: 36, color: '#fbbf24' },
      { grade: 'Western Canadian', pct: 28, color: '#a855f7' },
      { grade: 'Mars', pct: 20, color: '#f97316' },
      { grade: 'Bakken', pct: 16, color: '#34d399' },
    ],
    inbound: [
      { eta: '2026-05-04', grade: 'WCS', kbbl: 320, mode: 'pipeline', source: 'patoka-hub' },
      { eta: '2026-05-09', grade: 'WTI', kbbl: 220, mode: 'pipeline', source: 'cushing-hub' },
    ],
    tone: 'warn',
  },
  {
    id: 'canton', name: 'Canton', short: 'CNT', state: 'OH',
    lat: 40.81, lng: -81.38, capacityKbpd: 100, daysCover: 4.8,
    slate: [
      { grade: 'WTI', pct: 50, color: '#fbbf24' },
      { grade: 'Bakken', pct: 30, color: '#34d399' },
      { grade: 'Utica condensate', pct: 20, color: '#84cc16' },
    ],
    inbound: [
      { eta: '2026-05-03', grade: 'Bakken', kbbl: 160, mode: 'rail',     source: 'beaumont-rail' },
      { eta: '2026-05-07', grade: 'WTI',    kbbl: 180, mode: 'pipeline', source: 'patoka-hub' },
    ],
    recommendation: {
      description: 'Cover 8 kbpd Bakken rail gap by lifting from Patoka pipeline — saves $1.45/bbl freight.',
      upliftUsdPerDay: 12_400,
      confidencePct: 64,
    },
    tone: 'danger',
  },
  {
    id: 'detroit', name: 'Detroit', short: 'DET', state: 'MI',
    lat: 42.31, lng: -83.18, capacityKbpd: 140, daysCover: 7.0,
    slate: [
      { grade: 'Western Canadian', pct: 52, color: '#a855f7' },
      { grade: 'Bakken', pct: 28, color: '#34d399' },
      { grade: 'WTI', pct: 20, color: '#fbbf24' },
    ],
    inbound: [
      { eta: '2026-05-02', grade: 'WCS',    kbbl: 320, mode: 'pipeline', source: 'sarnia-hub' },
      { eta: '2026-05-06', grade: 'Bakken', kbbl: 240, mode: 'pipeline', source: 'cushing-hub' },
    ],
    tone: 'ok',
  },
  {
    id: 'salt-lake-city', name: 'Salt Lake City', short: 'SLC', state: 'UT',
    lat: 40.77, lng: -111.93, capacityKbpd: 65, daysCover: 5.5,
    slate: [
      { grade: 'Bakken', pct: 42, color: '#34d399' },
      { grade: 'Uinta', pct: 32, color: '#fb923c' },
      { grade: 'WTI', pct: 26, color: '#fbbf24' },
    ],
    inbound: [
      { eta: '2026-05-04', grade: 'Bakken', kbbl: 110, mode: 'pipeline', source: 'cushing-hub' },
      { eta: '2026-05-08', grade: 'Uinta',  kbbl: 80,  mode: 'rail',     source: 'utah-rail' },
    ],
    tone: 'warn',
  },
  {
    id: 'mandan', name: 'Mandan', short: 'MND', state: 'ND',
    lat: 46.83, lng: -100.89, capacityKbpd: 71, daysCover: 8.2,
    slate: [
      { grade: 'Bakken', pct: 86, color: '#34d399' },
      { grade: 'WTI', pct: 14, color: '#fbbf24' },
    ],
    inbound: [
      { eta: '2026-05-01', grade: 'Bakken', kbbl: 220, mode: 'pipeline', source: 'bakken-basin' },
    ],
    tone: 'ok',
  },
  {
    id: 'el-paso', name: 'El Paso', short: 'ELP', state: 'TX',
    lat: 31.78, lng: -106.42, capacityKbpd: 133, daysCover: 6.4,
    slate: [
      { grade: 'WTI', pct: 60, color: '#fbbf24' },
      { grade: 'Eagle Ford', pct: 24, color: '#84cc16' },
      { grade: 'Permian condensate', pct: 16, color: '#fb923c' },
    ],
    inbound: [
      { eta: '2026-05-03', grade: 'WTI', kbbl: 220, mode: 'pipeline', source: 'permian-basin' },
    ],
    tone: 'ok',
  },
  {
    id: 'st-paul-park', name: 'St. Paul Park', short: 'STP', state: 'MN',
    lat: 44.84, lng: -92.99, capacityKbpd: 102, daysCover: 4.9,
    slate: [
      { grade: 'Bakken', pct: 64, color: '#34d399' },
      { grade: 'Western Canadian', pct: 24, color: '#a855f7' },
      { grade: 'WTI', pct: 12, color: '#fbbf24' },
    ],
    inbound: [
      { eta: '2026-05-02', grade: 'Bakken', kbbl: 180, mode: 'pipeline', source: 'bakken-basin' },
      { eta: '2026-05-08', grade: 'WCS',    kbbl: 130, mode: 'pipeline', source: 'sarnia-hub' },
    ],
    recommendation: {
      description: 'Add 12 kbbl Bakken rail unit-train to cover dip below 4-day cover threshold.',
      upliftUsdPerDay: 7_900,
      confidencePct: 69,
    },
    tone: 'warn',
  },
  {
    id: 'anacortes', name: 'Anacortes', short: 'ANA', state: 'WA',
    lat: 48.51, lng: -122.61, capacityKbpd: 119, daysCover: 8.6,
    slate: [
      { grade: 'ANS', pct: 46, color: '#fbbf24' },
      { grade: 'Western Canadian', pct: 30, color: '#a855f7' },
      { grade: 'Bakken', pct: 24, color: '#34d399' },
    ],
    inbound: [
      { eta: '2026-05-05', grade: 'ANS', kbbl: 540, mode: 'marine',   source: 'anacortes-marine' },
      { eta: '2026-05-09', grade: 'Bakken', kbbl: 200, mode: 'rail',  source: 'beaumont-rail' },
    ],
    tone: 'ok',
  },
  {
    id: 'kenai', name: 'Kenai', short: 'KEN', state: 'AK',
    lat: 60.55, lng: -151.25, capacityKbpd: 68, daysCover: 11.4,
    slate: [
      { grade: 'ANS', pct: 92, color: '#fbbf24' },
      { grade: 'Cook Inlet', pct: 8, color: '#22d3ee' },
    ],
    inbound: [
      { eta: '2026-05-06', grade: 'ANS', kbbl: 360, mode: 'pipeline', source: 'tapo-pipeline' },
    ],
    tone: 'ok',
  },
  {
    id: 'martinez', name: 'Martinez', short: 'MTZ', state: 'CA',
    lat: 38.02, lng: -122.13, capacityKbpd: 161, daysCover: 6.8,
    slate: [
      { grade: 'ANS', pct: 38, color: '#fbbf24' },
      { grade: 'San Joaquin Heavy', pct: 26, color: '#a855f7' },
      { grade: 'Western Canadian', pct: 20, color: '#9333ea' },
      { grade: 'Bakken', pct: 16, color: '#34d399' },
    ],
    inbound: [
      { eta: '2026-05-03', grade: 'ANS', kbbl: 460, mode: 'marine', source: 'anacortes-marine' },
      { eta: '2026-05-07', grade: 'WCS', kbbl: 220, mode: 'rail',   source: 'beaumont-rail' },
    ],
    tone: 'warn',
  },
];

export const SUPPLY_NODES: SupplyNode[] = [
  { id: 'permian-basin',    name: 'Permian Basin',    short: 'Permian', kind: 'basin',  lat: 31.85, lng: -102.4,  diffToWti: -1.20, availabilityKbpd: 5_400, notes: 'WTI grade, currently long; pipe space tight east of Wink.' },
  { id: 'bakken-basin',     name: 'Bakken Basin',     short: 'Bakken',  kind: 'basin',  lat: 47.6,  lng: -102.8,  diffToWti: -3.45, availabilityKbpd: 1_220, notes: 'Light sweet, Permian-substitute when freight closes.' },
  { id: 'cushing-hub',      name: 'Cushing Hub',      short: 'Cushing', kind: 'basin',  lat: 35.99, lng: -96.77,  diffToWti: 0.0,   availabilityKbpd: 4_800, notes: 'Storage 32M bbl, swing point for Mid-Con balances.' },
  { id: 'patoka-hub',       name: 'Patoka Hub',       short: 'Patoka',  kind: 'basin',  lat: 38.75, lng: -89.09,  diffToWti: 0.55,  availabilityKbpd: 1_900, notes: 'Inland WCS / Bakken delivery into PADD-2 refineries.' },
  { id: 'sarnia-hub',       name: 'Sarnia Hub',       short: 'Sarnia',  kind: 'basin',  lat: 42.99, lng: -82.4,   diffToWti: -1.85, availabilityKbpd: 2_350, notes: 'Enbridge Mainline tail; WCS heavy access for Detroit.' },
  { id: 'tapo-pipeline',    name: 'TAPS Origin',      short: 'TAPS',    kind: 'basin',  lat: 70.31, lng: -148.7,  diffToWti: -2.10, availabilityKbpd: 530,   notes: 'Alaska North Slope volumes via TAPS to Valdez.' },
  { id: 'houston-marine',   name: 'Houston Marine',   short: 'HOU dock', kind: 'marine', lat: 29.73, lng: -95.0,   diffToWti: 0.85,  availabilityKbpd: 3_100, notes: 'Aframax + lighter berths; weather demurrage exposure.' },
  { id: 'st-james-marine',  name: 'St James Marine',  short: 'STJ dock', kind: 'marine', lat: 30.05, lng: -90.81,  diffToWti: 0.95,  availabilityKbpd: 1_900, notes: 'LOOP + Mars tie-in; primary Garyville dock.' },
  { id: 'anacortes-marine', name: 'Anacortes Dock',   short: 'ANA dock', kind: 'marine', lat: 48.51, lng: -122.65, diffToWti: -0.35, availabilityKbpd: 700,   notes: 'ANS lifting + Vancouver shuttle service.' },
  { id: 'beaumont-rail',    name: 'Beaumont Rail',    short: 'BMT rail', kind: 'rail',   lat: 30.08, lng: -94.1,   diffToWti: 0.95,  availabilityKbpd: 320,   notes: 'Bakken unit-train terminal, US Gulf manifest interchange.' },
  { id: 'utah-rail',        name: 'Utah Rail',        short: 'UTH rail', kind: 'rail',   lat: 40.0,  lng: -110.5,  diffToWti: -2.80, availabilityKbpd: 95,    notes: 'Uinta waxy-crude unit-trains feeding Salt Lake City.' },
];

export const EDGES: Edge[] = [
  // Pipelines
  { id: 'permian-galv',     from: 'permian-basin',    to: 'galveston-bay',  mode: 'pipeline', capacityKbpd: 760, flowKbpd: 612, costUsdPerBbl: 1.85, status: 'ok' },
  { id: 'permian-elp',      from: 'permian-basin',    to: 'el-paso',        mode: 'pipeline', capacityKbpd: 240, flowKbpd: 180, costUsdPerBbl: 1.30, status: 'ok' },
  { id: 'cushing-rbn',      from: 'cushing-hub',      to: 'robinson',       mode: 'pipeline', capacityKbpd: 320, flowKbpd: 268, costUsdPerBbl: 2.20, status: 'ok' },
  { id: 'cushing-slc',      from: 'cushing-hub',      to: 'salt-lake-city', mode: 'pipeline', capacityKbpd: 110, flowKbpd: 92,  costUsdPerBbl: 3.40, status: 'derated', notes: 'Reduced to 92 kbpd through Aug for Salt Lake bypass T&I.' },
  { id: 'cushing-det',      from: 'cushing-hub',      to: 'detroit',        mode: 'pipeline', capacityKbpd: 220, flowKbpd: 184, costUsdPerBbl: 2.85, status: 'ok' },
  { id: 'patoka-ctb',       from: 'patoka-hub',       to: 'catlettsburg',   mode: 'pipeline', capacityKbpd: 240, flowKbpd: 198, costUsdPerBbl: 2.10, status: 'ok' },
  { id: 'patoka-cnt',       from: 'patoka-hub',       to: 'canton',         mode: 'pipeline', capacityKbpd: 130, flowKbpd: 88,  costUsdPerBbl: 2.55, status: 'maintenance', notes: 'Pump station 14 swap May 12-15.' },
  { id: 'sarnia-det',       from: 'sarnia-hub',       to: 'detroit',        mode: 'pipeline', capacityKbpd: 360, flowKbpd: 318, costUsdPerBbl: 1.95, status: 'ok' },
  { id: 'sarnia-stp',       from: 'sarnia-hub',       to: 'st-paul-park',   mode: 'pipeline', capacityKbpd: 180, flowKbpd: 142, costUsdPerBbl: 2.20, status: 'ok' },
  { id: 'bakken-mnd',       from: 'bakken-basin',     to: 'mandan',         mode: 'pipeline', capacityKbpd: 220, flowKbpd: 198, costUsdPerBbl: 1.10, status: 'ok' },
  { id: 'bakken-stp',       from: 'bakken-basin',     to: 'st-paul-park',   mode: 'pipeline', capacityKbpd: 200, flowKbpd: 168, costUsdPerBbl: 1.40, status: 'ok' },
  { id: 'taps-ken',         from: 'tapo-pipeline',    to: 'kenai',          mode: 'pipeline', capacityKbpd: 530, flowKbpd: 412, costUsdPerBbl: 0.90, status: 'ok' },
  // Marine
  { id: 'hou-galv',         from: 'houston-marine',   to: 'galveston-bay',  mode: 'marine',   capacityKbpd: 880, flowKbpd: 720, costUsdPerBbl: 0.95, status: 'ok' },
  { id: 'stj-gvl',          from: 'st-james-marine',  to: 'garyville',      mode: 'marine',   capacityKbpd: 600, flowKbpd: 540, costUsdPerBbl: 0.85, status: 'ok' },
  { id: 'ana-ana',          from: 'anacortes-marine', to: 'anacortes',      mode: 'marine',   capacityKbpd: 220, flowKbpd: 174, costUsdPerBbl: 0.55, status: 'ok' },
  { id: 'ana-mtz',          from: 'anacortes-marine', to: 'martinez',       mode: 'marine',   capacityKbpd: 200, flowKbpd: 160, costUsdPerBbl: 1.55, status: 'ok' },
  // Rail
  { id: 'bmt-cnt',          from: 'beaumont-rail',    to: 'canton',         mode: 'rail',     capacityKbpd: 90,  flowKbpd: 56,  costUsdPerBbl: 5.40, status: 'derated', notes: 'Two unit-trains held in Memphis yard; expect 2-day delay.' },
  { id: 'bmt-ana',          from: 'beaumont-rail',    to: 'anacortes',      mode: 'rail',     capacityKbpd: 75,  flowKbpd: 52,  costUsdPerBbl: 6.80, status: 'ok' },
  { id: 'bmt-mtz',          from: 'beaumont-rail',    to: 'martinez',       mode: 'rail',     capacityKbpd: 60,  flowKbpd: 38,  costUsdPerBbl: 6.20, status: 'ok' },
  { id: 'uth-slc',          from: 'utah-rail',        to: 'salt-lake-city', mode: 'rail',     capacityKbpd: 35,  flowKbpd: 28,  costUsdPerBbl: 3.90, status: 'ok' },
];

export const MODE_COLOR: Record<Mode, string> = {
  pipeline: '#fbbf24',
  marine:   '#22d3ee',
  rail:     '#a855f7',
};

export const STATUS_COLOR: Record<Edge['status'], string> = {
  ok:           '#34d399',
  maintenance:  '#fbbf24',
  derated:      '#fb923c',
  outage:       '#ef4444',
};

export const TONE_COLOR: Record<SiteNode['tone'], string> = {
  ok:     '#34d399',
  warn:   '#fbbf24',
  danger: '#ef4444',
};

// ─── Aggregates for the KPI strip ────────────────────────────────────────────

export interface NetworkKpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
}

export function computeKpis(): NetworkKpi[] {
  const totalFlow = EDGES.reduce((s, e) => s + e.flowKbpd, 0);
  const totalCap = EDGES.reduce((s, e) => s + e.capacityKbpd, 0);
  const utilPct = (totalFlow / totalCap) * 100;
  const transportSpend = EDGES.reduce(
    (s, e) => s + e.flowKbpd * 1_000 * e.costUsdPerBbl,
    0,
  );
  const stress = SITES.filter((s) => s.tone !== 'ok').length;
  const recoUplift = SITES.reduce(
    (s, x) => s + (x.recommendation?.upliftUsdPerDay ?? 0),
    0,
  );
  const lowestCover = Math.min(...SITES.map((s) => s.daysCover));
  const deratedEdges = EDGES.filter(
    (e) => e.status === 'derated' || e.status === 'outage' || e.status === 'maintenance',
  ).length;
  return [
    {
      key: 'transport-spend',
      label: 'Transport spend',
      value: `$${(transportSpend / 1_000_000).toFixed(2)}M`,
      unit: '/d',
      tone: 'neutral',
      hint: 'Σ flow · tariff across all modes',
    },
    {
      key: 'utilisation',
      label: 'Network utilisation',
      value: `${utilPct.toFixed(0)}%`,
      tone: utilPct > 90 ? 'warn' : utilPct > 95 ? 'danger' : 'ok',
      hint: 'flow / capacity, all modes',
    },
    {
      key: 'lowest-cover',
      label: 'Lowest cover',
      value: `${lowestCover.toFixed(1)}d`,
      tone: lowestCover < 5 ? 'danger' : lowestCover < 6 ? 'warn' : 'ok',
      hint: 'days-of-cover at the most exposed site',
    },
    {
      key: 'stressed-sites',
      label: 'Stressed sites',
      value: `${stress}`,
      unit: 'of 13',
      tone: stress >= 4 ? 'danger' : stress >= 2 ? 'warn' : 'ok',
      hint: 'sites with cover < 7 days or watch flag',
    },
    {
      key: 'derated-edges',
      label: 'Derated edges',
      value: `${deratedEdges}`,
      tone: deratedEdges >= 4 ? 'danger' : deratedEdges >= 2 ? 'warn' : 'ok',
      hint: 'pipelines/rail with maintenance or partial outage',
    },
    {
      key: 'reroute-uplift',
      label: 'Reroute uplift',
      value: `$${(recoUplift / 1_000).toFixed(0)}k`,
      unit: '/d',
      tone: 'ok',
      hint: 'Σ optimiser-recommended reroute upside',
    },
  ];
}

// ─── Mode-cost decomposition ─────────────────────────────────────────────────
export interface ModeCost {
  mode: Mode;
  flowKbpd: number;
  capacityKbpd: number;
  spendUsdPerDay: number;
}

export function modeCostBreakdown(): ModeCost[] {
  const out: Record<Mode, ModeCost> = {
    pipeline: { mode: 'pipeline', flowKbpd: 0, capacityKbpd: 0, spendUsdPerDay: 0 },
    marine:   { mode: 'marine',   flowKbpd: 0, capacityKbpd: 0, spendUsdPerDay: 0 },
    rail:     { mode: 'rail',     flowKbpd: 0, capacityKbpd: 0, spendUsdPerDay: 0 },
  };
  for (const e of EDGES) {
    out[e.mode].flowKbpd += e.flowKbpd;
    out[e.mode].capacityKbpd += e.capacityKbpd;
    out[e.mode].spendUsdPerDay += e.flowKbpd * 1_000 * e.costUsdPerBbl;
  }
  return [out.pipeline, out.marine, out.rail];
}
