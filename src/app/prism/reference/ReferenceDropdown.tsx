import { useEffect, useRef, useState } from 'react';
import { BarChart3, BookOpen, ChevronDown, Database, Rocket, Sigma, Workflow } from 'lucide-react';
import { useReference } from './ReferenceContext';

/**
 * Top-right dropdown menu — exposes "Formula Reference" and a "Data Sources"
 * submenu (list + diagram). Mounted inside the CommandBar.
 */
export function ReferenceDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const {
    openFormulasIndex,
    openVizIndex,
    openDataSources,
    openDiagram,
    openDeployment,
  } = useReference();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Reference dictionary"
        className={[
          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition',
          open
            ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
            : 'border-ink-700 bg-ink-950/60 text-slate-200 hover:border-amber-400/40 hover:text-amber-200',
        ].join(' ')}
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Reference</span>
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-[1100] mt-1 w-64 overflow-hidden rounded-lg border border-ink-700 bg-ink-900/95 shadow-xl backdrop-blur"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openFormulasIndex();
            }}
            className="flex w-full items-start gap-3 border-b border-ink-800 px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-ink-800/70 hover:text-amber-200"
          >
            <Sigma className="mt-0.5 h-4 w-4 text-amber-300" />
            <div>
              <div className="font-medium">Formula Reference</div>
              <div className="text-[11px] text-slate-500">
                Every visualization, organized by app and chart
              </div>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openVizIndex();
            }}
            className="flex w-full items-start gap-3 border-b border-ink-800 px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-ink-800/70 hover:text-amber-200"
          >
            <BarChart3 className="mt-0.5 h-4 w-4 text-amber-300" />
            <div>
              <div className="font-medium">Visualizations</div>
              <div className="text-[11px] text-slate-500">
                Searchable, filterable index of every viz across the platform
              </div>
            </div>
          </button>

          <div className="px-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
            Data Sources
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openDataSources();
            }}
            className="flex w-full items-start gap-3 px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-ink-800/70 hover:text-amber-200"
          >
            <Database className="mt-0.5 h-4 w-4 text-accent-400" />
            <div>
              <div className="font-medium">Registry &amp; Catalog</div>
              <div className="text-[11px] text-slate-500">
                Sources, ingestion, quality, integration mappings
              </div>
            </div>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openDiagram();
            }}
            className="flex w-full items-start gap-3 border-t border-ink-800 px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-ink-800/70 hover:text-amber-200"
          >
            <Workflow className="mt-0.5 h-4 w-4 text-accent-400" />
            <div>
              <div className="font-medium">Enterprise Data</div>
              <div className="text-[11px] text-slate-500">
                Full-screen graph · drag nodes · click any node or connector
              </div>
            </div>
          </button>

          <div className="border-t border-ink-800 px-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
            Deployment
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openDeployment();
            }}
            className="flex w-full items-start gap-3 px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-ink-800/70 hover:text-amber-200"
          >
            <Rocket className="mt-0.5 h-4 w-4 text-accent-400" />
            <div>
              <div className="font-medium">Deployment Targets</div>
              <div className="text-[11px] text-slate-500">
                PRISM stack · assets · click Diagram for the Terraform recipe
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
