import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useSearchParams } from 'react-router-dom';
import {
  Layers3,
  Pin,
  PinOff,
  type LucideIcon,
} from 'lucide-react';
import { topLevelNav, utilityNav, type NavLeaf } from './nav';
import { useIsPopout } from './usePopout';
import { CommandBar } from './CommandBar';
import { LensesDrawer } from './LensesDrawer';
import { ReferenceProvider } from './reference/ReferenceContext';
import { ReferencePanel } from './reference/ReferencePanel';
import { QuarterProvider } from './quarter/QuarterContext';
import { CopilotProvider, useCopilot } from './copilot/CopilotContext';
import { RefineryProvider } from './refinery/RefineryContext';
import { RefineryDataProvider } from './refinery/RefineryDataContext';
import { CopilotPanel } from './copilot/CopilotPanel';
import { VoiceTourProvider } from './voice-tour';
import { VoiceTourOverlay } from './voice-tour/VoiceTourOverlay';

const PIN_KEY = 'prism.sidebar.pinned';

function AutoOpenCopilot() {
  const [params] = useSearchParams();
  const { open } = useCopilot();
  useEffect(() => {
    if (params.get('openCopilot') === '1') {
      const prompt = params.get('copilotPrompt') ?? undefined;
      open(prompt);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export function PrismLayout() {
  const isPopout = useIsPopout();

  const [pinned, setPinned] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(PIN_KEY) === '1';
  });
  useEffect(() => {
    window.localStorage.setItem(PIN_KEY, pinned ? '1' : '0');
  }, [pinned]);

  const [hovered, setHovered] = useState(false);
  const [lensesOpen, setLensesOpen] = useState(false);

  // Coalesce hover-leave to avoid flicker as the pointer crosses internal gaps.
  const leaveTimer = useRef<number | null>(null);
  const handleEnter = () => {
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = null;
    }
    setHovered(true);
  };
  const handleLeave = () => {
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setHovered(false), 80);
  };

  // Popout: render the page bare (PageScaffold renders PopoutChrome itself).
  if (isPopout) {
    return (
      <RefineryProvider>
      <QuarterProvider>
      <RefineryDataProvider>
        <ReferenceProvider>
          <CopilotProvider>
            <VoiceTourProvider>
              <div className="h-screen bg-ink-950 text-slate-100">
                <Outlet />
                <ReferencePanel />
                <CopilotPanel />
                <VoiceTourOverlay />
              </div>
            </VoiceTourProvider>
          </CopilotProvider>
        </ReferenceProvider>
      </RefineryDataProvider>
      </QuarterProvider>
      </RefineryProvider>
    );
  }

  const expanded = pinned || hovered;
  const sidebarFlowWidth = pinned ? 240 : 64;

  return (
    <RefineryProvider>
    <QuarterProvider>
    <RefineryDataProvider>
    <ReferenceProvider>
    <CopilotProvider>
    <VoiceTourProvider>
    <AutoOpenCopilot />
    <div className="flex h-screen flex-col overflow-hidden bg-ink-950 text-slate-100">
      <CommandBar
        onOpenLenses={() => setLensesOpen(true)}
        lensesActive={lensesOpen}
      />

      <div className="relative flex flex-1 overflow-hidden">
        {/* In-flow placeholder reserves layout space (64 collapsed / 240 pinned). */}
        <div
          aria-hidden="true"
          style={{ width: sidebarFlowWidth }}
          className="flex-shrink-0 transition-[width] duration-200"
        />

        {/* The actual sidebar floats absolutely so hover-expand overlays content
            without reflowing the page. When pinned, the placeholder above
            already widens the flow region to match. */}
        <aside
          onMouseEnter={handleEnter}
          onMouseLeave={handleLeave}
          style={{ width: expanded ? 240 : 64 }}
          className={[
            'absolute left-0 top-0 z-[1100] flex h-full flex-col border-r border-ink-800 bg-ink-900/80 backdrop-blur',
            'transition-[width] duration-200 ease-out',
            expanded && !pinned ? 'shadow-[8px_0_30px_rgba(0,0,0,0.45)]' : '',
          ].join(' ')}
        >
          {/* Pin / unpin */}
          <div
            className={[
              'flex items-center border-b border-ink-800/80 px-2 py-2',
              expanded ? 'justify-between' : 'justify-center',
            ].join(' ')}
          >
            {expanded && (
              <span className="pl-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                Workspace
              </span>
            )}
            <button
              type="button"
              onClick={() => setPinned((v) => !v)}
              aria-label={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              title={pinned ? 'Unpin sidebar' : 'Pin sidebar open'}
              className={[
                'rounded p-1.5 transition',
                pinned
                  ? 'bg-amber-400/15 text-amber-200'
                  : 'text-slate-400 hover:bg-ink-800 hover:text-amber-200',
              ].join(' ')}
            >
              {pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto px-2 py-2">
            <SidebarSection>
              {topLevelNav.map((item) => (
                <SidebarItem
                  key={item.id}
                  item={item}
                  expanded={expanded}
                  end={item.path === '/prism'}
                />
              ))}

              {/* Intelligence Lenses trigger (◇) — opens the right drawer. */}
              <SidebarTriggerButton
                icon={Layers3}
                label="Intelligence Lenses"
                expanded={expanded}
                active={lensesOpen}
                onClick={() => setLensesOpen(true)}
              />
            </SidebarSection>

            <div className="my-3 border-t border-ink-800" />

            <SidebarSection>
              {utilityNav.map((item) => (
                <SidebarItem key={item.id} item={item} expanded={expanded} />
              ))}
            </SidebarSection>
          </nav>

          {expanded && (
            <div className="border-t border-ink-800 px-3 py-2 text-[11px] text-slate-500">
              <Link to="/" className="hover:text-amber-300">
                Back to portal
              </Link>
            </div>
          )}
        </aside>

        {/* Main content area */}
        <main className="flex flex-1 flex-col overflow-hidden">
          <Outlet />
        </main>
      </div>

      {/* Right-side Lenses Drawer */}
      <LensesDrawer open={lensesOpen} onClose={() => setLensesOpen(false)} />

      {/* Reference dictionary slide-out (formulas, data sources, live streams) */}
      <ReferencePanel />

      {/* GenAI Copilot slide-out */}
      <CopilotPanel />

      {/* Voice tour spotlight overlay */}
      <VoiceTourOverlay />
    </div>
    </VoiceTourProvider>
    </CopilotProvider>
    </ReferenceProvider>
    </RefineryDataProvider>
    </QuarterProvider>
    </RefineryProvider>
  );
}

function SidebarSection({ children }: { children: React.ReactNode }) {
  return <div className="space-y-0.5">{children}</div>;
}

interface SidebarItemProps {
  item: NavLeaf;
  expanded: boolean;
  end?: boolean;
}

function SidebarItem({ item, expanded, end }: SidebarItemProps) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={end}
      title={!expanded ? item.title : undefined}
      className={({ isActive }) =>
        [
          'flex items-center rounded-md transition',
          expanded ? 'gap-3 px-2.5 py-2' : 'justify-center px-2 py-2.5',
          isActive
            ? 'bg-amber-400/15 text-amber-200'
            : 'text-slate-300 hover:bg-ink-800/60 hover:text-white',
        ].join(' ')
      }
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {expanded && <span className="truncate text-sm">{item.title}</span>}
      {expanded && item.highlight && (
        <span className="ml-auto rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
          ROI
        </span>
      )}
    </NavLink>
  );
}

interface SidebarTriggerButtonProps {
  icon: LucideIcon;
  label: string;
  expanded: boolean;
  active?: boolean;
  onClick: () => void;
}

function SidebarTriggerButton({
  icon: Icon,
  label,
  expanded,
  active,
  onClick,
}: SidebarTriggerButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={!expanded ? label : undefined}
      className={[
        'flex w-full items-center rounded-md transition',
        expanded ? 'gap-3 px-2.5 py-2' : 'justify-center px-2 py-2.5',
        active
          ? 'bg-amber-400/15 text-amber-200'
          : 'text-slate-300 hover:bg-ink-800/60 hover:text-white',
      ].join(' ')}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {expanded && <span className="truncate text-left text-sm">{label}</span>}
    </button>
  );
}
