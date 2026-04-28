import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Cpu } from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { generateMaintenanceTasks } from '../lib/decisions';
import {
  greedySchedule,
  optimizeSchedule,
  type OptimizationConstraints,
  type OptimizationResult,
} from '../lib/optimization';
import type { MaintenanceTask } from '../types';

const DEFAULTS: OptimizationConstraints = {
  maxConcurrentOutages: 1,
  crewHoursPerDay: 16,
  budgetUsd: 250_000,
  horizonDays: 60,
};

export function MaintenancePage() {
  const compressors = useCompressorStore((s) => s.compressors);
  const stationId = useCompressorStore((s) => s.selectedStationId);

  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );
  const tasks = useMemo(() => generateMaintenanceTasks(stationCompressors), [stationCompressors]);

  const [constraints, setConstraints] = useState<OptimizationConstraints>(DEFAULTS);
  const [result, setResult] = useState<OptimizationResult>(() => greedySchedule(tasks, DEFAULTS));
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setResult(greedySchedule(tasks, constraints));
  }, [tasks, constraints]);

  const onOptimize = async () => {
    setPending(true);
    const next = await optimizeSchedule(tasks, constraints);
    setResult(next);
    setPending(false);
  };

  return (
    <div className="space-y-4">
      <header className="flex items-baseline justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Maintenance Plan</h2>
          <p className="text-sm text-slate-400">
            HiGHS WASM optimizer (with greedy fallback). Tune constraints, then optimize.
          </p>
        </div>
        <button onClick={onOptimize} disabled={pending} className="btn-primary disabled:opacity-50">
          <Cpu className="h-4 w-4" />
          {pending ? 'Optimizing…' : 'Run optimizer'}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        <ConstraintInput
          label="Max concurrent outages"
          value={constraints.maxConcurrentOutages}
          onChange={(n) => setConstraints({ ...constraints, maxConcurrentOutages: n })}
        />
        <ConstraintInput
          label="Crew hours / day"
          value={constraints.crewHoursPerDay}
          onChange={(n) => setConstraints({ ...constraints, crewHoursPerDay: n })}
        />
        <ConstraintInput
          label="Budget (USD)"
          value={constraints.budgetUsd}
          onChange={(n) => setConstraints({ ...constraints, budgetUsd: n })}
          step={5000}
        />
        <ConstraintInput
          label="Horizon (days)"
          value={constraints.horizonDays}
          onChange={(n) => setConstraints({ ...constraints, horizonDays: n })}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <div className="panel p-4 lg:col-span-1">
          <div className="text-xs uppercase tracking-wider text-slate-400">Solver</div>
          <div className="mt-1 font-mono text-lg text-white">{result.solverUsed.toUpperCase()}</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div>
              <div className="text-[11px] uppercase text-slate-500">Tasks</div>
              <div className="font-mono text-white">{result.schedule.length} / {tasks.length}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase text-slate-500">Cost</div>
              <div className="font-mono text-white">${result.totalCost.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase text-slate-500">Crew hrs</div>
              <div className="font-mono text-white">{result.totalHours}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase text-slate-500">Budget left</div>
              <div className="font-mono text-white">
                ${Math.max(0, constraints.budgetUsd - result.totalCost).toLocaleString()}
              </div>
            </div>
          </div>
          {result.notes.length > 0 && (
            <div className="mt-3 rounded-md border border-warn/30 bg-warn/10 p-2 text-xs text-warn">
              {result.notes.map((n, i) => (
                <div key={i}>{n}</div>
              ))}
            </div>
          )}
        </div>

        <div className="panel p-3 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
            <CalendarClock className="h-3.5 w-3.5" /> Gantt — next {constraints.horizonDays} days
          </div>
          <Gantt tasks={tasks} result={result} horizon={constraints.horizonDays} />
        </div>
      </div>
    </div>
  );
}

function ConstraintInput({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
}) {
  return (
    <label className="panel block p-3">
      <span className="text-xs uppercase tracking-wider text-slate-400">{label}</span>
      <input
        type="number"
        value={value}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full rounded-md border border-ink-700 bg-ink-850 px-2 py-1 font-mono text-sm text-white focus:border-accent-500 focus:outline-none"
      />
    </label>
  );
}

function Gantt({
  tasks,
  result,
  horizon,
}: {
  tasks: MaintenanceTask[];
  result: OptimizationResult;
  horizon: number;
}) {
  const compressorIds = Array.from(new Set(tasks.map((t) => t.compressorId))).sort();
  const W = 1000;
  const H = Math.max(60, compressorIds.length * 36);
  const rowH = compressorIds.length ? H / compressorIds.length : 36;
  const dayW = W / horizon;

  const ticks = Array.from({ length: horizon + 1 }, (_, i) => i).filter((d) => d % 7 === 0);

  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} width="100%" height={H + 22} preserveAspectRatio="none">
      <rect x="0" y="22" width={W} height={H} fill="rgba(7,11,20,0.4)" />
      {ticks.map((d) => (
        <g key={d}>
          <line x1={d * dayW} x2={d * dayW} y1="22" y2={H + 22} stroke="#1a2542" strokeWidth="1" />
          <text x={d * dayW + 2} y="14" fontSize="10" fill="#64748b">d{d}</text>
        </g>
      ))}
      {compressorIds.map((cid, i) => (
        <text key={cid} x="4" y={22 + i * rowH + rowH / 2 + 3} fontSize="10" fill="#94a3b8">
          {cid}
        </text>
      ))}
      {result.schedule.map((s, i) => {
        const row = compressorIds.indexOf(s.compressorId);
        if (row < 0) return null;
        const x = s.startDay * dayW;
        const y = 22 + row * rowH + 4;
        const w = s.durationDays * dayW;
        const h = rowH - 8;
        const t = tasks.find((tk) => tk.id === s.taskId);
        return (
          <g key={i}>
            <rect x={x} y={y} width={Math.max(2, w)} height={h} rx="3" fill="#22d3ee" opacity="0.8" />
            <text x={x + 4} y={y + h / 2 + 3} fontSize="10" fill="#070b14">
              {t?.action.split(' ').slice(0, 4).join(' ')}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
