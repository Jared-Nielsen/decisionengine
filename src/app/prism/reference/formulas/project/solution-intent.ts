// =============================================================================
// Solution Intent — formula catalog.
// vizId scheme: `solution-intent:<panel-slug>`.
//
// Aligned with LBC: 13-refinery rollout, no decarbonization scope, assumptions
// cross-linked to LBC dependencies / risks / fixed assumptions. Every entry
// now carries `dataSourceIds` so the Data-Sources icon resolves.
// =============================================================================
import type { VizFormulaSet } from '../../types';

export const solutionIntentFormulas: VizFormulaSet[] = [
  {
    vizId: 'solution-intent:meta',
    label: 'Solution Intent · meta strip',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Header meta strip carrying Epic Owner (J. Nielsen), sponsor, refinery count, last and next governance reviews, and ADR counts. Same canonical record the LBC uses, so any change here propagates everywhere.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'edw-mpc'],
    formulas: [
      {
        id: 'next-review-rule',
        label: 'Next-review cadence',
        plain: 'next_review = max(last_review + 60d, next_PI_planning_date)',
        inputs: [
          { symbol: 'last_review',          label: 'last governance review',  unit: 'date' },
          { symbol: 'next_PI_planning_date', label: 'next PI planning gate',   unit: 'date' },
        ],
        output: { symbol: 'next_review', label: 'next governance review', unit: 'date' },
      },
    ],
  },
  {
    vizId: 'solution-intent:fixed',
    label: 'Fixed Intent list',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Fixed Intent rows are the locked, non-negotiable spine of the PRISM solution. Each row carries its source-of-truth artefact — PRISM Core SRD, LBC NFR, accepted ADR, or LBC_WAVES — so the row stays traceable.",
    dataSourceIds: ['rest-model-registry', 'rest-optimizer-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'lock-state',
        label: 'Lock-state classifier',
        plain: 'flavour = locked  if source ∈ {Core SRD, LBC NFR, accepted ADR, LBC_WAVES}; evolving otherwise',
        inputs: [{ symbol: 'source', label: 'source-of-truth artefact' }],
        output: { symbol: 'flavour', label: 'fixed | evolving' },
      },
    ],
  },
  {
    vizId: 'solution-intent:variable',
    label: 'Variable Intent list',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Variable Intent rows are the evolving design space — choices that re-open every PI. Each row links back to a POA backlog item plus, where relevant, the LBC dependency or risk that scopes the choice (e.g. Wave-3 cyber-cutover playbook ↔ LBC dep d8 + risk r5).",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'cadence',
        label: 'Variable revisit cadence',
        plain: 'next_review = last_review + (PI cadence)',
        inputs: [
          { symbol: 'last_review', label: 'last decision review date' },
          { symbol: 'PI cadence',  label: 'review cadence', unit: 'PIs' },
        ],
        output: { symbol: 'next_review', label: 'next review date' },
      },
    ],
  },
  {
    vizId: 'solution-intent:adrs',
    label: 'Architectural Decision Records',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Living log of architectural decisions. Status pills — emerald for accepted, cyan for proposed, amber for superseded, rose for deprecated. ADR-007 codifies the LBC wave plan; ADR-008 records that decarbonization scope is removed from PRISM.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'edw-mpc'],
    formulas: [
      {
        id: 'adr-state',
        label: 'ADR status lifecycle',
        plain: 'state ∈ { proposed → accepted → (superseded | deprecated) }',
        inputs: [
          { symbol: 'event', label: 'lifecycle event', source: 'change-board log' },
        ],
        output: { symbol: 'state', label: 'current ADR status' },
        references: ['Michael Nygard — ADR pattern'],
      },
    ],
  },
  {
    vizId: 'solution-intent:specs',
    label: 'System & Component Specs',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Specs roll-up — system surfaces (e.g. Stochastic Engine API, LBC wave plan schema), component contracts, and interface boundaries. Each row points at a concrete artefact path in the codebase or docs.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'artefact-binding',
        label: 'Artefact binding',
        plain: 'binding(spec) = path to authoritative artefact in repo / docs',
        inputs: [{ symbol: 'spec', label: 'spec id' }],
        output: { symbol: 'binding', label: 'artefact path' },
      },
    ],
  },
  {
    vizId: 'solution-intent:nfrs',
    label: 'NFR table',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Architecture-level NFRs across performance, security, scalability, reliability, usability, and compliance. Two amber rows are the open execution risks. Distinct from the LBC NFR panel — Intent NFRs scope architectural commitments.",
    dataSourceIds: ['rest-optimizer-svc', 'cognite-cdf', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'nfr-pass-rate',
        label: 'NFR pass-rate',
        plain: 'pass% = #green / (#green + #amber + #red)',
        inputs: [
          { symbol: '#green', label: 'green-status NFRs' },
          { symbol: '#amber', label: 'amber-status NFRs' },
          { symbol: '#red',   label: 'red-status NFRs' },
        ],
        output: { symbol: 'pass%', label: 'pass rate', unit: '%' },
      },
    ],
  },
  {
    vizId: 'solution-intent:traceability',
    label: 'Traceability matrix',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Bidirectional matrix between LBC features (rows: Margin Capture, Yield, Energy & EII, Asset Reliability, Crude Scheduling, Blending, Working Capital, Process Safety) and POA phases (columns). Cell intensity tracks linkage strength; cell number is test count for that intersection.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc', 'sap-s4'],
    formulas: [
      {
        id: 'cell-strength',
        label: 'Linkage strength',
        plain: 'strength = (# requirements covered) / (# requirements declared)',
        inputs: [
          { symbol: 'covered',  label: 'reqs covered by phase tasks' },
          { symbol: 'declared', label: 'reqs declared on the feature' },
        ],
        output: { symbol: 'strength', label: 'cell intensity', unit: '0–1' },
      },
      {
        id: 'cell-tests',
        label: 'Test count',
        plain: 'tests = #(unit + integration + e2e tests tagged feature × phase)',
        inputs: [{ symbol: 'tag', label: 'feature × phase tag' }],
        output: { symbol: 'tests', label: 'test count' },
      },
    ],
  },
  {
    vizId: 'solution-intent:assumptions-constraints',
    label: 'Assumptions & Constraints',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "Validation status drives the badge: validated, in-progress, flagged. Each row also carries the validation evidence, owner, and a link back to the corresponding LBC assumption / dependency / risk so the same fact is never recorded twice.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'validation-flow',
        label: 'Validation flow',
        plain: 'status = flagged → in-progress → validated  (one-way unless evidence revoked)',
        inputs: [{ symbol: 'evidence', label: 'validation evidence' }],
        output: { symbol: 'status', label: 'validation state' },
      },
      {
        id: 'lbc-cross-link',
        label: 'LBC cross-link',
        plain: 'linkedLbcId ∈ LBC_ASSUMPTIONS ∪ LBC_DEPENDENCIES ∪ LBC_RISKS_LBC',
        inputs: [{ symbol: 'lbc_id', label: 'canonical LBC item id' }],
        output: { symbol: 'linkedLbcId', label: 'LBC artefact id' },
      },
    ],
  },
  {
    vizId: 'solution-intent:enablers',
    label: 'Enablers · Architectural Runway',
    appSlug: 'solution-intent',
    appLabel: 'Solution Intent',
    explanation:
      "POA backlog items tagged Enabler grouped by theme (data / compute / governance / experience). Each enabler is the architectural runway PRISM is buying — and the LBC wave it unlocks (Wave 1–4) is shown as a coloured pill.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'cognite-cdf', 'edw-mpc'],
    formulas: [
      {
        id: 'runway-coverage',
        label: 'Runway coverage by theme',
        plain: 'coverage_theme = #enablers_shipped / #enablers_total',
        inputs: [
          { symbol: '#enablers_shipped', label: 'shipped enablers in theme' },
          { symbol: '#enablers_total',   label: 'total enablers in theme' },
        ],
        output: { symbol: 'coverage', label: 'theme coverage', unit: '0–1' },
      },
      {
        id: 'wave-unlock',
        label: 'Wave unlock dependency',
        plain: 'wave_ready(w) = ∀ enabler with unlocksWave = w · enabler.status = shipped',
        inputs: [{ symbol: 'enabler', label: 'enabler row' }],
        output: { symbol: 'wave_ready', label: 'boolean — wave ready to start' },
        notes: 'Used by the LBC wave-plan to gate Wave 2 / 3 / 4 starts on the right enablers having shipped.',
      },
    ],
  },
];
