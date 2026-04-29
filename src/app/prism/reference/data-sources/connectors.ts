// =============================================================================
// Connector graph — concrete data flows between sources. Each entry describes
// the on-the-wire payload (jsonSample) rather than the source-side schema.
// =============================================================================
import type { Connector } from '../types';

export const CONNECTORS_LIST: Connector[] = [
  // ─── PI → Cognite (canonical extractor flow) ──────────────────────────────
  {
    id: 'pi-gbr-to-cognite',
    fromId: 'pi-galveston',
    toId: 'cognite-cdf',
    label: 'Cognite PI Extractor — Galveston',
    format: 'json',
    frequency: '1 Hz (per tag, batched 250 ms)',
    eventDriven: false,
    payloadKbAvg: 28,
    jsonSample: `{
  "externalId": "pi:GBR:GBR.CDU1.FI3402.PV",
  "datapoints": [
    {"timestamp": 1745847127512, "value": 84217.6},
    {"timestamp": 1745847128512, "value": 84219.1}
  ]
}`,
    notes: 'Cognite PI Extractor v2.7; backfill window 90d; queue persisted to local Mongo on outage.',
  },
  {
    id: 'pi-gvr-to-cognite',
    fromId: 'pi-garyville',
    toId: 'cognite-cdf',
    label: 'Cognite PI Extractor — Garyville',
    format: 'json',
    frequency: '1 Hz (per tag, batched 250 ms)',
    eventDriven: false,
    payloadKbAvg: 32,
    jsonSample: `{
  "externalId": "pi:GVR:GVR.COK1.TI4501.PV",
  "datapoints": [
    {"timestamp": 1745847127488, "value": 932.4}
  ]
}`,
    notes: 'Highest-volume extractor; ~720k tags.',
  },
  {
    id: 'pi-rbr-to-cognite',
    fromId: 'pi-robinson',
    toId: 'cognite-cdf',
    label: 'Cognite PI Extractor — Robinson',
    format: 'json',
    frequency: '1 Hz (per tag, batched 250 ms)',
    eventDriven: false,
    payloadKbAvg: 18,
    jsonSample: `{
  "externalId": "pi:RBR:RBR.FCC.AI2210.PV",
  "datapoints": [
    {"timestamp": 1745847128014, "value": 0.0148}
  ]
}`,
    notes: 'Smaller AF tree; ~430k tags.',
  },

  // ─── PI ↔ Event Hubs (hot-tag bridge) ─────────────────────────────────────
  {
    id: 'pi-gbr-to-eventhubs',
    fromId: 'pi-galveston',
    toId: 'eventhubs-bus',
    label: 'PI-to-Event Hubs hot-tag bridge',
    format: 'avro',
    frequency: '1 Hz',
    eventDriven: false,
    payloadKbAvg: 1.2,
    jsonSample: `{
  "tag": "GBR.FCC.PI3104.PV",
  "ts": "2026-04-28T14:12:07Z",
  "value": 24.18,
  "site": "GBR"
}`,
    notes: 'Subset of ~3.2k hot tags routed for sub-second consumers (twin, optimizer).',
  },

  // ─── APC ↔ PI (audit historization) ───────────────────────────────────────
  {
    id: 'apc-gbr-to-pi',
    fromId: 'apc-galveston',
    toId: 'pi-galveston',
    label: 'APC controller pins → PI historian',
    format: 'opc-ua',
    frequency: '1 Hz',
    eventDriven: false,
    payloadKbAvg: 4.5,
    jsonSample: `{
  "tag": "GBR.APC.CDU1.MV.FRC3401_SP",
  "ts": "2026-04-28T14:12:07Z",
  "value": 18450.2,
  "quality": "Good"
}`,
    notes: 'Every MV/CV/PV historized for replay; OPC-UA transport.',
  },
  {
    id: 'apc-gvr-to-pi',
    fromId: 'apc-garyville',
    toId: 'pi-garyville',
    label: 'APC controller pins → PI historian',
    format: 'opc-ua',
    frequency: '1 Hz',
    eventDriven: false,
    payloadKbAvg: 5.1,
    jsonSample: `{
  "tag": "GVR.APC.COK.MV.SEV_SP",
  "ts": "2026-04-28T14:12:07Z",
  "value": 102.4,
  "quality": "Good"
}`,
    notes: 'Coker controller historization; aggressive moves, larger envelope.',
  },

  // ─── APC events → Event Hubs (event bus) ──────────────────────────────────
  {
    id: 'apc-gbr-to-eventhubs',
    fromId: 'apc-galveston',
    toId: 'eventhubs-bus',
    label: 'APC events → ops-apc-events-v1',
    format: 'eventhubs',
    frequency: 'event',
    eventDriven: true,
    payloadKbAvg: 0.9,
    jsonSample: `{
  "controller": "GBR-CDU1-DMC3",
  "event": "constraint_violation",
  "cv": "TIC3210",
  "magnitude_pct": 0.4,
  "ts": "2026-04-28T14:12:07Z"
}`,
    notes: 'Move events, mode changes, and constraint pressure.',
  },
  {
    id: 'apc-gvr-to-eventhubs',
    fromId: 'apc-garyville',
    toId: 'eventhubs-bus',
    label: 'APC events → ops-apc-events-v1',
    format: 'eventhubs',
    frequency: 'event',
    eventDriven: true,
    payloadKbAvg: 0.9,
    jsonSample: `{
  "controller": "GVR-COK-RMPCT",
  "event": "mode_change",
  "from": "SEMI",
  "to": "ON",
  "ts": "2026-04-28T13:55:01Z"
}`,
  },

  // ─── MES → EDW & Event Hubs ───────────────────────────────────────────────
  {
    id: 'mes-to-edw',
    fromId: 'mes-mpc',
    toId: 'edw-mpc',
    label: 'MES batch markers → Synapse EDW',
    format: 'parquet',
    frequency: '5-min batch',
    eventDriven: false,
    payloadKbAvg: 96,
    jsonSample: `{
  "batch": {
    "site": "GVR",
    "events": 142,
    "window_start": "2026-04-28T13:55:00Z",
    "window_end": "2026-04-28T14:00:00Z"
  }
}`,
    notes: 'Synapse Pipelines COPY INTO raw.mes_events.',
  },
  {
    id: 'mes-to-eventhubs',
    fromId: 'mes-mpc',
    toId: 'eventhubs-bus',
    label: 'MES events → ops-mes-events-v1',
    format: 'eventhubs',
    frequency: 'event',
    eventDriven: true,
    payloadKbAvg: 1.4,
    jsonSample: `{
  "event_id": "MES-GVR-2026118-00482",
  "type": "feed_change",
  "site": "GVR",
  "unit": "FCC1",
  "ts": "2026-04-28T13:55:00Z"
}`,
  },

  // ─── Lab → Cognite, Flowcal, SAP QM ───────────────────────────────────────
  {
    id: 'lab-gbr-to-cognite',
    fromId: 'lab-galveston',
    toId: 'cognite-cdf',
    label: 'Lab samples → Cognite sequences',
    format: 'json',
    frequency: 'event per release',
    eventDriven: true,
    payloadKbAvg: 6.8,
    jsonSample: `{
  "externalId": "lab:GBR:sample:GBR-2026-118-04412",
  "type": "sequence",
  "rows": [
    {"property": "ron", "value": 92.7},
    {"property": "rvp_psi", "value": 8.1}
  ]
}`,
  },
  {
    id: 'lab-gbr-to-flowcal',
    fromId: 'lab-galveston',
    toId: 'flowcal-marine',
    label: 'Density / API → Flowcal corrections',
    format: 'rest',
    frequency: 'event per movement',
    eventDriven: true,
    payloadKbAvg: 0.6,
    jsonSample: `{
  "movement_id": "GVR-MX-2026-118-A",
  "api_gravity": 22.1,
  "bs_w_pct": 0.42,
  "temp_f": 88.4
}`,
    notes: 'Used to compute net volume from gross.',
  },
  {
    id: 'lab-products-to-sap',
    fromId: 'lab-lims-products',
    toId: 'sap-s4',
    label: 'Cert release → SAP QM usage decision',
    format: 'edi',
    frequency: 'event per cert',
    eventDriven: true,
    payloadKbAvg: 3.4,
    jsonSample: `{
  "cert_no": "MPC-CERT-2026-118-04412",
  "qm_usage_decision": "A",
  "linked_lift": "GVR-LIFT-2026-118-228"
}`,
    notes: 'IDoc QPMK / QINF; ack required.',
  },
  {
    id: 'lab-products-to-tips',
    fromId: 'lab-lims-products',
    toId: 'tips-terminals',
    label: 'Cert eligibility → TIPS',
    format: 'rest',
    frequency: 'event per cert',
    eventDriven: true,
    payloadKbAvg: 0.4,
    jsonSample: `{
  "tank": "GVR-T2104",
  "product": "ULSD-S15",
  "cert_no": "MPC-CERT-2026-118-04412",
  "load_eligible": true
}`,
  },

  // ─── Flowcal → SAP MM (delivery doc) ──────────────────────────────────────
  {
    id: 'flowcal-marine-to-sap',
    fromId: 'flowcal-marine',
    toId: 'sap-s4',
    label: 'Marine custody → SAP MM 09 delivery doc',
    format: 'edi',
    frequency: 'event per movement',
    eventDriven: true,
    payloadKbAvg: 4.8,
    jsonSample: `{
  "movement_id": "GVR-MX-2026-118-A",
  "delivery_doc": "8002184412",
  "net_vol_bbl": 316881.2,
  "meter_factor": 1.00184
}`,
    notes: 'Reconciles tax-lot inventory; ack required.',
  },
  {
    id: 'flowcal-pipe-to-tips',
    fromId: 'flowcal-pipe',
    toId: 'tips-terminals',
    label: 'Rack meters ↔ TIPS gantry',
    format: 'rest',
    frequency: 'event per ticket',
    eventDriven: true,
    payloadKbAvg: 2.1,
    jsonSample: `{
  "ticket_no": "TIPS-DET-26-04412",
  "flowcal_batch": "PA-2026-04-28-WCS-A",
  "delta_gross_gal": 18.4
}`,
    notes: 'Bidirectional reconciliation; deltas reported on close-out.',
  },
  {
    id: 'flowcal-marine-to-cognite',
    fromId: 'flowcal-marine',
    toId: 'cognite-cdf',
    label: 'Custody movement → CDF events',
    format: 'json',
    frequency: 'event per movement',
    eventDriven: true,
    payloadKbAvg: 2.6,
    jsonSample: `{
  "externalId": "custody:GVR:2026-118-A",
  "type": "custody_transfer",
  "startTime": 1745822640000,
  "endTime": 1745847060000,
  "metadata": {"meter_id": "GVR-MPC-003", "net_vol_bbl": "316881.2"}
}`,
  },

  // ─── TIPS → SAP & EDW ────────────────────────────────────────────────────
  {
    id: 'tips-to-sap',
    fromId: 'tips-terminals',
    toId: 'sap-s4',
    label: 'Rack tickets → SAP SD outbound delivery',
    format: 'edi',
    frequency: 'event per ticket',
    eventDriven: true,
    payloadKbAvg: 2.4,
    jsonSample: `{
  "ticket_no": "TIPS-DET-26-04412",
  "sd_delivery": "8004412118",
  "net_gal": 8463,
  "carrier_dot": "USDOT-118422"
}`,
  },
  {
    id: 'tips-to-edw',
    fromId: 'tips-terminals',
    toId: 'edw-mpc',
    label: 'Rack tickets → EDW',
    format: 'parquet',
    frequency: '15-min batch',
    eventDriven: false,
    payloadKbAvg: 142,
    jsonSample: `{
  "batch_window": "2026-04-28T13:45..14:00Z",
  "tickets": 3084,
  "size_kb": 142
}`,
    notes: 'Synapse Pipelines inbound to raw.tips_ticket_event.',
  },

  // ─── SAP → EDW & Cognite ────────────────────────────────────────────────
  {
    id: 'sap-to-edw',
    fromId: 'sap-s4',
    toId: 'edw-mpc',
    label: 'SAP CDC → EDW raw schemas',
    format: 'sql',
    frequency: 'continuous CDC (SLT)',
    eventDriven: true,
    payloadKbAvg: 3.2,
    jsonSample: `{
  "table": "BSEG",
  "op": "INSERT",
  "row": {"BUKRS": "1000", "BELNR": "5100214412", "DMBTR": 384210.18},
  "lsn": "0000000A:0000412B:0001"
}`,
    notes: 'SLT replication; delta-only after initial load.',
  },
  {
    id: 'sap-to-cognite',
    fromId: 'sap-s4',
    toId: 'cognite-cdf',
    label: 'SAP master → Cognite assets / events',
    format: 'json',
    frequency: 'daily',
    eventDriven: false,
    payloadKbAvg: 88,
    jsonSample: `{
  "extractor": "sap-cdf",
  "module": "PM",
  "rows_extracted": 142002,
  "batch_id": "sap-pm-2026-118"
}`,
    notes: 'Equipment master + work orders; nightly run.',
  },

  // ─── SIRION → SAP & Optimizer ───────────────────────────────────────────
  {
    id: 'sirion-to-sap',
    fromId: 'sirion-clm',
    toId: 'sap-s4',
    label: 'Contract → SAP outline agreement anchor',
    format: 'rest',
    frequency: 'event on signature',
    eventDriven: true,
    payloadKbAvg: 6.4,
    jsonSample: `{
  "contract_id": "SIR-2025-WCS-CNRL-014",
  "sap_outline": "5500412208",
  "action": "create"
}`,
  },
  {
    id: 'sirion-to-optimizer',
    fromId: 'sirion-clm',
    toId: 'rest-optimizer-svc',
    label: 'Active clauses → optimizer inputs',
    format: 'rest',
    frequency: 'on solve request',
    eventDriven: false,
    payloadKbAvg: 12,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "clauses": [
    {"contract": "SIR-2025-WCS-CNRL-014", "min_take_kbbl": 35.0, "tenor": "Q2-2026"}
  ]
}`,
    notes: 'Pull-mode; optimizer fetches active clauses at solve start.',
  },

  // ─── Argus / Platts → REST cache → Optimizer & EDW ──────────────────────
  {
    id: 'argus-to-eventhubs',
    fromId: 'argus-crude',
    toId: 'eventhubs-bus',
    label: 'Argus ticks → markets-prices-argus-v1',
    format: 'eventhubs',
    frequency: 'real-time tick',
    eventDriven: true,
    payloadKbAvg: 0.4,
    jsonSample: `{
  "code": "PA0002001",
  "grade": "WCS Hardisty",
  "value_usd_bbl": 64.18,
  "ts": "2026-04-28T14:00:00Z"
}`,
  },
  {
    id: 'platts-to-eventhubs',
    fromId: 'platts-products',
    toId: 'eventhubs-bus',
    label: 'Platts ticks → markets-prices-platts-v1',
    format: 'eventhubs',
    frequency: 'real-time tick',
    eventDriven: true,
    payloadKbAvg: 0.4,
    jsonSample: `{
  "symbol": "AAGAB00",
  "grade": "RBOB NYH",
  "value_usd_gal": 2.4214,
  "ts": "2026-04-28T14:00:00Z"
}`,
  },
  {
    id: 'argus-to-optimizer',
    fromId: 'argus-crude',
    toId: 'rest-optimizer-svc',
    label: 'Crude curves → optimizer scenario tree',
    format: 'rest',
    frequency: 'on solve request',
    eventDriven: false,
    payloadKbAvg: 24,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "curves": ["PA0002001", "PA0002002", "PA0002003"],
  "tenor_horizon": "M+1..M+12"
}`,
    notes: 'Optimizer pulls EOD marks at solve start; intraday via Event Hubs.',
  },
  {
    id: 'platts-to-edw',
    fromId: 'platts-products',
    toId: 'edw-mpc',
    label: 'Platts EOD → Synapse raw.platts_tick',
    format: 'csv',
    frequency: 'daily EOD',
    eventDriven: true,
    payloadKbAvg: 220,
    jsonSample: `{
  "as_of_date": "2026-04-28",
  "rows": 4218,
  "file": "platts_us_products_eod.csv"
}`,
  },

  // ─── External feeds → Internal REST ──────────────────────────────────────
  {
    id: 'ais-to-logistics-rest',
    fromId: 'ais-marine',
    toId: 'rest-optimizer-svc',
    label: 'Vessel ETAs → demurrage Monte-Carlo',
    format: 'rest',
    frequency: '5-min poll',
    eventDriven: false,
    payloadKbAvg: 18,
    jsonSample: `{
  "vessels": [
    {"mmsi": 538008214, "eta": "2026-04-29T11:00:00Z", "destination": "USGAL"}
  ],
  "as_of": "2026-04-28T14:10:00Z"
}`,
    notes: 'Drives Crude Scheduling demurrage MC.',
  },
  {
    id: 'noaa-to-optimizer',
    fromId: 'noaa-weather',
    toId: 'rest-optimizer-svc',
    label: 'Weather hazards → optimizer constraints',
    format: 'rest',
    frequency: 'hourly poll',
    eventDriven: false,
    payloadKbAvg: 6,
    jsonSample: `{
  "alerts": [
    {"region": "Galveston Bay", "type": "small_craft_advisory", "expires": "2026-04-28T22:00:00Z"}
  ]
}`,
  },
  {
    id: 'ferc-to-optimizer',
    fromId: 'ferc-noms',
    toId: 'rest-optimizer-svc',
    label: 'Pipeline OAC → optimizer logistics block',
    format: 'rest',
    frequency: '4-hourly',
    eventDriven: false,
    payloadKbAvg: 8,
    jsonSample: `{
  "tsp": "Colonial Pipeline Co",
  "cycle": "Cycle 3 — 2026-04-28",
  "oac_bbl": 156000
}`,
    notes: 'Used by Integrated Logistics & MPLX network-flow LP.',
  },

  // ─── Cognite → Optimizer (the canonical input plane) ────────────────────
  {
    id: 'cognite-to-optimizer',
    fromId: 'cognite-cdf',
    toId: 'rest-optimizer-svc',
    label: 'CDF time-series + assets → optimizer inputs',
    format: 'rest',
    frequency: 'on solve request',
    eventDriven: false,
    payloadKbAvg: 480,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "data_set": "prism.optimizer.inputs",
  "tag_count": 8420,
  "lab_seq_count": 184,
  "snapshot_at": "2026-04-28T14:00:00Z"
}`,
    notes: 'Snapshot bundle hashed and stored alongside the solver run for reproducibility.',
  },

  // ─── Optimizer → Margin svc / Model registry / Event Hubs ──────────────
  {
    id: 'optimizer-to-margin',
    fromId: 'rest-optimizer-svc',
    toId: 'rest-margin-svc',
    label: 'Solver duals → margin attribution',
    format: 'rest',
    frequency: 'event on solve complete',
    eventDriven: true,
    payloadKbAvg: 14,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "duals": {"crude_balance": 0.18, "fcc_capacity": 1.42},
  "objective_usd_d": 3284119.4
}`,
  },
  {
    id: 'optimizer-to-registry',
    fromId: 'rest-optimizer-svc',
    toId: 'rest-model-registry',
    label: 'Solve artifacts → MLflow registry',
    format: 'rest',
    frequency: 'event on solve complete',
    eventDriven: true,
    payloadKbAvg: 22,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "formulation_hash": "sha256:9c2b...",
  "solver_log_uri": "s3://prism-opt/runs/OPT-2026-118-00184/solver.log",
  "container_digest": "sha256:1144..."
}`,
    notes: 'Reproducibility contract — every solve registered.',
  },
  {
    id: 'optimizer-to-eventhubs',
    fromId: 'rest-optimizer-svc',
    toId: 'eventhubs-bus',
    label: 'Solve completion → opt-solutions-v1',
    format: 'eventhubs',
    frequency: 'event',
    eventDriven: true,
    payloadKbAvg: 1.6,
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "status": "complete",
  "ts": "2026-04-28T14:00:38Z"
}`,
  },

  // ─── Margin svc → EDW (truth-up) ────────────────────────────────────────
  {
    id: 'margin-to-edw',
    fromId: 'rest-margin-svc',
    toId: 'edw-mpc',
    label: 'Margin snapshots → EDW marts',
    format: 'parquet',
    frequency: 'hourly',
    eventDriven: false,
    payloadKbAvg: 64,
    jsonSample: `{
  "as_of_hour": "2026-04-28T14:00:00Z",
  "rows": 184,
  "table": "MART_MARGIN.FCT_HOURLY_MARGIN_BY_SITE"
}`,
  },

  // ─── Model registry events → EDW ────────────────────────────────────────
  {
    id: 'registry-to-edw',
    fromId: 'rest-model-registry',
    toId: 'edw-mpc',
    label: 'MLflow events → EDW lineage tables',
    format: 'json',
    frequency: 'event',
    eventDriven: true,
    payloadKbAvg: 1.8,
    jsonSample: `{
  "event": "model_promoted",
  "model_id": "yield-fcc-gvr",
  "from_stage": "Staging",
  "to_stage": "Production"
}`,
  },
];
