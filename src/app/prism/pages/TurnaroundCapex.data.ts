// Deterministic synthetic data for the Turnaround & Capex Scheduler prototype.
// Seven active refineries, 36-month horizon, mulberry32 PRNG (seed 0xca7e2).

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Lever =
  | 'reliability'
  | 'yield'
  | 'energy'
  | 'decarbonization'
  | 'safety'
  | 'regulatory';

export type Trade =
  | 'turnaround'
  | 'mechanical'
  | 'electrical'
  | 'instrumentation'
  | 'scaffolding'
  | 'civil';

export interface Site {
  id: string;
  name: string;
  short: string;
  state: string;
}

export interface KpiCard {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior 12 months
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface TurnaroundEvent {
  id: string;
  siteId: string;
  unit: string; // CDU, FCC, HCR, Coker, etc.
  startMonth: number; // 0..35
  durationDays: number;
  capexMM: number;
  vendor: string;
  scope: string;
  dependencies: string[]; // other event ids
  slipP10: number; // negative days (best case)
  slipP90: number; // positive days (worst case)
  status: 'pre-FID' | 'FID' | 'committed' | 'in-flight';
}

export interface CapexProject {
  id: string;
  siteId: string;
  name: string;
  startMonth: number; // 0..35
  durationMonths: number;
  capexMM: number;
  npvMM: number;
  upliftKpd: number; // expected $/d uplift in $K/day
  lever: Lever;
  status: 'pre-FID' | 'FID' | 'committed' | 'in-flight';
  slipP10: number;
  slipP90: number;
}

export interface BlackoutBand {
  startMonth: number;
  endMonth: number;
  siteIdA: string;
  siteIdB: string;
  reason: string;
}

export interface PortfolioPoint {
  id: string;
  name: string;
  capex: number;
  npv: number;
  uplift: number;
  lever: Lever;
  featured?: boolean;
}

export interface ResourceDay {
  day: number; // 0..547 (18 months)
  byTrade: Record<Trade, number>; // demand fraction of cap (0..1.4)
}

export interface DagNode {
  id: string;
  label: string;
  durationDays: number;
  slackDays: number;
  critical: boolean;
  col: number;
  row: number;
}

export interface DagEdge {
  from: string;
  to: string;
  saturation: number; // 0..1; >0.85 highlighted as replan candidate
}

export interface OppCostMonth {
  month: number;
  oppCostMM: number; // $MM/d at peak proxy
  capexSpendMM: number;
  unmetBacklogMM: number;
  annotation?: string;
}

export interface CalendarCell {
  siteId: string;
  month: number;
  state: 'clear' | 'permit-pending' | 'blackout';
  detail?: string;
}

export interface ScenarioCard {
  key: string;
  label: string;
  tone: 'base' | 'optimized' | 'stress';
  capexMM: number;
  taDays: number;
  upliftKpd: number;
  slipRiskPct: number;
  deltas: string[];
}

// ---------------------------------------------------------------------------
// PRNG (mulberry32)
// ---------------------------------------------------------------------------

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

export const SEED = 0xca7e2;

// ---------------------------------------------------------------------------
// Sites — seven active refineries (rows of the master Gantt)
// ---------------------------------------------------------------------------

export const SITES: Site[] = [
  { id: 'galveston-bay', name: 'Galveston Bay', short: 'GBR', state: 'TX' },
  { id: 'garyville',     name: 'Garyville',     short: 'GVL', state: 'LA' },
  { id: 'catlettsburg',  name: 'Catlettsburg',  short: 'CAT', state: 'KY' },
  { id: 'robinson',      name: 'Robinson',      short: 'ROB', state: 'IL' },
  { id: 'detroit',       name: 'Detroit',       short: 'DET', state: 'MI' },
  { id: 'los-angeles',   name: 'Los Angeles',   short: 'LAR', state: 'CA' },
  { id: 'salt-lake-city',name: 'Salt Lake City',short: 'SLC', state: 'UT' },
];

export const HORIZON_MONTHS = 36; // Q1 2026 -> Q4 2028
export const HORIZON_START_YEAR = 2026;
export const QUARTERS = (() => {
  const out: { month: number; label: string }[] = [];
  for (let q = 0; q < 12; q++) {
    const year = HORIZON_START_YEAR + Math.floor(q / 4);
    const qIdx = (q % 4) + 1;
    out.push({ month: q * 3, label: `Q${qIdx} ${year}` });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Lever / category palette
// ---------------------------------------------------------------------------

export const LEVER_COLORS: Record<Lever, string> = {
  reliability: '#fbbf24',     // amber
  yield: '#22d3ee',           // cyan/accent
  energy: '#a78bfa',          // violet
  decarbonization: '#34d399', // emerald
  safety: '#fb7185',          // rose
  regulatory: '#f472b6',      // pink
};

export const TRADE_COLORS: Record<Trade, string> = {
  turnaround: '#fbbf24',
  mechanical: '#22d3ee',
  electrical: '#a78bfa',
  instrumentation: '#34d399',
  scaffolding: '#f472b6',
  civil: '#fb7185',
};

// ---------------------------------------------------------------------------
// KPI strip (6 cards with sparklines)
// ---------------------------------------------------------------------------

export function buildKpis(): KpiCard[] {
  const rng = makeRng(SEED ^ 0x101);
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
      key: 'capex',
      label: 'Total capex committed',
      value: '$2.34B',
      unit: '/yr',
      delta: +6.2,
      status: 'ok',
      spark: trend(1.6, 0.04, 0.18),
    },
    {
      key: 'ta-days',
      label: 'Planned TA-days',
      value: '912',
      unit: 'd/yr',
      delta: -4.1,
      status: 'ok',
      spark: trend(1000, -3.6, 18),
    },
    {
      key: 'days-saved',
      label: 'Days saved vs plan',
      value: '+38',
      unit: 'd',
      delta: +12.4,
      status: 'ok',
      spark: trend(20, 0.7, 2.4),
    },
    {
      key: 'slip-risk',
      label: 'Schedule slip risk',
      value: '13.6',
      unit: '%',
      delta: +2.1,
      status: 'warn',
      spark: trend(11, 0.1, 0.6),
    },
    {
      key: 'opp-gap',
      label: 'Opportunity-cost gap',
      value: '$184M',
      delta: -8.7,
      status: 'ok',
      spark: trend(220, -1.6, 8),
    },
    {
      key: 'fid-mix',
      label: 'FID approved share',
      value: '62',
      unit: '%',
      delta: +3.4,
      status: 'ok',
      spark: trend(48, 0.6, 1.8),
    },
  ];
}

// ---------------------------------------------------------------------------
// Master Gantt — 12-18 turnaround events, 18-28 capex projects, blackout bands
// ---------------------------------------------------------------------------

const TA_UNITS = ['CDU', 'FCC', 'HCR', 'Coker', 'Reformer', 'Alky', 'SRU', 'HDS-Diesel', 'HDS-Naphtha', 'VDU'];
const TA_VENDORS = ['Bechtel', 'KBR', 'Fluor', 'Worley', 'TIC', 'Jacobs', 'Burns & McDonnell'];
const TA_SCOPES = [
  'Catalyst replacement + heater retube',
  'Reactor head inspection + tray refit',
  'Major overhaul + flare tie-in',
  'Convection-section retube + ESP rebuild',
  'Riser + slide-valve overhaul',
  'Catalyst + furnace coil replacement',
];

const CAPEX_NAMES = [
  'FCC Reactor Revamp',
  'SMR Debottleneck',
  'RD Train Conversion',
  'CDU Crude Charge Expansion',
  'Coker Drum Replacement',
  'HCR Reactor Internals Upgrade',
  'Tier-3 Gasoline Compliance',
  'Sulfur Recovery Train 3',
  'Cogen Heat Recovery',
  'Hydrogen Network Integration',
  'Renewables Pretreatment Unit',
  'Effluent Polishing Loop',
  'Flare Gas Recovery Compressor',
  'Naphtha Reformer C5/C6 Iso',
  'CCR Recontact Drum',
  'Tankage Capacity Build (TX)',
  'Marine Berth Modernization',
  'Wastewater Bioreactor',
  'BTX Aromatics Extraction',
  'CO2 Capture Pilot Loop',
  'Polymer Modifier Skid',
  'DCS Migration Phase 2',
  'Turbine Generator Upgrade',
  'Crude-by-Rail Decommission',
  'Pipeline Spur to Wood River',
  'Heater Burner-Management Refresh',
];

const STATUS_POOL: TurnaroundEvent['status'][] = [
  'pre-FID', 'pre-FID', 'FID', 'FID', 'committed', 'committed', 'in-flight',
];

export function buildTurnarounds(): TurnaroundEvent[] {
  const rng = makeRng(SEED ^ 0x222);
  const out: TurnaroundEvent[] = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const site = pick(rng, SITES);
    const unit = pick(rng, TA_UNITS);
    const durationDays = Math.round(between(rng, 14, 60));
    // start month aligned roughly to quarter spacing
    const startMonth = Math.max(0, Math.min(HORIZON_MONTHS - 2, Math.floor(between(rng, 0, HORIZON_MONTHS - 2))));
    const capexMM = Math.round(between(rng, 30, 280));
    const slipP10 = -Math.round(between(rng, 1, 4));
    const slipP90 = Math.round(between(rng, 4, 14));
    out.push({
      id: `ta-${i}`,
      siteId: site.id,
      unit,
      startMonth,
      durationDays,
      capexMM,
      vendor: pick(rng, TA_VENDORS),
      scope: pick(rng, TA_SCOPES),
      dependencies: [],
      slipP10,
      slipP90,
      status: pick(rng, STATUS_POOL),
    });
  }
  // simple linear dependencies on a couple events
  if (out.length > 3) {
    out[2].dependencies = [out[0].id];
    out[5].dependencies = [out[1].id];
    out[8].dependencies = [out[3].id];
  }
  return out;
}

export function buildCapex(): CapexProject[] {
  const rng = makeRng(SEED ^ 0x333);
  const levers: Lever[] = ['reliability', 'yield', 'energy', 'decarbonization', 'safety', 'regulatory'];
  const out: CapexProject[] = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const site = pick(rng, SITES);
    const name = CAPEX_NAMES[i % CAPEX_NAMES.length];
    const durationMonths = Math.round(between(rng, 6, 36));
    const startMonth = Math.max(0, Math.min(HORIZON_MONTHS - 2, Math.floor(between(rng, 0, HORIZON_MONTHS - durationMonths))));
    const capexMM = Math.round(between(rng, 40, 1400));
    // NPV correlated loosely to capex with noise
    const npvMM = Math.round(capexMM * between(rng, -0.1, 0.7) + between(rng, -50, 80));
    const upliftKpd = Math.round(between(rng, 18, 320)); // $K/day
    out.push({
      id: `cx-${i}`,
      siteId: site.id,
      name,
      startMonth,
      durationMonths,
      capexMM,
      npvMM,
      upliftKpd,
      lever: pick(rng, levers),
      status: pick(rng, STATUS_POOL),
      slipP10: -Math.round(between(rng, 1, 3)),
      slipP90: Math.round(between(rng, 3, 9)),
    });
  }
  return out;
}

export function buildBlackouts(): BlackoutBand[] {
  // forbidden adjacent-site simultaneous outage windows
  return [
    { startMonth: 7, endMonth: 9, siteIdA: 'galveston-bay', siteIdB: 'garyville', reason: 'Gulf-Coast crude balance — adjacency forbidden' },
    { startMonth: 19, endMonth: 21, siteIdA: 'catlettsburg', siteIdB: 'robinson', reason: 'Mid-Continent product supply — adjacency forbidden' },
    { startMonth: 28, endMonth: 30, siteIdA: 'detroit', siteIdB: 'catlettsburg', reason: 'Great Lakes outage stacking forbidden' },
  ];
}

// permit / holiday shaded months (light shade in the gantt)
export const PERMIT_SHADED_MONTHS: { month: number; label: string }[] = [
  { month: 5, label: 'Jun-2026 permit window' },
  { month: 17, label: 'Jun-2027 permit window' },
  { month: 29, label: 'Jun-2028 permit window' },
];

// "now" line position (months from horizon start)
export const NOW_MONTH = 4.4; // ~ mid-May 2026

// ---------------------------------------------------------------------------
// Capex portfolio scatter
// ---------------------------------------------------------------------------

export function buildPortfolio(): PortfolioPoint[] {
  const cx = buildCapex();
  return cx.map((c, idx) => ({
    id: c.id,
    name: c.name,
    capex: c.capexMM,
    npv: c.npvMM,
    uplift: c.upliftKpd,
    lever: c.lever,
    featured: idx === 0, // featured in render after sorting
  }));
}

// pareto frontier — given capex/npv pairs, returns the upper-left envelope
// (lowest capex for highest npv) sorted by capex ascending.
export function paretoFrontier(points: PortfolioPoint[]): PortfolioPoint[] {
  const sorted = [...points].sort((a, b) => a.capex - b.capex);
  const out: PortfolioPoint[] = [];
  let bestNpv = -Infinity;
  for (const p of sorted) {
    if (p.npv > bestNpv) {
      out.push(p);
      bestNpv = p.npv;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Resource leveling — 18 months of stacked craft demand
// ---------------------------------------------------------------------------

export function buildResourceDemand(): ResourceDay[] {
  const rng = makeRng(SEED ^ 0x444);
  const out: ResourceDay[] = [];
  const days = 18 * 30; // 540 daily points
  // base seasonal patterns per trade
  const trades: Trade[] = ['turnaround', 'mechanical', 'electrical', 'instrumentation', 'scaffolding', 'civil'];
  for (let d = 0; d < days; d++) {
    const t = d / days;
    const byTrade: Record<Trade, number> = {
      turnaround: 0, mechanical: 0, electrical: 0, instrumentation: 0, scaffolding: 0, civil: 0,
    };
    // construct base + bumps near big TARs
    const bump1 = Math.exp(-Math.pow((d - 95) / 35, 2)) * 0.45;
    const bump2 = Math.exp(-Math.pow((d - 230) / 40, 2)) * 0.35;
    const bump3 = Math.exp(-Math.pow((d - 410) / 30, 2)) * 0.55;
    const bump = bump1 + bump2 + bump3;
    trades.forEach((tr, i) => {
      const baseLine = 0.10 + 0.04 * i + 0.05 * Math.sin(t * Math.PI * (1 + i * 0.4));
      const noise = (rng() - 0.5) * 0.04;
      const tradeShare = baseLine + bump * (tr === 'turnaround' ? 0.45 : tr === 'mechanical' ? 0.25 : tr === 'scaffolding' ? 0.15 : tr === 'electrical' ? 0.07 : tr === 'instrumentation' ? 0.05 : 0.03);
      byTrade[tr] = Math.max(0, tradeShare + noise);
    });
    out.push({ day: d, byTrade });
  }
  return out;
}

export function tradeUtilizationSummary(rows: ResourceDay[]): { trade: Trade; util: number }[] {
  const trades: Trade[] = ['turnaround', 'mechanical', 'electrical', 'instrumentation', 'scaffolding', 'civil'];
  return trades.map((tr) => {
    const sum = rows.reduce((acc, r) => acc + r.byTrade[tr], 0);
    return { trade: tr, util: sum / rows.length };
  });
}

// ---------------------------------------------------------------------------
// Critical-path DAG — Q3 2026 Catlettsburg CDU TAR, 12 nodes
// ---------------------------------------------------------------------------

export function buildDag(): { nodes: DagNode[]; edges: DagEdge[] } {
  const nodes: DagNode[] = [
    { id: 'n1',  label: 'Permit & isolation',          durationDays: 3,  slackDays: 0, critical: true,  col: 0, row: 1 },
    { id: 'n2',  label: 'Steam-out & blinding',        durationDays: 4,  slackDays: 0, critical: true,  col: 1, row: 1 },
    { id: 'n3',  label: 'Tower cleaning',              durationDays: 5,  slackDays: 1, critical: false, col: 2, row: 0 },
    { id: 'n4',  label: 'Heater retube',               durationDays: 8,  slackDays: 0, critical: true,  col: 2, row: 1 },
    { id: 'n5',  label: 'Tray inspection',             durationDays: 4,  slackDays: 2, critical: false, col: 2, row: 2 },
    { id: 'n6',  label: 'Pump-around overhaul',        durationDays: 5,  slackDays: 1, critical: false, col: 3, row: 0 },
    { id: 'n7',  label: 'Reactor weld repair',         durationDays: 9,  slackDays: 0, critical: true,  col: 3, row: 1 },
    { id: 'n8',  label: 'Instrument loop check',       durationDays: 3,  slackDays: 3, critical: false, col: 3, row: 2 },
    { id: 'n9',  label: 'Heat-exchanger cleaning',     durationDays: 4,  slackDays: 1, critical: false, col: 4, row: 0 },
    { id: 'n10', label: 'Reassembly & boxing',         durationDays: 6,  slackDays: 0, critical: true,  col: 4, row: 1 },
    { id: 'n11', label: 'Pressure / leak test',        durationDays: 3,  slackDays: 0, critical: true,  col: 5, row: 1 },
    { id: 'n12', label: 'Startup & cutover',           durationDays: 3,  slackDays: 0, critical: true,  col: 6, row: 1 },
  ];
  const edges: DagEdge[] = [
    { from: 'n1',  to: 'n2',  saturation: 0.62 },
    { from: 'n2',  to: 'n3',  saturation: 0.55 },
    { from: 'n2',  to: 'n4',  saturation: 0.92 }, // replan candidate
    { from: 'n2',  to: 'n5',  saturation: 0.48 },
    { from: 'n3',  to: 'n6',  saturation: 0.40 },
    { from: 'n4',  to: 'n7',  saturation: 0.88 },
    { from: 'n5',  to: 'n8',  saturation: 0.34 },
    { from: 'n6',  to: 'n9',  saturation: 0.36 },
    { from: 'n7',  to: 'n10', saturation: 0.86 },
    { from: 'n8',  to: 'n10', saturation: 0.42 },
    { from: 'n9',  to: 'n10', saturation: 0.38 },
    { from: 'n10', to: 'n11', saturation: 0.74 },
    { from: 'n11', to: 'n12', saturation: 0.66 },
  ];
  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// Opportunity-cost overlay — 36 months of $/d gap, capex spend, backlog
// ---------------------------------------------------------------------------

export function buildOppCost(): OppCostMonth[] {
  const rng = makeRng(SEED ^ 0x555);
  const out: OppCostMonth[] = [];
  for (let m = 0; m < HORIZON_MONTHS; m++) {
    const seasonal = 1 + 0.35 * Math.sin((m / 12) * 2 * Math.PI);
    const baseGap = 1.2 * seasonal + (rng() - 0.5) * 0.6;
    const peakBoost = (m === 8 || m === 9 || m === 20 || m === 21 || m === 31) ? between(rng, 1.6, 2.4) : 0;
    const oppCostMM = Math.max(0.4, +(baseGap + peakBoost).toFixed(2));
    const capexSpendMM = Math.round(between(rng, 60, 250) + (m === 12 || m === 24 ? 90 : 0));
    const backlog = Math.max(20, +(140 - 2 * m + (rng() - 0.5) * 30).toFixed(1));
    let annotation: string | undefined;
    if (m === 9) annotation = 'Defer GBR Coker to Q1 27 (-$2.1M/d)';
    if (m === 21) annotation = 'Borrow LAR scaffolding pool';
    if (m === 31) annotation = 'Pull DET HCR forward 6w';
    out.push({ month: m, oppCostMM, capexSpendMM, unmetBacklogMM: backlog, annotation });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Constraint & permit calendar — 7 sites x 36 months
// ---------------------------------------------------------------------------

export function buildCalendar(): CalendarCell[] {
  const rng = makeRng(SEED ^ 0x666);
  const out: CalendarCell[] = [];
  const blackoutStarters: Record<string, string> = {
    'galveston-bay@7':  'TX SIP renewal Q3 2026',
    'galveston-bay@8':  'TX SIP renewal Q3 2026',
    'los-angeles@13':   'CARB Tier-3 audit',
    'detroit@22':       'EGLE permit blackout',
    'catlettsburg@28':  'KY DEP enforcement window',
    'salt-lake-city@33':'UT DAQ winter inversion blackout',
  };
  const permits: Record<string, string> = {
    'garyville@4':      'LDEQ flare permit pending',
    'galveston-bay@15': 'TCEQ Title-V renewal',
    'robinson@10':      'IEPA Part-70 update',
    'detroit@9':        'EGLE PTI pending',
    'los-angeles@26':   'SCAQMD Rule 1146 amendment',
    'salt-lake-city@18':'UT Title-V revision',
    'catlettsburg@5':   'KY DAQ permit pending',
    'garyville@27':     'LDEQ minor source mod',
    'robinson@31':      'IEPA boiler MACT',
  };
  for (const site of SITES) {
    for (let m = 0; m < HORIZON_MONTHS; m++) {
      const key = `${site.id}@${m}`;
      let state: CalendarCell['state'] = 'clear';
      let detail: string | undefined;
      if (blackoutStarters[key]) {
        state = 'blackout';
        detail = blackoutStarters[key];
      } else if (permits[key]) {
        state = 'permit-pending';
        detail = permits[key];
      } else if (rng() < 0.04) {
        state = 'permit-pending';
        detail = `${site.state} routine permit step`;
      }
      out.push({ siteId: site.id, month: m, state, detail });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Scenario compare cards
// ---------------------------------------------------------------------------

export function buildScenarios(): ScenarioCard[] {
  return [
    {
      key: 'current',
      label: 'Current Plan',
      tone: 'base',
      capexMM: 7020,
      taDays: 912,
      upliftKpd: 1860,
      slipRiskPct: 13.6,
      deltas: ['As-submitted FY26-28 plan', 'Locked vendor contracts', 'Status-quo crew pool'],
    },
    {
      key: 'optimized',
      label: 'Optimized Plan',
      tone: 'optimized',
      capexMM: 6720,
      taDays: 874,
      upliftKpd: 2140,
      slipRiskPct: 9.4,
      deltas: [
        'Pull GBR Coker fwd 4 mo → +$92M NPV',
        'Stagger CAT/ROB — clear blackout',
        'Defer SLC HCR 6 mo, free 38 days',
      ],
    },
    {
      key: 'stress',
      label: 'Stress (Hurricane +6w)',
      tone: 'stress',
      capexMM: 7180,
      taDays: 968,
      upliftKpd: 1480,
      slipRiskPct: 21.2,
      deltas: [
        'Recourse: shift GVL TAR to Q4',
        'Borrow scaffolding pool from CAT',
        'Bridge contracts in lieu of long-lead',
      ],
    },
  ];
}
