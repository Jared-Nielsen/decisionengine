import { useEffect, useState } from 'react';
import type { Condition } from '../../../../projects/rse/types';

interface Props {
  conditions: Condition[];
}

const STATUS_META = {
  normal:   { bar: 'bg-ok',     label: 'Normal',   width: 32 },
  warning:  { bar: 'bg-warn',   label: 'Warning',  width: 63 },
  critical: { bar: 'bg-danger', label: 'Critical', width: 88 },
};

const PILL_CLASS = {
  normal:   'border-ok/40 bg-ok/10 text-ok',
  warning:  'border-warn/40 bg-warn/10 text-warn',
  critical: 'border-danger/40 bg-danger/10 text-danger',
};

export function ProcessGauges({ conditions }: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 60);
    return () => clearTimeout(t);
  }, [conditions]);

  if (conditions.length === 0) return null;

  return (
    <div className="mt-4 border-t border-ink-700 pt-4">
      <div className="mb-3 text-xs font-semibold text-slate-400">Live Process Conditions</div>
      <div className="space-y-3">
        {conditions.map((c, i) => {
          const meta = STATUS_META[c.status];
          return (
            <div key={i}>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-[11px] font-medium text-slate-300">{c.unit}</span>
                  <span className="text-[10px] text-slate-600">·</span>
                  <span className="truncate text-[11px] text-slate-400">{c.parameter}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-200">{c.value}</span>
                  <span className={`pill border text-[9px] ${PILL_CLASS[c.status]}`}>
                    {meta.label}
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                <div
                  className={`h-full rounded-full ${meta.bar} transition-all duration-700 ease-out`}
                  style={{
                    width: ready ? `${meta.width}%` : '0%',
                    transitionDelay: `${i * 80}ms`,
                    opacity: c.status === 'critical' ? 0.9 : 0.65,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
