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
import { useCopilot } from './copilot/CopilotContext';
import prismLogo from '@/assets/brand/logoHeaderPrism.jpg';

interface CommandBarProps {
  onOpenLenses: () => void;
  lensesActive?: boolean;
}

export function CommandBar({ onOpenLenses, lensesActive }: CommandBarProps) {
  const { isOpen: copilotOpen, open: openCopilot } = useCopilot();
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

      {/* Refinery / Enterprise selector (placeholder combobox) */}
      <button
        type="button"
        className="hidden items-center gap-2 rounded-md border border-ink-700 bg-ink-950/60 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-400/40 hover:text-amber-200 md:inline-flex"
        title="Switch refinery / enterprise"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Refinery
        </span>
        <span>Galveston Bay</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
      </button>

      {/* Global search */}
      <div className="relative ml-1 hidden flex-1 max-w-xl lg:block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder='Search refinery jargon  e.g. "FCC severity", "DA-201 reliability", "diesel crack"'
          className="w-full rounded-md border border-ink-700 bg-ink-950/60 py-1.5 pl-8 pr-3 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-amber-400/50"
        />
      </div>

      {/* Spacer for small screens so right-side controls hug the right edge. */}
      <div className="flex-1 lg:hidden" />

      {/* Right cluster */}
      <div className="ml-auto flex items-center gap-1.5">
        {/* Reference dropdown — formula + data-source dictionary */}
        <ReferenceDropdown />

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
          onClick={openCopilot}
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
