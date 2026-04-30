import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Layers3,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { ReferenceDropdown } from './reference/ReferenceDropdown';
import { ProjectDropdown } from './project/ProjectDropdown';
import { useCopilot } from './copilot/CopilotContext';
import { useRefinery, MPC_REFINERIES, REGION_ORDER } from './refinery/RefineryContext';
import { useQuarter } from './quarter/QuarterContext';
import { SearchDropdown } from './search/SearchDropdown';
import prismLogo from '@/assets/brand/logoHeaderPrism.jpg';

interface CommandBarProps {
  onOpenLenses: () => void;
  lensesActive?: boolean;
}

export function CommandBar({ onOpenLenses, lensesActive }: CommandBarProps) {
  const { isOpen: copilotOpen, open: openCopilot } = useCopilot();
  const { refinery, setRefineryId } = useRefinery();
  const quarter = useQuarter();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search state
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const submitSearch = useCallback(() => {
    const q = searchInput.trim();
    if (!q) return;
    setActiveQuery(q);
  }, [searchInput]);

  const closeSearch = useCallback(() => {
    setActiveQuery(null);
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handle = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [dropdownOpen]);

  // Close on Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [dropdownOpen]);

  const grouped = REGION_ORDER.map((region) => ({
    region,
    refineries: MPC_REFINERIES.filter((r) => r.region === region),
  }));

  return (
    <header className="relative z-[1000] flex h-[52px] flex-shrink-0 items-center gap-3 border-b border-ink-800 bg-ink-900/80 px-4 backdrop-blur">
      {/* Logo — canonical PRISM lockup (gold pyramid + wordmark) */}
      <Link
        to="/"
        className="flex items-center pl-1 pr-2"
        aria-label="Back to portal home"
        title="Back to portal home"
      >
        <img
          src={prismLogo}
          alt="PRISM"
          className="h-8 w-auto select-none"
          draggable={false}
        />
      </Link>

      {/* Refinery / Enterprise selector */}
      <div ref={dropdownRef} className="relative hidden md:block">
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          className={[
            'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition',
            dropdownOpen
              ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
              : 'border-ink-700 bg-ink-950/60 text-slate-200 hover:border-amber-400/40 hover:text-amber-200',
          ].join(' ')}
          title="Switch refinery"
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Refinery
          </span>
          <span className="font-semibold">{refinery.short}</span>
          <span className="hidden text-slate-400 lg:inline">— {refinery.name}</span>
          <ChevronDown
            className={[
              'h-3.5 w-3.5 text-slate-500 transition-transform',
              dropdownOpen ? 'rotate-180' : '',
            ].join(' ')}
          />
        </button>

        {/* Dropdown panel */}
        {dropdownOpen && (
          <div className="absolute left-0 top-full mt-1.5 w-72 rounded-lg border border-ink-700 bg-ink-900 shadow-[0_8px_32px_rgba(0,0,0,0.6)] ring-1 ring-black/20">
            <div className="px-3 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              MPC Refineries
            </div>
            <div className="max-h-[420px] overflow-y-auto py-1">
              {grouped.map(({ region, refineries }) => (
                <div key={region}>
                  <div className="px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600">
                    {region}
                  </div>
                  {refineries.map((r) => {
                    const isSelected = r.id === refinery.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setRefineryId(r.id);
                          setDropdownOpen(false);
                        }}
                        className={[
                          'flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-ink-800',
                          isSelected ? 'bg-amber-400/10' : '',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'w-9 text-right font-mono text-[11px] font-semibold',
                            isSelected ? 'text-amber-300' : 'text-slate-400',
                          ].join(' ')}
                        >
                          {r.short}
                        </span>
                        <span className="flex-1">
                          <span
                            className={[
                              'block text-xs font-medium',
                              isSelected ? 'text-amber-200' : 'text-slate-200',
                            ].join(' ')}
                          >
                            {r.name}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {r.state} · {r.capacity}
                          </span>
                        </span>
                        {isSelected && (
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="border-t border-ink-800 px-3 py-2 text-[10px] text-slate-600">
              13 active MPC refineries · ~2.9 MMbpd capacity
            </div>
          </div>
        )}
      </div>

      {/* Global search — Claude-powered */}
      <div ref={searchWrapRef} className="relative ml-1 hidden flex-1 max-w-xl lg:block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); submitSearch(); }
            if (e.key === 'Escape') { closeSearch(); setSearchInput(''); }
          }}
          placeholder='Ask PRISM…  e.g. "FCC severity impact", "GB margin gap drivers", "Mandan crude slate"'
          className={[
            'w-full rounded-md border bg-ink-950/60 py-1.5 pl-8 pr-3 text-sm text-slate-200 placeholder-slate-500 outline-none transition',
            activeQuery ? 'border-amber-400/50' : 'border-ink-700 focus:border-amber-400/50',
          ].join(' ')}
        />
        {activeQuery && (
          <SearchDropdown
            query={activeQuery}
            refinery={refinery}
            quarter={quarter}
            onClose={closeSearch}
          />
        )}
      </div>

      {/* Spacer for small screens so right-side controls hug the right edge. */}
      <div className="flex-1 lg:hidden" />

      {/* Right cluster */}
      <div className="ml-auto flex items-center gap-1.5">
        {/* Reference dropdown — formula + data-source dictionary */}
        <ReferenceDropdown />

        {/* Project dropdown — executive surface (LBC · Intent · Vision · Roadmap · Hub) */}
        <ProjectDropdown />

        {/* Lenses Hub quick access */}
        <button
          type="button"
          onClick={onOpenLenses}
          aria-label="Open Intelligence Lenses"
          title="Intelligence Lenses Hub"
          className={[
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition',
            lensesActive
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
              : 'border-ink-700 bg-ink-950/60 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
          ].join(' ')}
        >
          <Layers3 className="h-4 w-4" />
          <span className="hidden md:inline">Lenses</span>
        </button>

        {/* GenAI Copilot orb */}
        <button
          type="button"
          onClick={() => openCopilot()}
          aria-label="Open GenAI Copilot"
          title="GenAI Copilot"
          className={[
            'relative inline-flex h-9 w-9 items-center justify-center rounded-full border bg-gradient-to-br from-amber-400/30 via-amber-300/10 to-cyan-400/20 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)] transition hover:from-amber-400/50 hover:text-amber-100',
            copilotOpen ? 'border-amber-300 ring-2 ring-amber-300/50' : 'border-amber-400/40',
          ].join(' ')}
        >
          <Sparkles className="h-4 w-4" />
          <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-amber-400/30" />
        </button>

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          title="Notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition hover:bg-ink-800 hover:text-amber-200"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-300" />
        </button>

        {/* User avatar pill */}
        <button
          type="button"
          aria-label="User menu"
          title="Account"
          className="ml-1 inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-950/60 py-1 pl-1 pr-3 text-xs font-medium text-slate-200 transition hover:border-amber-400/40 hover:text-amber-200"
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-800 text-slate-300">
            <UserRound className="h-3.5 w-3.5" />
          </span>
          <span className="hidden sm:inline">Operator</span>
        </button>
      </div>
    </header>
  );
}
