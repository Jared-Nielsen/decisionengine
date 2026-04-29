import type { EchoTag, TagGapResult, MatchStatus, Recommendation, McoreGroup, CostEstimate, McoreInfrastructureCosts } from '../types';
import { instrumentCost, mcoreGroupCost, MCORE_TRIGGER_COUNT } from '../data/costModel';
import { statusFromScore } from './tagMatcher';

const NULL_COST: CostEstimate = { equipment: 0, installation: 0, engineering: 0, total: 0 };

function resolveRecommendation(
  echoTag: EchoTag,
  status: MatchStatus,
): { recommendation: Recommendation; reason: string; confidence: number } {
  if (status === 'matched') {
    return { recommendation: 'skip', reason: 'Tag confirmed in DCS/SCADA', confidence: 95 };
  }
  if (status === 'fuzzy_match') {
    return {
      recommendation: 'skip',
      reason: 'Likely present — confirm tag name mapping with site engineer before proceeding',
      confidence: 65,
    };
  }

  // Tag is missing
  if (echoTag.priority === 'optional') {
    return { recommendation: 'skip', reason: 'Optional tag — not required for optimal operation', confidence: 92 };
  }
  if (echoTag.priority === 'nice_to_have') {
    return {
      recommendation: 'instrumentation',
      reason: 'Nice-to-have tag missing — schedule instrumentation during next maintenance window',
      confidence: 80,
    };
  }

  // Must-have tag missing
  if (echoTag.safetyCritical) {
    return {
      recommendation: 'instrumentation',
      reason: 'Safety-critical tag — hardwired instrumentation required (mcore not applicable)',
      confidence: 98,
    };
  }
  if (!echoTag.mcoreEligible) {
    return {
      recommendation: 'instrumentation',
      reason: 'Instrument type not compatible with wireless mcore acquisition',
      confidence: 93,
    };
  }

  // Eligible for either path — grouping logic decides in groupMcore()
  return {
    recommendation: 'instrumentation',
    reason: 'Must-have tag missing — individual instrumentation recommended (re-evaluate if 3+ tags missing in same area)',
    confidence: 85,
  };
}

export function buildGapResults(
  echoTags: EchoTag[],
  matchMap: Map<string, { siteTag: { tagName: string }; score: number }>,
): TagGapResult[] {
  return echoTags.map((echoTag) => {
    const hit = matchMap.get(echoTag.id);
    const score = hit?.score ?? 0;
    const status = hit ? statusFromScore(score) : 'missing';
    const { recommendation, reason, confidence } = resolveRecommendation(echoTag, status);

    const instrCost = status === 'missing' && recommendation !== 'skip'
      ? instrumentCost(echoTag.instrumentType)
      : null;

    return {
      echoTag,
      status,
      matchedSiteTagName: hit?.siteTag.tagName,
      matchConfidence: score,
      recommendation,
      instrumentationCost: instrCost,
      mcoreCost: null, // assigned in groupMcore
      finalDecision: recommendation,
      decisionReason: reason,
      decisionConfidence: confidence,
    };
  });
}

// Groups missing, mcore-eligible must-have tags by category.
// When a group reaches MCORE_TRIGGER_COUNT, compares cost and may switch to mcore.
export function groupMcore(results: TagGapResult[], infra?: McoreInfrastructureCosts): {
  updated: TagGapResult[];
  groups: McoreGroup[];
} {
  const byCategory = new Map<string, TagGapResult[]>();

  for (const r of results) {
    if (
      r.status === 'missing' &&
      r.echoTag.priority === 'must_have' &&
      r.echoTag.mcoreEligible &&
      !r.echoTag.safetyCritical
    ) {
      const cat = r.echoTag.category;
      if (!byCategory.has(cat)) byCategory.set(cat, []);
      byCategory.get(cat)!.push(r);
    }
  }

  const groups: McoreGroup[] = [];
  const updatedMap = new Map(results.map((r) => [r.echoTag.id, { ...r }]));

  let groupIdx = 0;
  for (const [area, areaResults] of byCategory) {
    if (areaResults.length < MCORE_TRIGGER_COUNT) continue;

    const totalIndividual = areaResults.reduce(
      (sum, r) => sum + (r.instrumentationCost?.total ?? 0),
      0,
    );
    const { unitSize, cost: mCoreCost, infraCost } = mcoreGroupCost(areaResults.length, infra);

    if (mCoreCost.total < totalIndividual * 0.9) {
      // mcore is meaningfully cheaper — recommend it for the whole group
      const group: McoreGroup = {
        id: `MCORE_GRP_${groupIdx++}`,
        area,
        tagIds: areaResults.map((r) => r.echoTag.id),
        unitSize,
        mcoreCost: mCoreCost,
        individualCost: totalIndividual,
        savings: totalIndividual - mCoreCost.total,
        infraCost,
      };
      groups.push(group);

      // Distribute mcore cost evenly; assign the rounding remainder to the first tag
      // so that the per-tag totals always sum back to exactly mCoreCost.total.
      const n = areaResults.length;
      const baseEq  = Math.floor(mCoreCost.equipment    / n);
      const baseIn  = Math.floor(mCoreCost.installation / n);
      const baseEng = Math.floor(mCoreCost.engineering  / n);
      const baseTot = Math.floor(mCoreCost.total        / n);
      const remEq   = mCoreCost.equipment    - baseEq  * n;
      const remIn   = mCoreCost.installation - baseIn  * n;
      const remEng  = mCoreCost.engineering  - baseEng * n;
      const remTot  = mCoreCost.total        - baseTot * n;
      for (let i = 0; i < areaResults.length; i++) {
        const entry = updatedMap.get(areaResults[i].echoTag.id)!;
        const isFirst = i === 0;
        const perTagCost: CostEstimate = {
          equipment:    baseEq  + (isFirst ? remEq  : 0),
          installation: baseIn  + (isFirst ? remIn  : 0),
          engineering:  baseEng + (isFirst ? remEng : 0),
          total:        baseTot + (isFirst ? remTot : 0),
        };
        entry.finalDecision = 'mcore';
        entry.mcoreCost = perTagCost;
        entry.decisionReason = `Part of mcore group "${area}" — saves $${group.savings.toLocaleString()} vs individual instruments`;
        entry.decisionConfidence = 88;
      }
    }
  }

  return { updated: [...updatedMap.values()], groups };
}

export function summarize(results: TagGapResult[]) {
  const mustHaveTotal = results.filter((r) => r.echoTag.priority === 'must_have').length;
  const mustHaveMissing = results.filter(
    (r) => r.echoTag.priority === 'must_have' && r.status === 'missing',
  ).length;

  // All-instrumentation scenario: every missing non-skip tag gets its own instrument.
  const totalInstrumentationCost = results.reduce((sum, r) => {
    return r.instrumentationCost ? sum + r.instrumentationCost.total : sum;
  }, 0);

  // Recommended mixed approach: instrumentation-path tags + mcore group costs.
  const recommendedInstrCost = results.reduce((sum, r) => {
    return r.finalDecision === 'instrumentation' && r.instrumentationCost
      ? sum + r.instrumentationCost.total
      : sum;
  }, 0);
  const totalMcoreApproachCost = results.reduce((sum, r) => {
    return r.finalDecision === 'mcore' && r.mcoreCost
      ? sum + r.mcoreCost.total
      : sum;
  }, 0);

  return {
    mustHaveTotal,
    mustHaveMissing,
    totalInstrumentationCost,
    totalMcoreApproachCost,
    recommendedApproachCost: recommendedInstrCost + totalMcoreApproachCost,
  };
}

export { NULL_COST };
