import { useCompressorStore } from '../stores/useCompressorStore';

export function StationSelector() {
  const stations = useCompressorStore((s) => s.stations);
  const selected = useCompressorStore((s) => s.selectedStationId);
  const select = useCompressorStore((s) => s.selectStation);

  if (stations.length === 0) return null;

  return (
    <select
      value={selected ?? ''}
      onChange={(e) => select(e.target.value || undefined)}
      className="rounded-md border border-ink-600 bg-ink-850 px-2 py-1.5 text-sm text-slate-100 focus:border-accent-500 focus:outline-none"
    >
      {stations.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name} · {s.region}
        </option>
      ))}
    </select>
  );
}
