import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Calendar,
  DollarSign,
  Eye,
  EyeOff,
  GitBranch,
  Layers,
  MapPin,
  Settings,
  Share2,
  TrendingDown,
  X,
  Zap,
} from 'lucide-react';
import { facilities } from './facilities.data';
import { pipelines } from './pipelines.data';
import { LAYERS, LAYER_BY_TYPE, REGION_PRESETS, type RegionPreset } from './layers';
import type { CurtailmentScenario, Facility, FacilityType, ProductType } from './types';
import { computeCurtailment } from './curtailment';
import { CAPACITY_DATA } from './capacity.data';

// ─── Module-level constants ───────────────────────────────────────────────────

const NATIONAL = REGION_PRESETS[0];

const FACILITIES_BY_ID: Record<string, Facility> = Object.fromEntries(
  facilities.map((f) => [f.id, f]),
);

// Keyed `fromId|toId` (and reverse for bidirectional) for waypoint lookups
const PIPELINE_BY_ENDPOINTS = new Map(
  pipelines.flatMap((p) => {
    const entries: [string, typeof p][] = [[`${p.fromId}|${p.toId}`, p]];
    if (p.bidirectional) entries.push([`${p.toId}|${p.fromId}`, p]);
    return entries;
  }),
);

const PATH_STYLE: Record<1 | 2 | 3, { color: string; dashArray?: string; weight: number }> = {
  1: { color: '#34d399', dashArray: undefined, weight: 3   },
  2: { color: '#fbbf24', dashArray: '8 5',     weight: 2   },
  3: { color: '#64748b', dashArray: '4 8',     weight: 1.5 },
};

const PIPELINE_COLORS: Record<ProductType, string> = {
  crude:    '#fbbf24',
  gas:      '#22d3ee',
  ngl:      '#a78bfa',
  products: '#34d399',
};

const PIPELINE_COUNTS = (() => {
  const out: Record<ProductType, number> = { crude: 0, gas: 0, ngl: 0, products: 0 };
  for (const p of pipelines) out[p.productType] += 1;
  return out;
})();

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatUsd(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function formatVol(bpd: number): string {
  if (bpd >= 1_000) return `${(bpd / 1_000).toFixed(0)}k bpd`;
  return `${bpd} bpd`;
}

function midpoint(
  a: [number, number],
  b: [number, number],
  t = 0.5,
): [number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function makeVolLabel(text: string): L.DivIcon {
  return L.divIcon({
    html: `<span style="background:rgba(7,11,20,.82);border:1px solid #334155;color:#94a3b8;font:500 10px/1.4 monospace;padding:1px 5px;border-radius:4px;white-space:nowrap;">${text}</span>`,
    className: '',
    iconAnchor: [0, 0],
  });
}

function makeCoordLabel(lat: number, lng: number): L.DivIcon {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  const text = `${Math.abs(lat).toFixed(4)}°${ns} ${Math.abs(lng).toFixed(4)}°${ew}`;
  return L.divIcon({
    html: `<span style="display:block;transform:translate(-50%,-130%);background:rgba(7,11,20,.85);border:1px solid #1e293b;color:#475569;font:400 9px/1.4 monospace;padding:1px 4px;border-radius:3px;white-space:nowrap;">${text}</span>`,
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// ─── FlyToBounds ─────────────────────────────────────────────────────────────

function FlyToBounds({ bounds }: { bounds: [[number, number], [number, number]] }) {
  const map = useMap();
  const last = useRef<string>('');
  useEffect(() => {
    const key = bounds.flat().join(',');
    if (key === last.current) return;
    last.current = key;
    map.flyToBounds(L.latLngBounds(bounds[0], bounds[1]), { padding: [40, 40], duration: 0.8 });
  }, [bounds, map]);
  return null;
}

// ─── SatelliteMap ─────────────────────────────────────────────────────────────

export function SatelliteMap() {
  // ── Layer / region state ──
  const [visible, setVisible] = useState<Record<FacilityType, boolean>>(() =>
    Object.fromEntries(LAYERS.map((l) => [l.id, l.defaultVisible])) as Record<FacilityType, boolean>,
  );
  const [region, setRegion] = useState<RegionPreset>(NATIONAL);
  const [selected, setSelected] = useState<Facility | null>(null);

  // ── Curtailment core state ──
  const [curtailmentMode, setCurtailmentMode] = useState(false);
  const [offlineIds, setOfflineIds] = useState<Set<string>>(new Set());
  const [downtimeDays, setDowntimeDays] = useState<number>(7);
  const [startDate, setStartDate] = useState<string>('');
  const [marginMultiplier, setMarginMultiplier] = useState<number>(1.0);

  // ── Pipeline type visibility (per product type, always accessible) ──
  const [pipelineVis, setPipelineVis] = useState<Record<ProductType, boolean>>({
    crude: true, gas: true, ngl: true, products: true,
  });
  const togglePipelineType = (t: ProductType) =>
    setPipelineVis((p) => ({ ...p, [t]: !p[t] }));
  const allPipelinesOn  = () => setPipelineVis({ crude: true,  gas: true,  ngl: true,  products: true  });
  const allPipelinesOff = () => setPipelineVis({ crude: false, gas: false, ngl: false, products: false });
  const anyPipelineOn   = Object.values(pipelineVis).some(Boolean);

  // ── Feature layer toggles ──
  const [feat, setFeat] = useState({
    flowVolumes:  true,
    dollarLabels: true,
    compoundMode: false,
    marginSlider: false,
    datePicker:   false,
    headroom:     false,
    coordLabels:  false,
  });
  const toggleFeat = (k: keyof typeof feat) => setFeat((p) => ({ ...p, [k]: !p[k] }));

  // ── Inject animation CSS once ──
  useEffect(() => {
    const id = 'curtailment-anim';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      @keyframes dashMarch { to { stroke-dashoffset: -40; } }
      .diversion-path-1 { animation: dashMarch 1.2s linear infinite; }
      .diversion-path-2 { animation: dashMarch 1.8s linear infinite; }
      .diversion-path-3 { animation: dashMarch 2.6s linear infinite; }
      .pipeline-base    { pointer-events: none; }
    `;
    document.head.appendChild(style);
  }, []);

  // ── Curtailment scenarios ──
  const scenarios = useMemo<CurtailmentScenario[]>(
    () =>
      Array.from(offlineIds).map((id) =>
        computeCurtailment(facilities, id, downtimeDays, marginMultiplier),
      ),
    [offlineIds, downtimeDays, marginMultiplier],
  );

  const combinedGross      = useMemo(() => scenarios.reduce((s, sc) => s + sc.grossLossPerDay,   0), [scenarios]);
  const combinedNet        = useMemo(() => scenarios.reduce((s, sc) => s + sc.netExposurePerDay, 0), [scenarios]);
  const combinedCumulative = useMemo(() => scenarios.reduce((s, sc) => s + sc.cumulativeUsd,     0), [scenarios]);

  const targetIdSet = useMemo(() => {
    const s = new Set<string>();
    for (const sc of scenarios) for (const p of sc.paths) s.add(p.targetId);
    return s;
  }, [scenarios]);

  // ── Derived counts / visible ──
  const counts = useMemo(() => {
    const out: Record<FacilityType, number> = {
      refinery: 0, plant: 0, ctb: 0, cdp: 0,
      port: 0, dock: 0, 'truck-unload': 0, 'rail-unload': 0,
    };
    for (const f of facilities) out[f.type] += 1;
    return out;
  }, []);

  const visibleFacilities = useMemo(
    () => facilities.filter((f) => visible[f.type]),
    [visible],
  );

  // ── Handlers ──
  const toggle = (t: FacilityType) => setVisible((p) => ({ ...p, [t]: !p[t] }));
  const allOn  = () => setVisible(Object.fromEntries(LAYERS.map((l) => [l.id, true]))  as Record<FacilityType, boolean>);
  const allOff = () => setVisible(Object.fromEntries(LAYERS.map((l) => [l.id, false])) as Record<FacilityType, boolean>);

  const toggleCurtailmentMode = () => {
    setCurtailmentMode((prev) => {
      if (prev) { setOfflineIds(new Set()); setSelected(null); }
      return !prev;
    });
  };

  const toggleOffline = (id: string) => {
    setOfflineIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!feat.compoundMode) next.clear();
        next.add(id);
      }
      return next;
    });
  };

  const anyOffline = offlineIds.size > 0;

  // ── Feature toggle button helper ──
  const FeatureBtn = ({
    label,
    icon: Icon,
    k,
  }: {
    label: string;
    icon: typeof Zap;
    k: keyof typeof feat;
  }) => (
    <button
      type="button"
      onClick={() => toggleFeat(k)}
      title={label}
      className={[
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition',
        feat[k]
          ? 'border-accent-500/50 bg-accent-500/15 text-cyan-300'
          : 'border-ink-700 text-slate-500 hover:border-ink-600 hover:text-slate-300',
      ].join(' ')}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {label}
    </button>
  );

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="relative h-full w-full">
      <MapContainer
        bounds={L.latLngBounds(NATIONAL.bounds[0], NATIONAL.bounds[1])}
        boundsOptions={{ padding: [40, 40] }}
        className="h-full w-full bg-ink-950"
        scrollWheelZoom
        worldCopyJump
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />
        <FlyToBounds bounds={region.bounds} />

        {/* ── Pipeline base layer ── */}
        {pipelines.filter((p) => pipelineVis[p.productType]).map((p) => {
          const from = FACILITIES_BY_ID[p.fromId];
          const to   = FACILITIES_BY_ID[p.toId];
          if (!from || !to) return null;
          return (
            <Polyline
              key={p.id}
              positions={[
                [from.lat, from.lng],
                ...(p.waypoints ?? []),
                [to.lat, to.lng],
              ]}
              pathOptions={{
                color: PIPELINE_COLORS[p.productType],
                weight: 1.8,
                opacity: 0.60,
                dashArray: '6 3',
                className: 'pipeline-base',
              }}
            >
              <Tooltip
                sticky
                opacity={0.95}
                className="prism-leaflet-tooltip"
              >
                <span className="font-mono text-[10px]">
                  <span style={{ color: PIPELINE_COLORS[p.productType] }}>{p.productType.toUpperCase()}</span>
                  <span className="text-slate-400"> · </span>
                  <span className="text-slate-200">{p.name}</span>
                  <span className="text-slate-500"> · {p.operator}</span>
                  {p.capacityBpd && <span className="text-slate-500"> · {(p.capacityBpd / 1_000).toFixed(0)}k bpd</span>}
                  {p.capacityMmcfd && <span className="text-slate-500"> · {p.capacityMmcfd} MMcf/d</span>}
                </span>
              </Tooltip>
            </Polyline>
          );
        })}

        {/* ── Facility markers ── */}
        {visibleFacilities.map((f) => {
          const layer   = LAYER_BY_TYPE[f.type];
          const isOff   = offlineIds.has(f.id);
          const isTgt   = targetIdSet.has(f.id);
          const tgtPath = scenarios.flatMap((sc) => sc.paths).find((p) => p.targetId === f.id);
          const capRec  = CAPACITY_DATA[f.id];

          let fillColor   = layer.color;
          let strokeColor = layer.color;
          let radius      = f.type === 'refinery' ? 9 : 6;
          let weight      = 1.5;
          let fillOpacity = 0.7;

          if (isOff) {
            fillColor = strokeColor = '#ef4444';
            radius = 12; weight = 3; fillOpacity = 0.9;
          } else if (curtailmentMode && isTgt) {
            radius = f.type === 'refinery' ? 11 : 9;
            weight = 2; fillOpacity = 0.9; strokeColor = '#ffffff';
          }

          return (
            <CircleMarker
              key={f.id}
              center={[f.lat, f.lng]}
              radius={radius}
              pathOptions={{ color: strokeColor, fillColor, fillOpacity, opacity: 0.95, weight }}
              eventHandlers={{
                click: () => {
                  if (curtailmentMode) { toggleOffline(f.id); }
                  else { setSelected(f); }
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -8]} opacity={0.95} className="prism-leaflet-tooltip">
                <span className="font-mono text-[11px]">
                  {isOff  && <span className="text-red-400">OFFLINE · </span>}
                  {curtailmentMode && isTgt && tgtPath && (
                    <span style={{ color: PATH_STYLE[tgtPath.rank].color }}>
                      DIVERT #{tgtPath.rank} [{tgtPath.via}] ·{' '}
                    </span>
                  )}
                  <span style={{ color: layer.color }}>{layer.label}</span>
                  <span className="text-slate-400"> · </span>
                  <span className="text-slate-100">{f.name}</span>
                  <span className="text-slate-500"> · {f.state}</span>
                  {feat.headroom && capRec?.capacityBpd && (
                    <span className="text-emerald-400">
                      {' · '}cap {(capRec.capacityBpd / 1_000).toFixed(0)}k bpd
                    </span>
                  )}
                </span>
              </Tooltip>
            </CircleMarker>
          );
        })}

        {/* ── Diversion path polylines + optional labels ── */}
        {scenarios.flatMap((sc) =>
          sc.paths.map((path) => {
            const routePositions: [number, number][] = [];
            for (let i = 0; i < path.routeIds.length; i++) {
              const fac = FACILITIES_BY_ID[path.routeIds[i]];
              if (!fac) continue;
              if (i > 0) {
                const pl = PIPELINE_BY_ENDPOINTS.get(`${path.routeIds[i - 1]}|${path.routeIds[i]}`);
                if (pl?.waypoints) routePositions.push(...pl.waypoints);
              }
              routePositions.push([fac.lat, fac.lng]);
            }

            if (routePositions.length < 2) return null;

            const style     = PATH_STYLE[path.rank];
            const estimated = path.via === 'estimated';

            return (
              <Polyline
                key={`${sc.offlineId}-${path.targetId}`}
                positions={routePositions}
                pathOptions={{
                  color:     style.color,
                  weight:    style.weight,
                  dashArray: estimated ? '3 7' : style.dashArray,
                  opacity:   estimated ? 0.55 : 0.88,
                  className: `diversion-path-${path.rank}`,
                }}
              >
                <Tooltip sticky opacity={0.95} className="prism-leaflet-tooltip">
                  <span className="font-mono text-[10px]">
                    <span style={{ color: style.color }}>Path #{path.rank}</span>
                    {estimated && <span className="text-amber-400"> · estimated</span>}
                    <span className="text-slate-400"> · {(path.recoveryFactor * 100).toFixed(0)}% recovery · </span>
                    <span className="text-emerald-400">+{formatUsd(path.recoveredUsdPerDay)}/d</span>
                    {path.hops > 1 && <span className="text-slate-500"> · {path.hops} hops</span>}
                  </span>
                </Tooltip>
              </Polyline>
            );
          }),
        )}

        {/* ── Flow volume labels (midpoint markers) ── */}
        {feat.flowVolumes && scenarios.flatMap((sc) =>
          sc.paths.map((path) => {
            if (sc.grossLossPerDay === 0) return null;
            const from = FACILITIES_BY_ID[path.routeIds[0]];
            const to   = FACILITIES_BY_ID[path.routeIds[path.routeIds.length - 1]];
            if (!from || !to) return null;
            const mid  = midpoint([from.lat, from.lng], [to.lat, to.lng]);
            const bpd  = Math.round(
              (CAPACITY_DATA[sc.offlineId]?.capacityBpd ?? 0) * path.recoveryFactor,
            );
            const label = bpd > 0 ? formatVol(bpd) : `${(path.recoveryFactor * 100).toFixed(0)}%`;
            return (
              <Marker
                key={`vol-${sc.offlineId}-${path.targetId}`}
                position={mid}
                icon={makeVolLabel(label)}
                interactive={false}
              />
            );
          }),
        )}

        {/* ── Dollar labels on diversion targets ── */}
        {feat.dollarLabels && scenarios.flatMap((sc) =>
          sc.paths.map((path) => {
            if (path.recoveredUsdPerDay === 0) return null;
            const target = FACILITIES_BY_ID[path.targetId];
            if (!target) return null;
            return (
              <Marker
                key={`usd-${sc.offlineId}-${path.targetId}`}
                position={[target.lat + 0.6, target.lng]}
                icon={makeVolLabel(`+${formatUsd(path.recoveredUsdPerDay)}/d`)}
                interactive={false}
              />
            );
          }),
        )}

        {/* ── Coordinate labels ── */}
        {feat.coordLabels && visibleFacilities.map((f) => (
          <Marker
            key={`coord-${f.id}`}
            position={[f.lat, f.lng]}
            icon={makeCoordLabel(f.lat, f.lng)}
            interactive={false}
          />
        ))}
      </MapContainer>

      {/* ── Top-left: region presets + curtailment controls ── */}
      <div className="pointer-events-none absolute left-3 top-3 z-[1000] flex flex-col gap-2">

        {/* Region presets */}
        <div className="flex flex-col gap-1">
          {REGION_PRESETS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRegion(r)}
              className={[
                'pointer-events-auto rounded-md border px-2.5 py-1 text-[11px] font-medium backdrop-blur transition',
                region.id === r.id
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                  : 'border-ink-700 bg-ink-900/85 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
              ].join(' ')}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Always-visible pipeline type quick-toggles */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900/85 px-2 py-1.5 backdrop-blur">
          <GitBranch className="h-3 w-3 shrink-0 text-slate-500" />
          {(Object.entries(PIPELINE_COLORS) as [ProductType, string][]).map(([type, color]) => {
            const on = pipelineVis[type];
            return (
              <button
                key={type}
                type="button"
                onClick={() => togglePipelineType(type)}
                title={`${on ? 'Hide' : 'Show'} ${type} pipelines`}
                className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-medium capitalize transition"
                style={{ color: on ? color : '#475569' }}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: on ? color : '#334155' }}
                />
                {type[0].toUpperCase()}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => anyPipelineOn ? allPipelinesOff() : allPipelinesOn()}
            title={anyPipelineOn ? 'Hide all pipelines' : 'Show all pipelines'}
            className="ml-0.5 rounded p-0.5 text-slate-500 transition hover:text-slate-200"
          >
            {anyPipelineOn ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          </button>
        </div>

        {/* Curtailment mode toggle */}
        <button
          type="button"
          onClick={toggleCurtailmentMode}
          className={[
            'pointer-events-auto inline-flex items-center gap-2 self-start rounded-md border px-3 py-1.5 text-[11px] font-medium backdrop-blur transition',
            curtailmentMode
              ? 'border-red-500/60 bg-red-500/15 text-red-300 hover:bg-red-500/25'
              : 'border-ink-700 bg-ink-900/85 text-slate-300 hover:border-red-500/40 hover:text-red-300',
          ].join(' ')}
        >
          <Zap className="h-3.5 w-3.5" />
          {curtailmentMode ? 'Exit Curtailment Mode' : 'Curtailment Simulator'}
        </button>

        {/* Feature layer toggles (shown when curtailment mode active) */}
        {curtailmentMode && (
          <div className="pointer-events-auto flex flex-col gap-1 rounded-lg border border-ink-700 bg-ink-900/92 p-2 backdrop-blur">
            {/* Pipeline master toggle — mirrors the Layers panel per-type controls */}
            <button
              type="button"
              onClick={() => anyPipelineOn ? allPipelinesOff() : allPipelinesOn()}
              title="Toggle all pipelines"
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition',
                anyPipelineOn
                  ? 'border-accent-500/50 bg-accent-500/15 text-cyan-300'
                  : 'border-ink-700 text-slate-500 hover:border-ink-600 hover:text-slate-300',
              ].join(' ')}
            >
              <GitBranch className="h-3 w-3 shrink-0" />
              Pipeline Network
            </button>
            <FeatureBtn label="Flow Volumes"       icon={Layers}       k="flowVolumes"    />
            <FeatureBtn label="$ Labels"           icon={DollarSign}   k="dollarLabels"   />
            <FeatureBtn label="Compound Outage"    icon={Share2}       k="compoundMode"   />
            <FeatureBtn label="Capacity Headroom"  icon={TrendingDown} k="headroom"       />
            <FeatureBtn label="Margin Sensitivity" icon={Settings} k="marginSlider" />
            <FeatureBtn label="Date Window"        icon={Calendar} k="datePicker"   />
          </div>
        )}

        {/* Margin sensitivity slider */}
        {curtailmentMode && feat.marginSlider && (
          <div className="pointer-events-auto rounded-lg border border-ink-700 bg-ink-900/92 px-3 py-2 backdrop-blur">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] text-slate-400">Margin sensitivity</span>
              <span className="font-mono text-[11px] text-amber-300">
                {marginMultiplier >= 1
                  ? `+${((marginMultiplier - 1) * 100).toFixed(0)}%`
                  : `${((marginMultiplier - 1) * 100).toFixed(0)}%`}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={marginMultiplier}
              onChange={(e) => setMarginMultiplier(parseFloat(e.target.value))}
              className="w-48 accent-amber-400"
            />
            <div className="mt-0.5 flex justify-between font-mono text-[9px] text-slate-600">
              <span>−50%</span><span>baseline</span><span>+50%</span>
            </div>
          </div>
        )}

        {/* Date window */}
        {curtailmentMode && feat.datePicker && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900/92 px-3 py-2 backdrop-blur">
            <span className="text-[10px] text-slate-400">Start</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded border border-ink-700 bg-ink-800 px-2 py-0.5 font-mono text-[11px] text-slate-200 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400">Duration</span>
            <div className="flex gap-1">
              {([1, 7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDowntimeDays(d)}
                  className={[
                    'rounded border px-1.5 py-0.5 font-mono text-[10px] transition',
                    downtimeDays === d
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                      : 'border-ink-700 text-slate-500 hover:text-slate-300',
                  ].join(' ')}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hint when no offline facility selected */}
        {curtailmentMode && offlineIds.size === 0 && (
          <div className="pointer-events-none flex items-center gap-1.5 self-start rounded-md border border-ink-700 bg-ink-900/85 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur">
            <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
            {feat.compoundMode
              ? 'Click multiple facilities to model compound outage'
              : 'Click a facility to mark it offline'}
          </div>
        )}

        {/* Financial headline card */}
        {anyOffline && combinedGross > 0 && (
          <div className="pointer-events-auto w-64 rounded-lg border border-ink-700 bg-ink-900/92 p-3 shadow-xl backdrop-blur">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-400">
                {offlineIds.size > 1 ? `${offlineIds.size} Facilities Offline` : 'Curtailment Impact'}
              </span>
              {feat.marginSlider && marginMultiplier !== 1 && (
                <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                  {marginMultiplier >= 1 ? '+' : ''}{((marginMultiplier - 1) * 100).toFixed(0)}% margin
                </span>
              )}
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-[11px]">
              <span className="text-slate-500">Gross loss / day</span>
              <span className="font-mono text-red-400">{formatUsd(combinedGross)}</span>
              <span className="text-slate-500">Net exposure / day</span>
              <span className="font-mono text-amber-400">{formatUsd(combinedNet)}</span>
              <span className="text-slate-500">Cumulative ({downtimeDays}d)</span>
              <span className="font-mono font-semibold text-red-300">{formatUsd(combinedCumulative)}</span>
            </div>
            {startDate && (
              <div className="mt-1.5 font-mono text-[10px] text-slate-500">
                {startDate} → {
                  (() => {
                    const d = new Date(startDate);
                    d.setDate(d.getDate() + downtimeDays);
                    return d.toISOString().slice(0, 10);
                  })()
                }
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── Top-right: layer panel ── */}
      <div className="pointer-events-auto absolute right-3 top-3 z-[1000] w-60 rounded-lg border border-ink-700 bg-ink-900/90 p-3 shadow-xl backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">Layers</span>
          <div className="flex gap-1">
            <button type="button" onClick={allOn}  className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200" title="Show all"><Eye   className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={allOff} className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200" title="Hide all"><EyeOff className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        <ul className="space-y-0.5">
          {LAYERS.map((l) => {
            const Icon = l.icon;
            const on = visible[l.id];
            return (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => toggle(l.id)}
                  className={[
                    'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition',
                    on ? 'bg-ink-800/60 text-slate-100' : 'text-slate-500 hover:bg-ink-800/40 hover:text-slate-300',
                  ].join(' ')}
                >
                  <span
                    className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-inset"
                    style={{ backgroundColor: on ? l.color : 'transparent', boxShadow: `inset 0 0 0 1.5px ${l.color}` }}
                  />
                  <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: l.color }} />
                  <span className="flex-1 truncate">{l.label}</span>
                  <span className="font-mono text-[10px] text-slate-500">{counts[l.id]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {/* Pipeline type toggles */}
        <div className="mt-3 border-t border-ink-800 pt-2">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[10px] text-slate-500">Pipelines</span>
            <div className="flex gap-1">
              <button type="button" onClick={allPipelinesOn}  title="Show all pipelines" className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"><Eye   className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={allPipelinesOff} title="Hide all pipelines" className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"><EyeOff className="h-3.5 w-3.5" /></button>
            </div>
          </div>
          <ul className="space-y-0.5">
            {(Object.entries(PIPELINE_COLORS) as [ProductType, string][]).map(([type, color]) => {
              const on = pipelineVis[type];
              return (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => togglePipelineType(type)}
                    className={[
                      'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition',
                      on ? 'bg-ink-800/60 text-slate-100' : 'text-slate-500 hover:bg-ink-800/40 hover:text-slate-300',
                    ].join(' ')}
                  >
                    <span
                      className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-inset"
                      style={{ backgroundColor: on ? color : 'transparent', boxShadow: `inset 0 0 0 1.5px ${color}` }}
                    />
                    {/* Dash swatch */}
                    <span className="inline-flex items-center gap-px">
                      {[0,1,2].map((i) => (
                        <span key={i} className="inline-block h-px rounded" style={{ width: 6, backgroundColor: on ? color : '#475569' }} />
                      ))}
                    </span>
                    <span className="flex-1 capitalize">{type}</span>
                    <span className="font-mono text-[10px] text-slate-500">{PIPELINE_COUNTS[type]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {/* Coordinates overlay toggle */}
        <div className="mt-2 border-t border-ink-800 pt-2">
          <div className="mb-1 text-[10px] text-slate-500">Overlays</div>
          <button
            type="button"
            onClick={() => toggleFeat('coordLabels')}
            className={[
              'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12px] transition',
              feat.coordLabels ? 'bg-ink-800/60 text-slate-100' : 'text-slate-500 hover:bg-ink-800/40 hover:text-slate-300',
            ].join(' ')}
          >
            <span
              className="inline-flex h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-inset"
              style={{
                backgroundColor: feat.coordLabels ? '#22d3ee' : 'transparent',
                boxShadow: 'inset 0 0 0 1.5px #22d3ee',
              }}
            />
            <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="flex-1 truncate">Lat / Lng Labels</span>
            <span className="font-mono text-[10px] text-slate-500">{visibleFacilities.length}</span>
          </button>
        </div>
        <div className="mt-2 border-t border-ink-800 pt-2 font-mono text-[10px] text-slate-500">
          {visibleFacilities.length} of {facilities.length} shown
        </div>
      </div>

      {/* ── Bottom-right: scenario detail OR facility panel ── */}
      {curtailmentMode && anyOffline ? (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-[1000] w-80 rounded-lg border border-red-500/30 bg-ink-900/95 p-4 shadow-xl backdrop-blur">

          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-red-400">
                {offlineIds.size > 1 ? `${offlineIds.size} Facilities — Compound Outage` : 'Offline — Curtailment Scenario'}
              </div>
              {offlineIds.size === 1 && (() => {
                const f = FACILITIES_BY_ID[Array.from(offlineIds)[0]];
                return (
                  <>
                    <div className="mt-0.5 text-sm font-semibold text-white">{f?.name}</div>
                    <div className="text-[11px] text-slate-400">{f?.state} · {f?.region}</div>
                  </>
                );
              })()}
              {offlineIds.size > 1 && (
                <div className="mt-0.5 space-y-0.5">
                  {Array.from(offlineIds).map((id) => (
                    <div key={id} className="flex items-center gap-1.5 text-[11px] text-slate-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                      {FACILITIES_BY_ID[id]?.name ?? id}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOfflineIds(new Set())}
              aria-label="Clear"
              className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Downtime (when datePicker not visible) */}
          {!feat.datePicker && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Downtime:</span>
              {([1, 7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDowntimeDays(d)}
                  className={[
                    'rounded border px-2 py-0.5 font-mono text-[11px] transition',
                    downtimeDays === d
                      ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                      : 'border-ink-700 text-slate-400 hover:border-amber-400/40 hover:text-amber-200',
                  ].join(' ')}
                >
                  {d}d
                </button>
              ))}
            </div>
          )}

          {/* Financial summary */}
          {combinedGross === 0 ? (
            <div className="mt-3 rounded border border-ink-800 bg-ink-800/50 p-2 text-[11px] text-slate-400">
              No capacity data modeled for this facility type.
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-y-1 border-t border-ink-800 pt-3 text-[11px]">
              <span className="text-slate-500">Gross loss / day</span>
              <span className="text-right font-mono text-red-400">{formatUsd(combinedGross)}</span>
              <span className="text-slate-500">Net exposure / day</span>
              <span className="text-right font-mono text-amber-400">{formatUsd(combinedNet)}</span>
              <span className="text-slate-500">Cumulative ({downtimeDays}d)</span>
              <span className="text-right font-mono font-semibold text-red-300">{formatUsd(combinedCumulative)}</span>
            </div>
          )}

          {/* Diversion paths (first offline facility's scenario, or all if compound) */}
          {scenarios.slice(0, feat.compoundMode ? scenarios.length : 1).flatMap((sc) =>
            sc.paths.map((path) => {
              const target = FACILITIES_BY_ID[path.targetId];
              const style  = PATH_STYLE[path.rank];
              return (
                <div key={`${sc.offlineId}-${path.targetId}`}
                  className="mt-1.5 first:mt-3 first:border-t first:border-ink-800 first:pt-2">
                  {sc === scenarios[0] && path.rank === 1 && (
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Diversion Paths
                    </div>
                  )}
                  <div className="rounded-md border border-ink-800 bg-ink-800/50 p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-block h-1.5 w-4 rounded-full" style={{ backgroundColor: style.color }} />
                        <span className="text-[10px] font-semibold" style={{ color: style.color }}>
                          #{path.rank} — {(path.recoveryFactor * 100).toFixed(0)}%
                        </span>
                        {path.via === 'estimated' && (
                          <span className="rounded bg-amber-400/10 px-1 text-[9px] text-amber-400">~estimated</span>
                        )}
                        {path.via === 'pipeline' && (
                          <span className="rounded bg-cyan-400/10 px-1 text-[9px] text-cyan-400">pipeline</span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-emerald-400">
                        +{formatUsd(path.recoveredUsdPerDay)}/d
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-200">{target?.name ?? path.targetId}</div>
                    <div className="text-[10px] text-slate-500">
                      {target?.state} · {target?.region}
                      {path.hops > 1 && ` · ${path.hops} hops`}
                    </div>
                  </div>
                </div>
              );
            }),
          )}

          {scenarios.every((sc) => sc.paths.length === 0) && (
            <div className="mt-3 rounded border border-ink-800 bg-ink-800/50 p-2 text-[11px] text-slate-400">
              No compatible diversion targets found.
            </div>
          )}

        </div>
      ) : selected && !curtailmentMode ? (
        /* Regular selected facility panel */
        <div className="pointer-events-auto absolute bottom-3 right-3 z-[1000] w-80 rounded-lg border border-ink-700 bg-ink-900/95 p-4 shadow-xl backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-2.5 w-2.5 rounded-full" style={{ backgroundColor: LAYER_BY_TYPE[selected.type].color }} />
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: LAYER_BY_TYPE[selected.type].color }}>
                  {LAYER_BY_TYPE[selected.type].label}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-white">{selected.name}</div>
              </div>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-y-1 text-[11px]">
            <span className="text-slate-500">State</span>
            <span className="font-mono text-slate-200">{selected.state}</span>
            <span className="text-slate-500">Region</span>
            <span className="font-mono text-slate-200">{selected.region}</span>
            <span className="text-slate-500">Lat / Lng</span>
            <span className="font-mono text-slate-200">{selected.lat.toFixed(3)}, {selected.lng.toFixed(3)}</span>
            {selected.capacity && (
              <>
                <span className="text-slate-500">Capacity</span>
                <span className="font-mono text-amber-300">{selected.capacity}</span>
              </>
            )}
          </div>
          {selected.notes && (
            <div className="mt-2 flex items-start gap-1.5 rounded border border-ink-800 bg-ink-850 p-2 text-[11px] text-slate-300">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" />
              <span>{selected.notes}</span>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
