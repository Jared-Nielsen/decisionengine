/**
 * PRISM Digital Twin · 3D refinery viewer.
 *
 * Mounts an @react-three/fiber Canvas with OrbitControls and renders the
 * full worst-case-complexity refinery layout from `DigitalTwin3D.data.ts`.
 * Every component is bound to a Cognite-style equipment-class node via
 * `cogniteNodeId`. The HTML side panel surfaces live (synthesized)
 * telemetry that ticks on a slow setInterval.
 */

import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Layers, Eye, EyeOff, ExternalLink } from 'lucide-react';
import {
  REFINERY_LAYOUT,
  ALL_LAYERS,
  sampleTelemetry,
  type Equipment,
  type LayerId,
  type SubsystemBlock,
} from './DigitalTwin3D.data';
import { getDigitalTwinClassNode } from '@/app/reference/cdfMap/data';

// Lazy-load the heavy R3F scene so the route shell paints instantly.
const RefineryScene = lazy<ComponentType<RefineryScene3DProps>>(() =>
  import('./DigitalTwin3D.scene').then((m) => ({ default: m.RefineryScene })),
);

interface RefineryScene3DProps {
  equipment: Equipment[];
  subsystems: SubsystemBlock[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  showLighting: boolean;
}

export function DigitalTwin3D() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId]   = useState<string | null>(null);
  const [activeLayers, setActiveLayers] = useState<Set<LayerId>>(
    () => new Set<LayerId>(['process', 'utilities', 'storage', 'pipe-rack', 'lighting']),
  );
  const [tick, setTick] = useState(0);

  // Slow telemetry tick — every 2.5 seconds — so live readings feel alive
  // without dropping framerate.
  useEffect(() => {
    const i = window.setInterval(() => setTick((t) => t + 1), 2500);
    return () => window.clearInterval(i);
  }, []);

  const visibleEquipment = useMemo(
    () => REFINERY_LAYOUT.equipment.filter((e) => activeLayers.has(e.layer)),
    [activeLayers],
  );

  const selected = useMemo(
    () => REFINERY_LAYOUT.equipment.find((e) => e.id === selectedId) ?? null,
    [selectedId],
  );

  const toggleLayer = useCallback((id: LayerId) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const showLighting = activeLayers.has('lighting');

  return (
    <div className="flex h-full min-h-0 flex-col bg-ink-950 text-slate-200">
      <header className="flex flex-wrap items-center gap-3 border-b border-ink-800 px-5 py-3">
        <Link
          to="/prism/intelligence/digital-twin"
          className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1 text-xs text-slate-300 hover:bg-ink-800 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Digital Twin
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-semibold text-white">
            Refinery Digital Twin · 3D
          </h1>
          <p className="text-[11px] text-slate-400">
            {REFINERY_LAYOUT.equipment.length} components ·{' '}
            {REFINERY_LAYOUT.subsystems.length} subsystems · click a part to inspect
          </p>
        </div>
        <LayerToggles
          active={activeLayers}
          onToggle={toggleLayer}
        />
      </header>

      <div className="relative grid min-h-0 flex-1 grid-cols-[1fr_360px]">
        <div className="relative min-h-0">
          <Suspense fallback={<SceneLoading />}>
            <RefineryScene
              equipment={visibleEquipment}
              subsystems={REFINERY_LAYOUT.subsystems}
              selectedId={selectedId}
              hoveredId={hoveredId}
              onSelect={setSelectedId}
              onHover={setHoveredId}
              showLighting={showLighting}
            />
          </Suspense>
          <SceneOverlay subsystemCount={REFINERY_LAYOUT.subsystems.length} />
        </div>
        <SidePanel
          selected={selected}
          tick={tick}
          onClose={() => setSelectedId(null)}
        />
      </div>
    </div>
  );
}

function SceneLoading() {
  return (
    <div className="grid h-full place-items-center text-sm text-slate-400">
      Loading 3D refinery scene…
    </div>
  );
}

function SceneOverlay({ subsystemCount }: { subsystemCount: number }) {
  return (
    <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-ink-700 bg-ink-900/85 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-slate-400">
      {subsystemCount} process units · drag to orbit · scroll to zoom
    </div>
  );
}

function LayerToggles({
  active,
  onToggle,
}: {
  active: Set<LayerId>;
  onToggle: (id: LayerId) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Layers className="h-3.5 w-3.5 text-slate-500" />
      {ALL_LAYERS.map((l) => {
        const on = active.has(l.id);
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onToggle(l.id)}
            aria-pressed={on}
            className={`pill text-[10px] ${
              on
                ? 'border-amber-400/50 bg-amber-400/10 text-amber-200'
                : 'border-ink-700 bg-ink-850 text-slate-400 hover:bg-ink-800'
            }`}
          >
            {on ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {l.label}
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Side Panel
// ---------------------------------------------------------------------------
function SidePanel({
  selected,
  tick,
  onClose,
}: {
  selected: Equipment | null;
  tick: number;
  onClose: () => void;
}) {
  if (!selected) {
    return (
      <aside className="border-l border-ink-800 bg-ink-900/40 p-4 text-sm text-slate-400">
        <div className="text-[11px] uppercase tracking-wider text-slate-500">No selection</div>
        <p className="mt-2 leading-snug">
          Click a tower, drum, exchanger, pump, or any other component in the refinery
          plot to see its live telemetry envelope, KPI tags, and Cognite class
          binding.
        </p>
        <div className="mt-4 rounded-md border border-ink-700 bg-ink-850 p-3 text-[11px] text-slate-300">
          <div className="font-semibold text-slate-200">Plot key</div>
          <ul className="mt-2 space-y-1 text-slate-400">
            <li>· Tall cyan cylinders → distillation towers</li>
            <li>· Purple cylinders → reactors / coke drums</li>
            <li>· Orange wide stacks → fired heaters</li>
            <li>· Pink boxes → compressors</li>
            <li>· Yellow short cylinders → tanks · spheres → LPG</li>
            <li>· Light-blue blocks with discs → cooling cells</li>
            <li>· Red thin tower → flare</li>
          </ul>
        </div>
      </aside>
    );
  }

  const live = sampleTelemetry(selected, tick);
  const cogniteNode = getDigitalTwinClassNode(selected.cogniteNodeId);

  return (
    <aside className="flex min-h-0 flex-col border-l border-ink-800 bg-ink-900/60">
      <header className="flex items-start justify-between gap-3 border-b border-ink-800 px-4 py-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            {selected.subsystemLabel}
          </div>
          <h3 className="truncate text-sm font-semibold text-white">
            {selected.label}
          </h3>
          <div className="mt-1 font-mono text-[10px] text-slate-500">
            {selected.id} · {selected.kind}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-[10px] text-slate-400 hover:bg-ink-800 hover:text-white"
        >
          Close
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
        <Section title="Live telemetry">
          <Telemetry label="Temperature" v={live.temperature} />
          <Telemetry label="Pressure"    v={live.pressure} />
          <Telemetry label="Vibration"   v={live.vibration} />
          <Telemetry label="Flow"        v={live.flow} />
        </Section>

        <Section title="KPI tags">
          <div className="flex flex-wrap gap-1">
            {selected.kpiTags.map((t) => (
              <span
                key={t}
                className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
              >
                {t}
              </span>
            ))}
          </div>
        </Section>

        <Section title="Geometry">
          <Stat label="Position (x,y,z)" value={`${selected.x}, ${selected.y}, ${selected.z} m`} />
          <Stat label="Footprint (w·h·d)" value={`${selected.w} × ${selected.h} × ${selected.d} m`} />
          <Stat label="Layer" value={selected.layer} />
        </Section>

        <Section title="Cognite class binding">
          <div className="rounded-md border border-ink-700 bg-ink-850 px-2.5 py-2 text-[11px]">
            <div className="font-mono text-amber-200">{selected.cogniteNodeId}</div>
            {cogniteNode ? (
              <p className="mt-1 leading-snug text-slate-300">{cogniteNode.summary}</p>
            ) : (
              <p className="mt-1 leading-snug text-slate-500">
                Class node not registered yet.
              </p>
            )}
          </div>
          <Link
            to="../../../prism/intelligence/digital-twin"
            className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200"
          >
            <ExternalLink className="h-3 w-3" />
            Open in Cognite map (reference)
          </Link>
        </Section>
      </div>
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {title}
      </h4>
      <div className="space-y-1.5">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-xs text-slate-100">{value}</div>
    </div>
  );
}

function Telemetry({
  label,
  v,
}: {
  label: string;
  v: { value: number; unit: string } | undefined;
}) {
  if (!v) {
    return (
      <div className="flex items-center justify-between rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className="font-mono text-xs text-slate-600">—</div>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-xs text-amber-200">
        {v.value} <span className="text-slate-500">{v.unit}</span>
      </div>
    </div>
  );
}
