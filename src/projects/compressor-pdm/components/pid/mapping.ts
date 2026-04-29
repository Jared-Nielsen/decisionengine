import type { Station } from '../../types';
import {
  equipmentExternalId,
  pidEdgeRelationshipExternalId,
  stationEquipmentExternalId,
  type ProcessEquipmentKind,
} from '../../data/cdfFixtures/fromDemo';

const NODE_SUFFIX_TO_EQUIPMENT: Record<string, ProcessEquipmentKind> = {
  V101: 'suction_scrubber',
  'PB-S': 'suction_bottle',
  'PB-D': 'discharge_bottle',
  E101: 'aftercooler',
  V102: 'ko_drum',
  FCV: 'anti_surge_valve',
  VENT: 'seal_vent',
};

// `<compressorId>-<suffix>` — but compressorId itself may contain hyphens (e.g. "C-01"),
// so we match against the table of known suffixes rather than splitting on '-'.
function splitNodeId(nodeId: string): { compressorId: string; suffix: string } | null {
  for (const suffix of Object.keys(NODE_SUFFIX_TO_EQUIPMENT)) {
    if (nodeId.endsWith(`-${suffix}`)) {
      return { compressorId: nodeId.slice(0, -1 - suffix.length), suffix };
    }
  }
  if (nodeId.endsWith('-K')) {
    return { compressorId: nodeId.slice(0, -2), suffix: 'K' };
  }
  return null;
}

export function pidNodeToAssetExternalId(pidNodeId: string, station: Station): string | null {
  if (pidNodeId === 'inlet') return stationEquipmentExternalId(station.id, 'inlet_header');
  if (pidNodeId === 'outlet') return stationEquipmentExternalId(station.id, 'outlet_header');
  const parts = splitNodeId(pidNodeId);
  if (!parts) return null;
  if (parts.suffix === 'K') return `mg:compressor:${parts.compressorId}`;
  const kind = NODE_SUFFIX_TO_EQUIPMENT[parts.suffix];
  if (!kind) return null;
  return equipmentExternalId(parts.compressorId, kind);
}

export function pidEdgeToRelationshipExternalId(pidEdgeId: string): string {
  return pidEdgeRelationshipExternalId(pidEdgeId);
}
