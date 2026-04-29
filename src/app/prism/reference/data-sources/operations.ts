// =============================================================================
// Operations-tier data sources — the OT-side telemetry plane that feeds every
// PRISM lens. PI System AF servers per refinery, APC controllers (DMC3 /
// RMPCT), Manufacturing Execution, and the field LIMS sit here.
// =============================================================================
import type { DataSource } from '../types';

export const OPERATIONS_SOURCES: DataSource[] = [
  {
    id: 'pi-galveston',
    name: 'PI AF — Galveston Bay',
    kind: 'pi-af',
    vendor: 'OSIsoft / AVEVA',
    description:
      'Process historian for the Galveston Bay refinery. Holds ~2.1M tags spanning CDU/VDU, FCC, hydrotreaters, hydrogen plant, tank farm, and utilities. Primary OT source of truth for flows, temperatures, pressures, levels, and analyzer outputs.',
    freshness: 'real-time 1 Hz (1 s historian compression)',
    jsonSample: `{
  "tag": "GBR.CDU1.FI3402.PV",
  "ts": "2026-04-28T14:12:07.512Z",
  "value": 84217.6,
  "uom": "BBL/D",
  "quality": "Good",
  "asset": "GBR/CDU1/Charge",
  "descriptor": "Atmospheric tower charge rate"
}`,
    qualityMetrics: [
      { label: 'Tag completeness (24h)', value: '99.62%', tone: 'ok' },
      { label: 'Server lag', value: '240 ms', tone: 'ok' },
      { label: 'Stale tags', value: '14 of 2.1M', tone: 'warn' },
      { label: 'Cert chain', value: 'Valid (renews 2026-09-12)', tone: 'ok' },
      { label: 'Compression deviation', value: '0.31% rel', tone: 'ok' },
    ],
    schema: 'OSIsoft AF taxonomy — site/unit/loop/point hierarchy',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'cognite/timeseries (externalId = pi:GBR:<tag>)',
        notes: 'Cognite PI Extractor mirrors ~640k tags into CDF time series with the AF metadata tree replicated as Cognite assets.',
      },
      apc: {
        resource: 'DMC3 controller PV/MV/CV pins (PI as the read path)',
        notes: 'APC reads PI for steady-state validation; writes setpoints back via OPC, never via PI.',
      },
      eventhubs: {
        resource: 'event hub ot-pi-gbr-tags-v1',
        notes: 'Hot subset (~3,200 tags) mirrored to Azure Event Hubs via the PI-to-Event-Hubs bridge for sub-second consumers.',
      },
    },
    group: 'Operations',
  },
  {
    id: 'pi-garyville',
    name: 'PI AF — Garyville',
    kind: 'pi-af',
    vendor: 'OSIsoft / AVEVA',
    description:
      'Process historian for the Garyville refinery (largest by capacity in the MPC fleet at 593 kbpd). Mirrors the Galveston AF model with site-specific units (alky, coker, two CCRs).',
    freshness: 'real-time 1 Hz',
    jsonSample: `{
  "tag": "GVR.COK1.TI4501.PV",
  "ts": "2026-04-28T14:12:07.488Z",
  "value": 932.4,
  "uom": "DEGF",
  "quality": "Good",
  "asset": "GVR/COKER1/Drum-A",
  "descriptor": "Coke drum skin temperature"
}`,
    qualityMetrics: [
      { label: 'Tag completeness (24h)', value: '99.71%', tone: 'ok' },
      { label: 'Server lag', value: '180 ms', tone: 'ok' },
      { label: 'Stale tags', value: '6 of 1.8M', tone: 'ok' },
      { label: 'Buffered events', value: '0', tone: 'ok' },
      { label: 'Replication to DR', value: '<2 s lag', tone: 'ok' },
    ],
    schema: 'OSIsoft AF taxonomy — mirrored from GBR with site override layer',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'cognite/timeseries (externalId = pi:GVR:<tag>)',
        notes: '~720k tags mirrored; coker drum thermocouples sub-sampled at 1 s.',
      },
      apc: {
        resource: 'RMPCT FCC severity controller',
        notes: 'PI is the audit record for APC decisions; controllers read DCS directly.',
      },
      mes: {
        resource: 'AspenTech aspenONE schedule events',
        notes: 'PI receives MES batch markers as discrete events.',
      },
    },
    group: 'Operations',
  },
  {
    id: 'pi-robinson',
    name: 'PI AF — Robinson',
    kind: 'pi-af',
    vendor: 'OSIsoft / AVEVA',
    description:
      'Process historian for the Robinson refinery (Illinois, 253 kbpd). Smaller AF tree with strong coverage on the FCC, alky, and asphalt blocks.',
    freshness: 'real-time 1 Hz',
    jsonSample: `{
  "tag": "RBR.FCC.AI2210.PV",
  "ts": "2026-04-28T14:12:08.014Z",
  "value": 0.0148,
  "uom": "MOL%",
  "quality": "Good",
  "asset": "RBR/FCC/Reactor",
  "descriptor": "Reactor effluent O2 trace"
}`,
    qualityMetrics: [
      { label: 'Tag completeness (24h)', value: '99.45%', tone: 'ok' },
      { label: 'Server lag', value: '310 ms', tone: 'ok' },
      { label: 'Stale tags', value: '22 of 1.1M', tone: 'warn' },
      { label: 'Buffered events', value: '0', tone: 'ok' },
      { label: 'Failover state', value: 'Primary active', tone: 'ok' },
    ],
    schema: 'OSIsoft AF taxonomy — Robinson site override',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'cognite/timeseries (externalId = pi:RBR:<tag>)',
        notes: '~430k tags mirrored. Backfill window = 90 days.',
      },
      apc: {
        resource: 'DMC3 alky reactor controller',
        notes: 'APC suite is paired 1:1 with PI for shadow-mode validation.',
      },
    },
    group: 'Operations',
  },
  {
    id: 'apc-galveston',
    name: 'APC — DMC3 / RMPCT (Galveston)',
    kind: 'apc',
    vendor: 'AspenTech',
    description:
      'DMC3 and RMPCT advanced process controllers covering CDU, FCC, hydrocrackers, and reformer. Provides setpoint moves, MV/CV/PV pins, controller status, and rate/limit diagnostics.',
    freshness: 'real-time 200 ms (controller execution); 5 s status broadcast',
    jsonSample: `{
  "controller": "GBR-CDU1-DMC3",
  "ts": "2026-04-28T14:12:06.800Z",
  "mode": "ON",
  "mv": [
    {"name": "FRC3401.SP", "target": 18450.2, "move": 12.5, "limit_lo": 16000, "limit_hi": 19000},
    {"name": "TIC3210.SP", "target": 685.0, "move": -0.4, "limit_lo": 650, "limit_hi": 705}
  ],
  "objective_kbbl_d_uplift": 0.27,
  "constraint_pressure": "TIC3210 high"
}`,
    qualityMetrics: [
      { label: 'Controller uptime (30d)', value: '99.1%', tone: 'ok' },
      { label: 'Service factor', value: '93.4%', tone: 'ok' },
      { label: 'Move suppression', value: '4 active', tone: 'warn' },
      { label: 'Model age', value: '38 days (avg)', tone: 'ok' },
      { label: 'Bad-input flags', value: '2', tone: 'warn' },
    ],
    schema: 'AspenTech DMC3 / RMPCT controller objects',
    integrationDetails: {
      'pi-af': {
        resource: 'GBR.APC.<controller>.* tags',
        notes: 'Every controller MV/CV/PV is historized in PI for replay and audit.',
      },
      eventhubs: {
        resource: 'event hub ot-apc-events-v1',
        notes: 'Move events and constraint pressure published for Digital Twin.',
      },
      'rest-api': {
        resource: 'POST /digital-twin/setpoints/validate',
        notes: 'Twin pre-validates every setpoint before APC is allowed to execute.',
      },
    },
    group: 'Operations',
  },
  {
    id: 'apc-garyville',
    name: 'APC — DMC3 / RMPCT (Garyville)',
    kind: 'apc',
    vendor: 'AspenTech',
    description:
      'Garyville APC suite covering coker, two CCRs, hydrocracker, and the alky unit. Notable for high-severity coker controller producing aggressive MV moves.',
    freshness: 'real-time 200 ms',
    jsonSample: `{
  "controller": "GVR-COK-RMPCT",
  "ts": "2026-04-28T14:12:06.220Z",
  "mode": "ON",
  "service_factor_24h": 0.962,
  "mv_count": 14,
  "cv_count": 22,
  "violation_pct": 0.7,
  "uplift_usd_d_est": 18420
}`,
    qualityMetrics: [
      { label: 'Controller uptime (30d)', value: '98.7%', tone: 'ok' },
      { label: 'Service factor', value: '96.2%', tone: 'ok' },
      { label: 'Operator overrides (24h)', value: '3', tone: 'ok' },
      { label: 'Model age', value: '52 days (avg)', tone: 'warn' },
      { label: 'Closed-loop margin (30d)', value: '$2.10/bbl', tone: 'ok' },
    ],
    schema: 'AspenTech DMC3 / RMPCT controller objects',
    integrationDetails: {
      'pi-af': {
        resource: 'GVR.APC.<controller>.* tags',
        notes: 'Bidirectional — PI is the historian, APC is the actuator.',
      },
      eventhubs: {
        resource: 'event hub ot-apc-events-v1 (partition by site)',
      },
    },
    group: 'Operations',
  },
  {
    id: 'mes-mpc',
    name: 'MES — aspenONE Schedule',
    kind: 'mes',
    vendor: 'AspenTech',
    description:
      'Manufacturing Execution layer providing batch and run markers, charge composition, unit-state events, and operator log entries. Bridges shift operations to planning.',
    freshness: 'event-driven; ~5 min mean inter-arrival',
    jsonSample: `{
  "event_id": "MES-GVR-2026118-00482",
  "site": "GVR",
  "unit": "FCC1",
  "ts": "2026-04-28T13:55:00Z",
  "type": "feed_change",
  "from_blend": "WCS70/Bakken30",
  "to_blend": "WCS55/Bakken35/Mars10",
  "operator": "rcollins",
  "shift": "B"
}`,
    qualityMetrics: [
      { label: 'Event lag', value: '12 s p95', tone: 'ok' },
      { label: 'Daily event volume', value: '~9.4k', tone: 'ok' },
      { label: 'Operator-tag completeness', value: '97.8%', tone: 'warn' },
      { label: 'Reconciliation gap', value: '0.4% vs SAP', tone: 'ok' },
    ],
    schema: 'aspenONE Schedule event model',
    integrationDetails: {
      edw: {
        resource: 'Synapse: ops.mes_event_fact',
        notes: 'Daily DDL-stable extract loaded via Synapse Pipelines.',
      },
      'sap-erp': {
        resource: 'SAP PP-PI process orders',
        notes: 'Process-order confirmations posted from MES via IDoc.',
      },
      eventhubs: {
        resource: 'event hub ops-mes-events-v1',
      },
    },
    group: 'Operations',
  },
  {
    id: 'lab-galveston',
    name: 'Lab LIMS — Galveston',
    kind: 'lab-lims',
    vendor: 'LabWare',
    description:
      'Site lab system holding crude assays, intermediate stream properties, and finished-product certifications. Source of truth for distillation cuts, sulphur, RVP, octane, cetane, and metals.',
    freshness: 'batch — hourly to daily depending on test queue',
    jsonSample: `{
  "sample_id": "GBR-2026-118-04412",
  "tank": "GBR-T2104",
  "material": "RBOB-87",
  "drawn_at": "2026-04-28T07:32:00Z",
  "tests": {
    "ron": 92.7,
    "mon": 83.4,
    "rvp_psi": 8.1,
    "sulfur_ppm": 7.2,
    "benzene_volpct": 0.42
  },
  "status": "released"
}`,
    qualityMetrics: [
      { label: 'Sample turnaround p50', value: '64 min', tone: 'ok' },
      { label: 'Sample turnaround p95', value: '218 min', tone: 'warn' },
      { label: 'Out-of-spec rate', value: '1.4%', tone: 'ok' },
      { label: 'Instrument calibration debt', value: '2 instruments', tone: 'warn' },
    ],
    schema: 'LabWare LIMS — sample / test / result tables',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'cognite/sequences (lab:GBR:sample:<id>)',
        notes: 'Each released sample produces a Cognite sequence; properties become typed events.',
      },
      'sap-erp': {
        resource: 'SAP QM inspection lots',
        notes: 'Releases trigger SAP QM usage decisions; certs are written back as documents.',
      },
      flowcal: {
        resource: 'Flowcal density input',
        notes: 'Density and BS&W from LIMS feed Flowcal volume corrections.',
      },
    },
    group: 'Operations',
  },
];
