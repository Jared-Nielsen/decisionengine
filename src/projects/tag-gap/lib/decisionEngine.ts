import type { EchoTag, TagGapResult, MatchStatus, Recommendation, McoreGroup, CostEstimate } from '../types';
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
export function groupMcore(results: TagGapResult[]): {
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
    const { unitSize, cost: mCoreCost } = mcoreGroupCost(areaResults.length);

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
      };
      groups.push(group);

      const perTagCost: CostEstimate = {
        equipment: Math.round(mCoreCost.equipment / areaResults.length),
        installation: Math.round(mCoreCost.installation / areaResults.length),
        engineering: Math.round(mCoreCost.engineering / areaResults.length),
        total: Math.round(mCoreCost.total / areaResults.length),
      };
      for (const r of areaResults) {
        const entry = updatedMap.get(r.echoTag.id)!;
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

  const totalInstrCost = results.reduce((sum, r) => {
    if (r.finalDecision === 'instrumentation' && r.instrumentationCost) {
      return sum + r.instrumentationCost.total;
    }
    return sum;
  }, 0);

  const totalMcoreCost = results.reduce((sum, r) => {
    if (r.finalDecision === 'mcore' && r.mcoreCost) {
      return sum + r.mcoreCost.total;
    }
    return sum;
  }, 0);

  return {
    mustHaveTotal,
    mustHaveMissing,
    totalInstrumentationCost: totalInstrCost,
    totalMcoreApproachCost: totalMcoreCost,
    recommendedApproachCost: totalInstrCost + totalMcoreCost,
  };
}

export { NULL_COST };
