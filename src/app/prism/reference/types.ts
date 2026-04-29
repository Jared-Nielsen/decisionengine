// =============================================================================
// Reference dictionary contracts.
//
// The "Reference" surface is the audit lens for every PRISM visualization.
// - Each visualization across the platform exposes a small Sigma-icon button.
//   Clicking it opens a slide-out scoped to that viz's formulas.
// - The same slide-out can also be opened from the top-right Reference
//   dropdown, which exposes a `Formulas` index and a `Data Sources` registry.
// =============================================================================

// ─── Formula reference ───────────────────────────────────────────────────────

export interface FormulaInput {
  symbol: string;
  label: string;
  unit?: string;
  /** Where this input comes from (PI tag, SAP table, Cognite resource, etc.) */
  source?: string;
}

export interface FormulaOutput {
  symbol: string;
  label: string;
  unit?: string;
}

export interface FormulaDef {
  /** Stable id, unique within a single viz. */
  id: string;
  /** Human-friendly label shown in the panel header. */
  label: string;
  /** Optional LaTeX-ish expression for nicer rendering. */
  latex?: string;
  /** Plain-text fallback / always-renderable expression. */
  plain: string;
  inputs: FormulaInput[];
  output: FormulaOutput;
  /** Free-form notes — assumptions, edge cases, validation rules. */
  notes?: string;
  /** Citations or links to upstream specs (SRDs, standards). */
  references?: string[];
}

export interface VizFormulaSet {
  /** Globally unique id, conventionally `<app>:<viz>`. */
  vizId: string;
  /** Visualization title (matches what's shown on the dashboard). */
  label: string;
  /** Slug of the parent app (eg `refinery-lp`). */
  appSlug: string;
  /** Display label for the parent app. */
  appLabel: string;
  formulas: FormulaDef[];
  /**
   * Optional plain-language explanation for non-technical readers. Surfaced
   * by the in-page "Explain" popover on the viz card.
   */
  explanation?: string;
  /**
   * Optional list of `DataSource.id` values relevant to this viz. Used by
   * the data-source icon to scope the Reference panel to the right registry
   * entries.
   */
  dataSourceIds?: string[];
}

// ─── Data source registry ────────────────────────────────────────────────────

export type SystemKind =
  | 'pi-af'
  | 'cognite-cdf'
  | 'sap-erp'
  | 'flowcal'
  | 'tips'
  | 'sirion'
  | 'argus-platts'
  | 'lab-lims'
  | 'apc'
  | 'mes'
  | 'edw'
  | 'eventhubs'
  | 'rest-api'
  | 'other';

export interface DataQualityMetric {
  label: string;
  value: string;
  tone?: 'ok' | 'warn' | 'danger' | 'neutral';
}

export interface IntegrationDetail {
  /** External resource path (Cognite externalId, PI AF path, SAP table, etc). */
  resource: string;
  notes?: string;
}

export interface DataSource {
  id: string;
  name: string;
  kind: SystemKind;
  vendor: string;
  description: string;
  /** Typical data freshness / cadence ("real-time 1Hz", "5-min", "daily"). */
  freshness: string;
  /** Pretty-printed example payload. */
  jsonSample: string;
  qualityMetrics: DataQualityMetric[];
  schema?: string;
  /**
   * Per-system cross-reference. Keyed by SystemKind so a single logical
   * source can document its mapping to Cognite, PI AF, SAP, Flowcal, TIPS,
   * SIRION, etc.
   */
  integrationDetails?: Partial<Record<SystemKind, IntegrationDetail>>;
  /** Optional categorization for the diagram view (eg "Operations", "Markets"). */
  group?: string;
}

export type ConnectorFormat =
  | 'json'
  | 'csv'
  | 'avro'
  | 'parquet'
  | 'opc-ua'
  | 'mqtt'
  | 'rest'
  | 'sql'
  | 'flat-file'
  | 'eventhubs'
  | 'edi';

export interface Connector {
  id: string;
  /** Source DataSource.id */
  fromId: string;
  /** Target DataSource.id */
  toId: string;
  label: string;
  format: ConnectorFormat;
  /** Throughput cadence ("1 Hz", "5 min", "event"). */
  frequency: string;
  /** True if this hop is event-driven rather than polled. */
  eventDriven: boolean;
  /** Average payload size, KB. */
  payloadKbAvg: number;
  /** Pretty-printed example payload. */
  jsonSample: string;
  notes?: string;
}

/**
 * Layout hint for the diagrammed view. Sources are placed by (col,row) on a
 * coarse grid; connectors are inferred from `Connector[]`.
 */
export interface DiagramNodeHint {
  id: string;
  col: number;
  row: number;
  group: string;
}

export interface DataDiagram {
  nodes: DiagramNodeHint[];
}

// ─── Live stream sample ──────────────────────────────────────────────────────

export interface LiveStreamSample {
  /** ISO timestamp. */
  ts: string;
  /** Pretty-printed JSON for this tick. */
  payload: string;
}
