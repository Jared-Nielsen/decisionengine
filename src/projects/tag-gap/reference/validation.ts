import type { ValidationCriterion } from '@/projects/reference-types';

/**
 * Auditor-grade validation checklist for the Tag Gap Analyzer decision engine.
 *
 * Groups follow the standard reliability-audit framework:
 *   • Safety Compliance
 *   • Cost Accuracy
 *   • Coverage Accuracy
 *   • Data Completeness
 */
export const validation: ValidationCriterion[] = [
  // ────────────── Safety Compliance ──────────────

  {
    id: 'safety-no-mcore',
    group: 'Safety Compliance',
    title: 'No safety-critical tag ever assigned finalDecision === mcore',
    check:
      'For every TagGapResult where echoTag.safetyCritical === true, ' +
      'finalDecision must be instrumentation or skip — never mcore.',
    procedure:
      'Run groupMcore() on a dataset that includes at least one safety-critical, ' +
      'mcore-eligible, missing tag in a category that also contains ≥ 3 other ' +
      'mcore-eligible tags. Assert that the safety-critical tag\'s finalDecision ' +
      'remains instrumentation.',
    passCriteria:
      'Zero results where echoTag.safetyCritical === true && finalDecision === mcore ' +
      'across any analysis run.',
    sampleRequirement: 'At least one safety-critical tag in the test dataset.',
    confidence: 'Exact — no statistical tolerance. Any violation is a critical defect.',
    evidenceLocation: 'src/projects/tag-gap/lib/decisionEngine.ts:resolveRecommendation',
    signoffRole: 'Reliability Engineer',
  },

  // ────────────── Cost Accuracy ──────────────

  {
    id: 'mcore-cost-distribution-exact',
    group: 'Cost Accuracy',
    title: 'Sum of per-tag mcore costs in a group equals group mcoreCost.total (rounding-exact)',
    check:
      'For every McoreGroup, the sum of mcoreCost.total across all member TagGapResult ' +
      'entries must equal group.mcoreCost.total exactly (integer arithmetic, no floating-point gap).',
    procedure:
      'After groupMcore() runs, for each group: collect results where echoTag.id is in ' +
      'group.tagIds, sum their mcoreCost.total values, and compare against group.mcoreCost.total. ' +
      'The remainder-on-first-tag algorithm (floor division + remainder to index 0) must absorb ' +
      'any rounding.',
    passCriteria:
      'Σ per-tag mcoreCost.total === group.mcoreCost.total for every group (difference === 0).',
    sampleRequirement: 'At least one mcore group with 3–16 tags in the test run.',
    confidence: 'Exact integer match required.',
    evidenceLocation: 'src/projects/tag-gap/lib/decisionEngine.ts:groupMcore (remainder-distribution loop)',
    signoffRole: 'Financial Analyst',
  },

  {
    id: 'all-instr-gte-recommended',
    group: 'Cost Accuracy',
    title: 'totalInstrumentationCost ≥ recommendedApproachCost for every analyzed site',
    check:
      'The all-instrumentation baseline must always be greater than or equal to the mixed ' +
      'recommendation cost. If mcore groups fired, the mixed cost should be strictly lower.',
    procedure:
      'Call summarize() on the full TagGapResult[] for any site. ' +
      'Assert totalInstrumentationCost >= recommendedApproachCost. ' +
      'For sites with ≥ 1 mcore group, further assert totalInstrumentationCost > recommendedApproachCost.',
    passCriteria:
      'totalInstrumentationCost >= recommendedApproachCost for 100 % of analyzed sites. ' +
      'For sites with mcore groups: strict inequality (savings > 0).',
    sampleRequirement: 'At least two sites — one with mcore groups, one without.',
    confidence:
      'Should be a mathematical invariant. Any violation signals a logic error in groupMcore or summarize.',
    evidenceLocation: 'src/projects/tag-gap/lib/decisionEngine.ts:summarize',
    signoffRole: 'Financial Analyst',
  },

  // ────────────── Data Completeness ──────────────

  {
    id: 'echo-tags-keyword-completeness',
    group: 'Data Completeness',
    title: 'All 88 ECHO tags have a non-empty keywords array (≥ 3 entries)',
    check:
      'Every EchoTag in ECHO_TAGS must have keywords.length >= 3. ' +
      'A tag with fewer than 3 keywords cannot be reliably distinguished from similar tags ' +
      'and will produce false-positive matches.',
    procedure:
      'Import ECHO_TAGS from data/echoTags.ts. ' +
      'Assert ECHO_TAGS.length === 88. ' +
      'Assert every entry satisfies echoTag.keywords.length >= 3. ' +
      'Log any violating tag IDs for the library maintainer.',
    passCriteria:
      'ECHO_TAGS.length === 88 AND every tag has keywords.length >= 3 (zero violations).',
    sampleRequirement: 'Full static library — deterministic check.',
    confidence: 'Exact count required. Any missing or sparse tag is a library defect.',
    evidenceLocation: 'src/projects/tag-gap/data/echoTags.ts',
    signoffRole: 'Instrumentation Engineer',
  },
];
