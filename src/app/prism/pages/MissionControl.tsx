import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  ChevronsRight,
  Layers,
  Maximize2,
  PanelRightOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  X,
} from 'lucide-react';
import {
  intelligenceNav,
  topLevelNav,
  utilityNav,
  type IntelligenceCategoryId,
  type NavLeaf,
} from '../nav';
import {
  LOCATIONS,
  getLocation,
  type LocationId,
} from '../widgets';
import {
  MIN_CELL_PX,
  SCALE_OPTIONS,
  gapPx,
  getWidgetMeta,
  type ScaleOption,
  useMissionControlStore,
} from './MissionControl.layout';
import { MissionControlGrid } from './MissionControl.grid';
import { MissionControlPalette } from './MissionControl.palette';
import prismLogo from '@/assets/brand/logoHeaderPrism.jpg';

const ROTATE_MS = 12_000;

export function MissionControl() {
  const [now, setNow] = useState(() => new Date());
  const [autoRotate, setAutoRotate] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  const [locationId, setLocationId] = useState<LocationId>('enterprise');
  const [focusIdx, setFocusIdx] = useState(0);

  const editMode = useMissionControlStore((s) => s.editMode);
  const setEditMode = useMissionControlStore((s) => s.setEditMode);
  const paletteOpen = useMissionControlStore((s) => s.paletteOpen);
  const setPaletteOpen = useMissionControlStore((s) => s.setPaletteOpen);
  const scale = useMissionControlStore((s) => s.scale);
  const setScale = useMissionControlStore((s) => s.setScale);
  const layout = useMissionControlStore((s) => s.layout);
  const removeWidgets = useMissionControlStore((s) => s.removeWidgets);
  const resetLayout = useMissionControlStore((s) => s.resetLayout);

  // Live clock — tick every second.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-cycle the highlighted widget, iterating the *current* layout.
  useEffect(() => {
    if (!autoRotate || layout.length === 0) return;
    const id = window.setInterval(() => {
      setFocusIdx((i) => (i + 1) % Math.max(1, layout.length));
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [autoRotate, layout.length]);

  // If the layout shrinks below the focused index, snap back to 0.
  useEffect(() => {
    if (focusIdx >= layout.length) setFocusIdx(0);
  }, [focusIdx, layout.length]);

  const focused = layout[focusIdx] ?? null;
  const focusedId = autoRotate && focused ? focused.id : null;

  const clock = useMemo(() => formatClock(now), [now]);
  const loc = getLocation(locationId);

  // Grid ref + viewport-too-small detection.
  const [gridEl, setGridEl] = useState<HTMLDivElement | null>(null);
  const handleGridReady = useCallback((el: HTMLDivElement | null) => setGridEl(el), []);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [resizing, setResizing] = useState(false);
  const [evictionOpen, setEvictionOpen] = useState(false);

  // Watch the visible grid container width with a ResizeObserver.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        setContainerWidth(e.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Eviction trigger: only fires when even the floor cell width (MIN_CELL_PX)
  // can't fit the widest widget — i.e. genuine no-go territory like a phone in
  // portrait. The fluid grid otherwise scales to any container width.
  useEffect(() => {
    if (resizing || evictionOpen || layout.length === 0 || containerWidth === 0) return;
    const gap = gapPx(scale);
    const widestMinW = layout.reduce((m, i) => Math.max(m, i.minW), 0);
    const requiredFloor = widestMinW * MIN_CELL_PX + Math.max(0, widestMinW - 1) * gap;
    if (requiredFloor > containerWidth) {
      setEvictionOpen(true);
    }
  }, [containerWidth, scale, layout, resizing, evictionOpen]);

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-ink-950 text-slate-100">
      <main className="flex flex-1 flex-col overflow-hidden">
        <ControlRail
          clock={clock}
          locationId={locationId}
          onLocationChange={setLocationId}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          navOpen={navOpen}
          onNavToggle={setNavOpen}
          editMode={editMode}
          onEditToggle={(v) => {
            setEditMode(v);
            // Open the palette by default the first time someone enters edit mode.
            if (v && !paletteOpen) setPaletteOpen(true);
          }}
          paletteOpen={paletteOpen}
          onPaletteToggle={() => setPaletteOpen(!paletteOpen)}
          onResetLayout={resetLayout}
          scale={scale}
          onScaleChange={setScale}
        />

        {/* Subtitle line under the title showing the active region context */}
        <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-ink-800 bg-ink-900/40 px-4 py-1.5 text-[11px] text-slate-400">
          <span>
            Currently:{' '}
            <span className="font-semibold text-amber-200">{loc.label}</span>
            {' · '}
            <span className="text-slate-300">{loc.sites} sites</span>
            {' · '}
            <span className="text-slate-300">{loc.nameplate}</span>
          </span>
          <span className="hidden truncate text-[10px] uppercase tracking-[0.18em] text-slate-500 md:inline">
            {loc.blurb}
          </span>
        </div>

        {/* Grid container — palette is rendered absolutely-positioned inside it */}
        <div ref={containerRef} className="relative flex-1 overflow-auto p-3 sm:p-4 4xl:p-6">
          <MissionControlPalette
            open={paletteOpen}
            scale={scale}
            getGridEl={() => gridEl}
            onClose={() => setPaletteOpen(false)}
          />

          <MissionControlGrid
            scale={scale}
            editMode={editMode}
            highlightedId={focusedId}
            locationId={locationId}
            onResizeStart={() => setResizing(true)}
            onResizeEnd={() => setResizing(false)}
            onGridReady={handleGridReady}
          />

          {layout.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Maximize2 className="h-8 w-8" />
              <span className="text-sm">Wall is empty</span>
              <button
                type="button"
                onClick={() => {
                  setEditMode(true);
                  setPaletteOpen(true);
                }}
                className="rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/20"
              >
                Open palette
              </button>
            </div>
          )}
        </div>

        {/* Bottom progress strip when auto-rotate is active */}
        {autoRotate && focused && (
          <div className="border-t border-ink-800 bg-ink-900/60 px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <div className="flex items-center justify-between">
              <span>
                Focus ·{' '}
                <span className="text-amber-300">{getWidgetMeta(focused.kind).label}</span>
              </span>
              <span>
                {focusIdx + 1} / {layout.length}
              </span>
            </div>
            <div className="mt-1 h-0.5 w-full overflow-hidden rounded-full bg-ink-800">
              <div
                key={focusIdx}
                className="h-full bg-amber-400/70"
                style={{
                  animation: `mc-fill ${ROTATE_MS}ms linear forwards`,
                }}
              />
            </div>
          </div>
        )}
      </main>

      {/* Side drawer with full PRISM nav */}
      <NavDrawer open={navOpen} onClose={() => setNavOpen(false)} />

      {/* Eviction modal */}
      <AnimatePresence>
        {evictionOpen && (
          <EvictionModal
            onCancel={() => setEvictionOpen(false)}
            onConfirm={(ids) => {
              removeWidgets(ids);
              setEvictionOpen(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Inline keyframes for the rotate progress bar */}
      <style>{`@keyframes mc-fill { from { width: 0% } to { width: 100% } }`}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Top control rail
// ---------------------------------------------------------------------------

interface ControlRailProps {
  clock: { time: string; date: string };
  locationId: LocationId;
  onLocationChange: (id: LocationId) => void;
  autoRotate: boolean;
  onAutoRotate: (v: boolean) => void;
  navOpen: boolean;
  onNavToggle: (v: boolean) => void;
  editMode: boolean;
  onEditToggle: (v: boolean) => void;
  paletteOpen: boolean;
  onPaletteToggle: () => void;
  onResetLayout: () => void;
  scale: ScaleOption;
  onScaleChange: (s: ScaleOption) => void;
}

function ControlRail({
  clock,
  locationId,
  onLocationChange,
  autoRotate,
  onAutoRotate,
  navOpen,
  onNavToggle,
  editMode,
  onEditToggle,
  paletteOpen,
  onPaletteToggle,
  onResetLayout,
  scale,
  onScaleChange,
}: ControlRailProps) {
  return (
    <header className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-ink-800 bg-ink-900/80 px-4 py-2 backdrop-blur">
      <div className="flex items-center gap-3">
        <Link to="/prism" className="flex items-center gap-2">
          <img src={prismLogo} alt="PRISM" className="h-6 w-auto select-none" />
        </Link>
        <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200 sm:inline-flex">
          Mission Control
        </span>
        <div className="ml-1 hidden flex-col items-end leading-tight sm:flex">
          <span className="font-mono text-base tabular-nums text-white">{clock.time}</span>
          <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{clock.date}</span>
        </div>
      </div>

      {/* Location chip group — horizontal, amber-tinted active chip */}
      <div className="flex flex-1 items-center justify-center gap-1 overflow-x-auto px-3">
        {LOCATIONS.map((l) => {
          const active = l.id === locationId;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onLocationChange(l.id)}
              className={[
                'whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                active
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 shadow-[0_0_0_1px_rgba(251,191,36,0.25)]'
                  : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-amber-400/30 hover:text-amber-200',
              ].join(' ')}
              title={l.blurb}
              aria-pressed={active}
            >
              {l.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        {/* Scale slider */}
        <ScaleSlider scale={scale} onChange={onScaleChange} />

        <div className="mx-1 hidden h-8 w-px bg-ink-700 sm:block" />

        {/* Auto-rotate toggle */}
        <button
          type="button"
          onClick={() => onAutoRotate(!autoRotate)}
          className={[
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition',
            autoRotate
              ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
              : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
          ].join(' ')}
          title="Auto-rotate the focused widget"
        >
          {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{autoRotate ? 'Auto-rotate · on' : 'Auto-rotate · off'}</span>
        </button>

        {/* Edit toggle */}
        <button
          type="button"
          onClick={() => onEditToggle(!editMode)}
          className={[
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition',
            editMode
              ? 'border-amber-400/60 bg-amber-400/15 text-amber-200 shadow-[0_0_0_1px_rgba(251,191,36,0.25)]'
              : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
          ].join(' ')}
          title={editMode ? 'Exit edit mode' : 'Enter edit mode'}
        >
          <Pencil className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{editMode ? 'Editing' : 'Edit'}</span>
        </button>

        {editMode && (
          <>
            <button
              type="button"
              onClick={onPaletteToggle}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition',
                paletteOpen
                  ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
                  : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
              ].join(' ')}
              title="Toggle widget palette"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Palette</span>
            </button>
            <button
              type="button"
              onClick={onResetLayout}
              className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200"
              title="Reset to default layout"
            >
              Reset
            </button>
          </>
        )}

        {/* Show navigation toggle */}
        <button
          type="button"
          onClick={() => onNavToggle(!navOpen)}
          className={[
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition',
            navOpen
              ? 'border-accent-400/50 bg-accent-400/10 text-accent-400'
              : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-accent-400/40 hover:text-accent-400',
          ].join(' ')}
          title="Show PRISM navigation"
        >
          <PanelRightOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{navOpen ? 'Hide nav' : 'Show nav'}</span>
        </button>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Scale slider
// ---------------------------------------------------------------------------

function ScaleSlider({ scale, onChange }: { scale: ScaleOption; onChange: (s: ScaleOption) => void }) {
  return (
    <div className="hidden items-center gap-1 rounded-md border border-ink-700 bg-ink-850 px-1 py-0.5 sm:flex">
      <span className="px-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Scale</span>
      {SCALE_OPTIONS.map((s) => {
        const active = s === scale;
        return (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={[
              'rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition',
              active ? 'bg-amber-400/20 text-amber-200' : 'text-slate-400 hover:bg-ink-800 hover:text-amber-200',
            ].join(' ')}
            aria-pressed={active}
          >
            {Math.round(s * 100)}%
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eviction modal
// ---------------------------------------------------------------------------

function EvictionModal({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: (ids: string[]) => void;
}) {
  const layout = useMissionControlStore((s) => s.layout);

  // Pre-check the largest widgets by area (descending) so the user has a
  // sensible starter selection to remove.
  const initialChecked = useMemo(() => {
    const ranked = [...layout].sort((a, b) => b.w * b.h - a.w * a.h);
    const slice = Math.max(1, Math.ceil(ranked.length / 3));
    return new Set(ranked.slice(0, slice).map((i) => i.id));
  }, [layout]);

  const [checked, setChecked] = useState<Set<string>>(initialChecked);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ y: 24, scale: 0.97, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 24, scale: 0.97, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="w-[480px] max-w-[92vw] overflow-hidden rounded-xl border border-amber-400/40 bg-ink-900 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-ink-800 px-4 py-3">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-300">
              Action required
            </div>
            <h2 className="mt-0.5 text-base font-semibold text-white">Display too small</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel"
            className="rounded p-1 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="px-4 py-3 text-sm text-slate-300">
          Your viewport can&apos;t fit the current layout at this scale. Select widgets to remove.
          Removed widgets remain in the palette and can be re-added later.
        </div>

        <div className="max-h-[40vh] overflow-y-auto border-t border-b border-ink-800 px-4 py-2">
          <ul className="flex flex-col gap-1">
            {layout
              .slice()
              .sort((a, b) => b.w * b.h - a.w * a.h)
              .map((it) => {
                const meta = getWidgetMeta(it.kind);
                const on = checked.has(it.id);
                return (
                  <li key={it.id}>
                    <label
                      className={[
                        'flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-[12px]',
                        on
                          ? 'border-rose-400/40 bg-rose-400/5 text-rose-100'
                          : 'border-ink-700 bg-ink-850 text-slate-300 hover:border-amber-400/30',
                      ].join(' ')}
                    >
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-rose-400"
                        checked={on}
                        onChange={() => toggle(it.id)}
                      />
                      <span className="flex-1 truncate font-medium">{meta.label}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {it.w}×{it.h}
                      </span>
                    </label>
                  </li>
                );
              })}
          </ul>
        </div>

        <footer className="flex items-center justify-end gap-2 px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-ink-700 bg-ink-850 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={checked.size === 0}
            onClick={() => onConfirm(Array.from(checked))}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/60 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Remove selected{checked.size > 0 ? ` (${checked.size})` : ''}
          </button>
        </footer>
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Side nav drawer (unchanged from original)
// ---------------------------------------------------------------------------

function NavDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [openCats, setOpenCats] = useState<Record<IntelligenceCategoryId, boolean>>(() =>
    Object.fromEntries(
      intelligenceNav.map((c, i) => [c.id, i === 0]),
    ) as Record<IntelligenceCategoryId, boolean>,
  );

  return (
    <>
      <div
        className={[
          'fixed inset-0 z-40 bg-ink-950/60 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
        onClick={onClose}
        aria-hidden
      />

      <aside
        className={[
          'fixed right-0 top-0 z-50 flex h-screen flex-col border-l border-ink-800 bg-ink-900/95 backdrop-blur transition-transform duration-200',
          'w-80 sm:w-96',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
        role="dialog"
        aria-label="PRISM navigation"
      >
        <header className="flex items-center justify-between border-b border-ink-800 px-4 py-3">
          <span className="text-sm font-semibold tracking-tight text-white">Navigate PRISM</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav className="flex-1 overflow-y-auto px-3 py-3 text-sm">
          <SectionLabel>Top level</SectionLabel>
          <div className="mt-1 space-y-0.5">
            {topLevelNav.map((item) => (
              <DrawerLink key={item.id} item={item} onClick={onClose} end={item.path === '/prism'} />
            ))}
          </div>

          <SectionLabel className="mt-4">Intelligence</SectionLabel>
          <div className="mt-1 space-y-0.5">
            {intelligenceNav.map((category) => {
              const Icon = category.icon;
              const isOpen = openCats[category.id];
              return (
                <div key={category.id}>
                  <button
                    type="button"
                    onClick={() => setOpenCats((prev) => ({ ...prev, [category.id]: !prev[category.id] }))}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-slate-300 hover:bg-ink-800/60 hover:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-slate-500" />
                      <span>{category.title}</span>
                    </span>
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="ml-4 mt-1 space-y-0.5 border-l border-ink-800 pl-2">
                      {category.items.map((leaf) => (
                        <DrawerLink key={leaf.id} item={leaf} compact onClick={onClose} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <SectionLabel className="mt-4">Workspace</SectionLabel>
          <div className="mt-1 space-y-0.5">
            {utilityNav.map((item) => (
              <DrawerLink key={item.id} item={item} onClick={onClose} />
            ))}
          </div>
        </nav>

        <footer className="border-t border-ink-800 px-4 py-3 text-[11px] text-slate-500">
          <Link to="/prism" onClick={onClose} className="flex items-center gap-1.5 hover:text-amber-300">
            <Layers className="h-3.5 w-3.5" />
            Back to Command Center
          </Link>
          <Link to="/prism" onClick={onClose} className="mt-1 flex items-center gap-1.5 hover:text-amber-300">
            <ChevronsRight className="h-3.5 w-3.5" />
            Open in shell
          </Link>
        </footer>
      </aside>
    </>
  );
}

function SectionLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={['px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500', className].join(' ')}>
      {children}
    </div>
  );
}

function DrawerLink({
  item,
  end,
  compact,
  onClick,
}: {
  item: NavLeaf;
  end?: boolean;
  compact?: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        [
          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 transition',
          compact ? 'text-[13px]' : '',
          isActive
            ? 'bg-amber-400/10 text-amber-200'
            : 'text-slate-300 hover:bg-ink-800/60 hover:text-white',
        ].join(' ')
      }
    >
      <Icon className="h-4 w-4 flex-shrink-0 text-slate-500" />
      <span className="truncate">{item.title}</span>
      {item.highlight && (
        <span className="ml-auto rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
          ROI
        </span>
      )}
    </NavLink>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatClock(d: Date): { time: string; date: string } {
  const time = d.toLocaleTimeString('en-US', { hour12: false });
  const date = d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return { time, date };
}
