import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Home } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { projects } from '@/projects/registry';
import type { ProjectManifest } from '@/projects/types';

interface Props {
  activeProject?: ProjectManifest;
}

export function ProjectDropdown({ activeProject }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  const label = activeProject?.name ?? 'Projects';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-slate-100 hover:bg-ink-800"
      >
        {activeProject ? (
          <activeProject.icon className="h-4 w-4 text-accent-400" />
        ) : (
          <Home className="h-4 w-4 text-slate-400" />
        )}
        <span>{label}</span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 top-full mt-1 w-80 overflow-hidden rounded-lg border border-ink-700 bg-ink-900/95 shadow-glow backdrop-blur"
          >
            <Link
              to="/midstream"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 border-b border-ink-700 px-3 py-2 text-sm text-slate-200 hover:bg-ink-800"
            >
              <Home className="h-4 w-4 text-slate-400" />
              <span>Portal Home</span>
            </Link>

            <ul className="max-h-[60vh] overflow-y-auto py-1">
              {projects.map((p) => {
                const Icon = p.icon;
                const isActive = activeProject?.id === p.id;
                return (
                  <li key={p.id}>
                    <Link
                      to={`/p/${p.id}`}
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className={`flex items-start gap-3 px-3 py-2.5 text-sm transition-colors ${
                        isActive ? 'bg-ink-800 text-white' : 'text-slate-200 hover:bg-ink-800'
                      }`}
                    >
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md border border-ink-600 bg-ink-850 text-accent-400">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="font-medium">{p.name}</span>
                          {p.status && p.status !== 'active' && (
                            <span className="pill border border-ink-600 bg-ink-800 text-[10px] text-slate-400">
                              {p.status}
                            </span>
                          )}
                        </span>
                        {p.codename && (
                          <span className="block text-xs italic text-slate-400">
                            {p.codename}
                          </span>
                        )}
                        <span className="mt-0.5 block text-xs text-slate-400">
                          {p.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-ink-700 px-3 py-2 text-xs text-slate-500">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'} ·
              add more in <code className="text-slate-300">src/projects/registry.ts</code>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
