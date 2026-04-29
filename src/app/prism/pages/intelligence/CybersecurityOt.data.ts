/**
 * Deterministic synthetic data for the Cybersecurity & OT Resilience
 * Monitoring prototype. All values are derived from a seeded mulberry32
 * PRNG so reloads produce identical dashboards.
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

const rand = mulberry32(0xc7be12);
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
  delta: number;          // % change vs previous window (signed)
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];        // 24 sparkline points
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

export const kpis: KpiCard[] = [
  {
    id: 'zoneTrust',
    label: 'Zone Trust Score',
    value: '92.4',
    unit: '/ 100',
    delta: 1.8,
    tone: 'ok',
    spark: makeSpark(89, 0.6, 0.15),
    hint: 'IEC 62443 weighted',
  },
  {
    id: 'iocs',
    label: 'IoCs / 24h',
    value: '37',
    delta: 12.4,
    tone: 'warn',
    spark: makeSpark(28, 2.4, 0.4),
    hint: 'CISA + ISAC feeds',
  },
  {
    id: 'dwell',
    label: 'Mean Dwell Time',
    value: '11.3',
    unit: 'h',
    delta: -22.0,
    tone: 'ok',
    spark: makeSpark(16, 0.9, -0.2),
    hint: 'detect → contain',
  },
  {
    id: 'redteam',
    label: 'Last Red-Team Drill',
    value: '23',
    unit: 'd ago',
    delta: 0,
    tone: 'ok',
    spark: makeSpark(20, 0.3, 0.1),
    hint: 'quarterly cadence',
  },
  {
    id: 'critPosture',
    label: 'Critical Assets in Posture',
    value: '94.0',
    unit: '%',
    delta: -0.8,
    tone: 'warn',
    spark: makeSpark(95, 0.4, -0.05),
    hint: 'PRISM gating',
  },
  {
    id: 'patched',
    label: 'Patched Within SLA',
    value: '88.2',
    unit: '%',
    delta: 3.1,
    tone: 'warn',
    spark: makeSpark(85, 0.5, 0.12),
    hint: 'critical CVEs',
  },
];

// ---------------------------------------------------------------------------
// Purdue model topology (vertical Levels 0..4)
// ---------------------------------------------------------------------------
export interface PurdueLevel {
  id: string;
  level: string;            // "0", "1", "2", "3", "3.5", "4"
  name: string;
  description: string;
  assets: number;
  trust: number;            // 0..100
  tone: 'ok' | 'warn' | 'danger';
}

export const purdueLevels: PurdueLevel[] = [
  {
    id: 'L4',
    level: '4',
    name: 'Enterprise IT',
    description: 'ERP, business systems, email',
    assets: 1840,
    trust: 86,
    tone: 'ok',
  },
  {
    id: 'L35',
    level: '3.5',
    name: 'Industrial DMZ',
    description: 'jump hosts, historian replicas',
    assets: 24,
    trust: 91,
    tone: 'ok',
  },
  {
    id: 'L3',
    level: '3',
    name: 'Operations DMZ',
    description: 'site historian, MES, PRISM',
    assets: 62,
    trust: 88,
    tone: 'ok',
  },
  {
    id: 'L2',
    level: '2',
    name: 'SCADA / HMI',
    description: 'control room consoles, OPC servers',
    assets: 138,
    trust: 79,
    tone: 'warn',
  },
  {
    id: 'L1',
    level: '1',
    name: 'PLC / RTU',
    description: 'unit controllers, safety logic',
    assets: 412,
    trust: 95,
    tone: 'ok',
  },
  {
    id: 'L0',
    level: '0',
    name: 'Sensors / Actuators',
    description: 'field instruments, valves, transmitters',
    assets: 6240,
    trust: 97,
    tone: 'ok',
  },
];

// Anomalous flows between levels (source -> target, sourceId/targetId in purdueLevels)
export interface PurdueAnomaly {
  fromId: string;
  toId: string;
  label: string;
  severity: 'warn' | 'danger';
}

export const purdueAnomalies: PurdueAnomaly[] = [
  { fromId: 'L4', toId: 'L2', label: 'unsanctioned RDP probe', severity: 'danger' },
  { fromId: 'L2', toId: 'L1', label: 'unauthorized Modbus write attempt', severity: 'warn' },
];

// ---------------------------------------------------------------------------
// 7-day stacked anomaly time series
// ---------------------------------------------------------------------------
export type AnomalyCategory = 'auth' | 'network' | 'command' | 'file';

export interface AnomalyPoint {
  day: string;            // "Mon", "Tue", ...
  auth: number;
  network: number;
  command: number;
  file: number;
}

export const anomalySeries: AnomalyPoint[] = (() => {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map((day, i) => {
    const surge = i === 4 ? 1.7 : i === 5 ? 1.25 : 1; // Friday spike
    return {
      day,
      auth: Math.round(between(6, 18) * surge),
      network: Math.round(between(8, 26) * surge),
      command: Math.round(between(2, 10) * surge),
      file: Math.round(between(3, 14) * surge),
    };
  });
})();

export const anomalyCategories: {
  key: AnomalyCategory;
  label: string;
  color: string;
}[] = [
  { key: 'auth', label: 'Auth', color: '#22d3ee' },
  { key: 'network', label: 'Network', color: '#a78bfa' },
  { key: 'command', label: 'Command', color: '#f59e0b' },
  { key: 'file', label: 'File', color: '#f472b6' },
];

// ---------------------------------------------------------------------------
// Threat heatmap (zones × MITRE ATT&CK ICS techniques)
// ---------------------------------------------------------------------------
export const threatZones = [
  'CDU PLC',
  'FCC PLC',
  'Tank Gauging',
  'Safety System',
] as const;

export interface MitreTechnique {
  id: string;
  name: string;
}

export const mitreTechniques: MitreTechnique[] = [
  { id: 'T0809', name: 'Data Destruction' },
  { id: 'T0815', name: 'Denial of View' },
  { id: 'T0866', name: 'Exploit Remote Service' },
  { id: 'T0888', name: 'Remote System Discovery' },
  { id: 'T0843', name: 'Program Download' },
  { id: 'T0836', name: 'Modify Parameter' },
  { id: 'T0855', name: 'Unauthorized Cmd' },
];

export interface ThreatCell {
  zone: (typeof threatZones)[number];
  technique: string;       // technique id
  score: number;           // 0..100
  hits24h: number;
}

export const threatHeatmap: ThreatCell[] = threatZones.flatMap((zone, zi) =>
  mitreTechniques.map((t, ti) => {
    // FCC PLC + Safety System get hotter; T0855 + T0843 are hot columns
    const zoneBias = zi === 1 ? 22 : zi === 3 ? 16 : 0;
    const techBias = ti === 4 || ti === 6 ? 18 : ti === 0 ? 10 : 0;
    const score = Math.max(2, Math.min(100, Math.round(between(8, 42) + zoneBias + techBias)));
    return {
      zone,
      technique: t.id,
      score,
      hits24h: Math.round((score / 100) * between(2, 14)),
    };
  }),
);

// ---------------------------------------------------------------------------
// IoC funnel
// ---------------------------------------------------------------------------
export interface FunnelStage {
  id: string;
  label: string;
  count: number;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
}

export const iocFunnel: FunnelStage[] = (() => {
  const ingested = Math.round(between(520, 740));
  const triaged = Math.round(ingested * between(0.62, 0.74));
  const investigated = Math.round(triaged * between(0.34, 0.46));
  const contained = Math.round(investigated * between(0.55, 0.7));
  const remediated = Math.round(contained * between(0.78, 0.92));
  return [
    { id: 'ingested', label: 'Alerts ingested', count: ingested, tone: 'neutral' },
    { id: 'triaged', label: 'Triaged', count: triaged, tone: 'neutral' },
    { id: 'investigated', label: 'Investigated', count: investigated, tone: 'warn' },
    { id: 'contained', label: 'Contained', count: contained, tone: 'warn' },
    { id: 'remediated', label: 'Remediated', count: remediated, tone: 'ok' },
  ];
})();

// ---------------------------------------------------------------------------
// Asset criticality matrix (5x5)
// ---------------------------------------------------------------------------
export interface CritCell {
  l: number;            // likelihood 1..5
  c: number;            // consequence 1..5
  count: number;
  level: 'low' | 'med' | 'high' | 'crit';
}

export const critMatrix: CritCell[] = (() => {
  const cells: CritCell[] = [];
  for (let c = 5; c >= 1; c -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const score = l * c;
      const peak = 6 - Math.abs(score - 6) * 0.55;
      const count = Math.max(0, Math.round(peak + (rng() - 0.4) * 7));
      const level: CritCell['level'] =
        score >= 20 ? 'crit' : score >= 13 ? 'high' : score >= 7 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return cells;
})();

// ---------------------------------------------------------------------------
// Drill / IR readiness
// ---------------------------------------------------------------------------
export interface ReadinessMetric {
  id: string;
  label: string;
  value: number;       // 0..100
  unitLabel: string;   // display string (e.g. "4 h", "1 h", "82%")
  target: number;      // 0..100 target
  tone: 'ok' | 'warn' | 'danger';
}

export const readiness: ReadinessMetric[] = [
  {
    id: 'rto',
    label: 'RTO Compliance',
    value: 88,
    unitLabel: '4 h target · met',
    target: 90,
    tone: 'warn',
  },
  {
    id: 'rpo',
    label: 'RPO Compliance',
    value: 96,
    unitLabel: '1 h target · met',
    target: 95,
    tone: 'ok',
  },
  {
    id: 'runbook',
    label: 'Runbook Coverage',
    value: 82,
    unitLabel: '17 / 21 zones',
    target: 95,
    tone: 'warn',
  },
  {
    id: 'training',
    label: 'Training Currency',
    value: 91,
    unitLabel: 'SOC + Controls',
    target: 90,
    tone: 'ok',
  },
];

export const overallReadiness = Math.round(
  readiness.reduce((acc, r) => acc + r.value, 0) / readiness.length,
);

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------
export function trustColor(score: number): string {
  if (score >= 90) return '#10b981';
  if (score >= 75) return '#84cc16';
  if (score >= 60) return '#f59e0b';
  if (score >= 45) return '#f97316';
  return '#ef4444';
}

export function critColor(level: CritCell['level']): string {
  if (level === 'crit') return '#ef4444';
  if (level === 'high') return '#f97316';
  if (level === 'med') return '#f59e0b';
  return '#10b981';
}

export function heatColor(score: number): string {
  // amber-ish gradient for the threat heatmap
  if (score >= 80) return '#ef4444';
  if (score >= 60) return '#f97316';
  if (score >= 40) return '#f59e0b';
  if (score >= 20) return '#84cc16';
  return '#1a2542';
}

export function toneTextClass(t: 'ok' | 'warn' | 'danger' | 'neutral'): string {
  if (t === 'ok') return 'text-ok';
  if (t === 'warn') return 'text-warn';
  if (t === 'danger') return 'text-danger';
  return 'text-slate-300';
}

export function toneBgClass(t: 'ok' | 'warn' | 'danger' | 'neutral'): string {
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
  const sp = (base: number, vol: number, drift: number) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < 24; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  return [
    { id: 'zoneTrust', label: 'Zone Trust Score', value: '92.4', unit: '/ 100', delta: 1.8, tone: 'ok', spark: sp(89, 0.6, 0.15), hint: 'IEC 62443 weighted' },
    { id: 'iocs', label: 'IoCs / 24h', value: '37', delta: 12.4, tone: 'warn', spark: sp(28, 2.4, 0.4), hint: 'CISA + ISAC feeds' },
    { id: 'dwell', label: 'Mean Dwell Time', value: '11.3', unit: 'h', delta: -22.0, tone: 'ok', spark: sp(16, 0.9, -0.2), hint: 'detect → contain' },
    { id: 'redteam', label: 'Last Red-Team Drill', value: '23', unit: 'd ago', delta: 0, tone: 'ok', spark: sp(20, 0.3, 0.1), hint: 'quarterly cadence' },
    { id: 'critPosture', label: 'Critical Assets in Posture', value: '94.0', unit: '%', delta: -0.8, tone: 'warn', spark: sp(95, 0.4, -0.05), hint: 'PRISM gating' },
    { id: 'patched', label: 'Patched Within SLA', value: '88.2', unit: '%', delta: 3.1, tone: 'warn', spark: sp(85, 0.5, 0.12), hint: 'critical CVEs' },
  ];
}

export function buildAnomalySeries(seed?: number): AnomalyPoint[] {
  if (seed === undefined) return anomalySeries;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map((day, i) => {
    const surge = i === 4 ? 1.7 : i === 5 ? 1.25 : 1;
    return {
      day,
      auth: Math.round(btw(6, 18) * surge),
      network: Math.round(btw(8, 26) * surge),
      command: Math.round(btw(2, 10) * surge),
      file: Math.round(btw(3, 14) * surge),
    };
  });
}

export function buildThreatHeatmap(seed?: number): ThreatCell[] {
  if (seed === undefined) return threatHeatmap;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  return threatZones.flatMap((zone, zi) =>
    mitreTechniques.map((t, ti) => {
      const zoneBias = zi === 1 ? 22 : zi === 3 ? 16 : 0;
      const techBias = ti === 4 || ti === 6 ? 18 : ti === 0 ? 10 : 0;
      const score = Math.max(2, Math.min(100, Math.round(btw(8, 42) + zoneBias + techBias)));
      return {
        zone,
        technique: t.id,
        score,
        hits24h: Math.round((score / 100) * btw(2, 14)),
      };
    }),
  );
}

export function buildIocFunnel(seed?: number): FunnelStage[] {
  if (seed === undefined) return iocFunnel;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const ingested = Math.round(btw(520, 740));
  const triaged = Math.round(ingested * btw(0.62, 0.74));
  const investigated = Math.round(triaged * btw(0.34, 0.46));
  const contained = Math.round(investigated * btw(0.55, 0.7));
  const remediated = Math.round(contained * btw(0.78, 0.92));
  return [
    { id: 'ingested', label: 'Alerts ingested', count: ingested, tone: 'neutral' },
    { id: 'triaged', label: 'Triaged', count: triaged, tone: 'neutral' },
    { id: 'investigated', label: 'Investigated', count: investigated, tone: 'warn' },
    { id: 'contained', label: 'Contained', count: contained, tone: 'warn' },
    { id: 'remediated', label: 'Remediated', count: remediated, tone: 'ok' },
  ];
}

export function buildCritMatrix(seed?: number): CritCell[] {
  if (seed === undefined) return critMatrix;
  const r = mulberry32(seed);
  const cells: CritCell[] = [];
  for (let c = 5; c >= 1; c -= 1) {
    for (let l = 1; l <= 5; l += 1) {
      const score = l * c;
      const peak = 6 - Math.abs(score - 6) * 0.55;
      const count = Math.max(0, Math.round(peak + (r() - 0.4) * 7));
      const level: CritCell['level'] =
        score >= 20 ? 'crit' : score >= 13 ? 'high' : score >= 7 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return cells;
}
