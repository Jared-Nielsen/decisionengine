export type DeviceType = 'checkpoint-nat' | 'sdwan-edge' | 'legacy-router';
export type LocationTier = 'refinery' | 'midstream' | 'retail';
export type PatchStatus = 'current' | 'outdated' | 'critical-vulns';
export type RiskCategory = 'low' | 'medium' | 'high' | 'critical';
export type DecisionAction = 'auto-quarantine' | 'escalate-48h' | 'scheduled-review' | 'log-only';
export type RouterRole = 'primary' | 'secondary';

export interface PublicIPRecord {
  id: string;
  address: string;
  hostname: string;
  deviceType: DeviceType;
  role: RouterRole;
  location: string;
  locationTier: LocationTier;
  state: string;
  vendor: string;
  openPorts: number[];
  patchStatus: PatchStatus;
  vendorRiskScore: number;
  circuitCount: number;
  lastUpdated: string;
  trendDelta: number;
}

export interface ScoreBreakdown {
  deviceType: number;
  servicesExposed: number;
  locationCriticality: number;
  vendorRisk: number;
  vulnStatus: number;
}

export interface ScoredIP extends PublicIPRecord {
  scores: ScoreBreakdown;
  totalScore: number;
  category: RiskCategory;
  action: DecisionAction;
  quarantined: boolean;
  reviewedAt?: string;
}
