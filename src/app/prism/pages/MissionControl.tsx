import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  ChevronsRight,
  Layers,
  PanelRightOpen,
  Pause,
  Play,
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
  DynamicSchedule,
  GeoCommandPost,
  LivePulse,
  MarginCapture,
  ScenarioCarousel,
} from '../widgets';
import prismLogo from '@/assets/brand/logoHeaderPrism.jpg';

// Order matters: it drives the auto-cycle highlight and the ultrawide stack.
type WidgetKey = 'pulse' | 'geo' | 'margin' | 'schedule' | 'scenarios';
const WIDGET_ORDER: WidgetKey[] = ['pulse', 'geo', 'margin', 'schedule', 'scenarios'];
const ROTATE_MS = 12_000;

const TENANTS = ['MPC Enterprise', 'Gulf Coast Region', 'Midwest Region', 'West Coast Region'];

export function MissionControl() {
  const [now, setNow] = useState(() => new Date());
  const [autoRotate, setAutoRotate] = useState(true);
  const [navOpen, setNavOpen] = useState(false);
  const [tenant, setTenant] = useState(TENANTS[0]);
  const [focusIdx, setFocusIdx] = useState(0);

  // Live clock — tick every second.
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-cycle the highlighted widget when enabled.
  useEffect(() => {
    if (!autoRotate) return;
    const id = window.setInterval(() => {
      setFocusIdx((i) => (i + 1) % WIDGET_ORDER.length);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [autoRotate]);

  const focused = WIDGET_ORDER[focusIdx];
  const isFocused = (k: WidgetKey) => autoRotate && k === focused;

  const clock = useMemo(() => formatClock(now), [now]);

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-ink-950 text-slate-100">
      <main className="flex flex-1 flex-col overflow-hidden">
        <ControlRail
          clock={clock}
          tenant={tenant}
          tenants={TENANTS}
          onTenantChange={setTenant}
          autoRotate={autoRotate}
          onAutoRotate={setAutoRotate}
          navOpen={navOpen}
          onNavToggle={setNavOpen}
        />

        <div className="flex-1 overflow-hidden p-3 sm:p-4 4xl:p-6">
          <WallGrid focusedKey={focused} autoRotate={autoRotate} isFocused={isFocused} />
        </div>

        {/* Bottom progress strip when auto-rotate is active */}
        {autoRotate && (
          <div className="border-t border-ink-800 bg-ink-900/60 px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <div className="flex items-center justify-between">
              <span>
                Focus · <span className="text-amber-300">{labelFor(focused)}</span>
              </span>
              <span>
                {focusIdx + 1} / {WIDGET_ORDER.length}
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

      {/* Inline keyframes for the rotate progress bar */}
      <style>{`@keyframes mc-fill { from { width: 0% } to { width: 100% } }`}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Wall grid
// ---------------------------------------------------------------------------

function WallGrid({
  focusedKey,
  autoRotate,
  isFocused,
}: {
  focusedKey: WidgetKey;
  autoRotate: boolean;
  isFocused: (k: WidgetKey) => boolean;
}) {
  // Layout strategy
  //   default        : single column stack
  //   md/lg         : 6-col grid with mixed widget spans
  //   3xl (1920+)   : 12-col grid, denser
  //   ultrawide     : single horizontal row of all 5 widgets
  void focusedKey; // surfaced via `isFocused` — kept on signature for clarity
  void autoRotate;

  return (
    <div
      className={[
        'grid h-full gap-3 4xl:gap-4',
        // Phone / small
        'grid-cols-1 grid-rows-[auto_auto_auto_auto_auto]',
        // ≥ md — 6 col
        'md:grid-cols-6 md:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)]',
        // ≥ 3xl (1920) — 12 col
        '3xl:grid-cols-12 3xl:grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)]',
        // ≥ ultrawide (3440) — single row of 5
        'ultrawide:grid-cols-[1.4fr_1fr_1fr_1.3fr_1fr] ultrawide:grid-rows-1',
      ].join(' ')}
    >
      {/* LivePulse — full-width banner across top */}
      <div className="md:col-span-6 3xl:col-span-12 ultrawide:col-auto ultrawide:row-auto">
        <LivePulse highlighted={isFocused('pulse')} />
      </div>

      {/* GeoCommandPost — left, taller */}
      <div className="md:col-span-3 md:row-span-2 3xl:col-span-5 3xl:row-span-2 ultrawide:col-auto ultrawide:row-auto">
        <GeoCommandPost highlighted={isFocused('geo')} />
      </div>

      {/* MarginCapture — top right */}
      <div className="md:col-span-3 3xl:col-span-4 ultrawide:col-auto ultrawide:row-auto">
        <MarginCapture highlighted={isFocused('margin')} />
      </div>

      {/* DynamicSchedule — bottom right of upper row, also wide */}
      <div className="md:col-span-3 3xl:col-span-3 ultrawide:col-auto ultrawide:row-auto">
        <DynamicSchedule highlighted={isFocused('schedule')} />
      </div>

      {/* ScenarioCarousel — full-width bottom */}
      <div className="md:col-span-6 3xl:col-span-12 ultrawide:col-auto ultrawide:row-auto">
        <ScenarioCarousel highlighted={isFocused('scenarios')} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Top control rail
// ---------------------------------------------------------------------------

function ControlRail({
  clock,
  tenant,
  tenants,
  onTenantChange,
  autoRotate,
  onAutoRotate,
  navOpen,
  onNavToggle,
}: {
  clock: { time: string; date: string };
  tenant: string;
  tenants: string[];
  onTenantChange: (t: string) => void;
  autoRotate: boolean;
  onAutoRotate: (v: boolean) => void;
  navOpen: boolean;
  onNavToggle: (v: boolean) => void;
}) {
  return (
    <header className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-ink-800 bg-ink-900/80 px-4 py-2 backdrop-blur">
      <div className="flex items-center gap-3">
        <Link to="/prism" className="flex items-center gap-2">
          <img src={prismLogo} alt="PRISM" className="h-6 w-auto select-none" />
        </Link>
        <span className="hidden rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200 sm:inline-flex">
          Mission Control
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Clock */}
        <div className="flex flex-col items-end leading-tight">
          <span className="font-mono text-base tabular-nums text-white">{clock.time}</span>
          <span className="text-[10px] uppercase tracking-[0.16em] text-slate-500">{clock.date}</span>
        </div>

        <div className="mx-2 hidden h-8 w-px bg-ink-700 sm:block" />

        {/* Tenant / site selector */}
        <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Site
          <select
            value={tenant}
            onChange={(e) => onTenantChange(e.target.value)}
            className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-xs font-medium text-slate-200 focus:border-amber-400/40 focus:outline-none"
          >
            {tenants.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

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
          {autoRotate ? 'Auto-rotate · on' : 'Auto-rotate · off'}
        </button>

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
          {navOpen ? 'Hide nav' : 'Show nav'}
        </button>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Side nav drawer
// ---------------------------------------------------------------------------

function NavDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Default-open the first intelligence category.
  const [openCats, setOpenCats] = useState<Record<IntelligenceCategoryId, boolean>>(() =>
    Object.fromEntries(
      intelligenceNav.map((c, i) => [c.id, i === 0]),
    ) as Record<IntelligenceCategoryId, boolean>,
  );

  return (
    <>
      {/* Backdrop */}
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

function labelFor(k: WidgetKey): string {
  switch (k) {
    case 'pulse': return 'Live Pulse';
    case 'geo': return 'Geo Command Post';
    case 'margin': return 'Margin Capture';
    case 'schedule': return 'Dynamic Schedule';
    case 'scenarios': return 'Scenario Carousel';
  }
}
