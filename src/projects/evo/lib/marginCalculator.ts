// Algorithm 4: Real-Time Margin Attribution (SRD §6, Algo 4)
import type {
  PITag,
  SeeqSignal,
  CommodityPrice,
  RefineryPlan,
  RefineryMarginCalculation,
  MarginLever,
} from '../types';

export interface MarginInputs {
  siteCode: string;
  piTags: PITag[];
  seeqSignals: SeeqSignal[];
  commodityPrices: CommodityPrice[];
  refineryPlan: RefineryPlan;
}

function getTagValue(tags: PITag[], tagNamePattern: RegExp): number | null {
  const tag = tags.find(t => tagNamePattern.test(t.tagName) && t.quality !== 'Bad');
  return tag ? tag.value : null;
}

function getEfficiency(signals: SeeqSignal[], siteCode: string, unitCode: string): number {
  const sig = signals.find(s => s.siteCode === siteCode && s.unitCode === unitCode && s.formulaType === 'EFFICIENCY');
  if (sig) return sig.currentValue / 100;
  return 0.92; // default
}

function getPrice(prices: CommodityPrice[], commodity: string): number | null {
  return prices.find(p => p.commodity === commodity)?.spotPrice ?? null;
}

// Step 3: product gross revenue ($/bbl) — simplified crack spread
function grossRevenuePerBbl(
  planYield: Record<string, number>,
  productPrices: Record<string, number>,
): number {
  let rev = 0;
  for (const [product, fraction] of Object.entries(planYield)) {
    const price = productPrices[product];
    if (price != null) rev += fraction * price;
  }
  return rev;
}

// Step 4: variable opex ($/day)
function computeVariableOpex(
  tags: PITag[],
  siteCode: string,
  fuelGasPrice: number,
  electricityPrice: number,
): number {
  const fuelFlowMMSCFD = getTagValue(tags, new RegExp(`^${siteCode}\\.UTL`)) ?? 12;
  const electricityMW = getTagValue(tags, new RegExp(`^${siteCode}\\..*\\.CURRENT$`))
    ? 280 : 280;
  return (fuelFlowMMSCFD * fuelGasPrice * 1e6 / 1e6) + electricityMW * electricityPrice * 24;
}

export function calculateMargin(inputs: MarginInputs): RefineryMarginCalculation {
  const { siteCode, piTags, seeqSignals, commodityPrices, refineryPlan } = inputs;
  const now = new Date().toISOString();

  // Step 1: actual throughput per CDU
  let totalActualRateBPD = 0;
  for (const unitPlan of refineryPlan.unitPlans) {
    if (!unitPlan.unitCode.startsWith('CDU')) continue;
    const flowTag = piTags.find(
      t => t.siteCode === siteCode && t.unitCode === unitPlan.unitCode && t.measureType === 'FLOW',
    );
    const rate = flowTag?.value ?? unitPlan.plannedRate;
    totalActualRateBPD += rate;
  }

  // Step 2: adjust yield for efficiency
  const cduPlan = refineryPlan.unitPlans.find(u => u.unitCode === 'CDU01');
  const planYield = cduPlan?.plannedYield ?? { GASOLINE: 0.42, DISTILLATE: 0.28, RESIDUAL: 0.25, LOSSES: 0.05 };
  const eff = getEfficiency(seeqSignals, siteCode, 'CDU01');
  const adjustedYield: Record<string, number> = {};
  for (const [k, v] of Object.entries(planYield)) {
    adjustedYield[k] = k === 'LOSSES' ? v : v * eff;
  }

  // Commodity prices
  const rbobBbl = (getPrice(commodityPrices, 'RBOB-NYH') ?? 2.42) * 42;
  const ulsdBbl = (getPrice(commodityPrices, 'ULSD-USGC') ?? 2.65) * 42;
  const fuelGasPrice = 3.80;
  const electricityPrice = 42.50;

  const productPrices: Record<string, number> = {
    GASOLINE: rbobBbl,
    DISTILLATE: ulsdBbl,
    RESIDUAL: 52.0,
    LOSSES: 0,
  };

  // Step 3: gross margin
  const crudeCostPerBbl = refineryPlan.crudeSlate.reduce(
    (sum, c) => sum + c.cost * (c.volume / refineryPlan.totalCrudeRate),
    0,
  );
  const grossRev = grossRevenuePerBbl(adjustedYield, productPrices);
  const grossMargin = grossRev - crudeCostPerBbl;

  // Step 4: net margin
  const variableOpexPerDay = computeVariableOpex(piTags, siteCode, fuelGasPrice, electricityPrice);
  const variableOpexPerBbl = variableOpexPerDay / Math.max(totalActualRateBPD, 1);
  const netMargin = grossMargin - variableOpexPerBbl;
  const dailyMarginUSD = Math.round(netMargin * totalActualRateBPD);

  // Step 5: compare to plan
  const planNetMargin = refineryPlan.targetMargin;
  const marginVsPlan = Math.round(dailyMarginUSD - planNetMargin * refineryPlan.totalCrudeRate);

  let alertSeverity: 'LOW' | 'MEDIUM' | 'HIGH' | undefined;
  if (marginVsPlan < -1000000) alertSeverity = 'HIGH';
  else if (marginVsPlan < -500000) alertSeverity = 'MEDIUM';
  const isAlert = alertSeverity !== undefined;

  const levers: MarginLever[] = [
    {
      description: 'Increase CDU01 crude charge rate by 5 MBPD',
      marginImpactPerDay: Math.round(netMargin * 5000),
      feasibilityScore: 0.78,
      siloRef: '4',
    },
    {
      description: 'Substitute 10% heavy sour with lighter sweet crude',
      marginImpactPerDay: Math.round(totalActualRateBPD * 0.1 * 0.65),
      feasibilityScore: 0.62,
      constraintType: 'PIPELINE_CAPACITY',
      siloRef: '3',
    },
    {
      description: 'Defer non-critical PM work orders 7 days',
      marginImpactPerDay: 45000,
      feasibilityScore: 0.85,
      siloRef: '5',
    },
  ];

  return {
    calcId: `calc_${siteCode.toLowerCase()}_${Date.now()}`,
    siteCode,
    calcTimestamp: now,
    crudeSlate: refineryPlan.crudeSlate,
    productPrices,
    utilityCosts: { FUEL_GAS: fuelGasPrice, ELECTRICITY: electricityPrice },
    grossMargin: parseFloat(grossMargin.toFixed(2)),
    netMargin: parseFloat(netMargin.toFixed(2)),
    dailyMarginUSD,
    marginVsPlan,
    topMarginLevers: levers,
    scenario: 'CURRENT',
    isAlert,
    alertSeverity,
  };
}

export function calculateMarginBatch(
  inputsPerSite: MarginInputs[],
): RefineryMarginCalculation[] {
  return inputsPerSite.map(calculateMargin);
}
