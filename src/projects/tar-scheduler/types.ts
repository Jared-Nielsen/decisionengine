export type ProjectType = 'TAR' | 'Capex' | 'Maintenance';
export type ResourceType = 'craft' | 'crane' | 'NDE' | 'scaffold' | 'OEM';
export type ConstraintType = 'resource' | 'logistics' | 'regulatory' | 'operational' | 'market';
export type HardOrSoft = 'hard' | 'soft';
export type OptimizationStatus = 'feasible' | 'infeasible' | 'pending';

export interface Site {
  id: string;
  name: string;
  region: string;
  timezone: string;
}

export interface Resource {
  id: string;
  type: ResourceType;
  name: string;
  dailyCapacity: number;
  siteId: string | null; // null = shared across sites
  shared: boolean;
  costRate: number; // $/day
}

export interface RiskProfile {
  projectId: string;
  slipDistribution: { p10: number; p50: number; p90: number }; // days of slip
  weatherRisk: number; // 0-1 probability
  marketSensitivity: 'low' | 'medium' | 'high';
}

export interface ResourceRequirement {
  resourceType: ResourceType;
  peakDemand: number;
  avgDemand: number;
}

export interface ProjectConstraint {
  id: string;
  type: ConstraintType;
  hardOrSoft: HardOrSoft;
  description: string;
  projectId: string;
  penaltyPerDay?: number;
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  siteId: string;
  unitId: string;
  plannedStart: string; // ISO date
  plannedFinish: string; // ISO date
  durationDays: number;
  priorityIndex: number; // 0-100
  budget: number;
  regulatoryDeadline: string | null;
  interdependencies: string[]; // project IDs
  resourceRequirements: ResourceRequirement[];
  riskProfile: RiskProfile;
  constraints: ProjectConstraint[];
  marginImpactPerDay: number; // $ lost per day offline
  hseScore: number; // 0-100
  reliabilityScore: number; // 0-100
}

export interface ScheduleEntry {
  scenarioId: string;
  projectId: string;
  startDate: string;
  finishDate: string;
  p10Start: string;
  p50Start: string;
  p90Start: string;
  p10Finish: string;
  p50Finish: string;
  p90Finish: string;
}

export interface ResourceConflict {
  resourceType: ResourceType;
  date: string;
  demand: number;
  capacity: number;
  overloadBy: number;
  projects: string[];
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  createdBy: string;
  schedule: ScheduleEntry[];
}

export interface OptimizationResult {
  scenarioId: string;
  status: OptimizationStatus;
  runtimeSeconds: number;
  totalMarginImpact: number;
  resourceConflicts: ResourceConflict[];
  regulatoryViolations: number;
  objectiveValue: number;
}
