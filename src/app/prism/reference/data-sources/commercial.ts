// =============================================================================
// Commercial / Markets tier — ERP, contracts, terminal automation, market
// price feeds. Where the trade and the cargo become a number.
// =============================================================================
import type { DataSource } from '../types';

export const COMMERCIAL_SOURCES: DataSource[] = [
  {
    id: 'sap-s4',
    name: 'SAP S/4HANA — MPC ERP',
    kind: 'sap-erp',
    vendor: 'SAP SE',
    description:
      'Single-instance S/4HANA covering materials master, purchasing, sales, contracts, plant maintenance, and finance. Source of truth for nominations, trade tickets, costs, and tax-lot inventory.',
    freshness: 'near real-time — SLT CDC <30 s for transactional tables; master daily',
    jsonSample: `{
  "doc_type": "ME_PO",
  "ebeln": "4500982113",
  "purch_org": "MPC_NA",
  "vendor": "0000312044",
  "material": "C-WCS",
  "plant": "GVR",
  "qty_bbl": 285000,
  "price_usd_bbl": 71.42,
  "incoterm": "FOB Hardisty",
  "delivery_window": ["2026-05-12", "2026-05-18"]
}`,
    qualityMetrics: [
      { label: 'CDC lag p95', value: '24 s', tone: 'ok' },
      { label: 'IDoc backlog', value: '12', tone: 'ok' },
      { label: 'Tax-lot reconciliation', value: '99.94%', tone: 'ok' },
      { label: 'Failed posts (24h)', value: '3', tone: 'warn' },
      { label: 'Master-data exceptions', value: '47 open', tone: 'warn' },
    ],
    schema: 'SAP S/4 master tables (MARA / EBAN / EKPO / VBAK / BSEG)',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'cognite.extractor.sap → assets + events',
        notes: 'Equipment master and PM work orders contextualised onto the asset graph.',
      },
      edw: {
        resource: 'Synapse: raw.sap_* (BSEG / VBAK / EKPO / MARA / EQUI)',
        notes: 'Synapse Link for SAP replicates these tables on a continuous basis.',
      },
      flowcal: {
        resource: 'SAP MM 09 — delivery doc reconciliation',
        notes: 'Custody-transfer net volumes from Flowcal close out SAP delivery docs.',
      },
      sirion: {
        resource: 'SIRION contract anchor (SAP outline agreement)',
        notes: 'Each SIRION contract is bound 1:1 to a SAP outline-agreement number.',
      },
    },
    group: 'Commercial',
  },
  {
    id: 'sirion-clm',
    name: 'SIRION CLM',
    kind: 'sirion',
    vendor: 'SIRION CLM',
    description:
      'Contract Lifecycle Management for crude purchases, product offtakes, MPLX tariff schedules, and JV / JOA agreements. Holds clause-level extracts, obligations, and renewal calendar.',
    freshness: 'event-driven — webhook on signature / amendment',
    jsonSample: `{
  "contract_id": "SIR-2025-WCS-CNRL-014",
  "counterparty": "Canadian Natural Resources",
  "type": "term_purchase_crude",
  "tenor": "2026-01-01..2026-12-31",
  "volume_kbbl_d": 35.0,
  "pricing": "Argus WCS @ Hardisty + diff -1.10 USD/bbl",
  "obligations": ["min_takes_quarterly", "assay_disclosure_30d"],
  "linked_sap_outline": "5500412208"
}`,
    qualityMetrics: [
      { label: 'Active contracts', value: '1,842', tone: 'neutral' },
      { label: 'Clause-extraction confidence', value: '94.1%', tone: 'ok' },
      { label: 'Renewals due 30d', value: '38', tone: 'warn' },
      { label: 'Obligation breaches (90d)', value: '0', tone: 'ok' },
      { label: 'Sync with SAP outline agreements', value: '99.6%', tone: 'ok' },
    ],
    schema: 'SIRION Common Object Model — contract / clause / obligation tree',
    integrationDetails: {
      'sap-erp': {
        resource: 'SAP outline agreement (1:1 anchor)',
      },
      edw: {
        resource: 'Synapse: raw.sirion_obligation_event',
      },
      'rest-api': {
        resource: 'GET /sirion/v2/contracts/{id}',
        notes: 'Optimizer pulls active contract clauses for stochastic crude-purchase formulation.',
      },
    },
    group: 'Commercial',
  },
  {
    id: 'tips-terminals',
    name: 'TIPS — Terminal Automation',
    kind: 'tips',
    vendor: 'Implico',
    description:
      'Terminal Information Processing System covering MPLX truck-loading racks and product terminals. Holds bay assignments, rack tickets, additive injection, and gantry inventory.',
    freshness: 'event-driven — load complete pushes <5 s',
    jsonSample: `{
  "ticket_no": "TIPS-DET-26-04412",
  "terminal": "MPLX-DET-RIVER",
  "bay": "B07",
  "carrier_dot": "USDOT-118422",
  "product": "ULSD-S15",
  "gross_gal": 8492,
  "net_gal": 8463,
  "temp_f": 64.2,
  "loaded_at": "2026-04-28T13:48:12Z"
}`,
    qualityMetrics: [
      { label: 'Tickets / day', value: '~12.4k', tone: 'neutral' },
      { label: 'Reject rate', value: '0.18%', tone: 'ok' },
      { label: 'Additive injection variance', value: '0.4%', tone: 'ok' },
      { label: 'Bay availability', value: '94.2%', tone: 'ok' },
      { label: 'Late ticket arrivals', value: '0.07%', tone: 'ok' },
    ],
    schema: 'TIPS rack / ticket / movement tables',
    integrationDetails: {
      'sap-erp': {
        resource: 'SAP SD outbound delivery + billing',
        notes: 'Loaded ticket reconciles to the SD outbound delivery document.',
      },
      flowcal: {
        resource: 'Flowcal pipeline meter cross-check',
      },
      edw: {
        resource: 'Synapse: raw.tips_ticket_event',
      },
      eventhubs: {
        resource: 'event hub logistics-tips-tickets-v1',
      },
    },
    group: 'Commercial',
  },
  {
    id: 'argus-crude',
    name: 'Argus — Crude & Diff Curves',
    kind: 'argus-platts',
    vendor: 'Argus Media',
    description:
      'Argus daily and intra-day crude assessments — WCS, Bakken, Mars, LLS, Brent, WTI plus regional differentials. Backbone of the optimizer crude-purchase scenario tree.',
    freshness: 'real-time intraday + EOD marks',
    jsonSample: `{
  "publication": "argus_americas_crude",
  "ts": "2026-04-28T14:00:00Z",
  "code": "PA0002001",
  "grade": "WCS Hardisty",
  "value_usd_bbl": 64.18,
  "delta_usd_bbl": -0.42,
  "basis": "Hardisty",
  "tenor": "M+1"
}`,
    qualityMetrics: [
      { label: 'Curve completeness', value: '100% (94 of 94)', tone: 'ok' },
      { label: 'Tick latency', value: '4.8 s p95', tone: 'ok' },
      { label: 'Holiday rollover handled', value: 'auto', tone: 'ok' },
      { label: 'License audit trail', value: 'compliant', tone: 'ok' },
    ],
    schema: 'Argus codes (PAxxxxx) + ISO timestamp + assessment basis',
    integrationDetails: {
      'rest-api': {
        resource: 'GET /price-cache/v1/curves/argus/{code}',
        notes: 'Internal price cache normalises Argus + Platts on the same axis.',
      },
      edw: {
        resource: 'Synapse: raw.argus_tick',
      },
      eventhubs: {
        resource: 'event hub markets-prices-argus-v1',
      },
    },
    group: 'Markets',
  },
  {
    id: 'platts-products',
    name: 'S&P Platts — Products & Cracks',
    kind: 'argus-platts',
    vendor: 'S&P Global Platts',
    description:
      'Platts product assessments — RBOB, ULSD, jet, asphalt, plus refining margins (3:2:1, 5:3:2, Group 3, USGC). Feeds the slate optimizer and margin attribution.',
    freshness: 'real-time intraday + EOD marks',
    jsonSample: `{
  "publication": "platts_us_products",
  "ts": "2026-04-28T14:00:00Z",
  "symbol": "AAGAB00",
  "grade": "RBOB NY Harbor",
  "value_usd_gal": 2.4214,
  "delta_usd_gal": 0.0182,
  "basis": "NYH barge"
}`,
    qualityMetrics: [
      { label: 'Curve completeness', value: '99.6% (211 of 212)', tone: 'ok' },
      { label: 'Tick latency', value: '5.4 s p95', tone: 'ok' },
      { label: 'EOD mark posted', value: 'on time', tone: 'ok' },
      { label: 'Stale codes', value: '1', tone: 'warn' },
    ],
    schema: 'Platts symbols (AAxxxxx) + ISO timestamp + assessment window',
    integrationDetails: {
      'rest-api': {
        resource: 'GET /price-cache/v1/curves/platts/{symbol}',
      },
      edw: {
        resource: 'Synapse: raw.platts_tick',
      },
      eventhubs: {
        resource: 'event hub markets-prices-platts-v1',
      },
    },
    group: 'Markets',
  },
];
