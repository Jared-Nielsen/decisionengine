import { useMemo, useState } from 'react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { CompressorTwin3D } from '../components/CompressorTwin3D';
import { HealthBadge } from '../components/HealthBadge';
import { Nameplate } from '../components/Nameplate';
import { FailureModePanel } from '../components/FailureModePanel';
import { compressorHealth } from '../lib/analytics';

export function TwinPage() {
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const compressors = useCompressorStore((s) => s.compressors);
  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );
  const [activeId, setActiveId] = useState<string | undefined>(stationCompressors[0]?.id);
  const compressor = stationCompressors.find((c) => c.id === activeId) ?? stationCompressors[0];

  if (!compressor) {
    return <div className="text-slate-400">No compressors in this station.</div>;
  }

  const health = compressorHealth(compressor);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-white">3D Digital Twin</h2>
        <div className="ml-2 flex flex-wrap gap-1 rounded-md border border-ink-700 bg-ink-900 p-0.5">
          {stationCompressors.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={`rounded px-3 py-1 text-xs ${
                c.id === compressor.id ? 'bg-ink-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title={`${c.manufacturer} ${c.frame}`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <HealthBadge status={health.status} />
        <span className="text-xs text-slate-400">
          Drag to orbit · scroll to zoom · hover labeled parts for live readings
        </span>
      </header>

      <CompressorTwin3D compressor={compressor} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Nameplate compressor={compressor} />
        <FailureModePanel compressor={compressor} />
      </div>
    </div>
  );
}
