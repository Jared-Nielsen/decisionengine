import type { DataSourceGraph } from '@/projects/reference-types';

/**
 * Tag Gap Analyzer data-source manifest.
 *
 * Models the data plane for the ECHO Coverage decision engine:
 *   DCS/SCADA export + Site Tag List + ECHO Tag Library (88 tags)
 *      → Tag Matcher (keyword-score matching)
 *      → Gap Analyzer (status classification)
 *      → Decision Engine (recommendation + mcore grouping)
 *      → Cost Model + mcore Grouper
 *      → Report Exporter
 */

// ────────────────────────────────────────────────────────────────────────────
// Layout grid (L→R columns)
// ────────────────────────────────────────────────────────────────────────────

const COL = {
  input:     0,
  library:   320,
  match:     660,
  engine:    1000,
  cost:      1340,
  sink:      1680,
};

const Y = (i: number) => 60 + i * 110;

// ────────────────────────────────────────────────────────────────────────────
// Input nodes
// ────────────────────────────────────────────────────────────────────────────

export const dataSources: DataSourceGraph = {
  nodes: [
    {
      id: 'dcs-scada-csv',
      category: 'external',
      label: 'DCS/SCADA Export (CSV)',
      description:
        'Comma-separated tag list exported from the site DCS or SCADA system. ' +
        'Each row is one tag with its engineering name and optional description. ' +
        'Loaded once per analysis run; no streaming.',
      schema: [
        { name: 'tagName',     type: 'string',  description: 'Raw tag name as it appears in the DCS historian or HMI.' },
        { name: 'description', type: 'string?', description: 'Optional human-readable description (used as secondary match surface).' },
        { name: 'unit',        type: 'string?', description: 'Engineering unit string (optional; not used in matching).' },
        { name: 'source',      type: 'string?', description: 'PLC, controller, or historian that owns the tag.' },
      ],
      sampleJson: {
        tagName: 'C101_STG1_DISCH_PT',
        description: '1st Stage Discharge Pressure Transmitter',
        unit: 'psig',
        source: 'DCS-PLC-A',
      },
      position: { x: COL.input, y: Y(0) },
    },

    {
      id: 'site-tag-list',
      category: 'config',
      label: 'Site Tag List',
      description:
        'Normalized in-memory collection of SiteTag objects built from the CSV import. ' +
        'Tag names are upper-cased and punctuation (., -, /, \\) is replaced with spaces ' +
        'before matching.',
      schema: [
        { name: 'tagName',     type: 'string',  description: 'Original raw tag name (preserved for display).' },
        { name: 'description', type: 'string?', description: 'Optional description passed through from the CSV.' },
      ],
      sampleJson: {
        tagName: 'C101_STG1_DISCH_PT',
        description: '1st Stage Discharge Pressure Transmitter',
      },
      position: { x: COL.input, y: Y(2) },
    },

    {
      id: 'echo-tag-library',
      category: 'config',
      label: 'ECHO Tag Library (88 tags)',
      description:
        'Static library of 88 canonical ECHO data-point definitions derived from ' +
        '"scrubbed tag list.xlsx". Each entry specifies category, priority, instrument ' +
        'type, mcore eligibility, safety-criticality, and a keyword list used for matching.',
      schema: [
        { name: 'id',              type: 'string',                    description: 'Stable ECHO tag identifier (e.g. STG1_DISCH_P).' },
        { name: 'name',            type: 'string',                    description: 'Human-readable tag name.' },
        { name: 'category',        type: 'string',                    description: 'Functional category (e.g. Stage Performance, Safety).' },
        { name: 'subcategory',     type: 'string',                    description: 'Sub-group within the category (e.g. Pressure, Temperature).' },
        { name: 'priority',        type: 'must_have|nice_to_have|optional', description: 'How critical the tag is to optimal operation.' },
        { name: 'instrumentType',  type: 'InstrumentType',            description: 'Hardware type used to cost-model this tag.' },
        { name: 'mcoreEligible',   type: 'boolean',                   description: 'Whether wireless mcore acquisition is viable.' },
        { name: 'safetyCritical',  type: 'boolean',                   description: 'Safety-critical tags must use hardwired instrumentation.' },
        { name: 'keywords',        type: 'string[]',                  description: 'Keyword tokens used for word-boundary scoring.' },
        { name: 'stageDependent',  type: 'boolean?',                  description: 'Whether the tag is replicated per compressor stage.' },
        { name: 'stageNumber',     type: 'number?',                   description: 'Which stage this instance covers (1 or 2).' },
      ],
      sampleJson: {
        id: 'STG1_DISCH_P',
        name: '1st Stage Discharge Press',
        category: 'Stage Performance',
        subcategory: 'Pressure',
        priority: 'must_have',
        instrumentType: 'pressure_transmitter',
        mcoreEligible: true,
        safetyCritical: false,
        keywords: ['STG1','STAGE1','S1','1ST','DISCH','DISCHARGE','OUTLET','PRESS','PT','PI','PIT'],
      },
      position: { x: COL.library, y: Y(1) },
    },

    // ── Transform nodes ────────────────────────────────────────────────────

    {
      id: 'tag-matcher',
      category: 'transform',
      label: 'Tag Matcher',
      description:
        'For each ECHO tag, scans all site tags and computes a 0–100 keyword-match ' +
        'score. Score = (matched_keywords / total_keywords) × 100. Matched ≥ 60, ' +
        'fuzzy 35–59, missing < 35. Returns the best site-tag hit per ECHO tag.',
      schema: [
        { name: 'echoTagId',        type: 'string',   description: 'The ECHO tag being matched.' },
        { name: 'siteTag',          type: 'SiteTag',  description: 'Best-matching site tag (or undefined if below threshold).' },
        { name: 'score',            type: 'number',   unit: '0–100', description: 'Keyword match score.' },
        { name: 'matchedKeywords',  type: 'string[]', description: 'Keywords that fired during matching.' },
      ],
      sampleJson: {
        echoTagId: 'STG1_DISCH_P',
        siteTag: { tagName: 'C101_STG1_DISCH_PT', description: '1st Stage Discharge Pressure Transmitter' },
        score: 73,
        matchedKeywords: ['STG1','DISCH','PRESS','PT'],
      },
      position: { x: COL.match, y: Y(0) },
    },

    {
      id: 'gap-analyzer',
      category: 'transform',
      label: 'Gap Analyzer',
      description:
        'Classifies each ECHO tag as matched, fuzzy_match, or missing based on the ' +
        'best match score. Produces an initial TagGapResult array with per-tag ' +
        'recommendation and instrumentation cost before mcore grouping.',
      schema: [
        { name: 'echoTag',              type: 'EchoTag',      description: 'Source ECHO tag definition.' },
        { name: 'status',               type: 'MatchStatus',  description: 'matched | fuzzy_match | missing.' },
        { name: 'matchedSiteTagName',   type: 'string?',      description: 'Site tag name when matched or fuzzy.' },
        { name: 'matchConfidence',      type: 'number',       unit: '0–100', description: 'Raw match score.' },
        { name: 'recommendation',       type: 'Recommendation', description: 'skip | instrumentation (pre-mcore-grouping).' },
        { name: 'instrumentationCost',  type: 'CostEstimate?', description: 'Per-tag instrumentation cost estimate (null if skipped).' },
      ],
      sampleJson: {
        echoTag: { id: 'STG1_DISCH_P', priority: 'must_have', safetyCritical: false, mcoreEligible: true },
        status: 'missing',
        matchedSiteTagName: null,
        matchConfidence: 0,
        recommendation: 'instrumentation',
        instrumentationCost: { equipment: 1200, installation: 800, engineering: 400, total: 2400 },
      },
      position: { x: COL.match, y: Y(2) },
    },

    {
      id: 'decision-engine',
      category: 'transform',
      label: 'Decision Engine',
      description:
        'Applies business rules to each TagGapResult: safety-critical → instrumentation, ' +
        'optional → skip, fuzzy → skip with confirmation note, then passes mcore-eligible ' +
        'must-have groups to the mcore Grouper for cost comparison.',
      schema: [
        { name: 'finalDecision',     type: 'skip|instrumentation|mcore', description: 'Final recommended action.' },
        { name: 'decisionReason',    type: 'string',   description: 'Plain-language explanation of the decision.' },
        { name: 'decisionConfidence', type: 'number',  unit: '%',   description: 'Engine confidence in the recommendation.' },
        { name: 'mcoreCost',         type: 'CostEstimate?', description: 'Per-tag share of mcore group cost (null unless finalDecision === mcore).' },
      ],
      sampleJson: {
        finalDecision: 'mcore',
        decisionReason: 'Part of mcore group "Stage Performance" — saves $4,120 vs individual instruments',
        decisionConfidence: 88,
        mcoreCost: { equipment: 2833, installation: 733, engineering: 2433, total: 5999 },
      },
      position: { x: COL.engine, y: Y(1) },
    },

    {
      id: 'cost-model',
      category: 'transform',
      label: 'Cost Model',
      description:
        'Provides per-instrument-type cost breakdowns (equipment + installation + engineering) ' +
        'and mcore unit costs (8-ch or 16-ch) including DCS integration and five infrastructure ' +
        'line items. Used by both Gap Analyzer (per-tag) and mcore Grouper (group total).',
      schema: [
        { name: 'instrumentType',  type: 'InstrumentType',   description: 'Instrument category key.' },
        { name: 'equipment',       type: 'number',  unit: '$', description: 'Equipment purchase cost.' },
        { name: 'installation',    type: 'number',  unit: '$', description: 'Field installation labour.' },
        { name: 'engineering',     type: 'number',  unit: '$', description: 'Engineering design and commissioning.' },
        { name: 'total',           type: 'number',  unit: '$', description: 'Sum of all three lines.' },
      ],
      sampleJson: {
        instrumentType: 'pressure_transmitter',
        equipment: 1200,
        installation: 800,
        engineering: 400,
        total: 2400,
      },
      position: { x: COL.cost, y: Y(0) },
    },

    {
      id: 'mcore-grouper',
      category: 'transform',
      label: 'mcore Grouper',
      description:
        'Groups missing, mcore-eligible, must-have tags by functional category. ' +
        'When group size ≥ MCORE_TRIGGER_COUNT (3) and total mcore cost < individual ' +
        'sum × 0.90, switches all tags in the group to the mcore decision path and ' +
        'distributes per-tag cost shares (floor-division with remainder on the first tag).',
      schema: [
        { name: 'id',             type: 'string',  description: 'Group identifier (e.g. MCORE_GRP_0).' },
        { name: 'area',           type: 'string',  description: 'Functional category acting as the grouping key.' },
        { name: 'tagIds',         type: 'string[]', description: 'ECHO tag IDs in this group.' },
        { name: 'unitSize',       type: 'unit_8ch|unit_16ch', description: 'mcore unit selected (≤8 tags → 8-ch).' },
        { name: 'mcoreCost',      type: 'CostEstimate', description: 'Total group mcore cost.' },
        { name: 'individualCost', type: 'number',  unit: '$', description: 'Sum of individual instrument costs for the same tags.' },
        { name: 'savings',        type: 'number',  unit: '$', description: 'individualCost − mcoreCost.total.' },
        { name: 'infraCost',      type: 'number',  unit: '$', description: 'Infrastructure sub-total (5 line items).' },
      ],
      sampleJson: {
        id: 'MCORE_GRP_0',
        area: 'Stage Performance',
        tagIds: ['STG1_DISCH_P', 'STG1_SUCT_P', 'STG2_DISCH_P'],
        unitSize: 'unit_8ch',
        mcoreCost: { equipment: 8500, installation: 2200, engineering: 7300, total: 17999 },
        individualCost: 22200,
        savings: 4201,
        infraCost: 8500,
      },
      position: { x: COL.cost, y: Y(2) },
    },

    {
      id: 'report-exporter',
      category: 'sink',
      label: 'Report Exporter',
      description:
        'Aggregates TagGapResult[] and McoreGroup[] into the site-level Summary (coverage %, ' +
        'total instrumentation cost, recommended approach cost, mcore savings) and surfaces ' +
        'the data to the Gap Analysis, Cost Analysis, and Recommendations UI pages.',
      schema: [
        { name: 'mustHaveTotal',            type: 'number', description: 'Count of must_have ECHO tags.' },
        { name: 'mustHaveMissing',          type: 'number', description: 'Count of must_have tags with status === missing.' },
        { name: 'mustHaveCoverage',         type: 'number', unit: '%', description: 'Coverage = ((mustHaveTotal − mustHaveMissing) / mustHaveTotal) × 100.' },
        { name: 'totalInstrumentationCost', type: 'number', unit: '$', description: 'All-instrumentation scenario: Σ instrumentationCost.total.' },
        { name: 'totalMcoreApproachCost',   type: 'number', unit: '$', description: 'Sum of per-tag mcore costs for all mcore-path tags.' },
        { name: 'recommendedApproachCost',  type: 'number', unit: '$', description: 'recommendedInstrCost + totalMcoreApproachCost.' },
      ],
      sampleJson: {
        mustHaveTotal: 62,
        mustHaveMissing: 14,
        mustHaveCoverage: 77.4,
        totalInstrumentationCost: 48600,
        totalMcoreApproachCost: 17999,
        recommendedApproachCost: 35200,
      },
      position: { x: COL.sink, y: Y(1) },
    },
  ],

  edges: [
    {
      id: 'e-csv-sitelist',
      source: 'dcs-scada-csv',
      target: 'site-tag-list',
      label: 'parse',
      describes: 'CSV rows parsed into normalized SiteTag objects.',
    },
    {
      id: 'e-sitelist-matcher',
      source: 'site-tag-list',
      target: 'tag-matcher',
      label: 'SiteTag[]',
      describes: 'Full site tag array scanned against every ECHO keyword list.',
    },
    {
      id: 'e-library-matcher',
      source: 'echo-tag-library',
      target: 'tag-matcher',
      label: 'EchoTag[]',
      describes: '88 ECHO tag definitions including keyword lists used for scoring.',
    },
    {
      id: 'e-matcher-gap',
      source: 'tag-matcher',
      target: 'gap-analyzer',
      label: 'MatchMap',
      describes: 'Map<echoTagId, { siteTag, score }> — best hit per ECHO tag.',
    },
    {
      id: 'e-library-gap',
      source: 'echo-tag-library',
      target: 'gap-analyzer',
      label: 'EchoTag[]',
      describes: 'ECHO tag definitions passed through for priority and instrument-type lookups.',
    },
    {
      id: 'e-costmodel-gap',
      source: 'cost-model',
      target: 'gap-analyzer',
      label: 'instrumentCost()',
      describes: 'Per-instrument-type cost lookup called during initial TagGapResult build.',
    },
    {
      id: 'e-gap-engine',
      source: 'gap-analyzer',
      target: 'decision-engine',
      label: 'TagGapResult[]',
      describes: 'Initial gap results with pre-mcore recommendations and costs.',
    },
    {
      id: 'e-engine-grouper',
      source: 'decision-engine',
      target: 'mcore-grouper',
      label: 'eligible tags',
      describes: 'Missing must-have mcore-eligible non-safety tags forwarded for group analysis.',
    },
    {
      id: 'e-costmodel-grouper',
      source: 'cost-model',
      target: 'mcore-grouper',
      label: 'mcoreGroupCost()',
      describes: 'mcore unit cost lookup (8-ch or 16-ch + infra) for group-level comparison.',
    },
    {
      id: 'e-grouper-engine',
      source: 'mcore-grouper',
      target: 'decision-engine',
      label: 'McoreGroup[]',
      describes: 'Group decisions written back into TagGapResult.finalDecision and per-tag mcoreCost.',
    },
    {
      id: 'e-engine-exporter',
      source: 'decision-engine',
      target: 'report-exporter',
      label: 'TagGapResult[]',
      describes: 'Final per-tag decisions with mcore assignments included.',
    },
    {
      id: 'e-grouper-exporter',
      source: 'mcore-grouper',
      target: 'report-exporter',
      label: 'McoreGroup[]',
      describes: 'Group summaries (savings, unit size, infra cost) included in site report.',
    },
  ],
};
