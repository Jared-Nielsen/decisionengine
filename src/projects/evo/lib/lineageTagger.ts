// Algorithm 8: Knowledge Graph Enrichment & Lineage Tagging (SRD §6, Algo 8)
import type { LineageRecord } from '../types';

export type DataSource = 'PI' | 'SAP' | 'DRA' | 'SEEQ' | 'ECON' | 'MPLX';
export type DataTier = 'raw' | 'normalized' | 'enriched' | 'derived';
export type ResourceType = 'timeseries' | 'event' | 'sequence' | 'asset';

export interface LineageNode {
  resourceId: string;
  resourceType: ResourceType;
  source: DataSource;
  tier: DataTier;
  lastRefreshedAt: string;
  dataQualityScore: number;
  confidenceScore: number;
  pipelineName: string;
  parentId?: string;
}

export interface LineageGraph {
  nodes: LineageNode[];
  edges: Array<{ from: string; to: string; transformationId: string }>;
}

const PIPELINE_FOR_SOURCE: Record<DataSource, string> = {
  PI:   'pi_realtime_stream',
  SEEQ: 'seeq_anomaly_poll',
  SAP:  'sap_workorder_4h',
  DRA:  'dra_lp_plan_daily',
  ECON: 'economics_prices_15min',
  MPLX: 'mplx_inventory_4h',
};

export function createLineageRecord(
  resourceId: string,
  resourceType: ResourceType,
  source: DataSource,
  tier: DataTier,
  qualityScore: number,
  confidenceScore: number,
  _parentId?: string,
): LineageRecord {
  return {
    resourceId,
    resourceType,
    source,
    tier,
    lastRefreshedAt: new Date().toISOString(),
    dataQualityScore: qualityScore,
    confidenceScore,
    pipelineName: PIPELINE_FOR_SOURCE[source],
  };
}

// Build a lineage graph showing the flow from raw PI → normalized → margin
export function buildMarginLineageGraph(siteCode: string, qualityScore: number): LineageGraph {
  const site = siteCode.toLowerCase();
  const now = new Date().toISOString();

  const nodes: LineageNode[] = [
    {
      resourceId: `ts_${site}_cdu01_fi100_flow_raw`,
      resourceType: 'timeseries', source: 'PI', tier: 'raw',
      lastRefreshedAt: now, dataQualityScore: qualityScore, confidenceScore: 1.0,
      pipelineName: 'pi_realtime_stream',
    },
    {
      resourceId: `ts_${site}_cdu01_fi100_flow_normalized`,
      resourceType: 'timeseries', source: 'PI', tier: 'normalized',
      lastRefreshedAt: now, dataQualityScore: qualityScore, confidenceScore: 1.0,
      pipelineName: 'pi_realtime_stream',
      parentId: `ts_${site}_cdu01_fi100_flow_raw`,
    },
    {
      resourceId: `ts_price_wti_spot`,
      resourceType: 'timeseries', source: 'ECON', tier: 'raw',
      lastRefreshedAt: now, dataQualityScore: 95, confidenceScore: 0.99,
      pipelineName: 'economics_prices_15min',
    },
    {
      resourceId: `seq_margin_${site}_current`,
      resourceType: 'sequence', source: 'ECON', tier: 'derived',
      lastRefreshedAt: now, dataQualityScore: qualityScore, confidenceScore: 0.92,
      pipelineName: 'economics_prices_15min',
      parentId: `ts_${site}_cdu01_fi100_flow_normalized`,
    },
    {
      resourceId: `seq_assay_wti_distcurve`,
      resourceType: 'sequence', source: 'DRA', tier: 'raw',
      lastRefreshedAt: now, dataQualityScore: 98, confidenceScore: 1.0,
      pipelineName: 'dra_lp_plan_daily',
    },
  ];

  const edges = [
    { from: `ts_${site}_cdu01_fi100_flow_raw`, to: `ts_${site}_cdu01_fi100_flow_normalized`, transformationId: 'pi_normalize' },
    { from: `ts_${site}_cdu01_fi100_flow_normalized`, to: `seq_margin_${site}_current`, transformationId: 'econ_margin_calc' },
    { from: `ts_price_wti_spot`, to: `seq_margin_${site}_current`, transformationId: 'econ_margin_calc' },
    { from: `seq_assay_wti_distcurve`, to: `seq_margin_${site}_current`, transformationId: 'econ_margin_calc' },
  ];

  return { nodes, edges };
}

export function explainLineage(resourceId: string, graph: LineageGraph): string {
  const node = graph.nodes.find(n => n.resourceId === resourceId);
  if (!node) return 'Resource not found in lineage graph.';

  const parts: string[] = [];
  parts.push(`Resource: ${resourceId}`);
  parts.push(`Source: ${node.source} | Tier: ${node.tier} | Pipeline: ${node.pipelineName}`);
  parts.push(`Last refreshed: ${node.lastRefreshedAt}`);
  parts.push(`Data quality score: ${node.dataQualityScore}/100 | Confidence: ${(node.confidenceScore * 100).toFixed(0)}%`);

  if (node.parentId) {
    const incoming = graph.edges.filter(e => e.to === resourceId);
    if (incoming.length > 0) {
      parts.push(`Produced by transformation: ${incoming.map(e => e.transformationId).join(', ')}`);
      parts.push(`Upstream inputs: ${incoming.map(e => e.from).join(', ')}`);
    }
  }

  return parts.join('\n');
}
