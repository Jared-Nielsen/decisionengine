import type { Formula } from '@/projects/reference-types';

/**
 * Engineering math used by the Tag Gap Analyzer decision engine.
 *
 * Each entry is grouped under a `section` that matches the sub-left-nav
 * groupings on the Formulas reference page:
 *   - "Tag Matching"
 *   - "Decision Logic"
 *   - "Cost Estimation"
 *   - "Coverage"
 *
 * Implementations live in `lib/tagMatcher.ts`, `lib/decisionEngine.ts`, and
 * `data/costModel.ts`.
 */
export const formulas: Formula[] = [
  // ────────────────────────── Tag Matching ──────────────────────────

  {
    id: 'tag-match-score',
    section: 'Tag Matching',
    title: 'Tag Match Score',
    summary:
      'Computes a 0–100 score for how well a site tag name (and optional description) ' +
      'matches an ECHO tag\'s keyword list. Each keyword is tested with a word-boundary ' +
      'regex so that short tokens like "S1" cannot fire inside longer tokens like "SUCTION".',
    expression: [
      { text: 'score', kind: 'var', meaning: 'Match quality, 0–100.' },
      { text: '=', kind: 'op' },
      { text: 'round', kind: 'fn', meaning: 'Rounds to nearest integer.' },
      { text: '(', kind: 'paren' },
      { text: 'matched_keywords', kind: 'var', meaning: 'Count of ECHO keywords that fired against the site tag.' },
      { text: '/', kind: 'op' },
      { text: 'total_keywords', kind: 'var', meaning: 'Total keyword count for this ECHO tag.' },
      { text: '×', kind: 'op' },
      { text: '100', kind: 'const' },
      { text: ')', kind: 'paren' },
    ],
    symbols: [
      { symbol: 'score',            description: 'Match score (0..100). Thresholds: ≥60 matched, 35–59 fuzzy, <35 missing.', unit: '0..100', source: 'lib/tagMatcher.ts:statusFromScore' },
      { symbol: 'matched_keywords', description: 'Number of ECHO keyword tokens found in the normalised site tag name + description.', source: 'lib/tagMatcher.ts:scoreTagMatch' },
      { symbol: 'total_keywords',   description: 'Length of the echoTag.keywords array.', source: 'data/echoTags.ts' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/tagMatcher.ts:scoreTagMatch',
  },

  {
    id: 'match-status-thresholds',
    section: 'Tag Matching',
    title: 'Match Status Thresholds',
    summary:
      'Classifies a raw match score into one of three statuses. ' +
      '"matched" means the site already has this measurement. ' +
      '"fuzzy_match" means a likely synonym — the site engineer must confirm. ' +
      '"missing" triggers gap analysis.',
    expression: [
      { text: 'status', kind: 'var', meaning: 'matched | fuzzy_match | missing' },
      { text: '=', kind: 'op' },
      { text: 'matched', kind: 'const', meaning: 'score ≥ 60' },
      { text: 'if', kind: 'plain' },
      { text: 'score', kind: 'var' },
      { text: '≥', kind: 'op' },
      { text: '60', kind: 'const' },
      { text: ',', kind: 'plain' },
      { text: 'fuzzy_match', kind: 'const', meaning: '35 ≤ score < 60' },
      { text: 'if', kind: 'plain' },
      { text: '35', kind: 'const' },
      { text: '≤', kind: 'op' },
      { text: 'score', kind: 'var' },
      { text: '<', kind: 'op' },
      { text: '60', kind: 'const' },
      { text: ',', kind: 'plain' },
      { text: 'missing', kind: 'const', meaning: 'score < 35' },
      { text: 'otherwise', kind: 'plain' },
    ],
    symbols: [
      { symbol: 'score',  description: 'Raw keyword match score.', unit: '0..100' },
      { symbol: 'status', description: 'Tag match classification used by the decision engine.', source: 'lib/tagMatcher.ts:statusFromScore' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/tagMatcher.ts:statusFromScore',
  },

  // ────────────────────────── Decision Logic ──────────────────────────

  {
    id: 'mcore-trigger',
    section: 'Decision Logic',
    title: 'mcore Trigger Condition',
    summary:
      'A category qualifies for mcore when the group contains at least ' +
      'MCORE_TRIGGER_COUNT (3) missing, must-have, mcore-eligible, non-safety-critical tags ' +
      'AND the mcore unit cost is meaningfully less than the sum of individual instrument costs. ' +
      '"Meaningfully less" is defined as < 90 % of the individual sum.',
    expression: [
      { text: 'use_mcore', kind: 'var', meaning: 'Boolean — switch group to mcore path.' },
      { text: '=', kind: 'op' },
      { text: '(', kind: 'paren' },
      { text: 'group_size', kind: 'var', meaning: 'Number of qualifying tags in the category.' },
      { text: '≥', kind: 'op' },
      { text: 'MCORE_TRIGGER_COUNT', kind: 'const', meaning: 'Minimum group size = 3 (data/costModel.ts).' },
      { text: ')', kind: 'paren' },
      { text: '∧', kind: 'op', meaning: 'logical AND' },
      { text: '(', kind: 'paren' },
      { text: 'mcore_unit_cost', kind: 'var', meaning: 'Total mcore group cost from mcoreGroupCost().' },
      { text: '<', kind: 'op' },
      { text: 'individual_sum', kind: 'var', meaning: 'Σ instrumentationCost.total for all tags in the group.' },
      { text: '×', kind: 'op' },
      { text: '0.90', kind: 'const', meaning: '10 % savings threshold.' },
      { text: ')', kind: 'paren' },
    ],
    symbols: [
      { symbol: 'group_size',         description: 'Count of missing must-have mcore-eligible non-safety tags in the same category.', source: 'lib/decisionEngine.ts:groupMcore' },
      { symbol: 'MCORE_TRIGGER_COUNT', description: 'Minimum group size before mcore is considered. Hard-coded to 3.', source: 'data/costModel.ts:MCORE_TRIGGER_COUNT' },
      { symbol: 'mcore_unit_cost',    description: 'Total cost of the mcore unit including equipment, installation, engineering, DCS integration, and infrastructure.', unit: '$', source: 'data/costModel.ts:mcoreGroupCost' },
      { symbol: 'individual_sum',     description: 'Sum of individual per-tag instrumentation costs for the same group.', unit: '$', source: 'lib/decisionEngine.ts:groupMcore' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:groupMcore',
    references: ['data/costModel.ts — MCORE_TRIGGER_COUNT = 3, 0.9 threshold'],
  },

  // ────────────────────────── Cost Estimation ──────────────────────────

  {
    id: 'recommended-approach-cost',
    section: 'Cost Estimation',
    title: 'Recommended Approach Cost',
    summary:
      'Total cost of the mixed-mode recommendation: tags on the instrumentation path ' +
      'use individual instrument costs; tags on the mcore path share the group mcore cost. ' +
      'Skipped tags contribute zero.',
    expression: [
      { text: 'recommendedApproachCost', kind: 'var', meaning: 'Total spend under the mixed recommendation.' },
      { text: '=', kind: 'op' },
      { text: 'recommendedInstrCost', kind: 'var', meaning: 'Sum of instrumentationCost.total for all finalDecision === instrumentation tags.' },
      { text: '+', kind: 'op' },
      { text: 'totalMcoreApproachCost', kind: 'var', meaning: 'Sum of mcoreCost.total for all finalDecision === mcore tags.' },
    ],
    symbols: [
      { symbol: 'recommendedApproachCost', description: 'Mixed-mode total. Always ≤ totalInstrumentationCost when any mcore group fires.', unit: '$', source: 'lib/decisionEngine.ts:summarize' },
      { symbol: 'recommendedInstrCost',    description: 'Σ instrumentationCost.total where finalDecision === instrumentation.', unit: '$', source: 'lib/decisionEngine.ts:summarize' },
      { symbol: 'totalMcoreApproachCost',  description: 'Σ mcoreCost.total where finalDecision === mcore.', unit: '$', source: 'lib/decisionEngine.ts:summarize' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:summarize',
  },

  {
    id: 'all-instrumentation-cost',
    section: 'Cost Estimation',
    title: 'All-Instrumentation Cost',
    summary:
      'Worst-case scenario where every missing non-skip tag receives its own dedicated ' +
      'instrument. This is the baseline used to measure the savings from mcore grouping.',
    expression: [
      { text: 'totalInstrumentationCost', kind: 'var', meaning: 'All-instrumentation baseline cost.' },
      { text: '=', kind: 'op' },
      { text: 'Σ', kind: 'fn', meaning: 'Sum over all TagGapResult entries where instrumentationCost is non-null.' },
      { text: 'instrumentationCost.total', kind: 'var', meaning: 'Per-tag cost for a single dedicated instrument.' },
    ],
    symbols: [
      { symbol: 'totalInstrumentationCost', description: 'Aggregate if every missing tag were individually instrumented (no mcore).', unit: '$', source: 'lib/decisionEngine.ts:summarize' },
      { symbol: 'instrumentationCost.total', description: 'equipment + installation + engineering for the tag\'s instrument type.', unit: '$', source: 'data/costModel.ts:instrumentCost' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:summarize',
  },

  {
    id: 'mcore-infra-total',
    section: 'Cost Estimation',
    title: 'mcore Infrastructure Total',
    summary:
      'Fixed infrastructure cost added to every mcore group. Covers the five line items ' +
      'required to deploy a wireless mcore unit at a site: network run, power supply, ' +
      'panel work, wireless gateway, and network commissioning.',
    expression: [
      { text: 'infraTotal', kind: 'var', meaning: 'Total infrastructure cost for one mcore group.' },
      { text: '=', kind: 'op' },
      { text: 'networkRun', kind: 'var', meaning: 'Cable / conduit run to the mcore node ($2 500 default).' },
      { text: '+', kind: 'op' },
      { text: 'powerSupply', kind: 'var', meaning: 'Dedicated power feed ($1 800 default).' },
      { text: '+', kind: 'op' },
      { text: 'panelWork', kind: 'var', meaning: 'Panel / marshalling cabinet modifications ($1 200 default).' },
      { text: '+', kind: 'op' },
      { text: 'wirelessGateway', kind: 'var', meaning: 'Wireless gateway hardware ($1 500 default).' },
      { text: '+', kind: 'op' },
      { text: 'networkCommissioning', kind: 'var', meaning: 'Commissioning labour for the network ($1 500 default).' },
    ],
    symbols: [
      { symbol: 'infraTotal',             description: 'Sum of the five infrastructure line items.', unit: '$', source: 'data/costModel.ts:infraTotal' },
      { symbol: 'networkRun',             description: 'Cable or conduit installation.', unit: '$', source: 'data/costModel.ts:MCORE_INFRA_DEFAULTS' },
      { symbol: 'powerSupply',            description: 'Dedicated power supply.', unit: '$', source: 'data/costModel.ts:MCORE_INFRA_DEFAULTS' },
      { symbol: 'panelWork',              description: 'Panel and marshalling cabinet modifications.', unit: '$', source: 'data/costModel.ts:MCORE_INFRA_DEFAULTS' },
      { symbol: 'wirelessGateway',        description: 'Wireless gateway hardware.', unit: '$', source: 'data/costModel.ts:MCORE_INFRA_DEFAULTS' },
      { symbol: 'networkCommissioning',   description: 'Network commissioning labour.', unit: '$', source: 'data/costModel.ts:MCORE_INFRA_DEFAULTS' },
    ],
    implementedAt: 'src/projects/tag-gap/data/costModel.ts:infraTotal',
  },

  // ────────────────────────── Coverage ──────────────────────────

  {
    id: 'must-have-coverage',
    section: 'Coverage',
    title: 'Must-Have Coverage %',
    summary:
      'Fraction of must-have ECHO tags that are already present (matched or fuzzy) ' +
      'at the site, expressed as a percentage. The primary KPI for assessing how close ' +
      'a site is to the ECHO Data Points Library baseline.',
    expression: [
      { text: 'mustHaveCoverage', kind: 'var', meaning: 'Must-have coverage percentage.' },
      { text: '=', kind: 'op' },
      { text: '(', kind: 'paren' },
      { text: 'mustHaveTotal', kind: 'var', meaning: 'Total count of must_have ECHO tags.' },
      { text: '−', kind: 'op' },
      { text: 'mustHaveMissing', kind: 'var', meaning: 'Count of must_have tags with status === missing.' },
      { text: ')', kind: 'paren' },
      { text: '/', kind: 'op' },
      { text: 'mustHaveTotal', kind: 'var' },
      { text: '×', kind: 'op' },
      { text: '100', kind: 'const' },
    ],
    symbols: [
      { symbol: 'mustHaveCoverage', description: 'Primary coverage KPI shown on the dashboard and cost analysis pages.', unit: '%', source: 'lib/decisionEngine.ts:summarize' },
      { symbol: 'mustHaveTotal',    description: 'Count of ECHO tags with priority === must_have.', source: 'lib/decisionEngine.ts:summarize' },
      { symbol: 'mustHaveMissing',  description: 'Count of must_have tags where status === missing after matching.', source: 'lib/decisionEngine.ts:summarize' },
    ],
    implementedAt: 'src/projects/tag-gap/lib/decisionEngine.ts:summarize',
  },
];
