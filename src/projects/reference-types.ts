/**
 * Cross-project reference manifest. Each decision-engine sub-project exports
 * a `referenceManifest` of this shape so the top-right Reference dropdown can
 * render the same set of pages (Data Sources, Formulas, Test Cases, Scoring)
 * for every project in the portal.
 */

// ────────────────────────────── Data Sources ──────────────────────────────

export type DataSourceCategory = 'sensor' | 'transform' | 'sink' | 'external' | 'config';

export interface DataSourceField {
  name: string;
  type: string;
  unit?: string;
  description?: string;
}

export interface DataSourceSpec {
  /** Stable id, also the React Flow node id. */
  id: string;
  category: DataSourceCategory;
  label: string;
  description: string;
  /** Schema of one record. */
  schema: DataSourceField[];
  /** Sample JSON shown when a node is clicked. Pretty-printed. */
  sampleJson: unknown;
  /** Throughput info (records/sec, bytes/sec) for telemetry. */
  throughput?: { recordsPerSec: number; bytesPerSec: number };
  /** Optional: streaming generator that produces a live record. */
  generate?: () => unknown;
  /** Optional: where the live records are consumed in the app. */
  consumedBy?: string[];
  /** Render position hint for the React Flow graph. */
  position: { x: number; y: number };
}

export interface DataEdgeSpec {
  id: string;
  source: string;
  target: string;
  /** Short label (e.g. "1 Hz · 2 KB/s"). */
  label?: string;
  /** Description of what flows on this edge. */
  describes: string;
  /** Sample of the payload moving across this edge. */
  payload?: unknown;
  /** Throughput. */
  throughput?: { recordsPerSec: number; bytesPerSec: number };
}

export interface DataSourceGraph {
  nodes: DataSourceSpec[];
  edges: DataEdgeSpec[];
}

// ──────────────────────────────── Formulas ───────────────────────────────

export type FormulaTokenKind =
  | 'op'        // operators: +, -, ×, ÷, =, ≥
  | 'var'       // user-facing variable
  | 'const'     // constant or literal
  | 'fn'        // function name (e.g. max, ln)
  | 'unit'      // unit annotation
  | 'paren'     // brackets / parens
  | 'plain';    // plain text inside the formula

export interface FormulaToken {
  text: string;
  kind: FormulaTokenKind;
  /** Optional tooltip / definition (renders on hover). */
  meaning?: string;
}

export interface FormulaSymbol {
  /** e.g. "v_t" or "P_d". */
  symbol: string;
  description: string;
  unit?: string;
  source?: string;
}

export interface Formula {
  id: string;
  /** Section grouping shown in left-nav within the engine. */
  section: string;
  title: string;
  /** Plain-language summary. */
  summary: string;
  /** Formula expressed as colored tokens. */
  expression: FormulaToken[];
  /** Symbol legend. */
  symbols: FormulaSymbol[];
  /** Optional reference to where the formula is implemented. */
  implementedAt?: string;
  /** Optional citation list. */
  references?: string[];
}

// ─────────────────────────────── Test Cases ──────────────────────────────

export interface TestCaseInput {
  label: string;
  value: string;
}

export interface TestCaseExpect {
  label: string;
  value: string;
}

export interface TestCase {
  id: string;
  /** Group ID — usually a failure-mode id or a feature id. */
  group: string;
  title: string;
  /** Why this test exists in plain English. */
  rationale: string;
  inputs: TestCaseInput[];
  expects: TestCaseExpect[];
  /** Implementation notes: which file / which assertion proves this. */
  implementedAt?: string;
  /** Optional: load-into-demo handler key — front-end can wire to a runner. */
  runKey?: string;
  status?: 'covered' | 'partial' | 'planned';
}

// ──────────────────────────── Scoring & Validation ───────────────────────

export interface ValidationCriterion {
  id: string;
  group: string;
  title: string;
  /** What the auditor is checking. */
  check: string;
  /** How to perform the check. */
  procedure: string;
  /** Quantitative pass criterion. */
  passCriteria: string;
  /** Sample size or window required to be meaningful. */
  sampleRequirement?: string;
  /** Confidence band — interpretive guidance. */
  confidence?: string;
  /** Where the data lives — golden dataset id, log location, etc. */
  evidenceLocation?: string;
  /** Owner role expected to sign off. */
  signoffRole?: string;
}

// ────────────────────────────── Manifest ─────────────────────────────────

export interface ReferenceManifest {
  /** Engine id — matches projectManifest.id by default. */
  engineId: string;
  /** Human label. */
  engineName: string;
  dataSources: DataSourceGraph;
  formulas: Formula[];
  testCases: TestCase[];
  validation: ValidationCriterion[];
  /** Optional glossary entries unique to this engine. */
  glossary?: { term: string; definition: string; source?: string }[];
  /** Optional standards / citations referenced by the engine. */
  standards?: { code: string; title: string; relevance: string }[];
}
