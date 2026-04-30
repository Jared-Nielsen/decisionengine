// =============================================================================
// Project dropdown — top-right cluster control sibling to ReferenceDropdown.
//
// Surfaces the five executive modules in the order specified by the SRDs:
//   1. Lean Business Case
//   2. Solution Intent
//   3. Solution Vision
//   4. Solution Roadmap
//   5. Executive Approval Hub (CEO View)
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, ChevronDown } from 'lucide-react';
import { PROJECT_MODULES } from './nav';

export function ProjectDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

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
        title="Project — executive surface (LBC · Intent · Vision · Roadmap · Hub)"
        className={[
          'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition',
          open
            ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
            : 'border-ink-700 bg-ink-950/60 text-slate-200 hover:border-amber-400/40 hover:text-amber-200',
        ].join(' ')}
      >
        <Briefcase className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Project</span>
        <ChevronDown
          className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-[1100] mt-1 w-80 overflow-hidden rounded-lg border border-ink-700 bg-ink-900/95 shadow-xl backdrop-blur"
        >
          <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500">
            Project — executive surface
          </div>
          {PROJECT_MODULES.map((m, i) => {
            const Icon = m.icon;
            const isHub = m.slug === 'approval-hub';
            return (
              <button
                key={m.slug}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  navigate(m.to);
                }}
                className={[
                  'flex w-full items-start gap-3 border-b border-ink-800 px-3 py-2.5 text-left text-sm text-slate-200 transition last:border-b-0 hover:bg-ink-800/70 hover:text-amber-200',
                  isHub ? 'bg-amber-400/[0.04]' : '',
                ].join(' ')}
              >
                <span
                  className={[
                    'mt-0.5 grid h-7 w-7 flex-shrink-0 place-items-center rounded-md border',
                    isHub
                      ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                      : 'border-ink-700 bg-ink-950 text-amber-300',
                  ].join(' ')}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-medium">{m.title}</span>
                    {isHub && (
                      <span className="ml-auto rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                        CEO View
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {m.blurb}
                  </div>
                </div>
              </button>
            );
          })}
          <div className="border-t border-ink-800 px-3 py-2 text-[10px] text-slate-600">
            5 modules · sourced from POA + LBC + Intent · auto-baselined on approval
          </div>
        </div>
      )}
    </div>
  );
}
