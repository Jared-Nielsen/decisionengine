import type { HealthStatus } from '../types';

const STYLES: Record<HealthStatus, string> = {
  healthy: 'bg-ok/15 text-ok border-ok/30',
  watch: 'bg-accent-500/10 text-accent-400 border-accent-500/30',
  degraded: 'bg-warn/15 text-warn border-warn/30',
  critical: 'bg-danger/15 text-danger border-danger/30',
};

const LABEL: Record<HealthStatus, string> = {
  healthy: 'Healthy',
  watch: 'Watch',
  degraded: 'Degraded',
  critical: 'Critical',
};

export function HealthBadge({ status, className = '' }: { status: HealthStatus; className?: string }) {
  return (
    <span className={`pill border ${STYLES[status]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {LABEL[status]}
    </span>
  );
}
