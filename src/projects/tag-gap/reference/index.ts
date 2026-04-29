import type { ReferenceManifest } from '@/projects/reference-types';
import { dataSources } from './dataSources';
import { formulas } from './formulas';
import { testCases } from './testCases';
import { validation } from './validation';

/**
 * Reference manifest for the Tag Gap Analyzer decision engine.
 *
 * This file is shared between four sibling subagents — Data Sources, Formulas,
 * Test Cases, and Scoring/Validation. Each owns one field and should leave the
 * others alone (other agents may replace empty stubs with their own content).
 */
export const referenceManifest: ReferenceManifest = {
  engineId: 'tag-gap',
  engineName: 'Tag Gap Analyzer',
  dataSources,
  formulas,
  testCases,
  validation,
  glossary: [
    {
      term: 'ECHO Tag Library',
      definition:
        'The canonical set of 88 data-point definitions maintained by the ECHO programme. ' +
        'Each tag specifies the measurement name, category, priority, instrument type, ' +
        'and a keyword list used for automated matching.',
      source: 'Scrubbed tag list.xlsx (ECHO programme)',
    },
    {
      term: 'Tag Gap',
      definition:
        'A must-have or nice-to-have ECHO data point that is absent from the site ' +
        'DCS/SCADA tag list after automated matching. The gap drives remediation cost estimates.',
    },
    {
      term: 'Match Score',
      definition:
        'A 0–100 integer representing how many of an ECHO tag\'s keywords were found ' +
        'in a site tag name and description using word-boundary matching. ' +
        'Thresholds: ≥ 60 matched, 35–59 fuzzy, < 35 missing.',
      source: 'src/projects/tag-gap/lib/tagMatcher.ts',
    },
    {
      term: 'mcore',
      definition:
        'A wireless multi-point data-acquisition unit available in 8-channel and 16-channel ' +
        'variants. When three or more missing tags in the same category can share a single ' +
        'mcore unit at a cost saving of > 10 %, the engine recommends mcore over ' +
        'individual instrumentation.',
      source: 'data/costModel.ts — MCORE_UNITS',
    },
    {
      term: 'MCORE_TRIGGER_COUNT',
      definition:
        'Minimum number of missing, must-have, mcore-eligible, non-safety-critical tags ' +
        'in the same functional category before mcore is evaluated as an alternative. Hard-coded to 3.',
      source: 'src/projects/tag-gap/data/costModel.ts',
    },
    {
      term: 'Fuzzy Match',
      definition:
        'A tag match with score in the 35–59 band, indicating the site likely has a ' +
        'measurement with a different naming convention. Requires confirmation by a site engineer.',
    },
    {
      term: 'Coverage %',
      definition:
        'Percentage of must-have ECHO tags already present at the site: ' +
        '((mustHaveTotal − mustHaveMissing) / mustHaveTotal) × 100.',
    },
    {
      term: 'Safety-Critical Tag',
      definition:
        'An ECHO tag flagged safetyCritical = true. These measurements serve safety ' +
        'instrumented functions and must always use certified hardwired instrumentation. ' +
        'They are ineligible for mcore regardless of group size.',
      source: 'IEC 61511 / NFPA 72',
    },
    {
      term: 'DCS/SCADA Export',
      definition:
        'A comma-separated file exported from the site Distributed Control System (DCS) ' +
        'or Supervisory Control and Data Acquisition (SCADA) historian listing every ' +
        'configured tag with its engineering name and optional description.',
    },
    {
      term: 'Infrastructure Cost',
      definition:
        'Five fixed line items added to every mcore group: network run, power supply, ' +
        'panel work, wireless gateway, and network commissioning. Defaults sum to $8 500.',
      source: 'data/costModel.ts — MCORE_INFRA_DEFAULTS',
    },
  ],
  standards: [
    {
      code: 'IEC 61511',
      title: 'Functional Safety — Safety Instrumented Systems for the Process Industry Sector',
      relevance:
        'Defines SIL requirements for safety instrumented functions. ' +
        'Safety-critical tags in the ECHO library must use IEC 61511-compliant hardwired ' +
        'instrumentation — they cannot be served by wireless mcore acquisition.',
    },
    {
      code: 'ISA-5.1',
      title: 'Instrumentation Symbols and Identification',
      relevance:
        'Provides the tag-naming conventions (e.g. PT for pressure transmitter, TT for ' +
        'temperature transmitter) that inform the ECHO keyword lists used for matching.',
    },
    {
      code: 'API RP 554',
      title: 'Process Control Systems — Part 1: Process Control System Functions and Functional Specification Development',
      relevance:
        'Guidance on data-point selection and instrumentation scope for hydrocarbon ' +
        'processing facilities; the ECHO tag-priority classification (must_have / nice_to_have / optional) ' +
        'aligns with the criticality tiers in this recommended practice.',
    },
    {
      code: 'ISA-TR84.00.07',
      title: 'Guidance on the Evaluation of Fire, Combustible Gas, and Toxic Gas System Effectiveness',
      relevance:
        'Referenced for safety-critical gas-detection tags in the ECHO library that require ' +
        'certified, hardwired instrumentation and are excluded from the wireless mcore path.',
    },
  ],
};
