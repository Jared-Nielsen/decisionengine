/**
 * Deterministic synthetic data for the Process Safety & Operational Risk
 * Management prototype. All values are derived from a seeded mulberry32 PRNG
 * so reloads produce identical dashboards.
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

const rand = mulberry32(0x5af3a1);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export interface KpiCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;          // signed % vs prior window
  tone: Tone;
  spark: number[];        // 24-pt sparkline
  hint: string;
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

// Tier-1 rate: 0.05–0.25 per 200k hours (API 754)
const tier1Rate = +between(0.05, 0.25).toFixed(2);
// Near-misses: 5–40 per month
const nearMiss30d = Math.round(between(5, 40));
// Active bypasses: 0–12
const activeBypassCount = Math.round(between(0, 12));

export const kpis: KpiCard[] = [
  {
    id: 'tier1',
    label: 'PSE Tier-1 Rate',
    value: tier1Rate.toFixed(2),
    unit: '/200k hrs',
    delta: -8.2,
    tone: tier1Rate > 0.15 ? 'warn' : 'ok',
    spark: makeSpark(tier1Rate, 0.015, -0.001),
    hint: 'API 754 rolling 12-mo',
  },
  {
    id: 'nearmiss',
    label: 'Near-misses (30d)',
    value: String(nearMiss30d),
    delta: 14.3,
    tone: nearMiss30d > 25 ? 'warn' : 'ok',
    spark: makeSpark(nearMiss30d * 0.7, 1.4, 0.2),
    hint: 'leading indicator',
  },
  {
    id: 'lopa',
    label: 'LOPA Gaps Open',
    value: '7',
    delta: -22.0,
    tone: 'warn',
    spark: makeSpark(11, 0.5, -0.18),
    hint: '3 high-priority',
  },
  {
    id: 'moc',
    label: 'MOC Backlog',
    value: '14',
    unit: 'items',
    delta: 6.1,
    tone: 'warn',
    spark: makeSpark(12, 0.8, 0.1),
    hint: '4 awaiting PHA',
  },
  {
    id: 'drill',
    label: 'Last Full-scale Drill',
    value: '47',
    unit: 'd ago',
    delta: 0,
    tone: 'warn',
    spark: makeSpark(30, 0.4, 0.6),
    hint: 'next: May 22',
  },
  {
    id: 'bypass',
    label: 'Active Bypasses',
    value: String(activeBypassCount),
    delta: -16.7,
    tone: activeBypassCount > 6 ? 'danger' : activeBypassCount > 3 ? 'warn' : 'ok',
    spark: makeSpark(activeBypassCount + 1, 0.5, -0.05),
    hint: 'SIS + critical alarm',
  },
];

// ---------------------------------------------------------------------------
// Bowtie diagram — featured scenario: Loss of containment
// ---------------------------------------------------------------------------
export type BarrierHealth = 'green' | 'yellow' | 'red';

export interface BowtieNode {
  id: string;
  label: string;
  detail?: string;
}

export interface Barrier {
  id: string;
  label: string;
  type: 'instrumented' | 'mechanical' | 'procedural';
  health: BarrierHealth;
  detail: string;
}

export interface Bowtie {
  topEvent: string;
  topEventDetail: string;
  hazards: BowtieNode[];
  preventive: Barrier[];
  mitigative: Barrier[];
  consequences: BowtieNode[];
}

export const bowtie: Bowtie = {
  topEvent: 'Loss of Containment',
  topEventDetail: 'Hydrocarbon release · CDU overhead system',
  hazards: [
    { id: 'h1', label: 'Overpressure', detail: 'CDU column upset' },
    { id: 'h2', label: 'Corrosion', detail: 'Naphthenic / sulfidic' },
    { id: 'h3', label: 'Mechanical Fatigue', detail: 'Vibration cycling' },
    { id: 'h4', label: 'Operator Error', detail: 'Mis-sequenced valve op' },
  ],
  preventive: [
    {
      id: 'p1',
      label: 'PSV / Relief',
      type: 'mechanical',
      health: 'green',
      detail: 'last test 41d ago',
    },
    {
      id: 'p2',
      label: 'SIS Trip (SIF-204)',
      type: 'instrumented',
      health: 'yellow',
      detail: 'proof test due in 12d',
    },
    {
      id: 'p3',
      label: 'Corrosion Monitoring',
      type: 'mechanical',
      health: 'green',
      detail: 'UT survey current',
    },
    {
      id: 'p4',
      label: 'High-pressure Alarm',
      type: 'instrumented',
      health: 'red',
      detail: 'standing alarm 38d',
    },
    {
      id: 'p5',
      label: 'Operator Procedure',
      type: 'procedural',
      health: 'green',
      detail: 'SOP 4.2.1 reviewed',
    },
  ],
  mitigative: [
    {
      id: 'm1',
      label: 'Gas / Fire Detection',
      type: 'instrumented',
      health: 'green',
      detail: '14 detectors online',
    },
    {
      id: 'm2',
      label: 'Emergency Isolation',
      type: 'instrumented',
      health: 'yellow',
      detail: 'SDV-12 sluggish stroke',
    },
    {
      id: 'm3',
      label: 'Deluge / Foam',
      type: 'mechanical',
      health: 'green',
      detail: 'pump test 14d ago',
    },
    {
      id: 'm4',
      label: 'ERP / Mustering',
      type: 'procedural',
      health: 'yellow',
      detail: 'drill overdue',
    },
  ],
  consequences: [
    { id: 'c1', label: 'Personnel Injury', detail: 'Tier-1 PSE candidate' },
    { id: 'c2', label: 'Environmental Release', detail: 'Reportable threshold' },
    { id: 'c3', label: 'Asset Damage', detail: '$5–25M range' },
    { id: 'c4', label: 'Production Loss', detail: 'CDU 7–14d outage' },
  ],
};

export function barrierColor(h: BarrierHealth): string {
  if (h === 'green') return '#10b981';
  if (h === 'yellow') return '#f59e0b';
  return '#ef4444';
}

// ---------------------------------------------------------------------------
// Risk register matrix (5×5 likelihood × consequence)
// ---------------------------------------------------------------------------
export interface RiskCell {
  l: number;             // likelihood 1..5
  c: number;             // consequence 1..5
  count: number;
  level: 'low' | 'med' | 'high' | 'crit';
}

export const riskMatrix: RiskCell[] = (() => {
  const cells: RiskCell[] = [];
  for (let c = 5; c >= 1; c -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const score = l * c;
      // Cluster mass at moderate L × C, with a few critical cells
      const peak = 7 - Math.abs(score - 9) * 0.45;
      const noise = (rng() - 0.45) * 6;
      const count = Math.max(0, Math.round(peak + noise));
      const level: RiskCell['level'] =
        score >= 20 ? 'crit' : score >= 13 ? 'high' : score >= 7 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return cells;
})();

export const totalRisks = riskMatrix.reduce((s, r) => s + r.count, 0);

export function riskColor(level: RiskCell['level']): string {
  if (level === 'crit') return '#ef4444';
  if (level === 'high') return '#f97316';
  if (level === 'med') return '#f59e0b';
  return '#10b981';
}

export const likelihoodLabels = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Frequent'];
export const consequenceLabels = ['Negligible', 'Minor', 'Moderate', 'Major', 'Catastrophic'];

// ---------------------------------------------------------------------------
// Safety rounds heatmap (units × last 28 days)
// ---------------------------------------------------------------------------
export const roundsUnits = [
  'CDU 1',
  'CDU 2',
  'FCC',
  'Hydrocracker',
  'Reformer',
  'Alky',
  'Coker',
  'Tank Farm',
  'Sulfur Recovery',
  'Utilities',
] as const;

export interface RoundCell {
  unit: (typeof roundsUnits)[number];
  dayIdx: number;        // 0..27 (0 = oldest)
  pct: number;           // 0..100
}

export const roundsHeatmap: RoundCell[] = (() => {
  const cells: RoundCell[] = [];
  roundsUnits.forEach((unit, ui) => {
    // Each unit has a baseline performance + day-of-week sag on weekends
    const baseline = between(72, 96);
    const slump = ui === 6 || ui === 7 ? 12 : 0; // Coker + Tank Farm slump
    for (let d = 0; d < 28; d += 1) {
      const isWeekend = d % 7 === 5 || d % 7 === 6;
      const noise = (rng() - 0.5) * 16;
      const drift = (d / 28) * 4; // gentle improvement trend
      let pct = baseline - slump - (isWeekend ? 8 : 0) + drift + noise;
      pct = Math.max(28, Math.min(100, pct));
      // Small chance of a missed round
      if (rng() < 0.04) pct = Math.max(20, pct - 30);
      cells.push({ unit, dayIdx: d, pct: Math.round(pct) });
    }
  });
  return cells;
})();

export function roundsColor(pct: number): string {
  if (pct >= 95) return '#10b981';
  if (pct >= 85) return '#84cc16';
  if (pct >= 75) return '#f59e0b';
  if (pct >= 60) return '#f97316';
  return '#ef4444';
}

// ---------------------------------------------------------------------------
// Incident pareto — root-cause categories
// ---------------------------------------------------------------------------
export interface ParetoBar {
  id: string;
  label: string;
  count: number;
  pct: number;       // share of total
}

export const incidentPareto: ParetoBar[] = (() => {
  const raw = [
    { id: 'mi', label: 'Mechanical Integrity', count: Math.round(between(28, 38)) },
    { id: 'op', label: 'Operator Error', count: Math.round(between(20, 30)) },
    { id: 'proc', label: 'Procedural', count: Math.round(between(14, 22)) },
    { id: 'design', label: 'Design', count: Math.round(between(8, 14)) },
    { id: 'instr', label: 'Instrumentation', count: Math.round(between(5, 11)) },
    { id: 'ext', label: 'External', count: Math.round(between(2, 6)) },
  ];
  raw.sort((a, b) => b.count - a.count);
  const total = raw.reduce((s, r) => s + r.count, 0);
  return raw.map((r) => ({ ...r, pct: (r.count / total) * 100 }));
})();

export const incidentTotal = incidentPareto.reduce((s, b) => s + b.count, 0);

// ---------------------------------------------------------------------------
// PSE rate trend — Tier-1 + Tier-2 over last 24 months
// ---------------------------------------------------------------------------
export interface PsePoint {
  monthIdx: number;       // 0..23 (0 = oldest)
  label: string;
  tier1: number;          // per 200k hrs
  tier2: number;          // per 200k hrs
}

const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const pseTrend: PsePoint[] = (() => {
  const out: PsePoint[] = [];
  // 24 months ending at "current" month
  const now = new Date(2026, 3, 1); // April 2026
  for (let i = 0; i < 24; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - (23 - i), 1);
    const label = `${monthLabels[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    // Trend tier1 down slightly; tier2 noisier and higher
    const t1Base = 0.22 - (i / 23) * 0.08;
    const t2Base = 0.55 - (i / 23) * 0.1;
    const tier1 = Math.max(0.04, t1Base + (rng() - 0.5) * 0.06);
    const tier2 = Math.max(0.12, t2Base + (rng() - 0.5) * 0.14);
    out.push({ monthIdx: i, label, tier1, tier2 });
  }
  return out;
})();

export const benchmarkT1 = 0.18; // industry benchmark line, per 200k hrs
export const benchmarkT2 = 0.42;

// ---------------------------------------------------------------------------
// Active bypasses table
// ---------------------------------------------------------------------------
export interface Bypass {
  id: string;
  tag: string;
  description: string;
  since: string;       // ISO date
  expiry: string;      // ISO date
  justification: string;
  owner: string;
  risk: 'low' | 'med' | 'high';
}

const owners = [
  'M. Alvarez',
  'D. Patel',
  'R. Chen',
  'S. Okafor',
  'J. Whitman',
  'K. Nakamura',
  'P. Lindqvist',
  'A. Rossi',
];

const tagPrefixes = ['PSH', 'TSH', 'LSH', 'FSL', 'PSL', 'AAH', 'XV', 'PT'];

const justifications = [
  'transmitter under repair, 2oo3 voted',
  'spurious trip investigation in progress',
  'awaiting spare from vendor (PO #4421)',
  'commissioning new control loop',
  'hot work permit · welding nearby',
  'sensor drift under root-cause analysis',
];

export const bypasses: Bypass[] = (() => {
  const out: Bypass[] = [];
  const now = new Date(2026, 3, 28);
  for (let i = 0; i < activeBypassCount; i += 1) {
    const tag = `${tagPrefixes[Math.floor(rng() * tagPrefixes.length)]}-${Math.floor(between(100, 999))}`;
    const sinceDays = Math.floor(between(1, 22));
    const expiryDays = Math.floor(between(1, 18));
    const since = new Date(now.getTime() - sinceDays * 86400000);
    const expiry = new Date(now.getTime() + expiryDays * 86400000);
    const r = rng();
    const risk: Bypass['risk'] = r > 0.78 ? 'high' : r > 0.45 ? 'med' : 'low';
    out.push({
      id: `bp-${i}`,
      tag,
      description: [
        'CDU overhead pressure',
        'Reactor effluent temp',
        'Knockout drum level',
        'Compressor seal flow',
        'PSV outlet temp',
        'Tank high-high level',
        'Block valve position',
        'Steam header pressure',
      ][i % 8],
      since: since.toISOString().slice(0, 10),
      expiry: expiry.toISOString().slice(0, 10),
      justification: justifications[Math.floor(rng() * justifications.length)],
      owner: owners[Math.floor(rng() * owners.length)],
      risk,
    });
  }
  // sort by risk desc then by oldest "since"
  const order = { high: 0, med: 1, low: 2 } as const;
  out.sort((a, b) => order[a.risk] - order[b.risk] || a.since.localeCompare(b.since));
  return out;
})();

export function bypassRiskColor(r: Bypass['risk']): string {
  if (r === 'high') return '#ef4444';
  if (r === 'med') return '#f59e0b';
  return '#10b981';
}

// ---------------------------------------------------------------------------
// Tone helpers
// ---------------------------------------------------------------------------
export function toneTextClass(t: Tone): string {
  if (t === 'ok') return 'text-ok';
  if (t === 'warn') return 'text-warn';
  if (t === 'danger') return 'text-danger';
  return 'text-slate-300';
}

export function toneBgClass(t: Tone): string {
  if (t === 'ok') return 'bg-ok/10 border-ok/30';
  if (t === 'warn') return 'bg-warn/10 border-warn/30';
  if (t === 'danger') return 'bg-danger/10 border-danger/30';
  return 'bg-ink-800/40 border-ink-700';
}

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
export function buildKpis(seed?: number): KpiCard[] {
  if (seed === undefined) return kpis;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const sp = (base: number, vol: number, drift: number) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < 24; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  const t1 = +btw(0.05, 0.25).toFixed(2);
  const nm = Math.round(btw(5, 40));
  const ab = Math.round(btw(0, 12));
  return [
    { id: 'tier1', label: 'PSE Tier-1 Rate', value: t1.toFixed(2), unit: '/200k hrs', delta: -8.2, tone: t1 > 0.15 ? 'warn' : 'ok', spark: sp(t1, 0.015, -0.001), hint: 'API 754 rolling 12-mo' },
    { id: 'nearmiss', label: 'Near-misses (30d)', value: String(nm), delta: 14.3, tone: nm > 25 ? 'warn' : 'ok', spark: sp(nm * 0.7, 1.4, 0.2), hint: 'leading indicator' },
    { id: 'lopa', label: 'LOPA Gaps Open', value: '7', delta: -22.0, tone: 'warn', spark: sp(11, 0.5, -0.18), hint: '3 high-priority' },
    { id: 'moc', label: 'MOC Backlog', value: '14', unit: 'items', delta: 6.1, tone: 'warn', spark: sp(12, 0.8, 0.1), hint: '4 awaiting PHA' },
    { id: 'drill', label: 'Last Full-scale Drill', value: '47', unit: 'd ago', delta: 0, tone: 'warn', spark: sp(30, 0.4, 0.6), hint: 'next: May 22' },
    { id: 'bypass', label: 'Active Bypasses', value: String(ab), delta: -16.7, tone: ab > 6 ? 'danger' : ab > 3 ? 'warn' : 'ok', spark: sp(ab + 1, 0.5, -0.05), hint: 'SIS + critical alarm' },
  ];
}

export interface RiskMatrixBuild {
  matrix: RiskCell[];
  total: number;
}

export function buildRiskMatrix(seed?: number): RiskMatrixBuild {
  if (seed === undefined) return { matrix: riskMatrix, total: totalRisks };
  const r = mulberry32(seed);
  const cells: RiskCell[] = [];
  for (let c = 5; c >= 1; c -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const score = l * c;
      const peak = 7 - Math.abs(score - 9) * 0.45;
      const noise = (r() - 0.45) * 6;
      const count = Math.max(0, Math.round(peak + noise));
      const level: RiskCell['level'] =
        score >= 20 ? 'crit' : score >= 13 ? 'high' : score >= 7 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return { matrix: cells, total: cells.reduce((s, x) => s + x.count, 0) };
}

export function buildRoundsHeatmap(seed?: number): RoundCell[] {
  if (seed === undefined) return roundsHeatmap;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const cells: RoundCell[] = [];
  roundsUnits.forEach((unit, ui) => {
    const baseline = btw(72, 96);
    const slump = ui === 6 || ui === 7 ? 12 : 0;
    for (let d = 0; d < 28; d += 1) {
      const isWeekend = d % 7 === 5 || d % 7 === 6;
      const noise = (r() - 0.5) * 16;
      const drift = (d / 28) * 4;
      let pct = baseline - slump - (isWeekend ? 8 : 0) + drift + noise;
      pct = Math.max(28, Math.min(100, pct));
      if (r() < 0.04) pct = Math.max(20, pct - 30);
      cells.push({ unit, dayIdx: d, pct: Math.round(pct) });
    }
  });
  return cells;
}

export interface IncidentBuild {
  bars: ParetoBar[];
  total: number;
}

export function buildIncidentPareto(seed?: number): IncidentBuild {
  if (seed === undefined) return { bars: incidentPareto, total: incidentTotal };
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const raw = [
    { id: 'mi', label: 'Mechanical Integrity', count: Math.round(btw(28, 38)) },
    { id: 'op', label: 'Operator Error', count: Math.round(btw(20, 30)) },
    { id: 'proc', label: 'Procedural', count: Math.round(btw(14, 22)) },
    { id: 'design', label: 'Design', count: Math.round(btw(8, 14)) },
    { id: 'instr', label: 'Instrumentation', count: Math.round(btw(5, 11)) },
    { id: 'ext', label: 'External', count: Math.round(btw(2, 6)) },
  ];
  raw.sort((a, b) => b.count - a.count);
  const total = raw.reduce((s, x) => s + x.count, 0);
  const bars = raw.map((x) => ({ ...x, pct: (x.count / total) * 100 }));
  return { bars, total };
}

export function buildPseTrend(seed?: number): PsePoint[] {
  if (seed === undefined) return pseTrend;
  const r = mulberry32(seed);
  const out: PsePoint[] = [];
  const now = new Date(2026, 3, 1);
  for (let i = 0; i < 24; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - (23 - i), 1);
    const label = `${monthLabels[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
    const t1Base = 0.22 - (i / 23) * 0.08;
    const t2Base = 0.55 - (i / 23) * 0.1;
    const tier1 = Math.max(0.04, t1Base + (r() - 0.5) * 0.06);
    const tier2 = Math.max(0.12, t2Base + (r() - 0.5) * 0.14);
    out.push({ monthIdx: i, label, tier1, tier2 });
  }
  return out;
}

export function buildBypasses(seed?: number): Bypass[] {
  if (seed === undefined) return bypasses;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const count = Math.round(btw(0, 12));
  const out: Bypass[] = [];
  const now = new Date(2026, 3, 28);
  for (let i = 0; i < count; i += 1) {
    const tag = `${tagPrefixes[Math.floor(r() * tagPrefixes.length)]}-${Math.floor(btw(100, 999))}`;
    const sinceDays = Math.floor(btw(1, 22));
    const expiryDays = Math.floor(btw(1, 18));
    const since = new Date(now.getTime() - sinceDays * 86400000);
    const expiry = new Date(now.getTime() + expiryDays * 86400000);
    const rr = r();
    const risk: Bypass['risk'] = rr > 0.78 ? 'high' : rr > 0.45 ? 'med' : 'low';
    out.push({
      id: `bp-${i}`,
      tag,
      description: [
        'CDU overhead pressure',
        'Reactor effluent temp',
        'Knockout drum level',
        'Compressor seal flow',
        'PSV outlet temp',
        'Tank high-high level',
        'Block valve position',
        'Steam header pressure',
      ][i % 8],
      since: since.toISOString().slice(0, 10),
      expiry: expiry.toISOString().slice(0, 10),
      justification: justifications[Math.floor(r() * justifications.length)],
      owner: owners[Math.floor(r() * owners.length)],
      risk,
    });
  }
  const order = { high: 0, med: 1, low: 2 } as const;
  out.sort((a, b) => order[a.risk] - order[b.risk] || a.since.localeCompare(b.since));
  return out;
}
