import type {
  Asset,
  ForecastedAsset,
  ForecastResult,
  LifecycleStatus,
  YearlyForecast,
} from '../types';

const TODAY = new Date('2026-04-28');
const CURRENT_YEAR = 2026;
const INFLATION_RATE = 0.035;

function daysBetween(a: Date, b: Date): number {
  return (b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24);
}

function ageInYears(installDate: string): number {
  return daysBetween(new Date(installDate), TODAY) / 365.25;
}

function yearsUntil(dateStr: string): number {
  return daysBetween(TODAY, new Date(dateStr)) / 365.25;
}

function inflatedCost(base: number, fromYear: number, toYear: number): number {
  const n = Math.max(0, toYear - fromYear);
  return Math.round(base * Math.pow(1 + INFLATION_RATE, n));
}

function calcLifecycleStatus(yearsToEos: number, nonRefreshable?: boolean): LifecycleStatus {
  if (nonRefreshable) return 'non-refreshable';
  if (yearsToEos <= 0) return 'eol';
  if (yearsToEos <= 1) return 'eol-imminent';
  if (yearsToEos <= 2) return 'approaching';
  return 'healthy';
}

function calcRiskScore(a: Asset, yearsToEos: number): number {
  let score = 0;
  if (yearsToEos <= 0) score += 40;
  else if (yearsToEos <= 1) score += 30;
  else if (yearsToEos <= 2) score += 20;
  else if (yearsToEos <= 3) score += 10;

  const critMap: Record<string, number> = { low: 5, medium: 10, high: 20, critical: 25 };
  score += critMap[a.criticality] ?? 0;

  const expMap: Record<string, number> = {
    'internet-facing': 20,
    'ot-critical': 18,
    internal: 8,
    isolated: 2,
  };
  score += expMap[a.riskExposure] ?? 0;

  const vulnMap: Record<string, number> = { none: 0, low: 3, medium: 7, high: 12, critical: 15 };
  score += vulnMap[a.vulnerabilitySeverity ?? 'none'] ?? 0;

  if (a.complianceRequired) score += 5;
  return Math.min(score, 100);
}

export function forecastAssets(assets: Asset[]): ForecastedAsset[] {
  return assets.map((a) => {
    const age = ageInYears(a.installDate);
    const toEol = yearsUntil(a.eolDate);
    const toEos = yearsUntil(a.eosDate);

    const purchaseYear = new Date(a.purchaseDate).getFullYear();
    const installYear = new Date(a.installDate).getFullYear();
    const eosYear = new Date(a.eosDate).getFullYear();
    const policyYear = installYear + a.refreshPolicyYears;

    const rawYear = Math.min(policyYear, eosYear);
    const replacementYear = a.nonRefreshable ? 9999 : Math.max(rawYear, CURRENT_YEAR);
    const replacementCost = a.nonRefreshable
      ? 0
      : inflatedCost(a.purchasePrice, purchaseYear, replacementYear);

    return {
      ...a,
      ageYears: age,
      yearsToEol: toEol,
      yearsToEos: toEos,
      replacementYear,
      replacementCost,
      lifecycleStatus: calcLifecycleStatus(toEos, a.nonRefreshable),
      riskScore: calcRiskScore(a, toEos),
    };
  });
}

export function buildForecast(forecasted: ForecastedAsset[]): ForecastResult {
  const totalAnnualOpex = forecasted.reduce((s, a) => s + a.maintenanceContractCost, 0);
  const years: YearlyForecast[] = [];

  for (let i = 0; i < 5; i++) {
    const year = CURRENT_YEAR + i;
    const replacements = forecasted.filter((a) => a.replacementYear === year);
    const capex = replacements.reduce((s, a) => s + a.replacementCost, 0);
    years.push({ year, capex, opex: totalAnnualOpex, replacements });
  }

  const assetsEol = forecasted
    .filter((a) => a.lifecycleStatus === 'eol')
    .sort((a, b) => b.riskScore - a.riskScore);

  const assetsAtRisk = forecasted
    .filter((a) => a.lifecycleStatus === 'eol-imminent')
    .sort((a, b) => b.riskScore - a.riskScore);

  return {
    baseline: years,
    assetsEol,
    assetsAtRisk,
    totalCapex1yr: years[0]?.capex ?? 0,
    totalCapex3yr: years.slice(0, 3).reduce((s, y) => s + y.capex, 0),
    totalCapex5yr: years.reduce((s, y) => s + y.capex, 0),
    totalAnnualOpex,
  };
}
