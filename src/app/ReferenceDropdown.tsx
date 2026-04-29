import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Database,
  Sigma,
  FlaskConical,
  ShieldCheck,
  ChevronDown,
  Library,
  ScrollText,
  History,
  Activity,
  Keyboard,
  Plug,
  Network,
  Rocket,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { projectsById } from '@/projects/registry';

interface Section {
  to: string;
  label: string;
  hint: string;
  icon: typeof Database;
}

const PRIMARY: Section[] = [
  { to: 'data-sources', label: 'Data Sources',  hint: 'Schemas + live feeds', icon: Database },
  { to: 'formulas',     label: 'Formulas',      hint: 'Math + symbol legend', icon: Sigma },
  { to: 'test-cases',   label: 'Test Cases',    hint: 'Per-mode scenarios',   icon: FlaskConical },
  { to: 'scoring',      label: 'Scoring & Validation', hint: 'Auditor sign-off', icon: ShieldCheck },
];

const DEPLOYMENT: Section[] = [
  { to: 'deployment', label: 'Deployment',       hint: 'Azure targets · assets · diagram',    icon: Rocket },
];

const SECONDARY: Section[] = [
  { to: 'cdf-map',   label: 'Cognite CDF Map',   hint: 'Industrial data platform overview', icon: Network },
  { to: 'glossary',  label: 'Glossary',          hint: 'Domain terms',         icon: Library },
  { to: 'standards', label: 'Standards',         hint: 'API / ISO citations',  icon: ScrollText },
  { to: 'changelog', label: 'Changelog',         hint: 'Engine version notes', icon: History },
  { to: 'health',    label: 'Health Check',      hint: 'Self-test',            icon: Activity },
  { to: 'api',       label: 'API / Integrations',hint: 'Future ingest paths',  icon: Plug },
  { to: 'shortcuts', label: 'Keyboard Shortcuts',hint: 'Power-user',           icon: Keyboard },
];

export function ReferenceDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const match = location.pathname.match(/^\/p\/([^/]+)/);
  const projectId = match?.[1];
  const project = projectId ? projectsById[projectId] : undefined;
  const enabled = Boolean(project?.reference);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!enabled || !project) return null;
  const refBase = `/p/${project.id}/ref`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-200 hover:bg-ink-800"
      >
        <BookOpen className="h-4 w-4 text-accent-400" />
        <span>Reference</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full z-30 mt-1 w-[28rem] overflow-hidden rounded-lg border border-ink-700 bg-ink-900/95 shadow-glow backdrop-blur"
          >
            <div className="border-b border-ink-700 px-3 py-2 text-xs">
              <div className="font-medium text-slate-200">{project.name} · Reference</div>
              <div className="text-[11px] text-slate-500">
                Each section pivots by decision engine when more are added.
              </div>
            </div>

            <Section title="Engine reference" items={PRIMARY} base={refBase} onPick={() => setOpen(false)} />
            <div className="border-t border-ink-700" />
            <Section title="Deployment" items={DEPLOYMENT} base={refBase} onPick={() => setOpen(false)} />
            <div className="border-t border-ink-700" />
            <Section title="Project & meta" items={SECONDARY} base={refBase} onPick={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Section({
  title,
  items,
  base,
  onPick,
}: {
  title: string;
  items: Section[];
  base: string;
  onPick: () => void;
}) {
  return (
    <div>
      <div className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-wider text-slate-500">{title}</div>
      <ul className="pb-1">
        {items.map((s) => {
          const Icon = s.icon;
          return (
            <li key={s.to}>
              <Link
                to={`${base}/${s.to}`}
                role="menuitem"
                onClick={onPick}
                className="flex items-center gap-3 px-3 py-2 text-sm text-slate-200 hover:bg-ink-800"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-ink-600 bg-ink-850 text-accent-400">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1">
                  <span className="block">{s.label}</span>
                  <span className="block text-[11px] text-slate-500">{s.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
