import { useMemo } from 'react';
import { Globe2 } from 'lucide-react';
import { WidgetCard } from './WidgetCard';
import {
  buildPins,
  STATUS_COLOR,
  STATUS_LABEL,
  type GeoPin,
  type GeoStatus,
} from './GeoCommandPost.data';

interface GeoCommandPostProps {
  compact?: boolean;
  highlighted?: boolean;
}

/** Approximate CONUS bounding box used for the equirectangular projection. */
const BBOX = { minLng: -125, maxLng: -66, minLat: 24, maxLat: 50 };

const VIEW_W = 600;
const VIEW_H = 360;

function project(lat: number, lng: number): [number, number] {
  const x = ((lng - BBOX.minLng) / (BBOX.maxLng - BBOX.minLng)) * VIEW_W;
  // Latitude inverted (north = up).
  const y = ((BBOX.maxLat - lat) / (BBOX.maxLat - BBOX.minLat)) * VIEW_H;
  return [x, y];
}

export function GeoCommandPost({ compact = false, highlighted = false }: GeoCommandPostProps) {
  const pins = useMemo(() => buildPins(), []);

  const counts: Record<GeoStatus, number> = useMemo(() => {
    const c: Record<GeoStatus, number> = { ok: 0, warn: 0, danger: 0, offline: 0 };
    pins.forEach((p) => {
      c[p.status] += 1;
    });
    return c;
  }, [pins]);

  return (
    <WidgetCard
      title="Geo Command Post"
      subtitle="CONUS facility status"
      icon={Globe2}
      compact={compact}
      highlighted={highlighted}
      right={
        <span className="rounded-full border border-ink-700 bg-ink-850 px-2 py-0.5 text-[10px] font-mono text-slate-300">
          {pins.length} sites
        </span>
      }
    >
      <div className={['flex flex-col gap-2', compact ? '' : 'gap-3'].join(' ')}>
        <div className="relative overflow-hidden rounded-lg border border-ink-700 bg-gradient-to-b from-ink-850 to-ink-900">
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            preserveAspectRatio="xMidYMid meet"
            className={['w-full', compact ? 'h-32' : 'h-44 sm:h-56'].join(' ')}
          >
            <defs>
              <radialGradient id="geo-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(34,211,238,0.15)" />
                <stop offset="100%" stopColor="rgba(34,211,238,0)" />
              </radialGradient>
              <pattern id="geo-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="#1a2542" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width={VIEW_W} height={VIEW_H} fill="url(#geo-grid)" />
            <ellipse cx={VIEW_W / 2} cy={VIEW_H / 2} rx={VIEW_W * 0.6} ry={VIEW_H * 0.6} fill="url(#geo-glow)" />

            {/* Stylised CONUS outline (approximate, hand-drawn coords) */}
            <path
              d={CONUS_OUTLINE}
              fill="rgba(15,23,42,0.6)"
              stroke="#33416d"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />

            {/* Pins */}
            {pins.map((p) => (
              <Pin key={p.id} pin={p} compact={compact} />
            ))}
          </svg>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {(['ok', 'warn', 'danger', 'offline'] as GeoStatus[]).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5 text-[10px] text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: STATUS_COLOR[s], boxShadow: `0 0 6px ${STATUS_COLOR[s]}80` }}
              />
              <span className="uppercase tracking-[0.14em]">{STATUS_LABEL[s]}</span>
              <span className="font-mono text-slate-300">{counts[s]}</span>
            </span>
          ))}
        </div>
      </div>
    </WidgetCard>
  );
}

function Pin({ pin, compact }: { pin: GeoPin; compact: boolean }) {
  const [x, y] = project(pin.lat, pin.lng);
  const r = compact ? 3 : 4;
  const color = STATUS_COLOR[pin.status];
  const pulses = pin.status === 'danger' || pin.status === 'warn';
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      {pulses && (
        <circle r={r} fill={color} opacity={0.4}>
          <animate attributeName="r" values={`${r};${r * 3};${r}`} dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.55;0;0.55" dur="2.4s" repeatCount="indefinite" />
        </circle>
      )}
      <circle r={r} fill={color} stroke="#0b1220" strokeWidth={1}>
        <title>{`${pin.name} · ${pin.state} · ${pin.metric}`}</title>
      </circle>
    </g>
  );
}

// Heavily simplified CONUS silhouette tuned to the BBOX projection above.
// It is not geographically accurate — it just gives the wall map a recognizable
// "lower 48" shape without bringing in a topojson dependency.
const CONUS_OUTLINE = [
  'M 35 80',
  'L 90 70',
  'L 145 55',
  'L 215 45',
  'L 285 35',
  'L 360 28',
  'L 430 25',
  'L 495 32',
  'L 545 50',
  'L 565 78',
  'L 555 110',
  'L 540 145',
  'L 545 180',
  'L 555 215',
  'L 555 250',
  'L 525 285',
  'L 470 305',
  'L 420 315',
  'L 370 308',
  'L 320 298',
  'L 270 295',
  'L 230 305',
  'L 195 315',
  'L 165 305',
  'L 145 285',
  'L 130 260',
  'L 110 235',
  'L 95 205',
  'L 75 175',
  'L 55 145',
  'L 40 115',
  'Z',
].join(' ');
