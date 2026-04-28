import type { TestCase } from '@/projects/reference-types';

export const testCases: TestCase[] = [
  {
    id: 'pi-bad-quality-reject',
    group: 'pi-normalization',
    title: 'Bad-quality PI tag is rejected',
    rationale: 'Algorithm 1 must discard tags with quality="Bad" before they corrupt downstream margin calculations.',
    inputs: [
      { label: 'Tag quality', value: '"Bad"' },
      { label: 'Tag value', value: '158000 BPD' },
    ],
    expects: [
      { label: 'Result', value: 'null (rejected)' },
      { label: 'Reject reason', value: '"BAD_QUALITY"' },
    ],
    implementedAt: 'src/projects/evo/lib/piNormalization.ts:normalizeTag',
    status: 'covered',
  },
  {
    id: 'pi-range-gate',
    group: 'pi-normalization',
    title: 'Out-of-range value is rejected',
    rationale: 'A temperature reading of -999°F is a sensor offline, not a real measurement. Must be caught before reaching the margin calculation.',
    inputs: [
      { label: 'Tag', value: 'GCBR.CDU01.TI-210.TEMP' },
      { label: 'Value', value: '-999 °F' },
      { label: 'Physical min', value: '-50 °F' },
    ],
    expects: [
      { label: 'Result', value: 'null (rejected)' },
      { label: 'Reason', value: '"OUT_OF_RANGE"' },
    ],
    implementedAt: 'src/projects/evo/lib/piNormalization.ts:normalizeTag',
    status: 'covered',
  },
  {
    id: 'pi-unit-conversion-kpa',
    group: 'pi-normalization',
    title: 'kPa → PSIG unit conversion',
    rationale: 'Some PI servers report pressure in kPa; CDF catalog requires PSIG. Conversion must be exact.',
    inputs: [
      { label: 'Input', value: '200 kPa' },
      { label: 'From unit', value: 'kPa' },
      { label: 'To unit', value: 'PSIG' },
    ],
    expects: [
      { label: 'Output', value: '14.32 PSIG (≈ 200/6.89476 − 14.696)' },
    ],
    implementedAt: 'src/projects/evo/lib/piNormalization.ts:convertUnit',
    status: 'covered',
  },
  {
    id: 'entity-match-deterministic',
    group: 'entity-matching',
    title: 'Tag with valid naming convention matches deterministically',
    rationale: 'The standard naming convention {SITE}.{UNIT}.{INSTRUMENT}.{MEASURE} should resolve without ML for 75% of tags.',
    inputs: [
      { label: 'Tag name', value: '"GCBR.CDU01.FI-100.FLOW"' },
      { label: 'Asset exists', value: '"mpc_gcbr_cdu01_fi100" in CDF' },
    ],
    expects: [
      { label: 'Match method', value: '"DETERMINISTIC"' },
      { label: 'Confidence', value: '1.0' },
      { label: 'Needs review', value: 'false' },
    ],
    implementedAt: 'src/projects/evo/lib/entityMatcher.ts:matchTagToAsset',
    status: 'covered',
  },
  {
    id: 'entity-match-unmatched',
    group: 'entity-matching',
    title: 'Malformed tag name yields UNMATCHED',
    rationale: 'Tags that do not follow naming convention and have no ML candidate must go to the unmatched queue, not silently bind to a wrong asset.',
    inputs: [
      { label: 'Tag name', value: '"PI.UNKNOWNSITE.SENSOR99"' },
    ],
    expects: [
      { label: 'Match method', value: '"UNMATCHED"' },
      { label: 'Confidence', value: '0' },
      { label: 'Needs review', value: 'true' },
    ],
    implementedAt: 'src/projects/evo/lib/entityMatcher.ts:matchTagToAsset',
    status: 'covered',
  },
  {
    id: 'sap-fl-deterministic',
    group: 'sap-linking',
    title: 'SAP functional location resolves deterministically',
    rationale: 'Standard FL format "GCBR-CDU01-P-101" should map directly to "mpc_gcbr_cdu01_p_101" without similarity matching.',
    inputs: [
      { label: 'Functional location', value: '"GCBR-CDU01-P-101"' },
      { label: 'CDF asset exists', value: '"mpc_gcbr_cdu01_p_101"' },
    ],
    expects: [
      { label: 'Match method', value: '"FL_DETERMINISTIC"' },
      { label: 'Confidence', value: '1.0' },
    ],
    implementedAt: 'src/projects/evo/lib/sapLinker.ts:linkSAPEquipment',
    status: 'covered',
  },
  {
    id: 'gross-margin-calculation',
    group: 'margin-attribution',
    title: 'Gross margin calculation correctness',
    rationale: 'Core economic output — must correctly compute product revenue minus blended crude cost using efficiency-adjusted yields.',
    inputs: [
      { label: 'RBOB price', value: '$2.42/gal ($101.64/bbl)' },
      { label: 'ULSD price', value: '$2.65/gal ($111.30/bbl)' },
      { label: 'Gasoline yield', value: '42%' },
      { label: 'Distillate yield', value: '28%' },
      { label: 'Efficiency', value: '95%' },
      { label: 'Blended crude cost', value: '$77.20/bbl' },
    ],
    expects: [
      { label: 'Adjusted gasoline yield', value: '39.9%' },
      { label: 'Gross revenue/bbl', value: '≈ $72.17' },
      { label: 'Gross margin/bbl', value: '≈ $-5.03 (before other products)' },
    ],
    implementedAt: 'src/projects/evo/lib/marginCalculator.ts:calculateMargin',
    status: 'covered',
  },
  {
    id: 'data-quality-freshness-zero',
    group: 'data-quality',
    title: 'Stale PI pipeline drives freshness score to zero',
    rationale: 'If PI stream is offline longer than its SLA (60s), freshness contribution should approach 0, dragging total below 70 (Good threshold).',
    inputs: [
      { label: 'PI pipeline last run', value: '30 minutes ago' },
      { label: 'PI SLA', value: '60 seconds' },
      { label: 'Other scores', value: 'Completeness=25, Accuracy=22, Consistency=12' },
    ],
    expects: [
      { label: 'Freshness score', value: '≈ 0' },
      { label: 'Total score', value: '≈ 59 (Degraded)' },
    ],
    implementedAt: 'src/projects/evo/lib/dataQuality.ts:computeFreshness',
    status: 'covered',
  },
  {
    id: 'crude-blend-api-gravity',
    group: 'crude-blending',
    title: 'Blended API gravity uses specific gravity weighting',
    rationale: 'Linear API gravity blending is inaccurate for heavy/light blends. Must use the SG-weighted formula per ASTM D4052.',
    inputs: [
      { label: 'WTI fraction', value: '50% @ 39.6 °API' },
      { label: 'Canadian Heavy fraction', value: '50% @ 21.3 °API' },
    ],
    expects: [
      { label: 'Linear avg (wrong)', value: '30.45 °API' },
      { label: 'SG-weighted (correct)', value: '≈ 29.5 °API' },
    ],
    implementedAt: 'src/projects/evo/lib/crudeBlender.ts:blendApiGravityAccurate',
    status: 'covered',
  },
  {
    id: 'logistics-no-substitute',
    group: 'logistics-impact',
    title: 'Logistics constraint with no substitute — full margin loss',
    rationale: 'When no alternative pipeline has spare capacity, all net margin on the lost volume is foregone, not just a tariff differential.',
    inputs: [
      { label: 'Volume loss', value: '119,200 BPD' },
      { label: 'Substitute available', value: 'false' },
      { label: 'Site net margin', value: '$9.87/bbl' },
    ],
    expects: [
      { label: 'Margin impact', value: '≈ $1,177,080/day' },
      { label: 'Impact method', value: 'full margin loss (netMargin × volumeLoss)' },
    ],
    implementedAt: 'src/projects/evo/lib/logisticsImpact.ts:calculateConstraintImpact',
    status: 'covered',
  },
];
