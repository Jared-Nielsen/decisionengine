// =============================================================================
// PRISM data-source registry — barrel.
//
// Sources are grouped into per-tier modules so each tier can evolve
// independently. All exports are flat (DataSource[] / Connector[] / DataDiagram)
// for the consumer.
// =============================================================================
import type { Connector, DataDiagram, DataSource, DiagramNodeHint } from '../types';
import { OPERATIONS_SOURCES } from './operations';
import { STREAMING_SOURCES } from './streaming';
import { COMMERCIAL_SOURCES } from './commercial';
import { COMPLIANCE_SOURCES } from './compliance';
import { EXTERNAL_SOURCES } from './external';
import { SERVICE_SOURCES } from './services';
import { CONNECTORS_LIST } from './connectors';

export const DATA_SOURCES: DataSource[] = [
  ...OPERATIONS_SOURCES,
  ...STREAMING_SOURCES,
  ...COMMERCIAL_SOURCES,
  ...COMPLIANCE_SOURCES,
  ...EXTERNAL_SOURCES,
  ...SERVICE_SOURCES,
];

export const CONNECTORS: Connector[] = CONNECTORS_LIST;

// ─── Diagram layout ──────────────────────────────────────────────────────────
// Coarse 6-column grid, left → right roughly by data flow:
//   col 1: OT field systems (PI, APC, Lab, MES)
//   col 2: Site-level integration (Flowcal, TIPS)
//   col 3: Streaming foundation (Event Hubs, Cognite)
//   col 4: Compliance / lab cert
//   col 5: Commercial systems (SAP, SIRION, prices, externals)
//   col 6: Internal services + analytics (REST APIs, EDW)
const NODES: DiagramNodeHint[] = [
  // col 1 — Operations / OT
  { id: 'pi-galveston', col: 1, row: 1, group: 'Operations' },
  { id: 'pi-garyville', col: 1, row: 2, group: 'Operations' },
  { id: 'pi-robinson', col: 1, row: 3, group: 'Operations' },
  { id: 'apc-galveston', col: 1, row: 4, group: 'Operations' },
  { id: 'apc-garyville', col: 1, row: 5, group: 'Operations' },
  { id: 'mes-mpc', col: 1, row: 6, group: 'Operations' },
  { id: 'lab-galveston', col: 1, row: 7, group: 'Operations' },

  // col 2 — Compliance / custody
  { id: 'flowcal-marine', col: 2, row: 1, group: 'Compliance' },
  { id: 'flowcal-pipe', col: 2, row: 2, group: 'Compliance' },
  { id: 'lab-lims-products', col: 2, row: 3, group: 'Compliance' },
  { id: 'tips-terminals', col: 2, row: 5, group: 'Compliance' },

  // col 3 — Streaming foundation
  { id: 'eventhubs-bus', col: 3, row: 2, group: 'Streaming' },
  { id: 'cognite-cdf', col: 3, row: 4, group: 'Streaming' },

  // col 4 — Commercial backbone
  { id: 'sap-s4', col: 4, row: 2, group: 'Commercial' },
  { id: 'sirion-clm', col: 4, row: 4, group: 'Commercial' },

  // col 5 — Markets & externals
  { id: 'argus-crude', col: 5, row: 1, group: 'Markets' },
  { id: 'platts-products', col: 5, row: 2, group: 'Markets' },
  { id: 'ais-marine', col: 5, row: 4, group: 'Markets' },
  { id: 'noaa-weather', col: 5, row: 5, group: 'Markets' },
  { id: 'ferc-noms', col: 5, row: 6, group: 'Markets' },

  // col 6 — Analytics / services
  { id: 'rest-optimizer-svc', col: 6, row: 1, group: 'Analytics' },
  { id: 'rest-margin-svc', col: 6, row: 3, group: 'Analytics' },
  { id: 'rest-model-registry', col: 6, row: 4, group: 'Analytics' },
  { id: 'edw-mpc', col: 6, row: 6, group: 'Analytics' },
];

export const DIAGRAM: DataDiagram = { nodes: NODES };

export function findDataSource(id: string): DataSource | undefined {
  return DATA_SOURCES.find((d) => d.id === id);
}

export function findConnector(id: string): Connector | undefined {
  return CONNECTORS.find((c) => c.id === id);
}
