export type AssetClass = 'IT' | 'OT';

export type AssetType =
  | 'firewall'
  | 'switch'
  | 'router'
  | 'server'
  | 'storage'
  | 'plc'
  | 'rtu'
  | 'industrial-switch'
  | 'sensor'
  | 'hmi';

export type CriticalityRating = 'low' | 'medium' | 'high' | 'critical';
export type LifecycleStatus = 'healthy' | 'approaching' | 'eol-imminent' | 'eol' | 'non-refreshable';
export type LocationType = 'onshore' | 'offshore' | 'corporate';
export type RiskExposure = 'internet-facing' | 'ot-critical' | 'internal' | 'isolated';
export type VulnSeverity = 'none' | 'low' | 'medium' | 'high' | 'critical';

export interface Asset {
  id: string;
  name: string;
  assetClass: AssetClass;
  type: AssetType;
  vendor: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  installDate: string;
  warrantyExpiration: string;
  eolDate: string;
  eosDate: string;
  refreshPolicyYears: number;
  purchasePrice: number;
  maintenanceContractCost: number;
  criticality: CriticalityRating;
  riskExposure: RiskExposure;
  location: string;
  locationType: LocationType;
  region: string;
  nonRefreshable?: boolean;
  vulnerabilitySeverity?: VulnSeverity;
  complianceRequired?: boolean;
}

export interface ForecastedAsset extends Asset {
  ageYears: number;
  yearsToEol: number;
  yearsToEos: number;
  replacementYear: number;
  replacementCost: number;
  lifecycleStatus: LifecycleStatus;
  riskScore: number;
}

export interface YearlyForecast {
  year: number;
  capex: number;
  opex: number;
  replacements: ForecastedAsset[];
}

export interface ForecastResult {
  baseline: YearlyForecast[];
  assetsAtRisk: ForecastedAsset[];
  assetsEol: ForecastedAsset[];
  totalCapex1yr: number;
  totalCapex3yr: number;
  totalCapex5yr: number;
  totalAnnualOpex: number;
}

export type ScenarioType =
  | 'baseline'
  | 'extend'
  | 'accelerate'
  | 'high-risk-only'
  | 'budget-cap'
  | 'vendor-consolidation';

export interface ScenarioParams {
  type: ScenarioType;
  adjustYears?: number;
  budgetCapPerYear?: number;
  consolidationDiscount?: number;
}

export interface ScenarioResult {
  params: ScenarioParams;
  years: YearlyForecast[];
  totalCapex5yr: number;
  deferredAssets: ForecastedAsset[];
  capexVsBaseline: number;
}
