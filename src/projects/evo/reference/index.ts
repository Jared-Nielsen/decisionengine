import type { ReferenceManifest } from '@/projects/reference-types';
import { dataSources } from './dataSources';
import { formulas } from './formulas';
import { testCases } from './testCases';
import { validation } from './validation';

export const referenceManifest: ReferenceManifest = {
  engineId: 'evo',
  engineName: 'EVO Silo 2 — Data Foundation & Integration',
  dataSources,
  formulas,
  testCases,
  validation,
  glossary: [
    { term: 'PI System (AVEVA PI)', definition: 'Process historian storing billions of timestamped sensor readings from refinery instruments. Tags named as {SITE}.{UNIT}.{INSTRUMENT}.{MEASURE}.', source: 'AVEVA PI documentation' },
    { term: 'Seeq', definition: 'Analytics platform built on PI data. Engineers publish calculated KPIs and anomaly detections as signals accessible via REST API.', source: 'Seeq documentation' },
    { term: 'DRA', definition: 'MPC internal operational data platform. Contains LP model outputs (planned operating rates and yields) and crude assay library.', source: 'MPC internal' },
    { term: 'Knowledge Graph', definition: 'A connected graph of nodes and relationships (Company → Refinery → Unit → Equipment → Sensor) answering multi-hop questions like "units running above 95% utilization with a TA in 30 days."', source: 'SRD §4' },
    { term: 'Entity Matching', definition: 'Automated process of linking records from different systems (PI tags and SAP equipment) that refer to the same physical asset. Uses deterministic parsing then ML bigram similarity.', source: 'SRD §6 Algorithms 2–3' },
    { term: 'CDF FDM', definition: 'Cognite Data Fusion Flexible Data Model. Strongly-typed, graph-queryable schema sitting above CDF core resources. EVO uses "mpc_evo" space, "evo_core" model.', source: 'Cognite CDF documentation' },
    { term: 'Crack Spread', definition: 'The margin difference between crude oil cost and the value of refined products produced. The primary economic signal driving refinery planning.', source: 'Industry standard' },
    { term: 'Crude Slate', definition: 'The specific mix of crude oil types purchased and processed by a refinery for a given period, expressed as volume fractions.', source: 'MPC planning standard' },
    { term: 'Turnaround (TA)', definition: 'A planned maintenance shutdown of a process unit. Major TAs may last 30–60 days and cost $50M+. Critical input to Silo 5 (Turnaround Scheduler).', source: 'SAP PM module' },
    { term: 'MPLX', definition: 'Marathon Petroleum\'s master limited partnership owning midstream infrastructure (crude and product pipelines, storage terminals, gathering systems).', source: 'MPLX LP' },
    { term: 'LP Model', definition: 'Linear Program — the mathematical optimization model run by DRA to determine the economically optimal refinery operating plan given crude inputs, product prices, and unit constraints.', source: 'DRA documentation' },
    { term: 'Functional Location (FL)', definition: 'SAP hierarchical identifier for physical locations: {SITE}-{UNIT}-{EQUIP_TYPE}-{NUMBER}. Primary key for SAP-to-CDF entity linking.', source: 'SAP PM module' },
    { term: 'ETL', definition: 'Extract, Transform, Load — the three-step data pipeline process. Silo 2 implements 9 ETL pipelines registered as CDF Extraction Pipelines with heartbeat monitoring.', source: 'General data engineering' },
    { term: 'Data Quality Score (DQS)', definition: 'Composite 0–100 score per refinery: Freshness (30) + Completeness (30) + Accuracy (25) + Consistency (15). Controls whether downstream optimization engines can run with full confidence.', source: 'SRD §6 Algorithm 5' },
  ],
  standards: [
    { code: 'NERC CIP-002 to CIP-015', title: 'NERC Critical Infrastructure Protection Standards', relevance: 'Data classification guidance for BES (Bulk Electric System) assets. Process data for BES-related tags classified per CIP-002; CIP-011 info protection controls applied.' },
    { code: 'API 670', title: 'Machinery Protection Systems', relevance: 'PI vibration tag measurement chains for compressors; referenced by entity matching for rotating equipment tags.' },
    { code: 'ASTM D4052', title: 'Standard Test Method for Density and Relative Density of Liquids', relevance: 'Basis for specific-gravity weighting in crude assay blending algorithm (Algorithm 6).' },
    { code: 'OWASP Top 10', title: 'Open Web Application Security Project — Top 10 Web Application Security Risks', relevance: 'NFR-06 mandates OWASP Top 10 mitigations for all API integration code. No credentials in source code; all via Azure Key Vault / CDF OIDC.' },
    { code: 'ISO 8601', title: 'Date and time — Representations for information interchange', relevance: 'All timestamps in EVO use ISO-8601 UTC format consistently across all 6 data source schemas.' },
  ],
};
