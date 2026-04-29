import { SEVERITY_COLOR, SEVERITY_LABEL, type Severity } from '../../lib/diagnosticsScenarios';

export function SeverityChip({ severity }: { severity: Severity }) {
  const color = SEVERITY_COLOR[severity];
  return (
    <span
      className="pill border font-mono text-[10px] uppercase"
      style={{
        background: `${color}22`,
        color,
        borderColor: `${color}66`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {SEVERITY_LABEL[severity]}
    </span>
  );
}
