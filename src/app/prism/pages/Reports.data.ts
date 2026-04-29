/**
 * Deterministic synthetic data for the Reports & Exports prototype.
 * All values are generated with a seeded mulberry32 PRNG so the catalog
 * stays stable between reloads.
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

const rand = mulberry32(0xc0ffee);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);
const intBetween = (a: number, b: number) => Math.floor(between(a, b + 1));

// ---------------------------------------------------------------------------
// Lens metadata
// ---------------------------------------------------------------------------
export type LensSlug =
  // intelligence leaves
  | 'feedstock-intelligence'
  | 'crude-scheduling'
  | 'yield-slate'
  | 'energy-carbon'
  | 'blending-offsites'
  | 'digital-twin'
  | 'asset-reliability'
  | 'process-safety'
  | 'logistics-mplx'
  | 'inventory-capital'
  | 'decarbonization'
  | 'model-explainability'
  | 'cybersecurity-ot'
  | 'production-accounting'
  // top-level apps
  | 'command-center'
  | 'satellite-view'
  | 'margin-intelligence'
  | 'stochastic-optimizer'
  | 'turnaround-capex'
  | 'what-if';

export type LensCategoryId =
  | 'supply-feedstock'
  | 'production-optimization'
  | 'asset-performance'
  | 'logistics-network'
  | 'sustainability-transition'
  | 'governance-trust'
  | 'apps';

export interface LensMeta {
  slug: LensSlug;
  label: string;
  category: LensCategoryId;
  color: string; // hex used for chips and bars
}

export const LENS_META: Record<LensSlug, LensMeta> = {
  // Supply & Feedstock
  'feedstock-intelligence': {
    slug: 'feedstock-intelligence',
    label: 'Feedstock Intelligence',
    category: 'supply-feedstock',
    color: '#38bdf8',
  },
  'crude-scheduling': {
    slug: 'crude-scheduling',
    label: 'Crude Scheduling',
    category: 'supply-feedstock',
    color: '#0ea5e9',
  },
  // Production Optimization
  'yield-slate': {
    slug: 'yield-slate',
    label: 'Yield Slate',
    category: 'production-optimization',
    color: '#22d3ee',
  },
  'energy-carbon': {
    slug: 'energy-carbon',
    label: 'Energy & Carbon',
    category: 'production-optimization',
    color: '#14b8a6',
  },
  'blending-offsites': {
    slug: 'blending-offsites',
    label: 'Blending & Offsites',
    category: 'production-optimization',
    color: '#06b6d4',
  },
  'digital-twin': {
    slug: 'digital-twin',
    label: 'Digital Twin',
    category: 'production-optimization',
    color: '#0891b2',
  },
  // Asset Performance
  'asset-reliability': {
    slug: 'asset-reliability',
    label: 'Asset Reliability',
    category: 'asset-performance',
    color: '#f59e0b',
  },
  'process-safety': {
    slug: 'process-safety',
    label: 'Process Safety',
    category: 'asset-performance',
    color: '#ef4444',
  },
  // Logistics
  'logistics-mplx': {
    slug: 'logistics-mplx',
    label: 'Logistics & MPLX',
    category: 'logistics-network',
    color: '#a78bfa',
  },
  'inventory-capital': {
    slug: 'inventory-capital',
    label: 'Inventory & Capital',
    category: 'logistics-network',
    color: '#8b5cf6',
  },
  // Sustainability
  decarbonization: {
    slug: 'decarbonization',
    label: 'Decarbonization',
    category: 'sustainability-transition',
    color: '#10b981',
  },
  // Governance
  'model-explainability': {
    slug: 'model-explainability',
    label: 'Model Explainability',
    category: 'governance-trust',
    color: '#f472b6',
  },
  'cybersecurity-ot': {
    slug: 'cybersecurity-ot',
    label: 'Cybersecurity OT',
    category: 'governance-trust',
    color: '#fb7185',
  },
  'production-accounting': {
    slug: 'production-accounting',
    label: 'Production Accounting',
    category: 'governance-trust',
    color: '#e879f9',
  },
  // Apps
  'command-center': {
    slug: 'command-center',
    label: 'Command Center',
    category: 'apps',
    color: '#fbbf24',
  },
  'satellite-view': {
    slug: 'satellite-view',
    label: 'Satellite View',
    category: 'apps',
    color: '#fde047',
  },
  'margin-intelligence': {
    slug: 'margin-intelligence',
    label: 'Margin Intelligence',
    category: 'apps',
    color: '#facc15',
  },
  'stochastic-optimizer': {
    slug: 'stochastic-optimizer',
    label: 'Stochastic Optimizer',
    category: 'apps',
    color: '#fb923c',
  },
  'turnaround-capex': {
    slug: 'turnaround-capex',
    label: 'Turnaround & Capex',
    category: 'apps',
    color: '#f97316',
  },
  'what-if': {
    slug: 'what-if',
    label: 'What-If',
    category: 'apps',
    color: '#fdba74',
  },
};

export const LENS_CATEGORY_LABEL: Record<LensCategoryId, string> = {
  'supply-feedstock': 'Supply & Feedstock',
  'production-optimization': 'Production Optimization',
  'asset-performance': 'Asset Performance',
  'logistics-network': 'Logistics Network',
  'sustainability-transition': 'Sustainability & Transition',
  'governance-trust': 'Governance & Trust',
  apps: 'Top-level Apps',
};

export const LENS_CATEGORY_ORDER: LensCategoryId[] = [
  'supply-feedstock',
  'production-optimization',
  'asset-performance',
  'logistics-network',
  'sustainability-transition',
  'governance-trust',
  'apps',
];

// ---------------------------------------------------------------------------
// Report types
// ---------------------------------------------------------------------------
export type Cadence =
  | 'on-demand'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'annual'
  | 'event';

export type ReportFormat = 'pdf' | 'xlsx' | 'csv' | 'parquet' | 'json' | 'pptx';

export type ReportStatus = 'fresh' | 'stale' | 'failed' | 'scheduled';

export interface Report {
  id: string;
  title: string;
  description: string;
  lenses: LensSlug[];
  audience: string;
  cadence: Cadence;
  formats: ReportFormat[];
  lastRunIso: string;
  runCount: number;
  pageCount: number;
  owner: string;
  status: ReportStatus;
  tags: string[];
}

// ---------------------------------------------------------------------------
// "Now" anchor — pretend right now is 2026-04-28 14:35 UTC
// ---------------------------------------------------------------------------
export const NOW_ISO = '2026-04-28T14:35:00Z';
const NOW_MS = Date.parse(NOW_ISO);

function isoMinusHours(h: number): string {
  return new Date(NOW_MS - h * 3600_000).toISOString();
}
// Helper retained for catalog entries that schedule day-aged timestamps.
// Currently unused by the seeded fixtures but kept exported so future entries
// can reference it without re-introducing the helper.
export function isoMinusDays(d: number): string {
  return new Date(NOW_MS - d * 86400_000).toISOString();
}

// ---------------------------------------------------------------------------
// Curated catalog. Each report is hand-authored; PRNG only fills numbers.
// ---------------------------------------------------------------------------
interface SeedReport {
  id: string;
  title: string;
  description: string;
  lenses: LensSlug[];
  audience: string;
  cadence: Cadence;
  formats: ReportFormat[];
  owner: string;
  // hours-ago range used to pick lastRunIso deterministically
  lastRunHoursAgo: number;
  status: ReportStatus;
  tags: string[];
  pageHint?: number; // optional — overrides PRNG sizing
  runHint?: number;
}

const SEED: SeedReport[] = [
  {
    id: 'daily-margin-bridge',
    title: 'Daily Refinery Margin Bridge',
    description:
      'Realized vs. plan crack margin decomposed into yield, energy, and freight lanes.',
    lenses: ['margin-intelligence', 'production-accounting'],
    audience: 'Executives',
    cadence: 'daily',
    formats: ['pdf', 'xlsx'],
    owner: 'Commercial Analytics',
    lastRunHoursAgo: 7,
    status: 'fresh',
    tags: ['finance', 'board'],
  },
  {
    id: 'weekly-crack-spread',
    title: 'Weekly Crack Spread & Crude Slate',
    description:
      'Forward 4-week crack curve plotted against the executed crude slate and net-back.',
    lenses: ['crude-scheduling', 'yield-slate', 'margin-intelligence'],
    audience: 'Trading',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Trading Desk',
    lastRunHoursAgo: 60,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'monthly-solomon-eii',
    title: 'Monthly Solomon EII Benchmark',
    description:
      'Energy intensity index versus Solomon quartiles with unit-level recovery levers.',
    lenses: ['energy-carbon'],
    audience: 'Operations leadership',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx'],
    owner: 'Energy Manager',
    lastRunHoursAgo: 240,
    status: 'fresh',
    tags: ['benchmark'],
  },
  {
    id: 'quarterly-scope-1-2',
    title: 'Quarterly Scope 1+2 Inventory',
    description:
      'Quantified Scope 1 and 2 emissions with reconciliation to production accounting.',
    lenses: ['energy-carbon', 'decarbonization', 'production-accounting'],
    audience: 'Compliance',
    cadence: 'quarterly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Sustainability Office',
    lastRunHoursAgo: 600,
    status: 'fresh',
    tags: ['regulatory', 'EHS'],
    pageHint: 86,
  },
  {
    id: 'annual-ghg-filing',
    title: 'Annual GHG Compliance Filing',
    description:
      'EPA Subpart Y / 40 CFR 98 audit-grade filing pack with attestation appendix.',
    lenses: ['decarbonization', 'production-accounting'],
    audience: 'External auditors',
    cadence: 'annual',
    formats: ['pdf', 'xlsx', 'json'],
    owner: 'EHS Compliance',
    lastRunHoursAgo: 24 * 110,
    status: 'fresh',
    tags: ['regulatory', 'EHS', 'auditor'],
    pageHint: 312,
  },
  {
    id: 'daily-mass-balance',
    title: 'Daily Mass Balance Closure',
    description:
      'Site-level mass balance with reconciled meter network and unaccounted volume swing.',
    lenses: ['production-accounting'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Production Accounting',
    lastRunHoursAgo: 4,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'weekly-custody-transfer',
    title: 'Weekly Custody Transfer Reconciliation',
    description:
      'Cross-checks custody-transfer tickets against pipeline metering and barge inventories.',
    lenses: ['production-accounting', 'logistics-mplx'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Movements Control',
    lastRunHoursAgo: 32,
    status: 'fresh',
    tags: ['finance', 'auditor'],
  },
  {
    id: 'tier1-pse-incident-log',
    title: 'Tier-1 PSE Incident Log',
    description:
      'API RP 754 Tier-1 process safety events with root cause and corrective action status.',
    lenses: ['process-safety'],
    audience: 'Compliance',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx'],
    owner: 'PSM Office',
    lastRunHoursAgo: 48,
    status: 'fresh',
    tags: ['regulatory', 'PSM', 'EHS'],
  },
  {
    id: 'lopa-gap-audit',
    title: 'Layer-of-Protection Gap Audit',
    description:
      'LOPA gap analysis with SIL credit deficits and bow-tie barrier health by node.',
    lenses: ['process-safety', 'asset-reliability'],
    audience: 'Operations leadership',
    cadence: 'quarterly',
    formats: ['pdf', 'xlsx'],
    owner: 'PSM / Reliability',
    lastRunHoursAgo: 24 * 21,
    status: 'stale',
    tags: ['PSM', 'EHS'],
  },
  {
    id: 'mi-inspection-plan',
    title: 'API-510 / 570 / 653 Inspection Plan',
    description:
      'Mechanical-integrity inspection schedule with TML thinning forecast and overdue list.',
    lenses: ['asset-reliability', 'process-safety'],
    audience: 'Maintenance',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Mechanical Integrity',
    lastRunHoursAgo: 78,
    status: 'fresh',
    tags: ['maintenance', 'PSM', 'regulatory'],
    pageHint: 142,
  },
  {
    id: '90d-pdm-forecast',
    title: '90-day Predictive Maintenance Forecast',
    description:
      'Rotating-equipment failure-mode forecast with recommended work-order conversions.',
    lenses: ['asset-reliability', 'turnaround-capex'],
    audience: 'Maintenance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'Reliability Engineering',
    lastRunHoursAgo: 18,
    status: 'fresh',
    tags: ['maintenance'],
  },
  {
    id: 'ta-readiness-pack',
    title: 'Turnaround Readiness Pack',
    description:
      'Workscope freeze status, long-lead materials, and PSSR gating across the next TA event.',
    lenses: ['turnaround-capex', 'asset-reliability', 'process-safety'],
    audience: 'Executives',
    cadence: 'monthly',
    formats: ['pdf', 'pptx', 'xlsx'],
    owner: 'TA Director',
    lastRunHoursAgo: 96,
    status: 'fresh',
    tags: ['capital', 'maintenance', 'board'],
    pageHint: 64,
  },
  {
    id: 'capex-portfolio-snapshot',
    title: 'Capex Portfolio NPV / EIRR Snapshot',
    description:
      'Funded and proposed capital projects ranked by NPV and EIRR with sensitivity bands.',
    lenses: ['turnaround-capex'],
    audience: 'Executives',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'pptx'],
    owner: 'Capital Planning',
    lastRunHoursAgo: 110,
    status: 'fresh',
    tags: ['capital', 'finance', 'board'],
  },
  {
    id: '12wk-snop-plan',
    title: '12-week S&OP Plan',
    description:
      'Multi-period stochastic plan with crude commitments, blending swings, and inventory targets.',
    lenses: ['stochastic-optimizer', 'crude-scheduling', 'inventory-capital'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Planning',
    lastRunHoursAgo: 36,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'optimizer-recs-ytd',
    title: 'Optimizer Recommendations YTD',
    description:
      'Year-to-date optimizer recommendations with accept / reject / overridden audit trail.',
    lenses: ['stochastic-optimizer', 'model-explainability'],
    audience: 'Operations leadership',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'csv', 'json'],
    owner: 'Decision Engineering',
    lastRunHoursAgo: 130,
    status: 'fresh',
    tags: ['auditor'],
  },
  {
    id: 'margin-capture-attribution',
    title: 'Margin Capture Attribution',
    description:
      'Captured margin vs. modeled max with attribution by lever (slate, blend, energy, downtime).',
    lenses: ['margin-intelligence', 'model-explainability', 'digital-twin'],
    audience: 'Executives',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'pptx'],
    owner: 'Decision Engineering',
    lastRunHoursAgo: 84,
    status: 'fresh',
    tags: ['finance', 'board'],
  },
  {
    id: 'closed-loop-move-audit',
    title: 'Closed-Loop Move Audit',
    description:
      'Every closed-loop setpoint move with operator approval, twin diff, and OT signature trail.',
    lenses: ['digital-twin', 'model-explainability', 'cybersecurity-ot'],
    audience: 'External auditors',
    cadence: 'weekly',
    formats: ['pdf', 'csv', 'json'],
    owner: 'Controls Engineering',
    lastRunHoursAgo: 50,
    status: 'fresh',
    tags: ['auditor', 'PSM'],
  },
  {
    id: 'crude-cargo-demurrage',
    title: 'Crude Cargo Demurrage Ledger',
    description:
      'Active and historical demurrage exposure with laytime evidence and dispute status.',
    lenses: ['crude-scheduling', 'logistics-mplx', 'inventory-capital'],
    audience: 'Trading',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Marine Operations',
    lastRunHoursAgo: 72,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'marine-vessel-schedule',
    title: 'Marine Vessel Schedule',
    description:
      'Inbound and outbound vessel arrivals with berth assignment and tide windows.',
    lenses: ['logistics-mplx'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf', 'csv'],
    owner: 'Marine Operations',
    lastRunHoursAgo: 6,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'pipeline-utilization-snapshot',
    title: 'Pipeline Utilization Snapshot',
    description:
      'MPLX-aware pipeline utilization with line-fill, shipper allocations, and constraint flags.',
    lenses: ['logistics-mplx', 'satellite-view'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf', 'xlsx'],
    owner: 'Pipeline Scheduling',
    lastRunHoursAgo: 9,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'tank-farm-doi-aging',
    title: 'Tank Farm DOI & Aging',
    description:
      'Tank-by-tank days-of-inventory, aging cohorts, and slow-mover candidates for release.',
    lenses: ['inventory-capital'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Inventory Control',
    lastRunHoursAgo: 40,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'working-capital-release-plan',
    title: 'Working Capital Release Plan',
    description:
      'Recommended drawdowns and recipe swaps to release working capital this quarter.',
    lenses: ['inventory-capital', 'stochastic-optimizer'],
    audience: 'Trading',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'pptx'],
    owner: 'Treasury / Trading',
    lastRunHoursAgo: 240,
    status: 'stale',
    tags: ['finance', 'capital'],
  },
  {
    id: 'h2-network-optimization',
    title: 'Hydrogen Network Optimization Outcome',
    description:
      'Hydrogen producer-consumer balance with venting, purity routing, and dollar capture.',
    lenses: ['energy-carbon', 'stochastic-optimizer'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'Hydrogen Lead',
    lastRunHoursAgo: 65,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'hen-cleaning-schedule',
    title: 'HEN Cleaning Schedule & Recovery',
    description:
      'Heat exchanger network fouling, cleaning windows, and energy-recovery upside per pass.',
    lenses: ['asset-reliability', 'energy-carbon'],
    audience: 'Maintenance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'HEN Coordinator',
    lastRunHoursAgo: 88,
    status: 'fresh',
    tags: ['maintenance'],
  },
  {
    id: 'fleet-reliability-bullseye',
    title: 'Fleet Reliability Bullseye',
    description:
      'Site-level critical-equipment health bullseye with bad-actor list and PdM coverage gaps.',
    lenses: ['asset-reliability'],
    audience: 'Operations leadership',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx'],
    owner: 'Reliability Engineering',
    lastRunHoursAgo: 160,
    status: 'fresh',
    tags: ['maintenance'],
  },
  {
    id: 'network-ot-posture',
    title: 'Network OT Posture',
    description:
      'OT network segmentation, asset inventory, and unmanaged-device drift across L0-L3.',
    lenses: ['cybersecurity-ot'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'json'],
    owner: 'OT Security',
    lastRunHoursAgo: 56,
    status: 'fresh',
    tags: ['regulatory'],
  },
  {
    id: 'ids-ioc-triage',
    title: 'IDS / IoC Triage Report',
    description:
      'Open IDS alerts and indicators-of-compromise prioritized by asset criticality.',
    lenses: ['cybersecurity-ot'],
    audience: 'Compliance',
    cadence: 'daily',
    formats: ['pdf', 'csv', 'json'],
    owner: 'OT Security',
    lastRunHoursAgo: 5,
    status: 'fresh',
    tags: ['regulatory'],
  },
  {
    id: 'decision-provenance-coc',
    title: 'Decision Provenance Chain-of-Custody',
    description:
      'Cryptographic chain-of-custody for every model decision shipped to control or trading.',
    lenses: ['model-explainability'],
    audience: 'External auditors',
    cadence: 'on-demand',
    formats: ['pdf', 'json', 'parquet'],
    owner: 'Decision Engineering',
    lastRunHoursAgo: 14,
    status: 'fresh',
    tags: ['auditor', 'regulatory'],
    pageHint: 540,
  },
  {
    id: 'crude-slate-backtest',
    title: 'Crude Slate Optimization Backtest',
    description:
      'Historical replay of executed slate vs. optimizer-recommended slate with $/bbl gap.',
    lenses: ['yield-slate', 'stochastic-optimizer', 'feedstock-intelligence'],
    audience: 'Trading',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Crude Economist',
    lastRunHoursAgo: 220,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'blending-giveaway-recovery',
    title: 'Blending Giveaway Recovery',
    description:
      'Spec-by-spec product giveaway dollars with recovery roadmap for the gasoline pool.',
    lenses: ['blending-offsites'],
    audience: 'Trading',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'Blending Lead',
    lastRunHoursAgo: 44,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'spec-violation-forecast',
    title: 'Spec Violation Forecast',
    description:
      'Forward 7-day forecast of off-spec risk by blender with model-explainable drivers.',
    lenses: ['blending-offsites', 'model-explainability'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf', 'csv'],
    owner: 'Blending Lead',
    lastRunHoursAgo: 11,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'decarb-pathway-roadmap',
    title: 'Decarbonization Pathway Roadmap',
    description:
      'Site-level pathway to 2030 with capital intensity, abatement curve, and gating risks.',
    lenses: ['decarbonization', 'turnaround-capex'],
    audience: 'Executives',
    cadence: 'quarterly',
    formats: ['pdf', 'pptx', 'xlsx'],
    owner: 'Sustainability Office',
    lastRunHoursAgo: 24 * 70,
    status: 'fresh',
    tags: ['board', 'capital'],
    pageHint: 96,
  },
  {
    id: 'macc-update',
    title: 'MACC Update with Carbon Price Sensitivity',
    description:
      'Marginal abatement cost curve refreshed with internal carbon price sensitivity bands.',
    lenses: ['decarbonization', 'what-if'],
    audience: 'Executives',
    cadence: 'quarterly',
    formats: ['pdf', 'xlsx', 'pptx'],
    owner: 'Sustainability Office',
    lastRunHoursAgo: 24 * 95,
    status: 'fresh',
    tags: ['board', 'capital'],
  },
  {
    id: 'mission-control-daily-brief',
    title: 'Mission Control Daily Brief',
    description:
      'Single-page brief: top KPIs, exception queue, and decisions awaiting approval.',
    lenses: ['command-center'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf'],
    owner: 'Mission Control',
    lastRunHoursAgo: 3,
    status: 'fresh',
    tags: [],
    pageHint: 2,
  },
  {
    id: 'exec-wall-quarterly',
    title: 'Executive Wall Brief — Quarterly',
    description:
      'Quarterly executive narrative bundling margin, decarbonization, and reliability KPIs.',
    lenses: ['command-center', 'margin-intelligence', 'decarbonization'],
    audience: 'Executives',
    cadence: 'quarterly',
    formats: ['pdf', 'pptx'],
    owner: 'CEO Office',
    lastRunHoursAgo: 24 * 60,
    status: 'fresh',
    tags: ['board'],
  },
  {
    id: 'satellite-geospatial-snapshot',
    title: 'Network Geospatial Snapshot',
    description:
      'Satellite-derived asset map with terminal status, hurricane exclusion zones, and outages.',
    lenses: ['satellite-view'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'pptx'],
    owner: 'Geospatial',
    lastRunHoursAgo: 70,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'stress-scenario-pack',
    title: 'Stress Scenario Reports',
    description:
      'Bundle of stress scenarios — outage, contango blowout, and feedstock shock — with recourse.',
    lenses: ['what-if', 'stochastic-optimizer'],
    audience: 'Executives',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'pptx'],
    owner: 'Risk Office',
    lastRunHoursAgo: 200,
    status: 'fresh',
    tags: ['board', 'finance'],
  },
  {
    id: 'hurricane-recourse-plan',
    title: 'Hurricane Recourse Plan',
    description:
      'Pre-positioned cargo, drawdown, and run-down plan for a Gulf hurricane recourse trigger.',
    lenses: ['what-if', 'crude-scheduling', 'logistics-mplx'],
    audience: 'Executives',
    cadence: 'event',
    formats: ['pdf', 'xlsx'],
    owner: 'Crisis Management',
    lastRunHoursAgo: 24 * 9,
    status: 'scheduled',
    tags: ['EHS'],
  },
  {
    id: 'annual-internal-controls',
    title: 'Annual Internal Controls Pack',
    description:
      'SOX-aligned controls evidence pack — production accounting, models, OT identity & access.',
    lenses: ['production-accounting', 'model-explainability', 'cybersecurity-ot'],
    audience: 'External auditors',
    cadence: 'annual',
    formats: ['pdf', 'xlsx', 'json'],
    owner: 'Internal Audit',
    lastRunHoursAgo: 24 * 200,
    status: 'fresh',
    tags: ['regulatory', 'auditor', 'finance'],
    pageHint: 420,
  },
  // additional curated reports beyond the suggested baseline
  {
    id: 'opportunity-crude-screen',
    title: 'Opportunity Crude Screening',
    description:
      'Daily ranking of opportunity barrels by net-back, compatibility, and CO2 penalty.',
    lenses: ['feedstock-intelligence', 'crude-scheduling'],
    audience: 'Trading',
    cadence: 'daily',
    formats: ['pdf', 'xlsx'],
    owner: 'Crude Economist',
    lastRunHoursAgo: 8,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'assay-library-changelog',
    title: 'Assay Library Changelog',
    description:
      'Versioned changes to the assay library — lab-confirmed cuts, modeled blends, and reverts.',
    lenses: ['feedstock-intelligence', 'model-explainability'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'csv', 'json'],
    owner: 'Assay Manager',
    lastRunHoursAgo: 52,
    status: 'fresh',
    tags: ['auditor'],
  },
  {
    id: 'fcc-yield-shift',
    title: 'FCC Yield Shift Report',
    description:
      'Cracker yield drift vs. plan with riser severity, catalyst activity, and operating window.',
    lenses: ['yield-slate', 'digital-twin'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'FCC Process Engineer',
    lastRunHoursAgo: 28,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'flare-events-rolling',
    title: 'Flare Events Rolling 30-day',
    description:
      'Rolling 30-day flare event log with cause codes, vent volume, and EPA notification status.',
    lenses: ['process-safety', 'energy-carbon', 'decarbonization'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'EHS Compliance',
    lastRunHoursAgo: 20,
    status: 'fresh',
    tags: ['regulatory', 'EHS'],
  },
  {
    id: 'controls-loop-performance',
    title: 'Control-Loop Performance Audit',
    description:
      'APC and base-layer loop performance with oscillation, valve-stiction, and deadband flags.',
    lenses: ['digital-twin', 'asset-reliability'],
    audience: 'Operations leadership',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx'],
    owner: 'Controls Engineering',
    lastRunHoursAgo: 320,
    status: 'stale',
    tags: ['maintenance'],
  },
  {
    id: 'model-drift-monitor',
    title: 'Model Drift Monitor',
    description:
      'PSI / KS drift across deployed PRISM models with retraining queue and approval state.',
    lenses: ['model-explainability'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'csv', 'json'],
    owner: 'Decision Engineering',
    lastRunHoursAgo: 38,
    status: 'fresh',
    tags: ['auditor'],
  },
  {
    id: 'rin-reconciliation',
    title: 'RIN Position Reconciliation',
    description:
      'Renewable Identification Number obligation, RVO progress, and broker statement reconciliation.',
    lenses: ['production-accounting', 'decarbonization'],
    audience: 'Compliance',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx', 'csv'],
    owner: 'Renewables Compliance',
    lastRunHoursAgo: 180,
    status: 'fresh',
    tags: ['regulatory', 'finance'],
  },
  {
    id: 'tier2-tank-vapor',
    title: 'Tier-2 Tank Vapor & Loss Report',
    description:
      'Storage tank vapor losses with seal integrity, working/breathing splits, and abatement.',
    lenses: ['energy-carbon', 'process-safety'],
    audience: 'Compliance',
    cadence: 'monthly',
    formats: ['pdf', 'xlsx'],
    owner: 'EHS Compliance',
    lastRunHoursAgo: 24 * 15,
    status: 'failed',
    tags: ['regulatory', 'EHS'],
  },
  {
    id: 'optimizer-vs-actual-daily',
    title: 'Optimizer vs Actual — Daily Diff',
    description:
      'Daily diff between recommended setpoints and what control room actually executed.',
    lenses: ['stochastic-optimizer', 'digital-twin', 'model-explainability'],
    audience: 'Operations leadership',
    cadence: 'daily',
    formats: ['pdf', 'csv'],
    owner: 'Decision Engineering',
    lastRunHoursAgo: 2,
    status: 'fresh',
    tags: [],
  },
  {
    id: 'product-quality-coa',
    title: 'Product Quality CoA Pack',
    description:
      'Certificate-of-Analysis bundles for shipped finished products with lab traceability.',
    lenses: ['blending-offsites', 'production-accounting'],
    audience: 'External auditors',
    cadence: 'on-demand',
    formats: ['pdf', 'csv', 'json'],
    owner: 'Quality Lab',
    lastRunHoursAgo: 18,
    status: 'fresh',
    tags: ['regulatory', 'auditor'],
  },
  {
    id: 'rail-fleet-utilization',
    title: 'Rail Fleet Utilization & Detention',
    description:
      'Owned and leased rail car utilization with detention exposure and origin/destination heatmap.',
    lenses: ['logistics-mplx', 'inventory-capital'],
    audience: 'Operations leadership',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx'],
    owner: 'Rail Operations',
    lastRunHoursAgo: 96,
    status: 'fresh',
    tags: ['finance'],
  },
  {
    id: 'ot-vuln-burn-down',
    title: 'OT Vulnerability Burn-down',
    description:
      'Open OT CVEs with patch / compensating-control burn-down and exception aging.',
    lenses: ['cybersecurity-ot', 'asset-reliability'],
    audience: 'Compliance',
    cadence: 'weekly',
    formats: ['pdf', 'xlsx', 'json'],
    owner: 'OT Security',
    lastRunHoursAgo: 24 * 12,
    status: 'stale',
    tags: ['regulatory'],
  },
  {
    id: 'satellite-flare-heatmap',
    title: 'Satellite Flare Heatmap',
    description:
      'External satellite-detected flare events overlaid on internal flare meter telemetry.',
    lenses: ['satellite-view', 'energy-carbon', 'decarbonization'],
    audience: 'Compliance',
    cadence: 'monthly',
    formats: ['pdf', 'pptx'],
    owner: 'Geospatial',
    lastRunHoursAgo: 24 * 18,
    status: 'fresh',
    tags: ['regulatory', 'EHS'],
  },
];

// ---------------------------------------------------------------------------
// Materialize the full Report list (PRNG fills counts and page sizes)
// ---------------------------------------------------------------------------
function buildReports(): Report[] {
  return SEED.map((s) => {
    const lastRunIso = isoMinusHours(s.lastRunHoursAgo);
    const formatBased = s.formats.includes('csv') || s.formats.includes('xlsx');
    const pageBase = s.cadence === 'daily' ? 6 : s.cadence === 'weekly' ? 14 : s.cadence === 'monthly' ? 32 : 60;
    const pageCount =
      s.pageHint ??
      (formatBased ? intBetween(420, 9800) : intBetween(pageBase, pageBase * 3));
    const yearScale =
      s.cadence === 'daily'
        ? 110
        : s.cadence === 'weekly'
          ? 17
          : s.cadence === 'monthly'
            ? 4
            : s.cadence === 'quarterly'
              ? 2
              : s.cadence === 'annual'
                ? 1
                : s.cadence === 'event'
                  ? 2
                  : 8; // on-demand
    const runCount = s.runHint ?? Math.max(1, intBetween(yearScale - 2, yearScale + 6));
    return {
      ...s,
      lastRunIso,
      pageCount,
      runCount,
    };
  });
}

export const REPORTS: Report[] = buildReports();

// ---------------------------------------------------------------------------
// Catalog-level KPIs
// ---------------------------------------------------------------------------
export interface KpiTile {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

function spark(base: number, vol: number, drift: number, n = 16): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < n; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

function buildCatalogKpis(): KpiTile[] {
  const total = REPORTS.length;
  const ytd = REPORTS.reduce((a, r) => a + r.runCount, 0);
  const fresh = REPORTS.filter((r) => r.status === 'fresh').length;
  const freshPct = Math.round((fresh / total) * 100);
  const scheduledThisWeek = REPORTS.filter(
    (r) => r.cadence === 'daily' || r.cadence === 'weekly' || r.status === 'scheduled',
  ).length;
  const onDemand = REPORTS.filter((r) => r.cadence === 'on-demand').length;
  const onDemandPct = Math.round((onDemand / total) * 100);
  const avgPages = Math.round(
    REPORTS.reduce((a, r) => a + Math.min(r.pageCount, 600), 0) / total,
  );
  return [
    {
      id: 'total',
      label: 'Reports in catalog',
      value: total.toString(),
      delta: 6.4,
      tone: 'ok',
      spark: spark(total - 4, 0.6, 0.25),
    },
    {
      id: 'ytd',
      label: 'Reports run YTD',
      value: ytd.toLocaleString(),
      delta: 11.2,
      tone: 'ok',
      spark: spark(ytd / 2, 14, 4),
    },
    {
      id: 'fresh',
      label: 'Fresh',
      value: `${freshPct}`,
      unit: '%',
      delta: 2.1,
      tone: freshPct >= 80 ? 'ok' : freshPct >= 60 ? 'warn' : 'danger',
      spark: spark(freshPct - 6, 1.4, 0.4),
    },
    {
      id: 'scheduled',
      label: 'Scheduled this week',
      value: scheduledThisWeek.toString(),
      delta: -1.8,
      tone: 'neutral',
      spark: spark(scheduledThisWeek - 2, 0.8, 0.1),
    },
    {
      id: 'on-demand',
      label: 'On-demand',
      value: `${onDemandPct}`,
      unit: '%',
      delta: 0.4,
      tone: 'neutral',
      spark: spark(onDemandPct - 1, 0.6, 0.05),
    },
    {
      id: 'avg-pages',
      label: 'Avg pages / report',
      value: avgPages.toString(),
      delta: -3.2,
      tone: 'ok',
      spark: spark(avgPages + 4, 1.6, -0.2),
    },
  ];
}

export const CATALOG_KPIS: KpiTile[] = buildCatalogKpis();

// ---------------------------------------------------------------------------
// Run history — last 7 days, stacked by lens category
// ---------------------------------------------------------------------------
export interface RunHistoryDay {
  dayLabel: string;
  isoDate: string;
  byCategory: Record<LensCategoryId, number>;
  total: number;
}

function buildRunHistory(): RunHistoryDay[] {
  const out: RunHistoryDay[] = [];
  for (let d = 6; d >= 0; d -= 1) {
    const dayMs = NOW_MS - d * 86400_000;
    const date = new Date(dayMs);
    const isoDate = date.toISOString().slice(0, 10);
    const dayLabel = date.toLocaleDateString('en-US', { weekday: 'short' });
    const byCategory: Record<LensCategoryId, number> = {
      'supply-feedstock': 0,
      'production-optimization': 0,
      'asset-performance': 0,
      'logistics-network': 0,
      'sustainability-transition': 0,
      'governance-trust': 0,
      apps: 0,
    };
    // simulate per-category run counts with PRNG drift
    LENS_CATEGORY_ORDER.forEach((cat) => {
      const base = cat === 'apps' ? 4 : cat === 'governance-trust' ? 6 : 5;
      byCategory[cat] = Math.max(0, Math.round(base + between(-2, 4)));
    });
    const total = LENS_CATEGORY_ORDER.reduce((a, c) => a + byCategory[c], 0);
    out.push({ dayLabel, isoDate, byCategory, total });
  }
  return out;
}

export const RUN_HISTORY: RunHistoryDay[] = buildRunHistory();

// ---------------------------------------------------------------------------
// Lens coverage — donut rings count by lens
// ---------------------------------------------------------------------------
export interface LensCoverage {
  slug: LensSlug;
  count: number;
  pct: number;
  category: LensCategoryId;
  color: string;
  label: string;
}

function buildLensCoverage(): LensCoverage[] {
  const counts = new Map<LensSlug, number>();
  REPORTS.forEach((r) => r.lenses.forEach((l) => counts.set(l, (counts.get(l) ?? 0) + 1)));
  const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  const rows: LensCoverage[] = Array.from(counts.entries()).map(([slug, count]) => {
    const meta = LENS_META[slug];
    return {
      slug,
      count,
      pct: count / total,
      category: meta.category,
      color: meta.color,
      label: meta.label,
    };
  });
  rows.sort((a, b) => b.count - a.count);
  return rows;
}

export const LENS_COVERAGE: LensCoverage[] = buildLensCoverage();

// ---------------------------------------------------------------------------
// Schedule grid — week (Mon-Sun) x hour buckets (4-hour blocks)
// ---------------------------------------------------------------------------
export interface ScheduleSlot {
  reportId: string;
  reportTitle: string;
  cadence: Cadence;
  lenses: LensSlug[];
  day: number; // 0..6 (Mon..Sun)
  hour: number; // 0..23
}

const HOUR_BLOCKS = [0, 4, 8, 12, 16, 20] as const;
export const SCHEDULE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const SCHEDULE_HOUR_BLOCKS = HOUR_BLOCKS;

function buildSchedule(): ScheduleSlot[] {
  const slots: ScheduleSlot[] = [];
  REPORTS.forEach((r, i) => {
    if (r.cadence === 'on-demand') return;
    if (r.cadence === 'event') return;
    const seedDay =
      r.cadence === 'daily'
        ? -1
        : r.cadence === 'weekly'
          ? (i + 2) % 7
          : (i * 3) % 7;
    const hourPick = HOUR_BLOCKS[(i + r.title.length) % HOUR_BLOCKS.length];
    if (r.cadence === 'daily') {
      // place daily reports on weekdays at picked hour
      for (let d = 0; d < 5; d += 1) {
        slots.push({
          reportId: r.id,
          reportTitle: r.title,
          cadence: r.cadence,
          lenses: r.lenses,
          day: d,
          hour: hourPick,
        });
      }
    } else {
      slots.push({
        reportId: r.id,
        reportTitle: r.title,
        cadence: r.cadence,
        lenses: r.lenses,
        day: seedDay,
        hour: hourPick,
      });
    }
  });
  return slots;
}

export const SCHEDULE: ScheduleSlot[] = buildSchedule();

// ---------------------------------------------------------------------------
// Audit pack composition
// ---------------------------------------------------------------------------
export const AUDIT_PACK_REPORT_IDS: string[] = [
  'quarterly-scope-1-2',
  'tier1-pse-incident-log',
  'mi-inspection-plan',
  'weekly-custody-transfer',
  'decision-provenance-coc',
  'closed-loop-move-audit',
  'rin-reconciliation',
  'annual-internal-controls',
  'product-quality-coa',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
export function relativeTimeFrom(iso: string): string {
  const ms = NOW_MS - Date.parse(iso);
  if (ms < 0) return 'scheduled';
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}d ago`;
  const w = Math.floor(d / 7);
  if (w < 8) return `${w}w ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
}

export const ALL_LENSES: LensSlug[] = Object.keys(LENS_META) as LensSlug[];
