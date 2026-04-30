// Catalog barrel — populated by per-app formula files.
// Each app contributes a `VizFormulaSet[]` keyed by `<app>:<viz>` ids.
import type { VizFormulaSet } from '../types';

import { refineryLpFormulas } from './refinery-lp';
import { poolingBlendFormulas } from './pooling-blend';
import { multiPeriodFormulas } from './multi-period';
import { yieldMinlpFormulas } from './yield-minlp';
import { hydrogenNetworkFormulas } from './hydrogen-network';
import { henCleaningFormulas } from './hen-cleaning';
import { crudeStochasticFormulas } from './crude-stochastic';
import { marginMonteCarloFormulas } from './margin-montecarlo';
import { rlSetpointFormulas } from './rl-setpoint';
import { multiSiteDecompFormulas } from './multi-site-decomp';
import { intelligenceVizFormulas } from './intelligence-viz';
import { marginIntelligenceFormulas } from './margin-intelligence';
import { feedstockIntelligenceFormulas } from './feedstock-intelligence';
import { turnaroundCapexFormulas } from './turnaround-capex';
import { satelliteViewFormulas } from './satellite-view';
import { analyticsFormulas } from './analytics';
import { leanBusinessCaseFormulas } from './project/lean-business-case';
import { solutionIntentFormulas } from './project/solution-intent';
import { solutionVisionFormulas } from './project/solution-vision';
import { solutionRoadmapFormulas } from './project/solution-roadmap';
import { executiveApprovalHubFormulas } from './project/executive-approval-hub';

export const VIZ_FORMULAS: VizFormulaSet[] = [
  ...refineryLpFormulas,
  ...poolingBlendFormulas,
  ...multiPeriodFormulas,
  ...yieldMinlpFormulas,
  ...hydrogenNetworkFormulas,
  ...henCleaningFormulas,
  ...crudeStochasticFormulas,
  ...marginMonteCarloFormulas,
  ...rlSetpointFormulas,
  ...multiSiteDecompFormulas,
  ...intelligenceVizFormulas,
  ...marginIntelligenceFormulas,
  ...feedstockIntelligenceFormulas,
  ...turnaroundCapexFormulas,
  ...satelliteViewFormulas,
  ...analyticsFormulas,
  ...leanBusinessCaseFormulas,
  ...solutionIntentFormulas,
  ...solutionVisionFormulas,
  ...solutionRoadmapFormulas,
  ...executiveApprovalHubFormulas,
];

export function findVizFormulas(vizId: string): VizFormulaSet | undefined {
  return VIZ_FORMULAS.find((v) => v.vizId === vizId);
}
