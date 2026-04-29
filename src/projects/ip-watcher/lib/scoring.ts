import type {
  PublicIPRecord,
  ScoredIP,
  ScoreBreakdown,
  RiskCategory,
  DecisionAction,
} from '../types';

const DEVICE_SCORES: Record<string, number> = {
  'checkpoint-nat': 40,
  'sdwan-edge': 75,
  'legacy-router': 55,
};

const KNOWN_VULN_PORTS = new Set([445, 1433, 23]);
const HIGH_RISK_PORTS = new Set([3389, 3306, 5432, 21, 4444]);
const MGMT_PORTS = new Set([22, 161, 162, 8080, 8443]);

function scoreServices(ports: number[]): number {
  if (ports.length === 0) return 10;
  if (ports.some((p) => KNOWN_VULN_PORTS.has(p))) return 95;
  if (ports.some((p) => HIGH_RISK_PORTS.has(p))) return 80;
  if (ports.some((p) => MGMT_PORTS.has(p))) return 50;
  return 10;
}

const LOCATION_SCORES: Record<string, number> = {
  refinery: 90,
  midstream: 50,
  retail: 20,
};

const VULN_SCORES: Record<string, number> = {
  current: 10,
  outdated: 55,
  'critical-vulns': 90,
};

export function scoreIP(ip: PublicIPRecord): ScoredIP {
  const scores: ScoreBreakdown = {
    deviceType: DEVICE_SCORES[ip.deviceType] ?? 50,
    servicesExposed: scoreServices(ip.openPorts),
    locationCriticality: LOCATION_SCORES[ip.locationTier] ?? 50,
    vendorRisk: ip.vendorRiskScore,
    vulnStatus: VULN_SCORES[ip.patchStatus] ?? 50,
  };

  const raw = Math.round(
    scores.deviceType * 0.25 +
    scores.servicesExposed * 0.30 +
    scores.locationCriticality * 0.25 +
    scores.vendorRisk * 0.10 +
    scores.vulnStatus * 0.10,
  );

  const totalScore = Math.min(100, Math.max(0, raw));

  let category: RiskCategory;
  if (totalScore >= 90) category = 'critical';
  else if (totalScore >= 70) category = 'high';
  else if (totalScore >= 40) category = 'medium';
  else category = 'low';

  // SRD rule: refinery location + score ≥ 70 always escalates to Critical
  if (ip.locationTier === 'refinery' && totalScore >= 70) {
    category = 'critical';
  }

  const action: DecisionAction =
    category === 'critical' ? 'auto-quarantine' :
    category === 'high'     ? 'escalate-48h' :
    category === 'medium'   ? 'scheduled-review' :
    'log-only';

  return { ...ip, scores, totalScore, category, action, quarantined: false };
}

export function scoreAll(ips: PublicIPRecord[]): ScoredIP[] {
  return ips.map(scoreIP).sort((a, b) => b.totalScore - a.totalScore);
}
