import { useState } from 'react';
import { LayoutGrid, Minimize2, X } from 'lucide-react';
import { dockTo, useScreens, type DockRegion } from './usePopout';

const HALVES: Array<{ region: DockRegion; label: string; cls: string }> = [
  { region: 'left',   label: 'Left half',   cls: 'col-span-1 row-span-2' },
  { region: 'right',  label: 'Right half',  cls: 'col-span-1 row-span-2 col-start-2' },
  { region: 'top',    label: 'Top half',    cls: 'col-span-2 row-span-1' },
  { region: 'bottom', label: 'Bottom half', cls: 'col-span-2 row-span-1' },
];

const QUADRANTS: Array<{ region: DockRegion; label: string }> = [
  { region: 'tl', label: 'Top-left' },
  { region: 'tr', label: 'Top-right' },
  { region: 'bl', label: 'Bottom-left' },
  { region: 'br', label: 'Bottom-right' },
];

export function PopoutChrome({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const screens = useScreens();
  const [screenIdx, setScreenIdx] = useState(0);
  const screen = screens[screenIdx];

  const apply = (region: DockRegion) => {
    if (screen) dockTo(screen, region);
    setOpen(false);
  };

  return (
    <div className="pointer-events-none fixed right-3 top-3 z-50 flex items-start gap-2">
      {open && screen && (
        <div className="pointer-events-auto rounded-lg border border-ink-700 bg-ink-900/95 p-3 shadow-xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Dock window
            </span>
            {screens.length > 1 && (
              <select
                value={screenIdx}
                onChange={(e) => setScreenIdx(Number(e.target.value))}
                className="rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 text-[11px] text-slate-200"
              >
                {screens.map((s, i) => (
                  <option key={i} value={i}>
                    {s.label}
                    {s.isPrimary ? ' ★' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="button"
            onClick={() => apply('full')}
            className="mb-2 w-full rounded-md border border-ink-700 bg-ink-850 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/40 hover:text-amber-200"
          >
            Maximize on this display
          </button>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Halves
          </div>
          <div className="mb-3 grid grid-cols-2 gap-1">
            {HALVES.map((h) => (
              <button
                key={h.region}
                type="button"
                onClick={() => apply(h.region)}
                className="rounded border border-ink-700 bg-ink-850 px-2 py-1.5 text-[11px] text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
              >
                {h.label}
              </button>
            ))}
          </div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            Quadrants
          </div>
          <div className="grid grid-cols-2 gap-1">
            {QUADRANTS.map((q) => (
              <button
                key={q.region}
                type="button"
                onClick={() => apply(q.region)}
                className="rounded border border-ink-700 bg-ink-850 px-2 py-1.5 text-[11px] text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pointer-events-auto flex items-center gap-1 rounded-md border border-ink-700 bg-ink-900/85 px-1.5 py-1 shadow-lg backdrop-blur">
        <span className="hidden px-2 text-[11px] font-medium text-slate-300 sm:block">
          {title}
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Dock window"
          title="Dock window (halves / quadrants)"
          className={[
            'inline-flex items-center justify-center rounded p-1.5 transition',
            open
              ? 'bg-amber-400/15 text-amber-200'
              : 'text-slate-300 hover:bg-ink-800 hover:text-amber-200',
          ].join(' ')}
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              window.resizeTo(1280, 900);
              const s = window.screen as Screen & { availLeft?: number; availTop?: number };
              window.moveTo(
                Math.max(0, (s.availLeft ?? 0) + ((s.availWidth - 1280) / 2)),
                Math.max(0, (s.availTop ?? 0) + ((s.availHeight - 900) / 2)),
              );
            } catch { /* noop */ }
          }}
          aria-label="Restore window"
          title="Restore default size"
          className="inline-flex items-center justify-center rounded p-1.5 text-slate-300 transition hover:bg-ink-800 hover:text-amber-200"
        >
          <Minimize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => window.close()}
          aria-label="Pop back in"
          title="Pop back in (close window)"
          className="inline-flex items-center justify-center rounded p-1.5 text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
