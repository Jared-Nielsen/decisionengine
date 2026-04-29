import { useEffect, useRef, useState } from 'react';
import { Bell, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCompressorStore } from '../stores/useCompressorStore';
import { speak } from '../lib/tts';
import { HealthBadge } from './HealthBadge';
import type { AlertSeverity } from '../types';

const SEV_TO_HEALTH = {
  info: 'watch',
  warn: 'degraded',
  critical: 'critical',
} as const;

function timeAgo(t: number): string {
  const sec = Math.round((Date.now() - t) / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.round(min / 60);
  if (hr < 48) return `${hr}h`;
  return `${Math.round(hr / 24)}d`;
}

export function AlertsBell() {
  const alerts = useCompressorStore((s) => s.alerts);
  const ack = useCompressorStore((s) => s.ackAlert);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const unacked = alerts.filter((a) => !a.acknowledged);
  const top = alerts.slice(0, 8);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center gap-1 rounded-md px-2 py-1.5 text-slate-300 hover:bg-ink-800 hover:text-white"
        aria-label="Alerts"
      >
        <Bell className="h-4 w-4" />
        {unacked.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unacked.length}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full z-30 mt-1 w-96 overflow-hidden rounded-lg border border-ink-700 bg-ink-900/95 shadow-glow backdrop-blur"
          >
            <div className="flex items-center justify-between border-b border-ink-700 px-3 py-2 text-xs">
              <span className="font-medium text-slate-200">Alerts</span>
              <span className="text-slate-500">{unacked.length} unacknowledged</span>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto">
              {top.length === 0 && (
                <li className="px-3 py-6 text-center text-sm text-slate-400">No alerts</li>
              )}
              {top.map((a) => (
                <li key={a.id} className="border-b border-ink-700/60 px-3 py-2.5 last:border-b-0">
                  <div className="flex items-start gap-2">
                    <HealthBadge status={SEV_TO_HEALTH[a.severity as AlertSeverity]} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">{a.title}</span>
                        <span className="ml-auto text-[10px] text-slate-500">{timeAgo(a.t)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{a.detail}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          onClick={() => speak(`${a.title}. ${a.detail}`)}
                          className="btn-ghost px-1.5 py-0.5 text-[11px]"
                          title="Speak alert"
                        >
                          <Volume2 className="h-3 w-3" />
                          Speak
                        </button>
                        {!a.acknowledged && (
                          <button
                            onClick={() => ack(a.id)}
                            className="btn-ghost px-1.5 py-0.5 text-[11px]"
                          >
                            Acknowledge
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
