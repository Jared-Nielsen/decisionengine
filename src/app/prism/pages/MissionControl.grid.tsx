// Mission Control · responsive grid
// -----------------------------------------------------------------------------
// Renders the locking 12-column wall grid. Each widget is positioned via inline
// `gridColumn` / `gridRow` so layout state stays in JS and the CSS never lies
// about the truth. In edit mode each card grows handles and the user can:
//   - drag the top-left handle to reposition a widget on the grid
//   - drag the bottom-right handle to resize a widget in 1-cell increments
//   - click the X to remove a widget
// Drops from the left-side palette also land here; the host page passes the
// container ref + a drop callback so the palette can compute snap cells.

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { GripVertical, X } from 'lucide-react';
import {
  COLS,
  MIN_CELL_PX,
  cellPx,
  clamp,
  gapPx,
  layoutRows,
  type ScaleOption,
  type WidgetInstance,
  useMissionControlStore,
} from './MissionControl.layout';
import {
  AlertFeed,
  Co2Trajectory,
  DynamicSchedule,
  GeoCommandPost,
  H2BalanceMini,
  LivePulse,
  MarginCapture,
  MarketTicker,
  OutageRiskHeat,
  SafetyPulse,
  ScenarioCarousel,
  WeatherStrip,
  type LocationId,
} from '../widgets';

// ---------------------------------------------------------------------------
// Public ref handle so the palette can read live grid geometry on drop.
// ---------------------------------------------------------------------------

export interface GridGeometry {
  rect: DOMRect;
  /** Fluid column width — derived from rendered grid width, clamped to MIN_CELL_PX. */
  cellW: number;
  /** Row height — driven by the user's scale slider (independent of width). */
  cellH: number;
  gap: number;
}

/** Derive the live column width from the grid's rendered rect. */
export function deriveCellW(rect: DOMRect, gap: number): number {
  const fluid = (rect.width - (COLS - 1) * gap) / COLS;
  return Math.max(MIN_CELL_PX, fluid);
}

export interface MissionControlGridProps {
  scale: ScaleOption;
  editMode: boolean;
  highlightedId: string | null;
  locationId: LocationId;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
  onGridReady?: (el: HTMLDivElement | null) => void;
}

export function MissionControlGrid({
  scale,
  editMode,
  highlightedId,
  locationId,
  onResizeStart,
  onResizeEnd,
  onGridReady,
}: MissionControlGridProps) {
  const layout = useMissionControlStore((s) => s.layout);
  const moveWidget = useMissionControlStore((s) => s.moveWidget);
  const resizeWidget = useMissionControlStore((s) => s.resizeWidget);
  const removeWidget = useMissionControlStore((s) => s.removeWidget);

  const gridRef = useRef<HTMLDivElement | null>(null);

  // Hand the ref out to the host so the palette can do its drop math.
  useEffect(() => {
    onGridReady?.(gridRef.current);
    return () => onGridReady?.(null);
  }, [onGridReady]);

  const cellH = cellPx(scale);
  const gap = gapPx(scale);
  const rows = Math.max(1, layoutRows(layout));

  const gridStyle: CSSProperties = {
    display: 'grid',
    // Fluid columns: each col is 1/COLS of the container width. The min column
    // width is enforced via the container `minWidth` so the page scrolls
    // horizontally before tiles become unreadable.
    gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`,
    gridAutoRows: `${cellH}px`,
    gap: `${gap}px`,
    minWidth: `${COLS * MIN_CELL_PX + (COLS - 1) * gap}px`,
    minHeight: `${rows * cellH + (rows - 1) * gap}px`,
  };

  return (
    <div
      ref={gridRef}
      className="relative mx-auto"
      data-testid="mission-control-grid"
      style={gridStyle}
    >
      <LayoutGroup id="mission-control-grid">
        {layout.map((item) => (
          <GridItem
            key={item.id}
            item={item}
            scale={scale}
            editMode={editMode}
            highlighted={item.id === highlightedId}
            locationId={locationId}
            getGeometry={() => readGeometry(gridRef.current, scale)}
            onMove={(x, y) => moveWidget(item.id, x, y)}
            onResize={(w, h) => resizeWidget(item.id, w, h)}
            onResizeStart={onResizeStart}
            onResizeEnd={onResizeEnd}
            onRemove={() => removeWidget(item.id)}
          />
        ))}
      </LayoutGroup>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Single grid item with edit-mode handles.
// ---------------------------------------------------------------------------

interface GridItemProps {
  item: WidgetInstance;
  scale: ScaleOption;
  editMode: boolean;
  highlighted: boolean;
  locationId: LocationId;
  getGeometry: () => GridGeometry | null;
  onMove: (x: number, y: number) => void;
  onResize: (w: number, h: number) => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
  onRemove: () => void;
}

function GridItem({
  item,
  scale: _scale,
  editMode,
  highlighted,
  locationId,
  getGeometry,
  onMove,
  onResize,
  onResizeStart,
  onResizeEnd,
  onRemove,
}: GridItemProps) {
  const [drag, setDrag] = useState<{ dx: number; dy: number } | null>(null);
  const [resizePreview, setResizePreview] = useState<{ w: number; h: number } | null>(null);

  // ---- Drag (move) ----
  const onMoveHandlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    setDrag({ dx: 0, dy: 0 });

    const onPointerMove = (ev: PointerEvent) => {
      setDrag({ dx: ev.clientX - startX, dy: ev.clientY - startY });
    };
    const onPointerUp = (ev: PointerEvent) => {
      handle.releasePointerCapture(ev.pointerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      const geom = getGeometry();
      if (geom) {
        const stepX = geom.cellW + geom.gap;
        const stepY = geom.cellH + geom.gap;
        const targetX = clamp(item.x + Math.round((ev.clientX - startX) / stepX), 0, COLS - item.w);
        const targetY = Math.max(0, item.y + Math.round((ev.clientY - startY) / stepY));
        onMove(targetX, targetY);
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // ---- Resize ----
  const onResizeHandlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    onResizeStart?.();
    setResizePreview({ w: item.w, h: item.h });

    const onPointerMove = (ev: PointerEvent) => {
      const geom = getGeometry();
      if (!geom) return;
      const stepX = geom.cellW + geom.gap;
      const stepY = geom.cellH + geom.gap;
      const dw = Math.round((ev.clientX - startX) / stepX);
      const dh = Math.round((ev.clientY - startY) / stepY);
      const w = clamp(item.w + dw, item.minW, COLS - item.x);
      const h = Math.max(item.minH, item.h + dh);
      setResizePreview({ w, h });
    };
    const onPointerUp = (ev: PointerEvent) => {
      handle.releasePointerCapture(ev.pointerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      const preview = resizePreviewRef.current;
      if (preview) onResize(preview.w, preview.h);
      setResizePreview(null);
      onResizeEnd?.();
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  // Keep a ref to the latest resize preview so the pointerup handler can read
  // it without restarting the closure on every render.
  const resizePreviewRef = useRef(resizePreview);
  useEffect(() => {
    resizePreviewRef.current = resizePreview;
  }, [resizePreview]);

  const previewW = resizePreview?.w ?? item.w;
  const previewH = resizePreview?.h ?? item.h;

  const itemStyle: CSSProperties = {
    gridColumn: `${item.x + 1} / span ${previewW}`,
    gridRow: `${item.y + 1} / span ${previewH}`,
    contain: 'layout',
    transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
    zIndex: drag || resizePreview ? 30 : undefined,
    opacity: drag ? 0.8 : 1,
    cursor: drag ? 'grabbing' : undefined,
  };

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      style={itemStyle}
      className={[
        'relative flex h-full w-full',
        editMode ? 'rounded-xl outline outline-2 outline-dashed outline-amber-400/40 outline-offset-[-2px]' : '',
      ].join(' ')}
    >
      <div className="relative flex h-full w-full" style={{ contain: 'layout' }}>
        <RenderWidget kind={item.kind} highlighted={highlighted} locationId={locationId} />

        {editMode && (
          <>
            <button
              type="button"
              aria-label="Drag to move"
              title="Drag to move"
              onPointerDown={onMoveHandlePointerDown}
              className="absolute left-1.5 top-1.5 z-20 inline-flex h-6 w-6 cursor-grab items-center justify-center rounded-md border border-amber-400/40 bg-ink-900/80 text-amber-200 shadow-lg backdrop-blur transition hover:bg-ink-900 active:cursor-grabbing"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Remove widget"
              title="Remove widget"
              onClick={(ev: ReactMouseEvent<HTMLButtonElement>) => {
                ev.stopPropagation();
                onRemove();
              }}
              className="absolute right-1.5 top-1.5 z-20 inline-flex h-6 w-6 items-center justify-center rounded-md border border-rose-400/40 bg-ink-900/80 text-rose-200 shadow-lg backdrop-blur transition hover:bg-rose-500/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Drag to resize"
              title="Drag to resize"
              onPointerDown={onResizeHandlePointerDown}
              className="absolute bottom-0 right-0 z-20 inline-flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-tl-md border-l border-t border-amber-400/40 bg-ink-900/80 text-amber-200"
            >
              <ResizeGlyph />
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

function ResizeGlyph() {
  return (
    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
      <path d="M2 10 L10 2 M5 10 L10 5 M8 10 L10 8" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Widget kind → component
// ---------------------------------------------------------------------------

interface RenderWidgetProps {
  kind: WidgetInstance['kind'];
  highlighted: boolean;
  locationId: LocationId;
}

function RenderWidget({ kind, highlighted, locationId }: RenderWidgetProps): ReactNode {
  const common = { highlighted, locationId };
  switch (kind) {
    case 'pulse':     return <Wrap><LivePulse {...common} /></Wrap>;
    case 'geo':       return <Wrap><GeoCommandPost {...common} /></Wrap>;
    case 'margin':    return <Wrap><MarginCapture {...common} /></Wrap>;
    case 'schedule':  return <Wrap><DynamicSchedule {...common} /></Wrap>;
    case 'scenarios': return <Wrap><ScenarioCarousel {...common} /></Wrap>;
    case 'market':    return <Wrap><MarketTicker {...common} /></Wrap>;
    case 'outage':    return <Wrap><OutageRiskHeat {...common} /></Wrap>;
    case 'h2':        return <Wrap><H2BalanceMini {...common} /></Wrap>;
    case 'co2':       return <Wrap><Co2Trajectory {...common} /></Wrap>;
    case 'alerts':    return <Wrap><AlertFeed {...common} /></Wrap>;
    case 'weather':   return <Wrap><WeatherStrip {...common} /></Wrap>;
    case 'safety':    return <Wrap><SafetyPulse {...common} /></Wrap>;
  }
}

/**
 * Stretch-wrapper that lets WidgetCard fill the cell while letting inner
 * SVG content keep its aspect ratio (preserveAspectRatio="xMidYMid meet"
 * already on the chart components themselves).
 */
function Wrap({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full w-full items-stretch [&>section]:h-full [&>section]:w-full">
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Geometry helper exported via getGeometry callback
// ---------------------------------------------------------------------------

export function readGeometry(el: HTMLDivElement | null, scale: ScaleOption): GridGeometry | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const gap = gapPx(scale);
  return { rect, cellW: deriveCellW(rect, gap), cellH: cellPx(scale), gap };
}
