import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Group } from 'three';
import type { Compressor } from '../../types';
import { sensorStats } from '../../lib/analytics';
import { colorForSensor } from './colors';

interface TooltipLine { label: string; lines: string[] }

function PartTooltip({ position, info }: { position: [number, number, number]; info: TooltipLine | null }) {
  if (!info) return null;
  return (
    <Html position={position} center distanceFactor={9}>
      <div className="pointer-events-none rounded-md border border-ink-600 bg-ink-900/95 px-2 py-1 text-[11px] text-slate-100 shadow-glow">
        <div className="font-semibold">{info.label}</div>
        {info.lines.map((l) => (
          <div key={l} className="text-slate-400">{l}</div>
        ))}
      </div>
    </Html>
  );
}

function Tag({ position, text, color }: { position: [number, number, number]; text: string; color: string }) {
  return (
    <Html position={position} center distanceFactor={12}>
      <div
        className="rounded-sm border px-1.5 py-0.5 font-mono text-[9px] text-slate-100"
        style={{ borderColor: color, background: `${color}22` }}
      >
        {text}
      </div>
    </Html>
  );
}

/**
 * Solar-style centrifugal package:
 *   skid → gas-turbine driver (gas generator + power turbine) →
 *   gearbox → centrifugal compressor (scroll case w/ impeller cutaway) →
 *   dry-gas seal cartridge → radial bearing → thrust bearing.
 */
export function CentrifugalTwin({ compressor }: { compressor: Compressor }) {
  const impeller = useRef<Group>(null);
  const turbine = useRef<Group>(null);
  const [hover, setHover] = useState<TooltipLine | null>(null);

  const vib = compressor.sensors.vibration_rms;
  const vibStats = vib ? sensorStats(vib) : undefined;
  const oneX = compressor.sensors.one_x_amplitude;
  const oneXStats = oneX ? sensorStats(oneX) : undefined;
  const bear = compressor.sensors.bearing_temp;
  const bearStats = bear ? sensorStats(bear) : undefined;
  const seal = compressor.sensors.seal_dp;
  const sealStats = seal ? sensorStats(seal) : undefined;
  const surge = compressor.sensors.surge_margin;
  const surgeStats = surge ? sensorStats(surge) : undefined;

  const vibColor = colorForSensor(vib);
  const oneXColor = colorForSensor(oneX);
  const bearColor = colorForSensor(bear);
  const sealColor = colorForSensor(seal);
  const surgeColor = colorForSensor(surge);

  const wobble = Math.min(0.04, (vibStats?.current ?? 0) * 0.06);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (impeller.current) {
      impeller.current.rotation.z = t * 16;
      impeller.current.position.y += Math.sin(t * 32) * wobble * 0.05;
    }
    if (turbine.current) turbine.current.rotation.z = t * 12;
  });

  const blades = useMemo(() => Array.from({ length: 12 }), []);
  const turbineBlades = useMemo(() => Array.from({ length: 24 }), []);

  return (
    <group>
      {/* ───── Skid ───── */}
      <mesh position={[0, -1.0, 0]}>
        <boxGeometry args={[8.0, 0.12, 2.6]} />
        <meshStandardMaterial color="#1a2542" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* ───── Gas-turbine driver enclosure (acoustic hood) ───── */}
      <mesh position={[-2.8, 0.0, 0]}
        onPointerOver={() => setHover({ label: 'Gas-turbine driver', lines: [`${compressor.driver}`, `rated ${compressor.ratedPowerKw} kW`] })}
        onPointerOut={() => setHover(null)}
      >
        <boxGeometry args={[2.4, 1.8, 1.8]} />
        <meshStandardMaterial color="#dc2626" metalness={0.35} roughness={0.55} opacity={0.85} transparent />
      </mesh>
      <Tag position={[-2.8, 1.05, 0]} text="GAS TURBINE" color="#dc2626" />

      {/* Inlet plenum (top of hood) */}
      <mesh position={[-2.8, 1.05, 0]}>
        <boxGeometry args={[1.0, 0.3, 1.0]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Exhaust stack */}
      <mesh position={[-3.6, 1.4, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 1.2, 16]} />
        <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Power turbine spool (visible through cutaway) */}
      <group ref={turbine} position={[-2.8, 0.0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.4, 0.4, 1.2, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.3} />
        </mesh>
        {turbineBlades.map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i / turbineBlades.length) * Math.PI * 2]} position={[0.5, 0, 0]}>
            <boxGeometry args={[0.12, 0.04, 0.32]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.3} />
          </mesh>
        ))}
      </group>

      {/* ───── Gearbox / coupling ───── */}
      <mesh position={[-1.4, -0.05, 0]}>
        <boxGeometry args={[0.7, 0.7, 0.8]} />
        <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.55} />
      </mesh>
      <Tag position={[-1.4, 0.45, 0]} text="GEARBOX" color="#94a3b8" />

      {/* ───── Compressor scroll case (volute) ───── */}
      <group
        onPointerOver={() => setHover(vibStats ? {
          label: 'Scroll case',
          lines: [`overall ${vibStats.current.toFixed(2)} ips`, `surge margin ${surgeStats?.current.toFixed(1) ?? '—'} %`],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <mesh position={[0.4, 0, 0]}>
          <torusGeometry args={[1.05, 0.45, 24, 32]} />
          <meshStandardMaterial color={vibColor} emissive={vibColor} emissiveIntensity={0.18} metalness={0.45} roughness={0.5} />
        </mesh>
        {/* Inlet eye */}
        <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.25, 24]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {/* Discharge nozzle (top tangential) */}
        <mesh position={[1.0, 1.05, 0]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.7, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.4} />
        </mesh>
        <Tag position={[0.4, 1.55, 0]} text={`SCROLL CASE · ${compressor.frame}`} color={vibColor} />
      </group>

      {/* ───── Impeller (cutaway view, animated) ───── */}
      <group ref={impeller} position={[0.4, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.55, 0.55, 0.16, 32]} />
          <meshStandardMaterial color={oneXColor} emissive={oneXColor} emissiveIntensity={0.3} metalness={0.7} roughness={0.25} />
        </mesh>
        {blades.map((_, i) => (
          <mesh
            key={i}
            rotation={[0, 0, (i / blades.length) * Math.PI * 2]}
            position={[0.36, 0, 0]}
          >
            <boxGeometry args={[0.42, 0.05, 0.14]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <Tag position={[0.4, -1.0, 0]} text={oneXStats ? `IMPELLER · 1× ${oneXStats.current.toFixed(2)} ips` : 'IMPELLER'} color={oneXColor} />

      {/* ───── Dry-gas seal cartridge ───── */}
      <group
        onPointerOver={() => setHover(sealStats ? {
          label: 'Dry-gas seal cartridge',
          lines: [`seal ΔP ${sealStats.current.toFixed(0)} psi`, `slope ${sealStats.slopePerDay.toFixed(2)} /day`],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <mesh position={[1.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.45, 32]} />
          <meshStandardMaterial color={sealColor} emissive={sealColor} emissiveIntensity={0.45} />
        </mesh>
        {/* Seal vent line */}
        <mesh position={[1.6, 0.55, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.4, 12]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <Tag position={[1.6, 0.95, 0]} text="DRY-GAS SEAL" color={sealColor} />
      </group>

      {/* ───── Radial bearing housing ───── */}
      <mesh
        position={[2.2, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
        onPointerOver={() => setHover(bearStats ? {
          label: 'Radial bearing',
          lines: [`bearing temp ${bearStats.current.toFixed(0)} °F`, `slope ${bearStats.slopePerDay.toFixed(2)} /day`],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <cylinderGeometry args={[0.32, 0.32, 0.55, 24]} />
        <meshStandardMaterial color={bearColor} emissive={bearColor} emissiveIntensity={0.35} />
      </mesh>

      {/* ───── Thrust bearing ───── */}
      <mesh position={[2.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.38, 0.38, 0.25, 24]} />
        <meshStandardMaterial color={bearColor} emissive={bearColor} emissiveIntensity={0.3} />
      </mesh>
      <Tag position={[2.55, -0.6, 0]} text="RADIAL + THRUST BRG" color={bearColor} />

      {/* ───── Surge margin gauge (visual) ───── */}
      {surgeStats && (
        <Html position={[0.4, 1.85, 0]} center distanceFactor={11}>
          <div className="rounded-md border border-ink-700 bg-ink-900/85 px-2 py-1 font-mono text-[10px] text-slate-200 shadow-glow">
            <span className="text-slate-400">Surge margin </span>
            <span style={{ color: surgeColor }}>{surgeStats.current.toFixed(1)} %</span>
          </div>
        </Html>
      )}

      <PartTooltip position={[0.4, 0.3, 0]} info={hover} />
    </group>
  );
}
