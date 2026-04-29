import { useMemo } from 'react';
import { Volume2 } from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { generateMaintenanceTasks } from '../lib/decisions';
import { speak } from '../lib/tts';
import { HealthBadge } from '../components/HealthBadge';
import { compressorHealth } from '../lib/analytics';
import { FAILURE_MODES } from '../data/failureModes';
import type { PrescriptionCategory } from '../types';

const CATEGORY_LABELS: Record<PrescriptionCategory, string> = {
  'piston-changeout': 'Piston changeout',
  'valve-replacement': 'Valve replacement',
  'alignment-balance': 'Alignment / balance',
  'low-emission-packing-upgrade': 'Low-emission packing upgrade',
  'bearing-inspection': 'Bearing inspection',
  'surge-margin-recovery': 'Surge-margin recovery',
  'rotor-balance': 'Rotor balance',
  'dry-gas-seal-replacement': 'Dry-gas seal replacement',
  'lube-oil-service': 'Lube-oil service',
};

export function DecisionsPage() {
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const compressors = useCompressorStore((s) => s.compressors);

  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );

  const tasks = useMemo(() => generateMaintenanceTasks(stationCompressors), [stationCompressors]);

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold text-white">Prescriptive Decisions</h2>
        <p className="text-sm text-slate-400">
          Rule-based recommendations from the SRD §3.3.3 failure-mode library.
          Use the Maintenance Plan tab to schedule these under capacity and budget constraints.
        </p>
      </header>

      <div className="grid gap-3 2xl:grid-cols-2">
        {stationCompressors.map((c) => {
          const ts = tasks.filter((t) => t.compressorId === c.id);
          const h = compressorHealth(c);
          return (
            <div key={c.id} className="panel">
              <header className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
                <div>
                  <div className="font-medium text-white">{c.name}</div>
                  <div className="text-xs text-slate-400">
                    <span className="font-mono">{c.tag}</span> · {c.manufacturer} {c.frame}
                  </div>
                </div>
                <HealthBadge status={h.status} />
              </header>
              {ts.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-slate-500">
                  No actions recommended.
                </div>
              ) : (
                <ul>
                  {ts.map((t) => {
                    const fm = t.failureMode ? FAILURE_MODES[t.failureMode] : undefined;
                    return (
                      <li key={t.id} className="border-b border-ink-700/60 px-4 py-3 last:border-b-0">
                        <div className="flex items-start gap-2">
                          <span className="pill border border-ink-600 bg-ink-800 text-[10px] uppercase text-slate-300">
                            {CATEGORY_LABELS[t.category]}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-white">{t.action}</div>
                            {fm && (
                              <div className="mt-0.5 text-[11px] text-accent-400">
                                Mode: {fm.name} · {fm.source}
                              </div>
                            )}
                            <div className="mt-0.5 text-xs text-slate-400">{t.rationale}</div>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11px] text-slate-400">
                              <span>
                                recommend in <span className="text-slate-200">{t.recommendedInDays}d</span>
                              </span>
                              <span>
                                fail window <span className="text-slate-200">{t.failureWindowDays}d</span>
                              </span>
                              <span>
                                {t.estimatedHours}h · ${t.estimatedCostUsd.toLocaleString()} · crew {t.crew}
                              </span>
                            </div>
                            {t.partsRequired.length > 0 && (
                              <div className="mt-0.5 text-[11px] text-slate-500">
                                parts: {t.partsRequired.join(', ')}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => speak(`${t.action} on ${c.name}. ${t.rationale}`)}
                            className="btn-ghost px-1.5 py-0.5 text-[11px]"
                            title="Speak recommendation"
                          >
                            <Volume2 className="h-3 w-3" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
