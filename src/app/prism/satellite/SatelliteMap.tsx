import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Eye, EyeOff, MapPin, X } from 'lucide-react';
import { facilities } from './facilities.data';
import { LAYERS, LAYER_BY_TYPE, REGION_PRESETS, type RegionPreset } from './layers';
import type { Facility, FacilityType } from './types';

const NATIONAL = REGION_PRESETS[0];

/**
 * Imperative helper that flies the map to the given Leaflet bounds whenever the
 * `bounds` prop changes. Lives inside the MapContainer so it can grab the map.
 */
function FlyToBounds({ bounds }: { bounds: [[number, number], [number, number]] }) {
  const map = useMap();
  const last = useRef<string>('');
  useEffect(() => {
    const key = bounds.flat().join(',');
    if (key === last.current) return;
    last.current = key;
    map.flyToBounds(L.latLngBounds(bounds[0], bounds[1]), {
      padding: [40, 40],
      duration: 0.8,
    });
  }, [bounds, map]);
  return null;
}

export function SatelliteMap() {
  const [visible, setVisible] = useState<Record<FacilityType, boolean>>(() =>
    Object.fromEntries(LAYERS.map((l) => [l.id, l.defaultVisible])) as Record<
      FacilityType,
      boolean
    >,
  );
  const [region, setRegion] = useState<RegionPreset>(NATIONAL);
  const [selected, setSelected] = useState<Facility | null>(null);

  const counts = useMemo(() => {
    const out: Record<FacilityType, number> = {
      refinery: 0,
      plant: 0,
      ctb: 0,
      cdp: 0,
      port: 0,
      dock: 0,
      'truck-unload': 0,
      'rail-unload': 0,
    };
    for (const f of facilities) out[f.type] += 1;
    return out;
  }, []);

  const visibleFacilities = useMemo(
    () => facilities.filter((f) => visible[f.type]),
    [visible],
  );

  const toggle = (t: FacilityType) =>
    setVisible((prev) => ({ ...prev, [t]: !prev[t] }));

  const allOn = () =>
    setVisible(
      Object.fromEntries(LAYERS.map((l) => [l.id, true])) as Record<FacilityType, boolean>,
    );
  const allOff = () =>
    setVisible(
      Object.fromEntries(LAYERS.map((l) => [l.id, false])) as Record<FacilityType, boolean>,
    );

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
        {visibleFacilities.map((f) => {
          const layer = LAYER_BY_TYPE[f.type];
          return (
            <CircleMarker
              key={f.id}
              center={[f.lat, f.lng]}
              radius={f.type === 'refinery' ? 9 : 6}
              pathOptions={{
                color: layer.color,
                fillColor: layer.color,
                fillOpacity: 0.7,
                opacity: 0.95,
                weight: 1.5,
              }}
              eventHandlers={{
                click: () => setSelected(f),
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -8]}
                opacity={0.95}
                className="prism-leaflet-tooltip"
              >
                <span className="font-mono text-[11px]">
                  <span style={{ color: layer.color }}>{layer.label}</span>
                  <span className="text-slate-400"> · </span>
                  <span className="text-slate-100">{f.name}</span>
                  <span className="text-slate-500"> · {f.state}</span>
                </span>
              </Tooltip>
              <Popup>
                <div className="prism-popup">
                  <div className="text-[10px] uppercase tracking-[0.2em]" style={{ color: layer.color }}>
                    {layer.label}
                  </div>
                  <div className="mt-0.5 font-semibold text-white">{f.name}</div>
                  <div className="text-xs text-slate-400">
                    {f.state} · {f.region}
                  </div>
                  {f.capacity && (
                    <div className="mt-1 font-mono text-[11px] text-amber-300">{f.capacity}</div>
                  )}
                  {f.notes && (
                    <div className="mt-1 text-[11px] text-slate-300">{f.notes}</div>
                  )}
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Region preset bar */}
      <div className="pointer-events-none absolute left-3 top-3 z-[400] flex flex-wrap gap-1.5">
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

      {/* Layer panel */}
      <div className="pointer-events-auto absolute right-3 top-3 z-[400] w-60 rounded-lg border border-ink-700 bg-ink-900/90 p-3 shadow-xl backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
            Layers
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={allOn}
              className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
              aria-label="Show all layers"
              title="Show all"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={allOff}
              className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
              aria-label="Hide all layers"
              title="Hide all"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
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
                    on
                      ? 'bg-ink-800/60 text-slate-100'
                      : 'text-slate-500 hover:bg-ink-800/40 hover:text-slate-300',
                  ].join(' ')}
                >
                  <span
                    className="inline-flex h-2.5 w-2.5 flex-shrink-0 rounded-full ring-2 ring-inset"
                    style={{
                      backgroundColor: on ? l.color : 'transparent',
                      boxShadow: `inset 0 0 0 1.5px ${l.color}`,
                    }}
                  />
                  <Icon className="h-3.5 w-3.5 flex-shrink-0" style={{ color: l.color }} />
                  <span className="flex-1 truncate">{l.label}</span>
                  <span className="font-mono text-[10px] text-slate-500">{counts[l.id]}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 border-t border-ink-800 pt-2 font-mono text-[10px] text-slate-500">
          {visibleFacilities.length} of {facilities.length} shown
        </div>
      </div>

      {/* Selected facility side panel */}
      {selected && (
        <div className="pointer-events-auto absolute bottom-3 right-3 z-[400] w-80 rounded-lg border border-ink-700 bg-ink-900/95 p-4 shadow-xl backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <span
                className="mt-0.5 inline-flex h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: LAYER_BY_TYPE[selected.type].color }}
              />
              <div>
                <div
                  className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                  style={{ color: LAYER_BY_TYPE[selected.type].color }}
                >
                  {LAYER_BY_TYPE[selected.type].label}
                </div>
                <div className="mt-0.5 text-sm font-semibold text-white">
                  {selected.name}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close"
              className="rounded p-1 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-y-1 text-[11px]">
            <span className="text-slate-500">State</span>
            <span className="font-mono text-slate-200">{selected.state}</span>
            <span className="text-slate-500">Region</span>
            <span className="font-mono text-slate-200">{selected.region}</span>
            <span className="text-slate-500">Lat / Lng</span>
            <span className="font-mono text-slate-200">
              {selected.lat.toFixed(3)}, {selected.lng.toFixed(3)}
            </span>
            {selected.capacity && (
              <>
                <span className="text-slate-500">Capacity</span>
                <span className="font-mono text-amber-300">{selected.capacity}</span>
              </>
            )}
          </div>
          {selected.notes && (
            <div className="mt-2 flex items-start gap-1.5 rounded border border-ink-800 bg-ink-850 p-2 text-[11px] text-slate-300">
              <MapPin className="mt-0.5 h-3 w-3 flex-shrink-0 text-slate-500" />
              <span>{selected.notes}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
