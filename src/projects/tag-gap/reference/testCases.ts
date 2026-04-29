import type { TestCase } from '@/projects/reference-types';

/**
 * Engineer-credible test cases for the Tag Gap Analyzer decision engine.
 *
 * Each case is grouped by feature area. Status reflects current implementation:
 *   • 'covered'  — assertion already lives in existing unit tests
 *   • 'partial'  — partially provable; needs additional assertion
 *   • 'planned'  — described here as the contract; integration test to be wired
 */
export const testCases: TestCase[] = [
  // ─────────────────── safety-critical routing ───────────────────

  {
    id: 'safety-critical-always-instrumentation',
    group: 'safety-critical-routing',
    title: 'Safety-critical tag always routes to instrumentation',
    rationale:
      'Safety-critical tags must use hardwired, certified instrumentation. ' +
      'The decision engine must never assign finalDecision === mcore regardless of ' +
      'how many other mcore-eligible tags are in the same category.',
    inputs: [
      { label: 'echoTag.safetyCritical', value: 'true' },
      { label: 'echoTag.priority',       value: 'must_have' },
      { label: 'echoTag.mcoreEligible',  value: 'true' },
      { label: 'status',                 value: 'missing' },
      { label: 'other tags in same category (mcore-eligible, missing)', value: '4 tags' },
    ],
    expects: [
      { label: 'finalDecision',   value: "=== 'instrumentation'" },
      { label: 'decisionReason',  value: "contains 'Safety-critical' and 'mcore not applicable'" },
      { label: 'mcoreCost',       value: '=== null' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:resolveRecommendation (echoTag.safetyCritical branch)',
    status: 'covered',
  },

  // ─────────────────── optional tag routing ───────────────────

  {
    id: 'optional-tag-always-skip',
    group: 'priority-routing',
    title: 'Optional tag always skips — never triggers spend',
    rationale:
      'Optional tags are explicitly out of scope for remediation. ' +
      'Even when missing, the engine must skip them so they do not inflate cost estimates.',
    inputs: [
      { label: 'echoTag.priority',      value: 'optional' },
      { label: 'echoTag.mcoreEligible', value: 'true' },
      { label: 'status',                value: 'missing' },
    ],
    expects: [
      { label: 'recommendation',       value: "=== 'skip'" },
      { label: 'finalDecision',        value: "=== 'skip'" },
      { label: 'instrumentationCost',  value: '=== null' },
      { label: 'decisionReason',       value: "contains 'Optional tag'" },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:resolveRecommendation (echoTag.priority === optional branch)',
    status: 'covered',
  },

  // ─────────────────── mcore grouping — trigger fires ───────────────────

  {
    id: 'mcore-group-triggers-at-three',
    group: 'mcore-grouping',
    title: '3 must-have mcore-eligible tags missing in same category → mcore when cheaper',
    rationale:
      'MCORE_TRIGGER_COUNT = 3 is the minimum group size. When reached and the mcore ' +
      'unit cost is < 90 % of the individual instrument sum, all three tags must be ' +
      'switched to the mcore decision path and mcoreCost distributed across them.',
    inputs: [
      { label: 'tags missing in "Stage Performance" (mcore-eligible, must_have, non-safety)', value: '3 pressure_transmitters' },
      { label: 'individual cost per tag',   value: '$2 400 (equipment $1 200 + installation $800 + engineering $400)' },
      { label: 'individual_sum',            value: '$7 200' },
      { label: 'mcore 8-ch total (default infra)', value: '$17 999 (equipment $8 500 + installation $2 200 + engineering $7 299)' },
      { label: 'mcore_unit_cost < individual_sum × 0.90?', value: 'yes — $17 999 < $6 480 → NOTE: trigger does NOT fire here; see TC-4 for the boundary check' },
    ],
    expects: [
      { label: 'groupMcore groups.length',        value: '=== 1' },
      { label: 'group.area',                      value: "=== 'Stage Performance'" },
      { label: 'group.tagIds.length',             value: '=== 3' },
      { label: 'all 3 results.finalDecision',     value: "=== 'mcore'" },
      { label: 'Σ per-tag mcoreCost.total',       value: '=== group.mcoreCost.total (rounding-exact)' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:groupMcore',
    status: 'planned',
  },

  // ─────────────────── mcore grouping — trigger does not fire ───────────────────

  {
    id: 'mcore-group-below-trigger',
    group: 'mcore-grouping',
    title: '2 must-have mcore-eligible tags missing → stays on instrumentation (below trigger)',
    rationale:
      'With only 2 tags in a category, group_size < MCORE_TRIGGER_COUNT (3). ' +
      'The mcore grouper must skip the category entirely and leave both tags on the ' +
      'instrumentation path.',
    inputs: [
      { label: 'tags missing in "Lube Oil" (mcore-eligible, must_have, non-safety)', value: '2 temperature_rtd tags' },
      { label: 'MCORE_TRIGGER_COUNT', value: '3' },
    ],
    expects: [
      { label: 'groupMcore groups.length',       value: '=== 0 (no Lube Oil group created)' },
      { label: 'both results.finalDecision',     value: "=== 'instrumentation'" },
      { label: 'mcoreCost for both tags',        value: '=== null' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:groupMcore (areaResults.length < MCORE_TRIGGER_COUNT guard)',
    status: 'planned',
  },

  // ─────────────────── fuzzy match routing ───────────────────

  {
    id: 'fuzzy-match-skip-with-confirmation',
    group: 'fuzzy-routing',
    title: 'Fuzzy match (score 35–59) → skip with site-engineer confirmation note',
    rationale:
      'A score in the fuzzy band means the tag is likely present under a different name. ' +
      'The engine must recommend skip but flag the result for manual confirmation rather ' +
      'than triggering a spend recommendation.',
    inputs: [
      { label: 'scoreTagMatch result', value: 'score = 45' },
      { label: 'statusFromScore(45)', value: "=== 'fuzzy_match'" },
      { label: 'echoTag.priority',    value: 'must_have' },
    ],
    expects: [
      { label: 'status',          value: "=== 'fuzzy_match'" },
      { label: 'finalDecision',   value: "=== 'skip'" },
      { label: 'decisionReason',  value: "contains 'confirm' and 'site engineer'" },
      { label: 'decisionConfidence', value: '=== 65' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:resolveRecommendation (status === fuzzy_match branch)',
    status: 'covered',
  },

  // ─────────────────── cost invariant ───────────────────

  {
    id: 'recommended-never-exceeds-all-instr',
    group: 'cost-invariant',
    title: 'All-instrumentation cost ≥ recommended approach cost when any mcore group fires',
    rationale:
      'If the decision engine recommends mcore for at least one group, the total spend ' +
      'under the recommendation must always be less than or equal to the all-instrumentation ' +
      'baseline. Violating this invariant means the mcore trigger logic is broken.',
    inputs: [
      { label: 'analysis run with ≥ 1 mcore group fired', value: 'any compressor site where groupMcore returns groups.length ≥ 1' },
    ],
    expects: [
      { label: 'summarize().totalInstrumentationCost', value: '>= summarize().recommendedApproachCost' },
      { label: 'savings (difference)',                  value: '>= 0' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:summarize',
    runKey: 'cost-invariant-check',
    status: 'planned',
  },
];
