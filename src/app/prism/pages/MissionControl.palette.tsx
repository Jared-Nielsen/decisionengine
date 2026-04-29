// Mission Control · widget palette
// -----------------------------------------------------------------------------
// Slide-out drawer (left side) listing every widget kind. Each entry is a
// pointer-draggable card that, on drop into the grid, computes a snap cell and
// asks the layout store to add a new widget there.

import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import {
  WIDGET_CATALOG,
  cellPx,
  clamp,
  COLS,
  gapPx,
  type ScaleOption,
  type WidgetKind,
  useMissionControlStore,
} from './MissionControl.layout';
import { deriveCellW } from './MissionControl.grid';

export interface MissionControlPaletteProps {
  open: boolean;
  scale: ScaleOption;
  /** Returns the live grid container element so we can compute drop cells. */
  getGridEl: () => HTMLDivElement | null;
  onClose: () => void;
}

export function MissionControlPalette({ open, scale, getGridEl, onClose }: MissionControlPaletteProps) {
  const layout = useMissionControlStore((s) => s.layout);
  const addWidget = useMissionControlStore((s) => s.addWidget);

  // Currently-laid-out kinds — used as a hint chip ("on wall") in the palette.
  const onWall = new Set(layout.map((i) => i.kind));

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="mc-palette"
          initial={{ x: -320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -320, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 36 }}
          className="absolute left-0 top-0 z-30 flex h-full w-[300px] flex-col border-r border-ink-800 bg-ink-900/95 shadow-2xl backdrop-blur"
          role="dialog"
          aria-label="Widget palette"
        >
          <header className="flex items-center justify-between border-b border-ink-800 px-3 py-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300">
                Palette
              </div>
              <div className="text-sm font-semibold text-white">Add widgets</div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
              aria-label="Close palette"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <p className="border-b border-ink-800 px-3 py-2 text-[11px] text-slate-400">
            Drag a widget onto the wall. Drop near a free cell — the grid will snap and slide
            it into place. You can add the same widget multiple times.
          </p>

          <div className="flex-1 overflow-y-auto px-3 py-3">
            <ul className="flex flex-col gap-2">
              {WIDGET_CATALOG.map((meta) => (
                <PaletteItem
                  key={meta.kind}
                  kind={meta.kind}
                  label={meta.label}
                  blurb={meta.blurb}
                  defaultW={meta.defaultW}
                  defaultH={meta.defaultH}
                  alreadyOnWall={onWall.has(meta.kind)}
                  scale={scale}
                  onDrop={(prefX, prefY) => {
                    addWidget(meta.kind, prefX, prefY);
                    onClose();
                  }}
                  getGridEl={getGridEl}
                />
              ))}
            </ul>
          </div>

          <footer className="border-t border-ink-800 px-3 py-2 text-[10px] text-slate-500">
            Tip: drop directly on an existing widget and the new one slides to the next free cell.
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// One palette entry
// ---------------------------------------------------------------------------

interface PaletteItemProps {
  kind: WidgetKind;
  label: string;
  blurb: string;
  defaultW: number;
  defaultH: number;
  alreadyOnWall: boolean;
  scale: ScaleOption;
  onDrop: (prefX: number, prefY: number) => void;
  getGridEl: () => HTMLDivElement | null;
}

function PaletteItem({
  kind,
  label,
  blurb,
  defaultW,
  defaultH,
  alreadyOnWall,
  scale,
  onDrop,
  getGridEl,
}: PaletteItemProps) {
  const ghostRef = useRef<HTMLDivElement | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLLIElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);

    const ghost = document.createElement('div');
    ghost.className =
      'pointer-events-none fixed z-[60] rounded-lg border border-amber-400/60 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 shadow-2xl backdrop-blur';
    ghost.textContent = `${label} · ${defaultW}×${defaultH}`;
    ghost.style.left = `${e.clientX + 12}px`;
    ghost.style.top = `${e.clientY + 12}px`;
    document.body.appendChild(ghost);
    ghostRef.current = ghost;

    const onPointerMove = (ev: PointerEvent) => {
      if (ghostRef.current) {
        ghostRef.current.style.left = `${ev.clientX + 12}px`;
        ghostRef.current.style.top = `${ev.clientY + 12}px`;
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      el.releasePointerCapture(ev.pointerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (ghostRef.current) {
        document.body.removeChild(ghostRef.current);
        ghostRef.current = null;
      }
      const grid = getGridEl();
      if (!grid) return;
      const rect = grid.getBoundingClientRect();
      // If the drop happened outside the grid, ignore it.
      if (
        ev.clientX < rect.left ||
        ev.clientX > rect.right ||
        ev.clientY < rect.top ||
        ev.clientY > rect.bottom
      ) {
        return;
      }
      // Convert mouse coords to integer cell coords. Width is fluid (derived
      // from the live grid rect); height is scale-driven.
      const gap = gapPx(scale);
      const cellW = deriveCellW(rect, gap);
      const cellH = cellPx(scale);
      const stepX = cellW + gap;
      const stepY = cellH + gap;
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const cx = clamp(Math.floor(px / stepX), 0, COLS - 1);
      const cy = Math.max(0, Math.floor(py / stepY));
      onDrop(cx, cy);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <li
      onPointerDown={onPointerDown}
      className="group flex cursor-grab select-none items-start gap-2 rounded-lg border border-ink-700 bg-ink-850/70 p-2.5 transition hover:border-amber-400/40 hover:bg-ink-850 active:cursor-grabbing"
    >
      <PaletteThumb kind={kind} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[12px] font-semibold text-white">{label}</span>
          {alreadyOnWall && (
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-amber-300">
              on wall
            </span>
          )}
        </div>
        <div className="truncate text-[10px] text-slate-400">{blurb}</div>
        <div className="mt-1 flex items-center gap-2 text-[9px] uppercase tracking-wider text-slate-500">
          <span>{defaultW}×{defaultH} cells</span>
          <span className="inline-flex items-center gap-0.5 text-amber-300/70">
            <Plus className="h-2.5 w-2.5" />
            drag to wall
          </span>
        </div>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Tiny per-kind thumbnail glyph so the palette feels like a chooser, not a
// list. Pure inline SVG, no data dep.
// ---------------------------------------------------------------------------

function PaletteThumb({ kind }: { kind: WidgetKind }) {
  return (
    <div className="flex h-10 w-12 flex-shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-900">
      <svg viewBox="0 0 40 28" className="h-7 w-9" fill="none">
        {kind === 'pulse' && (
          <>
            <rect x={2} y={4} width={9} height={20} rx={1.5} fill="#0f172a" stroke="#334155" />
            <rect x={13} y={4} width={9} height={20} rx={1.5} fill="#0f172a" stroke="#334155" />
            <rect x={24} y={4} width={9} height={20} rx={1.5} fill="#0f172a" stroke="#334155" />
            <polyline points="3,18 6,12 9,16" stroke="#34d399" strokeWidth={1.4} fill="none" />
            <polyline points="14,18 17,14 20,11" stroke="#fbbf24" strokeWidth={1.4} fill="none" />
            <polyline points="25,18 28,15 31,9" stroke="#22d3ee" strokeWidth={1.4} fill="none" />
          </>
        )}
        {kind === 'geo' && (
          <>
            <rect x={2} y={2} width={36} height={24} rx={2} fill="#0f172a" stroke="#334155" />
            <circle cx={11} cy={12} r={1.6} fill="#34d399" />
            <circle cx={22} cy={9} r={1.6} fill="#fbbf24" />
            <circle cx={29} cy={18} r={1.6} fill="#fb7185" />
            <circle cx={16} cy={20} r={1.6} fill="#22d3ee" />
          </>
        )}
        {kind === 'margin' && (
          <>
            <rect x={2} y={4} width={36} height={5} rx={1} fill="#0f172a" stroke="#334155" />
            <rect x={2} y={4} width={22} height={5} rx={1} fill="#22d3ee" />
            <rect x={2} y={12} width={36} height={3} rx={1} fill="#334155" />
            <rect x={2} y={12} width={28} height={3} rx={1} fill="#34d399" />
            <rect x={2} y={18} width={36} height={3} rx={1} fill="#334155" />
            <rect x={2} y={18} width={14} height={3} rx={1} fill="#fb7185" />
          </>
        )}
        {kind === 'schedule' && (
          <>
            <rect x={2} y={2} width={36} height={24} rx={2} fill="#0f172a" stroke="#334155" />
            <rect x={4} y={6}  width={10} height={3} rx={0.5} fill="#fb7185" />
            <rect x={16} y={11} width={14} height={3} rx={0.5} fill="#fbbf24" />
            <rect x={6}  y={16} width={20} height={3} rx={0.5} fill="#22d3ee" />
            <rect x={22} y={21} width={12} height={3} rx={0.5} fill="#34d399" />
          </>
        )}
        {kind === 'scenarios' && (
          <>
            <rect x={2}  y={4} width={10} height={20} rx={1.5} fill="#0f172a" stroke="#475569" />
            <rect x={15} y={4} width={10} height={20} rx={1.5} fill="#0f172a" stroke="#fbbf24" />
            <rect x={28} y={4} width={10} height={20} rx={1.5} fill="#0f172a" stroke="#fb7185" />
          </>
        )}
        {kind === 'market' && (
          <>
            <polyline points="2,18 7,12 12,16 17,9 22,13 27,7 32,11 37,5"
              stroke="#34d399" strokeWidth={1.6} fill="none" />
            <text x={2} y={26} fontSize={5} fontFamily="monospace" fill="#94a3b8">WTI BRT NG</text>
          </>
        )}
        {kind === 'outage' && (
          <>
            {Array.from({ length: 4 }).map((_, r) =>
              Array.from({ length: 6 }).map((_, c) => (
                <rect
                  key={`${r}-${c}`}
                  x={2 + c * 6}
                  y={4 + r * 5}
                  width={5}
                  height={4}
                  fill={['#0e7490', '#facc15', '#f59e0b', '#ef4444'][(r + c) % 4]}
                  opacity={0.6 + ((r + c) % 4) * 0.1}
                />
              )),
            )}
          </>
        )}
        {kind === 'h2' && (
          <>
            <rect x={2}  y={6} width={16} height={4} rx={1} fill="#34d399" />
            <rect x={2}  y={12} width={12} height={4} rx={1} fill="#34d399" opacity={0.6} />
            <rect x={2}  y={18} width={9}  height={4} rx={1} fill="#34d399" opacity={0.4} />
            <rect x={22} y={6}  width={14} height={4} rx={1} fill="#fbbf24" />
            <rect x={22} y={12} width={11} height={4} rx={1} fill="#fbbf24" opacity={0.6} />
            <rect x={22} y={18} width={7}  height={4} rx={1} fill="#fbbf24" opacity={0.4} />
          </>
        )}
        {kind === 'co2' && (
          <>
            <polyline points="2,22 8,18 14,15 20,12 26,9 32,7 38,5"
              stroke="#64748b" strokeDasharray="2 2" strokeWidth={1.2} fill="none" />
            <polyline points="2,21 8,17 14,14 20,12" stroke="#22d3ee" strokeWidth={1.6} fill="none" />
            <polyline points="20,12 26,11 32,10 38,9"
              stroke="#fbbf24" strokeDasharray="3 1" strokeWidth={1.6} fill="none" />
          </>
        )}
        {kind === 'alerts' && (
          <>
            <rect x={2} y={4}  width={36} height={5} rx={1} fill="#0f172a" stroke="#fb7185" />
            <rect x={2} y={11} width={36} height={5} rx={1} fill="#0f172a" stroke="#fbbf24" />
            <rect x={2} y={18} width={36} height={5} rx={1} fill="#0f172a" stroke="#22d3ee" />
            <circle cx={5} cy={6.5}  r={1} fill="#fb7185" />
            <circle cx={5} cy={13.5} r={1} fill="#fbbf24" />
            <circle cx={5} cy={20.5} r={1} fill="#22d3ee" />
          </>
        )}
        {kind === 'weather' && (
          <>
            <circle cx={10} cy={12} r={4} fill="#fbbf24" />
            <ellipse cx={22} cy={14} rx={6} ry={3} fill="#94a3b8" />
            <line x1={26} y1={18} x2={25} y2={24} stroke="#22d3ee" strokeWidth={1.2} />
            <line x1={30} y1={18} x2={29} y2={24} stroke="#22d3ee" strokeWidth={1.2} />
          </>
        )}
        {kind === 'safety' && (
          <>
            <path d="M20 4 L34 8 V16 Q34 22 20 26 Q6 22 6 16 V8 Z" fill="#0f172a" stroke="#34d399" />
            <polyline points="14,15 19,19 28,11" stroke="#34d399" strokeWidth={1.6} fill="none" />
          </>
        )}
      </svg>
    </div>
  );
}
