/**
 * Synthesized report-body data builder.
 *
 * Each builder is keyed by report id. Numbers, charts, table rows, and the
 * executive prose are produced via mulberry32 seeded from the report id so
 * the same report id always renders the same content. No external data.
 */

import type { LensSlug, Report } from '../pages/Reports.data';
import { LENS_META } from '../pages/Reports.data';

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32)
// ---------------------------------------------------------------------------
function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand(): number {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Plausible site reference list (mirrors facilities.data.ts but kept inline
// to avoid a wider import surface).
// ---------------------------------------------------------------------------
export const SITE_REFS: { id: string; label: string; state: string }[] = [
  { id: 'galveston-bay', label: 'Galveston Bay', state: 'TX' },
  { id: 'garyville', label: 'Garyville', state: 'LA' },
  { id: 'catlettsburg', label: 'Catlettsburg', state: 'KY' },
  { id: 'robinson', label: 'Robinson', state: 'IL' },
  { id: 'detroit', label: 'Detroit', state: 'MI' },
  { id: 'canton', label: 'Canton', state: 'OH' },
  { id: 'st-paul-park', label: 'St. Paul Park', state: 'MN' },
  { id: 'los-angeles', label: 'Los Angeles', state: 'CA' },
  { id: 'martinez', label: 'Martinez', state: 'CA' },
  { id: 'anacortes', label: 'Anacortes', state: 'WA' },
  { id: 'el-paso', label: 'El Paso', state: 'TX' },
  { id: 'mandan', label: 'Mandan', state: 'ND' },
  { id: 'salt-lake-city', label: 'Salt Lake City', state: 'UT' },
];

// ---------------------------------------------------------------------------
// Domain vocabulary used to assemble plausible refinery prose.
// ---------------------------------------------------------------------------
const KPI_TEMPLATES: Record<
  string,
  { label: string; unit: string; lowTarget: number; highTarget: number; statusBias: number }
> = {
  'feedstock-intelligence': {
    label: 'Opportunity barrels captured',
    unit: 'kbpd',
    lowTarget: 12,
    highTarget: 26,
    statusBias: 0.7,
  },
  'crude-scheduling': {
    label: 'Slate compliance',
    unit: '%',
    lowTarget: 92,
    highTarget: 99,
    statusBias: 0.8,
  },
  'yield-slate': {
    label: 'Distillate yield',
    unit: '% vol',
    lowTarget: 38,
    highTarget: 47,
    statusBias: 0.7,
  },
  'energy-carbon': {
    label: 'Solomon EII',
    unit: 'index',
    lowTarget: 80,
    highTarget: 96,
    statusBias: 0.6,
  },
  'blending-offsites': {
    label: 'Giveaway recovered',
    unit: '$M',
    lowTarget: 1.2,
    highTarget: 4.6,
    statusBias: 0.7,
  },
  'digital-twin': {
    label: 'Twin-vs-actual delta',
    unit: '%',
    lowTarget: 0.4,
    highTarget: 1.8,
    statusBias: 0.65,
  },
  'asset-reliability': {
    label: 'Critical equipment uptime',
    unit: '%',
    lowTarget: 96,
    highTarget: 99.4,
    statusBias: 0.78,
  },
  'process-safety': {
    label: 'Tier-1 PSE rate',
    unit: '/MMhr',
    lowTarget: 0.02,
    highTarget: 0.18,
    statusBias: 0.55,
  },
  'logistics-mplx': {
    label: 'Pipeline utilization',
    unit: '%',
    lowTarget: 78,
    highTarget: 94,
    statusBias: 0.7,
  },
  'inventory-capital': {
    label: 'Days of inventory',
    unit: 'days',
    lowTarget: 14,
    highTarget: 22,
    statusBias: 0.65,
  },
  decarbonization: {
    label: 'Scope 1+2 vs plan',
    unit: 'kt CO2e',
    lowTarget: 380,
    highTarget: 540,
    statusBias: 0.6,
  },
  'model-explainability': {
    label: 'Decision provenance coverage',
    unit: '%',
    lowTarget: 92,
    highTarget: 99.5,
    statusBias: 0.85,
  },
  'cybersecurity-ot': {
    label: 'OT segmentation score',
    unit: '/100',
    lowTarget: 78,
    highTarget: 96,
    statusBias: 0.7,
  },
  'production-accounting': {
    label: 'Mass balance closure',
    unit: '%',
    lowTarget: 99.4,
    highTarget: 99.95,
    statusBias: 0.85,
  },
  'command-center': {
    label: 'Decisions executed',
    unit: '/wk',
    lowTarget: 22,
    highTarget: 58,
    statusBias: 0.7,
  },
  'satellite-view': {
    label: 'Outage detection latency',
    unit: 'min',
    lowTarget: 2,
    highTarget: 14,
    statusBias: 0.65,
  },
  'margin-intelligence': {
    label: 'Captured margin',
    unit: '$/bbl',
    lowTarget: 8.4,
    highTarget: 18.6,
    statusBias: 0.72,
  },
  'stochastic-optimizer': {
    label: 'Optimizer uplift',
    unit: '$/bbl',
    lowTarget: 0.18,
    highTarget: 0.62,
    statusBias: 0.68,
  },
  'turnaround-capex': {
    label: 'Workscope freeze',
    unit: '%',
    lowTarget: 76,
    highTarget: 96,
    statusBias: 0.65,
  },
  'what-if': {
    label: 'Scenarios stress-tested',
    unit: '/qtr',
    lowTarget: 18,
    highTarget: 42,
    statusBias: 0.7,
  },
};

const PROSE_FRAGMENTS = [
  'observed performance held within governance bands across the reporting window',
  'closed-loop interventions remained inside the operator-approved envelope',
  'planning posture absorbed the upstream slate volatility without yield sacrifice',
  'feedstock variance was reconciled against the 30-day execution baseline',
  'optimizer recommendations cleared the model-explainability gate at first review',
  'decarbonization pacing aligned with the 2030 abatement curve',
  'OT segmentation drift was detected, triaged, and closed within SLA',
  'mass balance closure improved versus the prior period after meter recalibration',
];

const PROSE_OPENINGS = [
  'During the reporting period, refinery operations sustained execution discipline while the optimizer suite continued to surface incremental opportunity.',
  'This snapshot summarizes the lens-tagged outcomes against committed plan baselines, with cross-references to the underlying PI tags and Cognite assets.',
  'The summary that follows reflects PRISM-attested data flows from production accounting, controls, and commercial systems as of generation time.',
  'Key indicators tracked across this period continued to operate within governance bands while exposing two reportable optimizer outcomes.',
];

const PROSE_BRIDGES = [
  'Notably, ',
  'Of particular interest, ',
  'In aggregate, ',
  'Against plan, ',
  'In the narrative that follows, ',
  'Cross-referencing the lens dashboard, ',
];

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------
export interface KpiPanel {
  label: string;
  value: string;
  unit: string;
  target: string;
  status: 'ok' | 'warn' | 'danger';
}

export interface ChartPoint {
  x: number;
  y: number;
}

export interface BarPoint {
  label: string;
  value: number;
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export interface TableRow {
  site: string;
  kpi: string;
  value: string;
  target: string;
  variance: string;
  owner: string;
}

export interface SignOff {
  role: string;
  name: string;
  date: string;
}

export interface ReportSynth {
  id: string;
  title: string;
  description: string;
  isoTimestamp: string;
  audience: string;
  cadence: string;
  lenses: LensSlug[];
  reportNumber: string;
  watermark: string;
  // sections
  executiveSummary: string[];
  kpiPanels: KpiPanel[];
  sparkPoints: ChartPoint[];
  barPoints: BarPoint[];
  donutSlices: DonutSlice[];
  heatmap: { row: string; cells: number[] }[];
  tableRows: TableRow[];
  signOff: SignOff[];
  footnote: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function pickStatus(rng: () => number, bias: number): 'ok' | 'warn' | 'danger' {
  const r = rng();
  if (r < bias) return 'ok';
  if (r < bias + (1 - bias) * 0.7) return 'warn';
  return 'danger';
}

function pad(n: number, decimals = 1): string {
  if (Math.abs(n) >= 1000) return n.toFixed(0);
  if (Math.abs(n) >= 100) return n.toFixed(1);
  return n.toFixed(decimals);
}

function pickN<T>(rng: () => number, source: readonly T[], n: number): T[] {
  const pool = [...source];
  const out: T[] = [];
  for (let i = 0; i < n && pool.length > 0; i += 1) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------
export function buildReportSynth(report: Report): ReportSynth {
  const seed = hashString(report.id);
  const rng = mulberry32(seed);

  // ----- Cover bits ------------------------------------------------------
  const reportNumber = `MPC-PRISM-${(seed % 90000 + 10000).toString().padStart(5, '0')}-${report.id
    .slice(0, 4)
    .toUpperCase()}`;
  const watermark = report.tags.includes('auditor') || report.audience.includes('auditor')
    ? 'INTERNAL'
    : 'DRAFT';

  // ----- Executive summary ----------------------------------------------
  const opening = PROSE_OPENINGS[Math.floor(rng() * PROSE_OPENINGS.length)];
  const bridge = PROSE_BRIDGES[Math.floor(rng() * PROSE_BRIDGES.length)];
  const frag1 = PROSE_FRAGMENTS[Math.floor(rng() * PROSE_FRAGMENTS.length)];
  const frag2 = PROSE_FRAGMENTS[Math.floor(rng() * PROSE_FRAGMENTS.length)];
  const lensLabels = report.lenses.map((l) => LENS_META[l].label).join(', ');

  const num1 = pad(rng() * 6 + 0.4, 2);
  const num2 = pad(rng() * 14 + 1.2, 1);
  const num3 = pad(rng() * 240 + 60, 0);

  const para1 =
    `${opening} The lens scope spans ${lensLabels}. ` +
    `${bridge}${frag1}, with a measured uplift of $${num1}/bbl across captured margin and a ${num2}% reduction ` +
    `in unaccounted volume swing relative to the prior cadence. Decision provenance for ${num3} optimizer ` +
    `recommendations was logged with cryptographic chain-of-custody and is referenced in §6.`;

  const para2 =
    `${frag2.charAt(0).toUpperCase() + frag2.slice(1)}. The report aggregates PI tag history, Cognite asset ` +
    `lineage, and SAP master data through the PRISM unified semantic layer. All values are reconciled to ` +
    `production accounting closure at T-${Math.floor(rng() * 24 + 6)}h and have cleared the explainability ` +
    `gate. The recommended next-period focus is sustaining the gains while validating the model drift ` +
    `metrics flagged in the appendix.`;

  // ----- KPI panels -----------------------------------------------------
  const kpiSources = report.lenses.length > 0 ? report.lenses : (['margin-intelligence'] as LensSlug[]);
  const kpiPanels: KpiPanel[] = [];
  const usedLabels = new Set<string>();
  for (let i = 0; i < 4; i += 1) {
    const lens = kpiSources[i % kpiSources.length];
    const tpl =
      KPI_TEMPLATES[lens] ?? KPI_TEMPLATES['margin-intelligence'];
    const v = tpl.lowTarget + rng() * (tpl.highTarget - tpl.lowTarget);
    const target = (tpl.lowTarget + tpl.highTarget) / 2;
    let label = tpl.label;
    if (usedLabels.has(label)) label = `${label} (${i + 1})`;
    usedLabels.add(label);
    kpiPanels.push({
      label,
      value: pad(v, v < 1 ? 3 : 2),
      unit: tpl.unit,
      target: `target ${pad(target, target < 1 ? 3 : 2)} ${tpl.unit}`,
      status: pickStatus(rng, tpl.statusBias),
    });
  }

  // ----- Sparkline (30-day) --------------------------------------------
  const sparkPoints: ChartPoint[] = [];
  let s = 60 + rng() * 30;
  for (let i = 0; i < 30; i += 1) {
    s += (rng() - 0.45) * 4 + Math.sin(i / 5) * 0.6;
    sparkPoints.push({ x: i, y: Math.max(20, s) });
  }

  // ----- Bar chart ------------------------------------------------------
  const sites = pickN(rng, SITE_REFS, 6);
  const barPoints: BarPoint[] = sites.map((site) => ({
    label: site.label,
    value: 40 + rng() * 60,
  }));

  // ----- Donut ----------------------------------------------------------
  const donutLenses = report.lenses.length > 0
    ? report.lenses
    : (['margin-intelligence', 'energy-carbon', 'asset-reliability'] as LensSlug[]);
  const donutSlices: DonutSlice[] = donutLenses.slice(0, 5).map((slug) => ({
    label: LENS_META[slug].label,
    value: 10 + rng() * 40,
    color: LENS_META[slug].color,
  }));
  if (donutSlices.length < 3) {
    const fillerLenses: LensSlug[] = ['energy-carbon', 'asset-reliability', 'production-accounting'];
    fillerLenses.forEach((slug) => {
      if (donutSlices.length >= 3) return;
      if (donutSlices.some((d) => d.label === LENS_META[slug].label)) return;
      donutSlices.push({
        label: LENS_META[slug].label,
        value: 8 + rng() * 22,
        color: LENS_META[slug].color,
      });
    });
  }

  // ----- Heatmap (5 rows x 7 cols) -------------------------------------
  const heatmap = pickN(rng, SITE_REFS, 5).map((site) => ({
    row: site.label,
    cells: Array.from({ length: 7 }, () => rng()),
  }));

  // ----- Table rows -----------------------------------------------------
  const owners = ['J. Park', 'A. Reyes', 'S. Khan', 'M. Doyle', 'L. Whitfield', 'D. Tanaka'];
  const rowCount = 8 + Math.floor(rng() * 5); // 8-12
  const tableRows: TableRow[] = [];
  for (let i = 0; i < rowCount; i += 1) {
    const lens = kpiSources[i % kpiSources.length];
    const tpl = KPI_TEMPLATES[lens] ?? KPI_TEMPLATES['margin-intelligence'];
    const site = SITE_REFS[(i + Math.floor(rng() * SITE_REFS.length)) % SITE_REFS.length];
    const v = tpl.lowTarget + rng() * (tpl.highTarget - tpl.lowTarget);
    const target = (tpl.lowTarget + tpl.highTarget) / 2;
    const variance = ((v - target) / target) * 100;
    tableRows.push({
      site: `${site.label}, ${site.state}`,
      kpi: tpl.label,
      value: `${pad(v, v < 1 ? 3 : 2)} ${tpl.unit}`,
      target: `${pad(target, target < 1 ? 3 : 2)} ${tpl.unit}`,
      variance: `${variance >= 0 ? '+' : ''}${pad(variance, 1)}%`,
      owner: owners[i % owners.length],
    });
  }

  // ----- Sign-off block -------------------------------------------------
  const signOff: SignOff[] = [
    { role: 'Owner', name: report.owner, date: report.lastRunIso.slice(0, 10) },
    {
      role: 'Reviewer',
      name: pickN(rng, ['K. Ferreira', 'P. Boudreaux', 'R. Chen', 'M. Acevedo'], 1)[0],
      date: report.lastRunIso.slice(0, 10),
    },
    {
      role: 'Approver',
      name: pickN(rng, ['T. Rosenberg, VP Refining', 'C. Iyer, VP Commercial', 'B. Halverson, VP Sustainability'], 1)[0],
      date: report.lastRunIso.slice(0, 10),
    },
  ];

  // ----- Footnote -------------------------------------------------------
  const footnote =
    `Data freshness: PI Vision tags 30-second cadence; Cognite asset lineage refreshed every 15 minutes; ` +
    `SAP movements posted T+4h. Reconciled to production accounting closure at ` +
    `${report.lastRunIso.slice(0, 16).replace('T', ' ')}Z. Generated by PRISM Report Service.`;

  return {
    id: report.id,
    title: report.title,
    description: report.description,
    isoTimestamp: report.lastRunIso,
    audience: report.audience,
    cadence: report.cadence,
    lenses: report.lenses,
    reportNumber,
    watermark,
    executiveSummary: [para1, para2],
    kpiPanels,
    sparkPoints,
    barPoints,
    donutSlices,
    heatmap,
    tableRows,
    signOff,
    footnote,
  };
}
