import type { LucideIcon } from 'lucide-react';
import type { HealthStatus } from '../types';

interface Props {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  status?: HealthStatus;
  hint?: string;
}

const ACCENT: Record<HealthStatus, string> = {
  healthy: 'text-ok',
  watch: 'text-accent-400',
  degraded: 'text-warn',
  critical: 'text-danger',
};

export function KpiCard({ icon: Icon, label, value, unit, delta, status = 'healthy', hint }: Props) {
  return (
    <div className="panel panel-hover p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-400">{label}</span>
        <Icon className={`h-4 w-4 ${ACCENT[status]}`} />
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-mono text-2xl font-semibold text-white">{value}</span>
        {unit && <span className="text-sm text-slate-400">{unit}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={ACCENT[status]}>{delta ?? ''}</span>
        <span className="text-slate-500">{hint ?? ''}</span>
      </div>
    </div>
  );
}
