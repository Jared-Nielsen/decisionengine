// Mission Control · layout state
// -----------------------------------------------------------------------------
// Zustand store for the editable wall-grid layout. Every widget instance is
// pinned to integer cells in a 12-column grid; the store enforces
// non-overlapping placement on add / move / resize and persists everything to
// localStorage.

import { create } from 'zustand';

export const COLS = 12;
export const BASE_CELL_PX = 120;
export const BASE_GAP_PX = 12;
/** Floor width per column at scale=1. Below this, the grid horizontally
 * scrolls instead of squashing tiles to unreadability. */
export const MIN_CELL_PX = 56;

export const SCALE_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type ScaleOption = (typeof SCALE_OPTIONS)[number];

// Bump suffix when the default layout / row sizing changes so cached layouts
// don't pin widgets to outdated cells (e.g. the pulse h=1 → h=2 fix).
const STORAGE_KEY = 'prism.missionControl.layout.v2';
const SCALE_KEY = 'prism.missionControl.scale';

/** Catalog of every widget kind the palette knows about. */
export type WidgetKind =
  | 'pulse'
  | 'geo'
  | 'margin'
  | 'schedule'
  | 'scenarios'
  | 'market'
  | 'outage'
  | 'h2'
  | 'co2'
  | 'alerts'
  | 'weather'
  | 'safety';

export interface WidgetMeta {
  kind: WidgetKind;
  label: string;
  blurb: string;
  /** Default span when the user drops the widget onto the grid. */
  defaultW: number;
  defaultH: number;
  /** Hard floor for resizing. */
  minW: number;
  minH: number;
}

/**
 * Immutable widget catalog. Order matters — also drives the palette default
 * sort and the auto-rotate cycle.
 */
export const WIDGET_CATALOG: WidgetMeta[] = [
  { kind: 'pulse',     label: 'Live Pulse',          blurb: 'Enterprise KPI pulse strip',           defaultW: 12, defaultH: 2, minW: 6,  minH: 2 },
  { kind: 'geo',       label: 'Geo Command Post',    blurb: 'Site map · facility status',           defaultW: 7,  defaultH: 4, minW: 4,  minH: 3 },
  { kind: 'margin',    label: 'Margin Capture',      blurb: 'Realised vs target $/bbl',             defaultW: 5,  defaultH: 2, minW: 3,  minH: 2 },
  { kind: 'schedule',  label: 'Dynamic Schedule',    blurb: '7-day operations gantt',               defaultW: 5,  defaultH: 2, minW: 4,  minH: 2 },
  { kind: 'scenarios', label: 'Scenario Carousel',   blurb: 'Base · Optimistic · Stress',           defaultW: 12, defaultH: 2, minW: 6,  minH: 2 },
  { kind: 'market',    label: 'Market Ticker',       blurb: 'Spot energy benchmarks',               defaultW: 4,  defaultH: 2, minW: 3,  minH: 2 },
  { kind: 'outage',    label: 'Outage Risk Heat',    blurb: '24h forward outage probability',       defaultW: 5,  defaultH: 3, minW: 4,  minH: 2 },
  { kind: 'h2',        label: 'H2 Balance',          blurb: 'Hydrogen supply vs demand',            defaultW: 4,  defaultH: 2, minW: 3,  minH: 2 },
  { kind: 'co2',       label: 'CO2 Trajectory',      blurb: '12-month glide path',                  defaultW: 4,  defaultH: 2, minW: 3,  minH: 2 },
  { kind: 'alerts',    label: 'Alert Feed',          blurb: 'Operational events · last 2h',         defaultW: 4,  defaultH: 3, minW: 3,  minH: 2 },
  { kind: 'weather',   label: 'Weather Strip',       blurb: '7-day site forecast',                  defaultW: 5,  defaultH: 2, minW: 4,  minH: 2 },
  { kind: 'safety',    label: 'Safety Pulse',        blurb: 'Process & personnel safety KPIs',      defaultW: 4,  defaultH: 2, minW: 3,  minH: 2 },
];

const META_BY_KIND: Record<WidgetKind, WidgetMeta> = WIDGET_CATALOG.reduce(
  (acc, m) => {
    acc[m.kind] = m;
    return acc;
  },
  {} as Record<WidgetKind, WidgetMeta>,
);

export function getWidgetMeta(kind: WidgetKind): WidgetMeta {
  return META_BY_KIND[kind];
}

/** A single widget instance pinned to the wall. */
export interface WidgetInstance {
  id: string;
  kind: WidgetKind;
  x: number; // 0..COLS-1
  y: number; // row index (0..N)
  w: number;
  h: number;
  minW: number;
  minH: number;
}

export type Layout = WidgetInstance[];

// ---------------------------------------------------------------------------
// Default layout — boots a sensible starter wall.
// ---------------------------------------------------------------------------

export function defaultLayout(): Layout {
  return [
    instance('pulse',     0, 0, 12, 2),
    instance('geo',       0, 2, 7,  4),
    instance('margin',    7, 2, 5,  2),
    instance('schedule',  7, 4, 5,  2),
    instance('scenarios', 0, 6, 12, 2),
  ];
}

function instance(kind: WidgetKind, x: number, y: number, w: number, h: number): WidgetInstance {
  const meta = META_BY_KIND[kind];
  return {
    id: `${kind}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    x,
    y,
    w,
    h,
    minW: meta.minW,
    minH: meta.minH,
  };
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

export interface Rect { x: number; y: number; w: number; h: number; }

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
}

/**
 * Find the lowest non-overlapping cell that fits a `w x h` widget, starting
 * the search at `(prefX, prefY)` and sliding right (then onto the next row)
 * if the preferred cell is occupied.
 */
export function findPlacement(
  layout: Layout,
  prefX: number,
  prefY: number,
  w: number,
  h: number,
  ignoreId?: string,
): { x: number; y: number } {
  const others = layout.filter((i) => i.id !== ignoreId);
  // Clamp prefX so we don't start past the right edge.
  const startX = clamp(prefX, 0, COLS - w);
  const startY = Math.max(0, prefY);

  // Try the preferred row first, sliding right from prefX, then wrap to x=0.
  for (let y = startY; y < startY + 200; y++) {
    const xStart = y === startY ? startX : 0;
    for (let x = xStart; x <= COLS - w; x++) {
      const candidate: Rect = { x, y, w, h };
      if (!others.some((o) => rectsOverlap(o, candidate))) {
        return { x, y };
      }
    }
  }
  // Worst-case fallback: drop at far bottom.
  const maxY = others.reduce((m, o) => Math.max(m, o.y + o.h), 0);
  return { x: 0, y: maxY };
}

/** Clamp a numeric value into [lo, hi]. */
export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Total occupied rows of a layout (for grid template sizing). */
export function layoutRows(layout: Layout): number {
  return layout.reduce((m, i) => Math.max(m, i.y + i.h), 0);
}

/** Smallest column width any item in the layout demands. */
export function minWidestCol(layout: Layout): number {
  if (layout.length === 0) return 0;
  return layout.reduce((m, i) => Math.max(m, i.minW), 0);
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

function loadLayout(): Layout {
  if (typeof window === 'undefined') return defaultLayout();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultLayout();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return defaultLayout();
    // Sanitize. Drop unknown kinds so renaming a widget doesn't crash the wall.
    const cleaned = parsed
      .filter(
        (it): it is WidgetInstance =>
          !!it &&
          typeof it === 'object' &&
          typeof (it as WidgetInstance).kind === 'string' &&
          META_BY_KIND[(it as WidgetInstance).kind] !== undefined,
      )
      .map((it) => {
        const meta = META_BY_KIND[it.kind];
        return {
          id: it.id || `${it.kind}-${Math.random().toString(36).slice(2, 8)}`,
          kind: it.kind,
          x: clamp(it.x | 0, 0, COLS - 1),
          y: Math.max(0, it.y | 0),
          w: clamp(it.w | 0, meta.minW, COLS),
          h: Math.max(meta.minH, it.h | 0),
          minW: meta.minW,
          minH: meta.minH,
        } satisfies WidgetInstance;
      });
    return cleaned.length > 0 ? cleaned : defaultLayout();
  } catch {
    return defaultLayout();
  }
}

function saveLayout(layout: Layout): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    /* swallow quota errors */
  }
}

function loadScale(): ScaleOption {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(SCALE_KEY);
    if (!raw) return 1;
    const n = parseFloat(raw);
    return (SCALE_OPTIONS as readonly number[]).includes(n) ? (n as ScaleOption) : 1;
  } catch {
    return 1;
  }
}

function saveScale(scale: ScaleOption): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCALE_KEY, String(scale));
  } catch {
    /* noop */
  }
}

// ---------------------------------------------------------------------------
// Zustand store
// ---------------------------------------------------------------------------

interface MissionControlStore {
  layout: Layout;
  scale: ScaleOption;
  editMode: boolean;
  paletteOpen: boolean;
  setEditMode: (v: boolean) => void;
  setPaletteOpen: (v: boolean) => void;
  setScale: (s: ScaleOption) => void;
  /** Drop a new widget at `(prefX, prefY)`; uses placement search to avoid overlap. */
  addWidget: (kind: WidgetKind, prefX: number, prefY: number) => void;
  /** Move an existing widget to a new preferred cell — runs placement. */
  moveWidget: (id: string, prefX: number, prefY: number) => void;
  /** Resize an existing widget (always clamped to non-overlap). */
  resizeWidget: (id: string, w: number, h: number) => void;
  /** Remove a widget from the layout. */
  removeWidget: (id: string) => void;
  /** Remove many widgets at once (used by the eviction modal). */
  removeWidgets: (ids: string[]) => void;
  /** Reset to the default starter layout. */
  resetLayout: () => void;
}

export const useMissionControlStore = create<MissionControlStore>((set, get) => ({
  layout: loadLayout(),
  scale: loadScale(),
  editMode: false,
  paletteOpen: false,

  setEditMode: (v) =>
    set((s) => ({
      editMode: v,
      // closing edit mode also collapses the palette
      paletteOpen: v ? s.paletteOpen : false,
    })),

  setPaletteOpen: (v) => set({ paletteOpen: v }),

  setScale: (s) => {
    saveScale(s);
    set({ scale: s });
  },

  addWidget: (kind, prefX, prefY) => {
    const meta = META_BY_KIND[kind];
    const layout = get().layout;
    const w = meta.defaultW;
    const h = meta.defaultH;
    const { x, y } = findPlacement(layout, prefX, prefY, w, h);
    const next: Layout = [
      ...layout,
      {
        id: `${kind}-${Math.random().toString(36).slice(2, 8)}`,
        kind,
        x,
        y,
        w,
        h,
        minW: meta.minW,
        minH: meta.minH,
      },
    ];
    saveLayout(next);
    set({ layout: next });
  },

  moveWidget: (id, prefX, prefY) => {
    const layout = get().layout;
    const target = layout.find((i) => i.id === id);
    if (!target) return;
    const { x, y } = findPlacement(layout, prefX, prefY, target.w, target.h, id);
    if (x === target.x && y === target.y) return;
    const next = layout.map((i) => (i.id === id ? { ...i, x, y } : i));
    saveLayout(next);
    set({ layout: next });
  },

  resizeWidget: (id, w, h) => {
    const layout = get().layout;
    const target = layout.find((i) => i.id === id);
    if (!target) return;
    // Floor at min, ceiling at COLS / column width remaining.
    let nextW = clamp(w, target.minW, COLS - target.x);
    let nextH = Math.max(target.minH, h);

    // Shrink width until it stops overlapping with siblings on the same rows.
    while (nextW > target.minW) {
      const candidate: Rect = { x: target.x, y: target.y, w: nextW, h: nextH };
      const collides = layout.some((o) => o.id !== id && rectsOverlap(o, candidate));
      if (!collides) break;
      nextW -= 1;
    }
    // Then shrink height the same way.
    while (nextH > target.minH) {
      const candidate: Rect = { x: target.x, y: target.y, w: nextW, h: nextH };
      const collides = layout.some((o) => o.id !== id && rectsOverlap(o, candidate));
      if (!collides) break;
      nextH -= 1;
    }

    if (nextW === target.w && nextH === target.h) return;
    const next = layout.map((i) => (i.id === id ? { ...i, w: nextW, h: nextH } : i));
    saveLayout(next);
    set({ layout: next });
  },

  removeWidget: (id) => {
    const layout = get().layout.filter((i) => i.id !== id);
    saveLayout(layout);
    set({ layout });
  },

  removeWidgets: (ids) => {
    const set_ = new Set(ids);
    const layout = get().layout.filter((i) => !set_.has(i.id));
    saveLayout(layout);
    set({ layout });
  },

  resetLayout: () => {
    const next = defaultLayout();
    saveLayout(next);
    set({ layout: next });
  },
}));

/**
 * Compute the pixel size of one cell at the current scale.
 * Used both for `gridTemplateColumns` and to convert mouse coords to cell
 * coordinates while dragging.
 */
export function cellPx(scale: ScaleOption): number {
  return Math.round(BASE_CELL_PX * scale);
}

export function gapPx(scale: ScaleOption): number {
  return Math.round(BASE_GAP_PX * scale);
}
