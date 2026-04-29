import { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  type Edge,
  type EdgeMouseHandler,
  type Node,
  type NodeMouseHandler,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useCompressorStore } from '../stores/useCompressorStore';
import { compressorHealth, sensorStats } from '../lib/analytics';
import type { Compressor, Station } from '../types';
import { PID_NODE_TYPES } from './pid/nodes';
import { COMPRESSOR_TEMPLATES } from '../data/compressorTemplates';
import { PidTelemetryPanel, type PidSelection } from './pid/Telemetry';
import {
  pidEdgeToRelationshipExternalId,
  pidNodeToAssetExternalId,
} from './pid/mapping';

function processEdge(id: string, source: string, target: string, label?: string, dashed = false): Edge {
  return {
    id,
    source,
    target,
    label,
    animated: !dashed,
    style: { stroke: dashed ? '#64748b' : '#22d3ee', strokeWidth: 1.5, strokeDasharray: dashed ? '4 3' : undefined },
    labelStyle: { fill: '#94a3b8', fontSize: 10 },
    labelBgStyle: { fill: '#0e1626' },
    markerEnd: { type: MarkerType.ArrowClosed, color: dashed ? '#64748b' : '#22d3ee' },
  };
}

/**
 * Build an ISA-style train diagram:
 *   inlet header → suction scrubber → suction pulsation/inlet plenum →
 *   compressor (driver attached) → discharge pulsation/discharge nozzle →
 *   aftercooler (E-xxx) → discharge KO drum (recip only) → outlet header.
 *
 *   Recycle / anti-surge loop returns through a control valve from
 *   discharge back to the suction header (centrifugal).
 *
 *   Centrifugal also shows a dry-gas seal vent triangle.
 */
function buildTrain(station: Station, compressors: Compressor[]) {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  const COL_X = {
    inlet: 0,
    scrubber: 220,
    suctionBottle: 410,
    compressor: 600,
    dischargeBottle: 820,
    cooler: 1010,
    ko: 1190,
    outlet: 1370,
    cv: 700,
    vent: 600,
  };

  nodes.push({
    id: 'inlet',
    type: 'header',
    position: { x: COL_X.inlet, y: 100 },
    data: { tag: `${station.id}-HDR-IN`, label: 'INLET HEADER', sub: `${station.basin}` },
  });
  nodes.push({
    id: 'outlet',
    type: 'header',
    position: { x: COL_X.outlet, y: 100 },
    data: { tag: `${station.id}-HDR-OUT`, label: 'OUTLET HEADER', sub: `SLA ${station.throughputMmcfd} mmcfd` },
  });

  station.compressorIds.forEach((id, i) => {
    const c = compressors.find((x) => x.id === id);
    if (!c) return;
    const tpl = COMPRESSOR_TEMPLATES[c.frame];
    if (!tpl) return; // stale persisted dataset from a prior schema — skip
    const h = compressorHealth(c);

    const yBase = 260 + i * 280;

    const flow = c.sensors.flow ? sensorStats(c.sensors.flow) : undefined;
    const dischP = c.sensors.discharge_pressure ? sensorStats(c.sensors.discharge_pressure) : undefined;
    const sealP = c.sensors.seal_dp ? sensorStats(c.sensors.seal_dp) : undefined;
    const sucP = c.sensors.suction_pressure ? sensorStats(c.sensors.suction_pressure) : undefined;
    const valveDp = c.sensors.valve_dp ? sensorStats(c.sensors.valve_dp) : undefined;
    const surge = c.sensors.surge_margin ? sensorStats(c.sensors.surge_margin) : undefined;

    const scrubberId = `${id}-V101`;
    nodes.push({
      id: scrubberId,
      type: 'scrubber',
      position: { x: COL_X.scrubber, y: yBase - 30 },
      data: {
        tag: `V-101-${id}`,
        label: 'SUCTION SCRUBBER',
        sub: `${c.name}`,
        metric: sucP ? `${sucP.current.toFixed(0)} psi` : undefined,
      },
    });

    const sucBottleId = `${id}-PB-S`;
    nodes.push({
      id: sucBottleId,
      type: 'pulsation',
      position: { x: COL_X.suctionBottle, y: yBase },
      data: {
        tag: c.kind === 'reciprocating' ? 'PB-S' : 'PLENUM-IN',
        label: c.kind === 'reciprocating' ? 'SUC PULSATION BOTTLE' : 'INLET PLENUM',
        sub: c.frame,
      },
    });

    const compId = `${id}-K`;
    nodes.push({
      id: compId,
      type: 'compressor',
      position: { x: COL_X.compressor, y: yBase },
      data: {
        tag: c.tag,
        label: `${c.name} · ${c.manufacturer}`,
        sub: `${c.frame} · ${c.driver}`,
        metric: `score ${h.score}`,
        status: h.status,
        kind: c.kind,
        throws: tpl.throwsOrStages,
      },
    });

    const dischBottleId = `${id}-PB-D`;
    nodes.push({
      id: dischBottleId,
      type: 'pulsation',
      position: { x: COL_X.dischargeBottle, y: yBase },
      data: {
        tag: c.kind === 'reciprocating' ? 'PB-D' : 'NOZZLE-OUT',
        label: c.kind === 'reciprocating' ? 'DISCH PULSATION BOTTLE' : 'DISCHARGE NOZZLE',
        sub: valveDp ? `valve ΔP ${valveDp.current.toFixed(1)} psi` : undefined,
      },
    });

    const coolerId = `${id}-E101`;
    nodes.push({
      id: coolerId,
      type: 'exchanger',
      position: { x: COL_X.cooler, y: yBase },
      data: {
        tag: `E-101-${id}`,
        label: 'AFTERCOOLER',
        sub: 'air-cooled',
        metric: dischP ? `${dischP.current.toFixed(0)} psi` : undefined,
      },
    });

    if (c.kind === 'reciprocating') {
      const koId = `${id}-V102`;
      nodes.push({
        id: koId,
        type: 'scrubber',
        position: { x: COL_X.ko, y: yBase - 30 },
        data: {
          tag: `V-102-${id}`,
          label: 'DISCH KO DRUM',
          sub: c.name,
          metric: flow ? `${flow.current.toFixed(0)} mmcfd` : undefined,
        },
      });
      edges.push(processEdge(`${id}-e1`, 'inlet', scrubberId, 'gas in'));
      edges.push(processEdge(`${id}-e2`, scrubberId, sucBottleId));
      edges.push(processEdge(`${id}-e3`, sucBottleId, compId));
      edges.push(processEdge(`${id}-e4`, compId, dischBottleId));
      edges.push(processEdge(`${id}-e5`, dischBottleId, coolerId));
      edges.push(processEdge(`${id}-e6`, coolerId, koId));
      edges.push(processEdge(`${id}-e7`, koId, 'outlet', flow ? `${flow.current.toFixed(0)} mmcfd` : undefined));
    } else {
      // Anti-surge / recycle valve loop
      const cvId = `${id}-FCV`;
      nodes.push({
        id: cvId,
        type: 'cv',
        position: { x: COL_X.cv, y: yBase + 200 },
        data: {
          tag: `FCV-101-${id}`,
          label: 'ANTI-SURGE VALVE',
          sub: 'recycle to suction',
          status: surge ? (surge.current <= 7 ? 'critical' : surge.current <= 12 ? 'degraded' : 'healthy') : 'healthy',
          metric: surge ? `surge ${surge.current.toFixed(1)} %` : undefined,
        },
      });
      const ventId = `${id}-VENT`;
      nodes.push({
        id: ventId,
        type: 'vent',
        position: { x: COL_X.vent + 100, y: yBase - 180 },
        data: {
          tag: `VT-${id}`,
          label: 'DRY-GAS SEAL VENT',
          status: sealP ? (sealP.current <= 35 ? 'critical' : sealP.current <= 50 ? 'degraded' : 'healthy') : 'healthy',
          metric: sealP ? `seal ΔP ${sealP.current.toFixed(0)} psi` : undefined,
        },
      });

      edges.push(processEdge(`${id}-e1`, 'inlet', scrubberId, 'gas in'));
      edges.push(processEdge(`${id}-e2`, scrubberId, sucBottleId));
      edges.push(processEdge(`${id}-e3`, sucBottleId, compId));
      edges.push(processEdge(`${id}-e4`, compId, dischBottleId));
      edges.push(processEdge(`${id}-e5`, dischBottleId, coolerId));
      edges.push(processEdge(`${id}-e7`, coolerId, 'outlet', flow ? `${flow.current.toFixed(0)} mmcfd` : undefined));
      // Recycle path
      edges.push({
        ...processEdge(`${id}-e8`, coolerId, cvId, 'recycle', true),
      });
      edges.push(processEdge(`${id}-e9`, cvId, sucBottleId, 'to suction', true));
      // Seal vent
      edges.push({ ...processEdge(`${id}-vent`, compId, ventId, 'seal vent', true), sourceHandle: 'recycle-out' });
    }
  });

  return { nodes, edges };
}

export function PIDDiagram() {
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const stations = useCompressorStore((s) => s.stations);
  const compressors = useCompressorStore((s) => s.compressors);

  const station = useMemo(
    () => stations.find((s) => s.id === stationId),
    [stations, stationId],
  );

  const { nodes, edges } = useMemo(() => {
    if (!station) return { nodes: [], edges: [] };
    return buildTrain(station, compressors);
  }, [station, compressors]);

  const [selection, setSelection] = useState<PidSelection | null>(null);

  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, node) => {
      if (!station) return;
      const xid = pidNodeToAssetExternalId(node.id, station);
      if (!xid) return;
      setSelection({ kind: 'node', assetExternalId: xid });
    },
    [station],
  );

  const handleEdgeClick = useCallback<EdgeMouseHandler>(
    (_, edge) => {
      setSelection({
        kind: 'edge',
        relationshipExternalId: pidEdgeToRelationshipExternalId(edge.id),
      });
    },
    [],
  );

  const handlePaneClick = useCallback(() => setSelection(null), []);

  return (
    <div className="flex h-[700px] gap-0">
      <div className="panel relative min-h-0 flex-1 overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={PID_NODE_TYPES}
          onNodeClick={handleNodeClick}
          onEdgeClick={handleEdgeClick}
          onPaneClick={handlePaneClick}
          fitView
          proOptions={{ hideAttribution: true }}
          nodesDraggable
          nodesConnectable={false}
        >
          <Background color="#1a2542" gap={20} />
          <Controls className="!bg-ink-900 !border-ink-700" />
        </ReactFlow>
      </div>
      <PidTelemetryPanel selection={selection} onClose={() => setSelection(null)} />
    </div>
  );
}
