import type { Condition } from '../../../../projects/rse/types';

interface Props {
  conditions: Condition[];
  unitSelection: string;
}

const FLOW_UNITS = [
  { key: 'CDU',    label: 'CDU',   terms: ['cdu', 'crude distillation'] },
  { key: 'VDU',    label: 'VDU',   terms: ['vdu', 'vacuum distillation'] },
  { key: 'FCC',    label: 'FCC',   terms: ['fcc', 'fluid catalytic'] },
  { key: 'Coker',  label: 'Coker', terms: ['coker'] },
  { key: 'HCU',    label: 'HCU',   terms: ['hcu', 'hydrocracker'] },
  { key: 'HDT',    label: 'HDT',   terms: ['hdt', 'hydrotreater'] },
  { key: 'Ref',    label: 'Ref',   terms: ['reformer'] },
  { key: 'Amine',  label: 'Amine', terms: ['amine'] },
  { key: 'SRU',    label: 'SRU',   terms: ['sru', 'sulfur recovery'] },
  { key: 'Blend',  label: 'Blend', terms: ['blend'] },
];

function matches(terms: string[], text: string): boolean {
  const lower = text.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

export function UnitFlowDiagram({ conditions, unitSelection }: Props) {
  return (
    <div className="panel p-3">
      <div className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        Plant Unit Flow — Risk Heatmap
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {FLOW_UNITS.map((unit, i) => {
          const isFocused = matches(unit.terms, unitSelection);
          const unitConds = conditions.filter((c) => matches(unit.terms, c.unit));
          const worst = unitConds.reduce<'normal' | 'warning' | 'critical'>((w, c) => {
            if (c.status === 'critical') return 'critical';
            if (c.status === 'warning' && w !== 'critical') return 'warning';
            return w;
          }, 'normal');

          let borderClass: string;
          let bgClass: string;
          let textClass: string;
          let glowStyle: React.CSSProperties = {};
          let pulseClass = '';

          if (worst === 'critical') {
            borderClass = 'border-danger';
            bgClass = 'bg-danger/15';
            textClass = 'text-danger';
            glowStyle = { boxShadow: '0 0 12px rgba(239,68,68,0.45)' };
            pulseClass = 'animate-pulse';
          } else if (worst === 'warning') {
            borderClass = 'border-warn';
            bgClass = 'bg-warn/10';
            textClass = 'text-warn';
            glowStyle = { boxShadow: '0 0 8px rgba(245,158,11,0.35)' };
          } else if (isFocused) {
            borderClass = 'border-accent';
            bgClass = 'bg-accent/10';
            textClass = 'text-accent';
            glowStyle = { boxShadow: '0 0 10px rgba(34,211,238,0.3)' };
          } else {
            borderClass = 'border-ink-600';
            bgClass = 'bg-ink-800/60';
            textClass = 'text-slate-500';
          }

          return (
            <div key={unit.key} className="flex items-center gap-1">
              <div
                className={`${pulseClass} rounded border ${borderClass} ${bgClass} px-2 py-1 text-[10px] font-mono font-semibold ${textClass} transition-all duration-300`}
                style={glowStyle}
                title={unit.key}
              >
                {unit.label}
              </div>
              {i < FLOW_UNITS.length - 1 && (
                <span className="text-[10px] text-ink-600">→</span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center gap-4 text-[9px] text-slate-600">
        <span><span className="inline-block h-1.5 w-1.5 rounded-full bg-accent mr-1" />Focused unit</span>
        <span><span className="inline-block h-1.5 w-1.5 rounded-full bg-warn mr-1" />Warning</span>
        <span><span className="inline-block h-1.5 w-1.5 rounded-full bg-danger mr-1" />Critical</span>
      </div>
    </div>
  );
}
