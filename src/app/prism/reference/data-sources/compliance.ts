// =============================================================================
// Compliance / Custody-transfer tier — measurement systems whose numbers go
// onto bills of lading, regulatory filings, and the daily close. Flowcal and
// the product LIMS are the audit trail.
// =============================================================================
import type { DataSource } from '../types';

export const COMPLIANCE_SOURCES: DataSource[] = [
  {
    id: 'flowcal-marine',
    name: 'Flowcal — Marine Custody',
    kind: 'flowcal',
    vendor: 'Quorum',
    description:
      'Custody-transfer measurement for marine receipts and lifts at Garyville, Galveston, and Detroit terminals. Source of certified bill-of-lading volumes and meter-proving records.',
    freshness: 'event per receipt; meter-prove every 30 days',
    jsonSample: `{
  "meter_id": "GVR-MPC-003",
  "facility": "Garyville Marine Dock 2",
  "movement_id": "GVR-MX-2026-118-A",
  "ts_open": "2026-04-28T01:24:00Z",
  "ts_close": "2026-04-28T08:11:00Z",
  "gross_vol_bbl": 318204.7,
  "net_vol_bbl": 316881.2,
  "bs_w_pct": 0.42,
  "temp_f": 88.4,
  "api_gravity": 22.1,
  "prover_factor": 1.00184
}`,
    qualityMetrics: [
      { label: 'Meter factor drift', value: '0.014% (ok)', tone: 'ok' },
      { label: 'Last prove (GVR-003)', value: '11 days ago', tone: 'ok' },
      { label: 'BOL vs Flowcal variance p95', value: '0.06%', tone: 'ok' },
      { label: 'Disputes open', value: '1', tone: 'warn' },
      { label: 'API 21.2 attestation', value: 'current', tone: 'ok' },
    ],
    schema: 'Flowcal movement / meter / prove tables',
    integrationDetails: {
      'sap-erp': {
        resource: 'SAP MM 09 — delivery doc',
        notes: 'Flowcal net volumes settle SAP delivery docs; cert PDF attached as DMS object.',
      },
      'lab-lims': {
        resource: 'LIMS sample tied to movement_id',
        notes: 'Density, BS&W, and API come from the LIMS sample drawn during the movement.',
      },
      'cognite-cdf': {
        resource: 'cognite/events (custody_transfer)',
        notes: 'Each closed movement creates a Cognite event with start/end and metadata.',
      },
    },
    group: 'Compliance',
  },
  {
    id: 'flowcal-pipe',
    name: 'Flowcal — Pipeline & Rack',
    kind: 'flowcal',
    vendor: 'Quorum',
    description:
      'Custody-transfer measurement on MPLX pipelines and the truck-loading racks. Reconciles ticket-by-ticket volumes to TIPS gantry events and SAP outbound deliveries.',
    freshness: 'event per ticket / batch; rack flushes every 15 min',
    jsonSample: `{
  "meter_id": "MPLX-PATOKA-T1",
  "facility": "Patoka pipeline",
  "batch_id": "PA-2026-04-28-WCS-A",
  "ts_open": "2026-04-28T06:00:00Z",
  "ts_close": "2026-04-28T13:42:00Z",
  "gross_vol_bbl": 84112.0,
  "net_vol_bbl": 83982.4,
  "temp_f": 71.0,
  "api_gravity": 22.0,
  "prover_factor": 1.00091
}`,
    qualityMetrics: [
      { label: 'Meter factor drift', value: '0.011%', tone: 'ok' },
      { label: 'Ticket reconciliation rate', value: '99.97%', tone: 'ok' },
      { label: 'Late prove backlog', value: '0', tone: 'ok' },
      { label: 'Audit findings (12mo)', value: '0 material', tone: 'ok' },
    ],
    schema: 'Flowcal movement / meter / prove (pipeline variant)',
    integrationDetails: {
      tips: {
        resource: 'TIPS ticket_no <-> Flowcal batch_id',
        notes: 'Bidirectional reconciliation per ticket.',
      },
      'sap-erp': {
        resource: 'SAP SD outbound delivery',
      },
      edw: {
        resource: 'EDW.RAW.FLOWCAL_BATCH',
      },
    },
    group: 'Compliance',
  },
  {
    id: 'lab-lims-products',
    name: 'Lab LIMS — Product Cert (centralised)',
    kind: 'lab-lims',
    vendor: 'LabWare',
    description:
      'Cross-site product certification system. Issues numbered certificates of analysis on every finished-product lift. Acts as the regulatory record for fuel quality.',
    freshness: 'event-driven — cert issued per lift',
    jsonSample: `{
  "cert_no": "MPC-CERT-2026-118-04412",
  "site": "GVR",
  "tank": "GVR-T2104",
  "product": "ULSD-S15",
  "lot_kbbl": 184.2,
  "issued_at": "2026-04-28T11:42:00Z",
  "specs_passed": ["ASTM D975", "EPA Tier 3"],
  "key_results": {
    "sulfur_ppm": 7.4,
    "cetane_index": 47.1,
    "flash_pt_f": 142.0,
    "cloud_pt_f": -2.0
  }
}`,
    qualityMetrics: [
      { label: 'Certs issued (24h)', value: '184', tone: 'neutral' },
      { label: 'Re-cert rate', value: '0.8%', tone: 'ok' },
      { label: 'Sign-off latency p95', value: '38 min', tone: 'ok' },
      { label: 'EPA filing accuracy', value: '100% (12 mo)', tone: 'ok' },
    ],
    schema: 'LabWare LIMS — certificate / lift / spec tree',
    integrationDetails: {
      'sap-erp': {
        resource: 'SAP QM usage decision + DMS attached PDF',
      },
      tips: {
        resource: 'TIPS bay-load eligibility (pass/fail per cert)',
      },
      'cognite-cdf': {
        resource: 'cognite/files for cert PDF; cognite/sequences for the lab data',
      },
    },
    group: 'Compliance',
  },
];
