// Algorithm 5: Data Quality Scoring (SRD §6, Algo 5)
import type { DataQualityScore, IntegrationPipeline, PITag } from '../types';

export interface QualityInputs {
  siteCode: string;
  integrationPipelines: IntegrationPipeline[];
  piTags: PITag[];
  expectedTagCount: number;
  totalRecordsReceived: number;
  recordsRejected: number;
  planActualDeviationPct: number;
  seeqCorrelation: number;
}

const MAX_AGE_THRESHOLDS: Record<string, number> = {
  pi_realtime_stream:     60,
  seeq_anomaly_poll:      120,
  sap_equipment_daily:    93600,
  sap_workorder_4h:       18000,
  dra_lp_plan_daily:      93600,
  dra_crude_assay_events: 172800,
  economics_prices_15min: 1800,
  mplx_nominations_daily: 93600,
  mplx_inventory_4h:      21600,
};

// Component 1: Freshness (0–30 pts)
function computeFreshness(pipelines: IntegrationPipeline[]): number {
  const now = Date.now();
  let total = 0;
  let count = 0;

  for (const p of pipelines) {
    const maxAge = MAX_AGE_THRESHOLDS[p.name] ?? 3600;
    const ageMs = now - new Date(p.lastRun).getTime();
    const ageSec = ageMs / 1000;
    const score = Math.max(0, 1 - ageSec / maxAge);
    total += score;
    count++;
  }

  return count > 0 ? parseFloat(((total / count) * 30).toFixed(1)) : 0;
}

// Component 2: Completeness (0–30 pts)
function computeCompleteness(
  piTags: PITag[],
  expectedTagCount: number,
): number {
  const recentCutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const received = piTags.filter(
    t => t.quality === 'Good' && t.timestamp >= recentCutoff,
  ).length;
  const pct = expectedTagCount > 0 ? received / expectedTagCount : 0;
  return parseFloat(Math.min(30, 30 * pct).toFixed(1));
}

// Component 3: Accuracy (0–25 pts)
function computeAccuracy(totalReceived: number, rejected: number): number {
  if (totalReceived === 0) return 25;
  const badPct = (rejected / totalReceived) * 100;
  return parseFloat(Math.max(0, 25 * (1 - badPct / 5)).toFixed(1));
}

// Component 4: Consistency (0–15 pts)
function computeConsistency(
  planActualDeviationPct: number,
  seeqCorrelation: number,
): number {
  let passing = 0;
  const total = 2;
  if (planActualDeviationPct <= 20) passing++;
  if (seeqCorrelation >= 0.9) passing++;
  return parseFloat((15 * (passing / total)).toFixed(1));
}

export function scoreDataQuality(inputs: QualityInputs): DataQualityScore {
  const freshness = computeFreshness(inputs.integrationPipelines);
  const completeness = computeCompleteness(inputs.piTags, inputs.expectedTagCount);
  const accuracy = computeAccuracy(inputs.totalRecordsReceived, inputs.recordsRejected);
  const consistency = computeConsistency(inputs.planActualDeviationPct, inputs.seeqCorrelation);
  const total = Math.round(freshness + completeness + accuracy + consistency);

  const status: DataQualityScore['status'] =
    total >= 90 ? 'Excellent' : total >= 70 ? 'Good' : total >= 50 ? 'Degraded' : 'Poor';

  return {
    siteCode: inputs.siteCode,
    timestamp: new Date().toISOString(),
    freshnessScore: freshness,
    completenessScore: completeness,
    accuracyScore: accuracy,
    consistencyScore: consistency,
    totalScore: total,
    status,
  };
}

// DQ rules from SRD §7.1
export interface DQRuleViolation {
  ruleId: string;
  description: string;
  severity: 'INFO' | 'WARN' | 'BLOCK';
}

export function applyDQRules(inputs: {
  piTagAgeSec: number;
  priceAgeSec: number;
  planActualDeviationPct: number;
  unmatchedTagPct: number;
  piVsDraCrudeRateDeviationPct: number;
}): DQRuleViolation[] {
  const violations: DQRuleViolation[] = [];

  if (inputs.piTagAgeSec > 300) {
    violations.push({ ruleId: 'DQ-01', description: 'PI tag staleness > 5 minutes', severity: 'WARN' });
  }
  if (inputs.priceAgeSec > 1800) {
    violations.push({ ruleId: 'DQ-02', description: 'Price feed stale > 30 min during market hours', severity: 'WARN' });
  }
  if (inputs.planActualDeviationPct > 25) {
    violations.push({ ruleId: 'DQ-05', description: 'Actual throughput deviates > 25% from LP plan', severity: 'WARN' });
  }
  if (inputs.unmatchedTagPct > 5) {
    violations.push({ ruleId: 'DQ-06', description: 'Entity match coverage < 95%', severity: 'WARN' });
  }
  if (inputs.piVsDraCrudeRateDeviationPct > 30) {
    violations.push({ ruleId: 'DQ-07', description: 'PI vs DRA crude rate cross-source inconsistency > 30%', severity: 'WARN' });
  }

  return violations;
}
