import type {
  ForecastedAsset,
  ScenarioParams,
  ScenarioResult,
  YearlyForecast,
} from '../types';

const CURRENT_YEAR = 2026;
const INFLATION_RATE = 0.035;

function adjustCost(base: number, extraYears: number): number {
  return Math.round(base * Math.pow(1 + INFLATION_RATE, extraYears));
}

export function runScenario(
  forecasted: ForecastedAsset[],
  params: ScenarioParams,
  baselineTotalCapex5yr: number,
): ScenarioResult {
  let adjusted = forecasted.map((a) => ({ ...a }));

  if (params.type === 'extend') {
    const delta = params.adjustYears ?? 2;
    adjusted = forecasted.map((a) =>
      a.nonRefreshable
        ? a
        : {
            ...a,
            replacementYear: a.replacementYear + delta,
            replacementCost: adjustCost(a.replacementCost, delta),
          },
    );
  } else if (params.type === 'accelerate') {
    const delta = params.adjustYears ?? 2;
    adjusted = forecasted.map((a) =>
      a.nonRefreshable
        ? a
        : {
            ...a,
            replacementYear: Math.max(CURRENT_YEAR, a.replacementYear - delta),
            replacementCost: adjustCost(a.replacementCost, -delta),
          },
    );
  } else if (params.type === 'high-risk-only') {
    adjusted = forecasted.map((a) => ({
      ...a,
      replacementYear:
        a.criticality === 'critical' || a.criticality === 'high' ? a.replacementYear : 9999,
    }));
  } else if (params.type === 'vendor-consolidation') {
    const vendorsByType = new Map<string, Set<string>>();
    for (const a of forecasted) {
      if (!vendorsByType.has(a.type)) vendorsByType.set(a.type, new Set());
      vendorsByType.get(a.type)!.add(a.vendor);
    }
    const discount = 1 - (params.consolidationDiscount ?? 0.15);
    adjusted = forecasted.map((a) => {
      if (a.nonRefreshable) return a;
      const multi = (vendorsByType.get(a.type)?.size ?? 1) > 1;
      return {
        ...a,
        replacementCost: multi ? Math.round(a.replacementCost * discount) : a.replacementCost,
      };
    });
  }

  const totalAnnualOpex = forecasted.reduce((s, a) => s + a.maintenanceContractCost, 0);
  const years: YearlyForecast[] = [];
  const deferredAssets: ForecastedAsset[] = [];

  for (let i = 0; i < 5; i++) {
    const year = CURRENT_YEAR + i;
    let replacements = adjusted.filter((a) => a.replacementYear === year);

    if (params.type === 'budget-cap' && params.budgetCapPerYear) {
      const sorted = [...replacements].sort((a, b) => b.riskScore - a.riskScore);
      const approved: ForecastedAsset[] = [];
      let spent = 0;
      for (const asset of sorted) {
        if (spent + asset.replacementCost <= params.budgetCapPerYear) {
          approved.push(asset);
          spent += asset.replacementCost;
        } else {
          deferredAssets.push(asset);
        }
      }
      replacements = approved;
    }

    const capex = replacements.reduce((s, a) => s + a.replacementCost, 0);
    years.push({ year, capex, opex: totalAnnualOpex, replacements });
  }

  const totalCapex5yr = years.reduce((s, y) => s + y.capex, 0);

  return {
    params,
    years,
    totalCapex5yr,
    deferredAssets,
    capexVsBaseline: totalCapex5yr - baselineTotalCapex5yr,
  };
}
