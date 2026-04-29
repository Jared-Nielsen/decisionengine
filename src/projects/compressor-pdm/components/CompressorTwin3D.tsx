import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import type { Compressor, HealthStatus } from '../types';
import { compressorHealth } from '../lib/analytics';
import { RecipTwin } from './twin/RecipTwin';
import { CentrifugalTwin } from './twin/CentrifugalTwin';
import { STATUS_COLOR } from './twin/colors';

const LEGEND_ITEMS: HealthStatus[] = ['healthy', 'watch', 'degraded', 'critical'];

export function CompressorTwin3D({ compressor }: { compressor: Compressor }) {
  const health = compressorHealth(compressor);
  const isRecip = compressor.kind === 'reciprocating';
  return (
    <div className="panel relative grid h-[580px] grid-cols-[14rem_1fr] overflow-hidden">
      {/* Legend rail — fixed left column, never overlays the 3D scene */}
      <aside className="flex flex-col gap-3 border-r border-ink-700 bg-ink-900/60 p-3 text-xs">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Unit</div>
          <div className="mt-0.5 text-sm font-medium text-white">{compressor.name}</div>
          <div className="font-mono text-[11px] text-slate-400">{compressor.tag}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Frame</div>
          <div className="mt-0.5 text-sm text-slate-200">
            {compressor.manufacturer} {compressor.frame}
          </div>
          <div className="text-[11px] text-slate-400">{compressor.kind}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Composite health</div>
          <div
            className="mt-0.5 font-mono text-lg"
            style={{ color: STATUS_COLOR[health.status] }}
          >
            {health.score} · {health.status}
          </div>
        </div>
        <div className="mt-auto">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Color = part health</div>
          <ul className="mt-1 space-y-1 font-mono text-[11px] text-slate-300">
            {LEGEND_ITEMS.map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: STATUS_COLOR[s] }}
                />
                <span className="capitalize">{s}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-[10px] leading-snug text-slate-500">
          Drag to orbit · scroll to zoom · hover labeled parts for live readings.
        </div>
      </aside>

      {/* 3D viewport */}
      <div className="relative">
        <Canvas
          camera={{ position: isRecip ? [5.5, 3.5, 6] : [5.0, 3.5, 6.5], fov: 42 }}
          dpr={[1, 1.6]}
        >
          <color attach="background" args={['#070b14']} />
          <ambientLight intensity={0.42} />
          <directionalLight position={[5, 8, 5]} intensity={0.9} />
          <directionalLight position={[-6, 4, -3]} intensity={0.35} color="#22d3ee" />
          <Suspense fallback={null}>
            {isRecip ? <RecipTwin compressor={compressor} /> : <CentrifugalTwin compressor={compressor} />}
            <Environment preset="city" />
          </Suspense>
          <gridHelper args={[14, 14, '#243155', '#1a2542']} position={[0, -1.1, 0]} />
          <OrbitControls enablePan minDistance={3} maxDistance={14} />
        </Canvas>
      </div>
    </div>
  );
}
