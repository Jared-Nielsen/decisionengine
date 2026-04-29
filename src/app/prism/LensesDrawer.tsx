import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, ExternalLink, Search, X } from 'lucide-react';
import { intelligenceNav, type IntelligenceCategoryId, type NavLeaf } from './nav';
import { POPOUT_PARAM } from './usePopout';

interface LensesDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function LensesDrawer({ open, onClose }: LensesDrawerProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<IntelligenceCategoryId, boolean>>(
    () =>
      Object.fromEntries(intelligenceNav.map((c) => [c.id, false])) as Record<
        IntelligenceCategoryId,
        boolean
      >,
  );

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Reset query whenever drawer opens fresh.
  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return intelligenceNav.map((cat) => {
      const items = q
        ? cat.items.filter((i) => i.title.toLowerCase().includes(q))
        : cat.items;
      return { ...cat, items };
    });
  }, [query]);

  const handlePopout = (leaf: NavLeaf) => {
    const sep = leaf.path.includes('?') ? '&' : '?';
    const url = `${leaf.path}${sep}${POPOUT_PARAM}=1`;
    window.open(
      url,
      `prism-popout-${leaf.id}-${Date.now()}`,
      'noopener,noreferrer,width=1280,height=900',
    );
  };

  return (
    <>
      {/* Overlay */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={[
          'fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Intelligence Lenses"
        aria-hidden={!open}
        className={[
          'fixed right-0 top-0 z-50 flex h-screen w-[440px] max-w-[90vw] flex-col border-l border-ink-700 bg-ink-900/95 shadow-2xl backdrop-blur',
          'transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-ink-800 px-5 py-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              PRISM
            </div>
            <h2 className="text-base font-semibold tracking-tight text-white">
              Intelligence Lenses
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lenses drawer"
            className="rounded p-1.5 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-ink-800 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              autoFocus={open}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lenses..."
              className="w-full rounded-md border border-ink-700 bg-ink-950/60 py-2 pl-8 pr-3 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-amber-400/50"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex-1 overflow-y-auto px-3 py-3">
          {filtered.map((cat) => {
            const Icon = cat.icon;
            // When searching, hide empty categories. Otherwise show all.
            if (query && cat.items.length === 0) return null;
            const isCollapsed = collapsed[cat.id];
            return (
              <div key={cat.id} className="mb-2">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-slate-300 hover:bg-ink-800/60 hover:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-slate-500" />
                    <span className="text-sm font-medium">{cat.title}</span>
                    <span className="text-[10px] font-semibold text-slate-600">
                      {cat.items.length}
                    </span>
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                  )}
                </button>
                {!isCollapsed && (
                  <div className="ml-2 mt-1 space-y-0.5 border-l border-ink-800 pl-2">
                    {cat.items.map((leaf) => (
                      <LensRow
                        key={leaf.id}
                        leaf={leaf}
                        onNavigate={onClose}
                        onPopout={() => handlePopout(leaf)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {query &&
            filtered.every((c) => c.items.length === 0) && (
              <div className="px-3 py-8 text-center text-xs text-slate-500">
                No lenses match &ldquo;{query}&rdquo;.
              </div>
            )}
        </div>

        {/* Footer hint */}
        <div className="border-t border-ink-800 px-5 py-2.5 text-[11px] text-slate-500">
          Press <kbd className="rounded border border-ink-700 bg-ink-850 px-1 py-0.5 text-[10px] text-slate-300">Esc</kbd>{' '}
          to close. Use the popout icon to open in a separate window.
        </div>
      </aside>
    </>
  );
}

interface LensRowProps {
  leaf: NavLeaf;
  onNavigate: () => void;
  onPopout: () => void;
}

function LensRow({ leaf, onNavigate, onPopout }: LensRowProps) {
  const Icon = leaf.icon;
  return (
    <div className="group flex items-center gap-1">
      <Link
        to={leaf.path}
        onClick={onNavigate}
        className="flex flex-1 items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] text-slate-300 transition hover:bg-ink-800/60 hover:text-white"
      >
        <Icon className="h-3.5 w-3.5 flex-shrink-0 text-slate-500" />
        <span className="truncate">{leaf.title}</span>
        {leaf.highlight && (
          <span className="ml-auto rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
            ROI
          </span>
        )}
      </Link>
      <button
        type="button"
        onClick={onPopout}
        aria-label={`Open ${leaf.title} in a new window`}
        title="Open in new window"
        className="rounded p-1.5 text-slate-500 opacity-60 transition hover:bg-ink-800 hover:text-amber-200 group-hover:opacity-100"
      >
        <ExternalLink className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
