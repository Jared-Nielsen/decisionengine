import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Maximize2, Workflow } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { CONNECTORS, DATA_SOURCES, DIAGRAM } from '../data-sources';
import type { DiagramNodeHint } from '../types';
import { SYSTEM_KIND_META } from './shared';
import { NodeDetailView } from './NodeDetailView';
import { ConnectorDetailView } from './ConnectorDetailView';

interface DiagramViewProps {
  selectedNodeId?: string;
  selectedConnectorId?: string;
  /** When true, lay out for full-screen (no slide-out chrome, side detail panel). */
  fullscreen?: boolean;
}

interface NodeRect {
  id: string;
  group: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const NODE_W = 156;
const NODE_H = 56;
const COL_GAP = 70;
const ROW_GAP = 28;
const PAD_X = 80;
const PAD_Y = 80;

export function DiagramView({ selectedNodeId, selectedConnectorId, fullscreen }: DiagramViewProps) {
  const { openDataSources, openNode, openConnector } = useReference();

  // Derive an initial grid placement from DIAGRAM hints + DATA_SOURCES fallback.
  const initialPositions = useMemo(() => {
    const hintsById = new Map<string, DiagramNodeHint>();
    DIAGRAM.nodes.forEach((n) => hintsById.set(n.id, n));
    const fallbacks: DiagramNodeHint[] = [];
    DATA_SOURCES.forEach((d, i) => {
      if (!hintsById.has(d.id)) {
        fallbacks.push({ id: d.id, col: i % 6, row: Math.floor(i / 6), group: d.group ?? 'misc' });
      }
    });
    const allHints = [...DIAGRAM.nodes, ...fallbacks];
    const map = new Map<string, NodeRect>();
    allHints.forEach((h) => {
      map.set(h.id, {
        id: h.id,
        group: h.group,
        x: PAD_X + h.col * (NODE_W + COL_GAP),
        y: PAD_Y + h.row * (NODE_H + ROW_GAP),
        w: NODE_W,
        h: NODE_H,
      });
    });
    return map;
  }, []);

  // Mutable positions — drag updates this. Reset whenever hints change.
  const [positions, setPositions] = useState<Map<string, NodeRect>>(() => initialPositions);
  useEffect(() => setPositions(new Map(initialPositions)), [initialPositions]);

  // SVG bounds — auto-grow with positions so the canvas stays infinite-ish.
  const bounds = useMemo(() => {
    let maxX = 0;
    let maxY = 0;
    positions.forEach((p) => {
      maxX = Math.max(maxX, p.x + p.w);
      maxY = Math.max(maxY, p.y + p.h);
    });
    return {
      width: Math.max(1200, maxX + PAD_X),
      height: Math.max(700, maxY + PAD_Y),
    };
  }, [positions]);

  // Drag state
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const movedRef = useRef(false);

  // Pan state — translates the entire diagram via a wrapper <g>.
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panDragRef = useRef<{ startClientX: number; startClientY: number; startPanX: number; startPanY: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Convert client coordinates to SVG user-space coordinates.
  const clientToSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: clientX, y: clientY };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: clientX, y: clientY };
    const inv = pt.matrixTransform(ctm.inverse());
    return { x: inv.x, y: inv.y };
  };

  const onNodePointerDown = (id: string, ev: React.PointerEvent<SVGGElement>) => {
    const rect = positions.get(id);
    if (!rect) return;
    ev.stopPropagation();
    const { x, y } = clientToSvg(ev.clientX, ev.clientY);
    dragRef.current = { id, offsetX: x - rect.x, offsetY: y - rect.y };
    movedRef.current = false;
    (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
  };

  // Canvas pan: pointer-down on background starts a pan; the whole diagram
  // translates with the cursor until pointer-up.
  const onCanvasPointerDown = (ev: React.PointerEvent<SVGElement>) => {
    // Only respond to primary button + bare clicks on the background rect.
    if (ev.button !== 0) return;
    panDragRef.current = {
      startClientX: ev.clientX,
      startClientY: ev.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
    };
    setIsPanning(true);
    (ev.currentTarget as Element).setPointerCapture(ev.pointerId);
  };

  const onCanvasPointerMove = (ev: React.PointerEvent<SVGElement>) => {
    const p = panDragRef.current;
    if (!p) return;
    const ctm = svgRef.current?.getScreenCTM();
    // Convert client-space delta to SVG-user-space delta so pan tracks 1:1
    // even when the SVG is scaled by responsive width.
    const dxClient = ev.clientX - p.startClientX;
    const dyClient = ev.clientY - p.startClientY;
    let dx = dxClient;
    let dy = dyClient;
    if (ctm) {
      // Inverse-scale by the CTM's a/d entries (uniform scale assumed).
      const sx = ctm.a || 1;
      const sy = ctm.d || 1;
      dx = dxClient / sx;
      dy = dyClient / sy;
    }
    setPan({ x: p.startPanX + dx, y: p.startPanY + dy });
  };

  const onCanvasPointerUp = (ev: React.PointerEvent<SVGElement>) => {
    panDragRef.current = null;
    setIsPanning(false);
    try {
      (ev.currentTarget as Element).releasePointerCapture(ev.pointerId);
    } catch {
      /* noop */
    }
  };

  const resetPan = () => setPan({ x: 0, y: 0 });

  const onNodePointerMove = (ev: React.PointerEvent<SVGGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { x, y } = clientToSvg(ev.clientX, ev.clientY);
    movedRef.current = true;
    setPositions((prev) => {
      const next = new Map(prev);
      const cur = next.get(drag.id);
      if (!cur) return prev;
      next.set(drag.id, { ...cur, x: x - drag.offsetX, y: y - drag.offsetY });
      return next;
    });
  };

  const onNodePointerUp = (id: string, ev: React.PointerEvent<SVGGElement>) => {
    const wasDrag = movedRef.current;
    dragRef.current = null;
    try {
      (ev.currentTarget as Element).releasePointerCapture(ev.pointerId);
    } catch {
      /* noop */
    }
    if (!wasDrag) {
      // Treat as a click → open node detail.
      openNode(id);
    }
  };

  // Connector paths derived from CURRENT positions (drag-aware).
  const connectorPaths = useMemo(() => {
    const out: Array<{ id: string; d: string; thickness: number }> = [];
    CONNECTORS.forEach((c) => {
      const from = positions.get(c.fromId);
      const to = positions.get(c.toId);
      if (!from || !to) return;
      const x1 = from.x + from.w;
      const y1 = from.y + from.h / 2;
      const x2 = to.x;
      const y2 = to.y + to.h / 2;
      const dx = x2 - x1;
      const horizontal = Math.abs(dx) > 30;
      let d: string;
      if (horizontal) {
        const cx1 = x1 + dx * 0.5;
        const cx2 = x2 - dx * 0.5;
        d = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
      } else {
        const sign = y2 >= y1 ? 1 : -1;
        const offset = 50 * sign;
        const cx1 = x1 + 60;
        const cx2 = x2 - 60;
        d = `M ${x1} ${y1} C ${cx1} ${y1 + offset}, ${cx2} ${y2 + offset}, ${x2} ${y2}`;
      }
      const thickness = Math.max(1.4, Math.min(6, Math.log(c.payloadKbAvg + 1) * 1.5));
      out.push({ id: c.id, d, thickness });
    });
    return out;
  }, [positions]);

  // Group color palette for the node-left bar.
  const groupColors = useMemo(() => {
    const map = new Map<string, string>();
    const palette = ['#22d3ee', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#60a5fa', '#fb923c'];
    let i = 0;
    DIAGRAM.nodes.forEach((n) => {
      if (!map.has(n.group)) {
        map.set(n.group, palette[i % palette.length]);
        i += 1;
      }
    });
    return map;
  }, []);

  if (positions.size === 0) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={openDataSources}
          className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
        >
          <ArrowLeft className="h-3 w-3" />
          Back
        </button>
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-6 text-center text-xs text-slate-500">
          No data sources have been registered yet.
        </div>
      </div>
    );
  }

  // Inline header (only when not fullscreen — the fullscreen wrapper supplies its own).
  const Header = !fullscreen ? (
    <header className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={openDataSources}
        className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to list
      </button>
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <Workflow className="h-3 w-3" />
        Data flow
        <Maximize2 className="ml-2 h-3 w-3" />
      </div>
    </header>
  ) : null;

  const canvas = (
    <div className="relative h-full w-full overflow-auto bg-ink-950/60">
      <svg
        ref={svgRef}
        width={bounds.width}
        height={bounds.height}
        className={[
          'block touch-none select-none',
          isPanning ? 'cursor-grabbing' : 'cursor-grab',
        ].join(' ')}
        onPointerDown={onCanvasPointerDown}
        onPointerMove={onCanvasPointerMove}
        onPointerUp={onCanvasPointerUp}
        onPointerCancel={onCanvasPointerUp}
      >
        <defs>
          <marker
            id="ref-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 8 4 L 0 8 Z" fill="#f59e0b" />
          </marker>
          <marker
            id="ref-arrow-active"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 8 4 L 0 8 Z" fill="#fbbf24" />
          </marker>
          <pattern id="ref-grid" width={40} height={40} patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#0e1626" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Background grid — covers full canvas; serves as pan-start hit target. */}
        <rect width={bounds.width} height={bounds.height} fill="url(#ref-grid)" />

        {/* Everything below pans together via a translate group. */}
        <g transform={`translate(${pan.x} ${pan.y})`}>
        {/* Connectors */}
        {connectorPaths.map((cp) => {
          const isActive = selectedConnectorId === cp.id;
          return (
            <g
              key={cp.id}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                openConnector(cp.id);
              }}
            >
              {/* Hit area */}
              <path d={cp.d} stroke="transparent" strokeWidth={Math.max(14, cp.thickness + 10)} fill="none" />
              <path
                d={cp.d}
                stroke={isActive ? '#fbbf24' : '#f59e0b'}
                strokeOpacity={isActive ? 0.95 : 0.55}
                strokeWidth={cp.thickness}
                fill="none"
                markerEnd={isActive ? 'url(#ref-arrow-active)' : 'url(#ref-arrow)'}
              />
            </g>
          );
        })}

        {/* Nodes */}
        {Array.from(positions.values()).map((p) => {
          const ds = DATA_SOURCES.find((d) => d.id === p.id);
          const meta = ds ? SYSTEM_KIND_META[ds.kind] : SYSTEM_KIND_META.other;
          const groupColor = groupColors.get(p.group) ?? meta.color;
          const isActive = selectedNodeId === p.id;
          return (
            <g
              key={p.id}
              className="cursor-grab active:cursor-grabbing"
              opacity={isActive ? 1 : 0.65}
              onPointerDown={(e) => onNodePointerDown(p.id, e)}
              onPointerMove={onNodePointerMove}
              onPointerUp={(e) => onNodePointerUp(p.id, e)}
              onPointerCancel={(e) => onNodePointerUp(p.id, e)}
            >
              <rect
                x={p.x}
                y={p.y}
                width={p.w}
                height={p.h}
                rx={8}
                fill={isActive ? '#0e1626' : '#0e1626'}
                fillOpacity={isActive ? 1 : 0.55}
                stroke={isActive ? '#fbbf24' : meta.color}
                strokeOpacity={isActive ? 1 : 0.6}
                strokeWidth={isActive ? 2.4 : 1.6}
              />
              <rect x={p.x} y={p.y} width={5} height={p.h} rx={3} fill={groupColor} />
              <text x={p.x + 14} y={p.y + 22} fontSize={12} fill="#e2e8f0" fontWeight={600}>
                {(ds?.name ?? p.id).slice(0, 22)}
              </text>
              <text
                x={p.x + 14}
                y={p.y + 38}
                fontSize={10}
                fill={meta.color}
                style={{ letterSpacing: '0.12em', textTransform: 'uppercase' }}
              >
                {meta.label}
              </text>
              {ds?.freshness && (
                <text
                  x={p.x + p.w - 8}
                  y={p.y + p.h - 8}
                  textAnchor="end"
                  fontSize={9}
                  fill="#64748b"
                  fontFamily="monospace"
                >
                  {ds.freshness}
                </text>
              )}
            </g>
          );
        })}
        </g>
      </svg>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="flex h-full w-full">
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="flex items-center justify-between gap-3 border-b border-ink-800 bg-ink-900/60 px-4 py-2">
            <button
              type="button"
              onClick={openDataSources}
              className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-950/60 px-2.5 py-1 text-[11px] text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to list
            </button>
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-slate-500">
              <span>{DATA_SOURCES.length} sources</span>
              <span>·</span>
              <span>{CONNECTORS.length} connectors</span>
              <span>·</span>
              <button
                type="button"
                onClick={() => setPositions(new Map(initialPositions))}
                className="text-slate-300 hover:text-amber-200"
                title="Reset node layout"
              >
                Reset layout
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={resetPan}
                className="text-slate-300 hover:text-amber-200"
                title="Reset pan to origin"
              >
                Recenter
              </button>
            </div>
          </div>
          {canvas}
        </div>

        {(selectedNodeId || selectedConnectorId) && (
          <aside className="w-[420px] flex-shrink-0 overflow-auto border-l border-ink-800 bg-ink-900/95 px-4 py-4 text-sm text-slate-200">
            {selectedNodeId && <NodeDetailView nodeId={selectedNodeId} />}
            {selectedConnectorId && !selectedNodeId && (
              <ConnectorDetailView connectorId={selectedConnectorId} />
            )}
          </aside>
        )}
      </div>
    );
  }

  // Inline (slide-out) variant — kept for completeness.
  return (
    <div className="space-y-4">
      {Header}
      <div className="overflow-auto rounded-xl border border-ink-700 bg-ink-950/60" style={{ height: 480 }}>
        {canvas}
      </div>
      {selectedNodeId && <NodeDetailView nodeId={selectedNodeId} />}
      {selectedConnectorId && !selectedNodeId && (
        <ConnectorDetailView connectorId={selectedConnectorId} />
      )}
    </div>
  );
}
