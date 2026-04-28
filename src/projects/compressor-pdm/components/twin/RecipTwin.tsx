import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { Group, Mesh } from 'three';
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
    <Html position={position} center distanceFactor={11}>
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
 * Ariel-style separable reciprocating compressor:
 *   skid → driver → coupling → crankcase → distance piece → rod packing case →
 *   crosshead guide → cylinder → suction & discharge valve caps + pulsation bottle.
 *
 * Color coding:
 *   - rod (red/amber/green) = rod-drop status
 *   - rod packing case = packing temp status
 *   - crosshead guide = crosshead vibration status
 *   - cylinder cap top = discharge valve health (valve ΔP)
 *   - cylinder cap bottom = suction valve health
 *   - bearings = frame vibration status
 */
export function RecipTwin({ compressor }: { compressor: Compressor }) {
  const crank = useRef<Group>(null);
  const rod = useRef<Mesh>(null);
  const piston = useRef<Mesh>(null);
  const valveTop = useRef<Mesh>(null);
  const [hover, setHover] = useState<TooltipLine | null>(null);

  const rodS = compressor.sensors.rod_drop;
  const rodStats = rodS ? sensorStats(rodS) : undefined;
  const packS = compressor.sensors.rod_packing_temp;
  const packStats = packS ? sensorStats(packS) : undefined;
  const crossS = compressor.sensors.crosshead_vibration ?? compressor.sensors.frame_vibration;
  const crossStats = crossS ? sensorStats(crossS) : undefined;
  const valveS = compressor.sensors.valve_dp;
  const valveStats = valveS ? sensorStats(valveS) : undefined;
  const cylS = compressor.sensors.cylinder_temp;
  const cylStats = cylS ? sensorStats(cylS) : undefined;
  const vibS = compressor.sensors.vibration_rms;
  const vibStats = vibS ? sensorStats(vibS) : undefined;

  const rodColor = colorForSensor(rodS);
  const packColor = colorForSensor(packS);
  const crossColor = colorForSensor(crossS);
  const valveColor = colorForSensor(valveS);
  const cylColor = colorForSensor(cylS);
  const wobble = Math.min(0.04, (vibStats?.current ?? 0) * 0.05);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const stroke = Math.sin(t * 4);
    if (crank.current) crank.current.rotation.z = t * 4;
    if (rod.current) rod.current.position.x = 1.2 + stroke * 0.35 + (Math.random() - 0.5) * wobble;
    if (piston.current) piston.current.position.x = 2.3 + stroke * 0.25;
    if (valveTop.current) {
      const intensity = (valveStats?.current ?? 0) / (valveS?.spec.crit ?? 12);
      valveTop.current.scale.y = 1 + Math.sin(t * 25) * 0.02 * intensity;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* ───── Concrete + skid base ───── */}
      <mesh position={[0, -1.05, 0]}>
        <boxGeometry args={[7.5, 0.08, 2.4]} />
        <meshStandardMaterial color="#3f4a63" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.95, 0]}>
        <boxGeometry args={[7.4, 0.12, 2.3]} />
        <meshStandardMaterial color="#1a2542" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* ───── Driver (Cat / motor) ───── */}
      <group position={[-2.6, -0.35, 0]}
        onPointerOver={() => setHover({ label: 'Driver', lines: [`${compressor.driver}`] })}
        onPointerOut={() => setHover(null)}
      >
        <mesh>
          <boxGeometry args={[1.6, 1.0, 1.2]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.4} roughness={0.5} />
        </mesh>
        {/* Engine ribs */}
        {[-0.5, -0.2, 0.1, 0.4].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]}>
            <boxGeometry args={[0.06, 0.12, 1.1]} />
            <meshStandardMaterial color="#92400e" />
          </mesh>
        ))}
        <Tag position={[-2.6, 0.85, 0]} text="DRIVER" color="#fbbf24" />
      </group>

      {/* ───── Coupling guard ───── */}
      <mesh position={[-1.55, -0.35, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.45, 24]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.6} />
      </mesh>

      {/* ───── Crankcase / frame ───── */}
      <group
        onPointerOver={() => setHover(crossStats ? {
          label: 'Crankcase / frame',
          lines: [
            `frame vib ${crossStats.current.toFixed(2)} ips RMS`,
            `slope ${crossStats.slopePerDay.toFixed(3)} /day`,
          ],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <mesh position={[-0.6, -0.4, 0]}>
          <boxGeometry args={[1.4, 0.95, 1.4]} />
          <meshStandardMaterial color={crossColor} emissive={crossColor} emissiveIntensity={0.18} metalness={0.3} roughness={0.55} />
        </mesh>
        {/* Inspection cover */}
        <mesh position={[-0.6, 0.1, 0.71]}>
          <boxGeometry args={[0.6, 0.4, 0.04]} />
          <meshStandardMaterial color="#0b1220" />
        </mesh>
        <Tag position={[-0.6, 0.55, 0]} text="CRANKCASE" color={crossColor} />
      </group>

      {/* Crankshaft (animates) */}
      <group ref={crank} position={[-0.6, -0.4, 0]}>
        <mesh>
          <cylinderGeometry args={[0.13, 0.13, 1.5, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.3, 0.18, 0.18]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* ───── Distance piece ───── */}
      <mesh position={[0.45, -0.4, 0]}>
        <boxGeometry args={[0.5, 0.7, 0.85]} />
        <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.55} />
      </mesh>

      {/* ───── Rod packing case ───── */}
      <group
        onPointerOver={() => setHover(packStats ? {
          label: 'Rod packing case',
          lines: [
            `temp ${packStats.current.toFixed(0)} °F`,
            `slope ${packStats.slopePerDay.toFixed(2)} °F/day`,
            `MPLX LDAR target`,
          ],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <mesh position={[0.85, -0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, 0.3, 24]} />
          <meshStandardMaterial color={packColor} emissive={packColor} emissiveIntensity={0.35} />
        </mesh>
        {/* Annular rings */}
        {[0.78, 0.85, 0.92].map((x) => (
          <mesh key={x} position={[x, -0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.025, 12, 24]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
        <Tag position={[0.85, -0.05, 0]} text="ROD PACKING" color={packColor} />
      </group>

      {/* ───── Connecting rod (animates) ───── */}
      <mesh ref={rod} position={[1.2, -0.35, 0]}
        onPointerOver={() => setHover(rodStats ? {
          label: 'Piston rod',
          lines: [
            `rod drop ${rodStats.current.toFixed(0)} mils`,
            `slope ${rodStats.slopePerDay.toFixed(2)} mils/day`,
          ],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <boxGeometry args={[1.4, 0.12, 0.12]} />
        <meshStandardMaterial color={rodColor} emissive={rodColor} emissiveIntensity={0.45} metalness={0.6} />
      </mesh>

      {/* ───── Crosshead guide ───── */}
      <mesh position={[1.2, -0.4, 0]}>
        <boxGeometry args={[0.7, 0.4, 0.55]} />
        <meshStandardMaterial color="#374151" metalness={0.4} roughness={0.5} />
      </mesh>

      {/* ───── Cylinder ───── */}
      <group
        onPointerOver={() => setHover(cylStats ? {
          label: 'Cylinder',
          lines: [
            `cyl temp ${cylStats.current.toFixed(0)} °F`,
            `bore: ${compressor.frame}`,
          ],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <mesh position={[2.4, -0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.45, 0.45, 1.2, 28]} />
          <meshStandardMaterial color={cylColor} emissive={cylColor} emissiveIntensity={0.18} metalness={0.4} roughness={0.5} />
        </mesh>
        {/* Cooling fins */}
        {[-0.4, -0.2, 0.0, 0.2, 0.4].map((dx) => (
          <mesh key={dx} position={[2.4 + dx, -0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.46, 0.02, 8, 24]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        ))}
        <Tag position={[2.4, -1.0, 0]} text={`CYLINDER · ${compressor.frame}`} color={cylColor} />
      </group>

      {/* Piston inside (visual approximation, slides) */}
      <mesh ref={piston} position={[2.3, -0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 0.28, 24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* ───── Valve caps (top = discharge, bottom = suction) ───── */}
      <mesh
        ref={valveTop}
        position={[2.4, 0.18, 0]}
        onPointerOver={() => setHover(valveStats ? {
          label: 'Discharge valve',
          lines: [`ΔP ${valveStats.current.toFixed(1)} psi`, `slope ${valveStats.slopePerDay.toFixed(2)} /day`],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <cylinderGeometry args={[0.32, 0.32, 0.16, 24]} />
        <meshStandardMaterial color={valveColor} emissive={valveColor} emissiveIntensity={0.5} />
      </mesh>
      <mesh
        position={[2.4, -0.98, 0]}
        onPointerOver={() => setHover(valveStats ? {
          label: 'Suction valve',
          lines: [`ΔP ${valveStats.current.toFixed(1)} psi`],
        } : null)}
        onPointerOut={() => setHover(null)}
      >
        <cylinderGeometry args={[0.32, 0.32, 0.16, 24]} />
        <meshStandardMaterial color={valveColor} emissive={valveColor} emissiveIntensity={0.35} />
      </mesh>

      {/* ───── Pulsation bottles ───── */}
      <mesh position={[2.4, 0.8, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.22, 0.22, 1.5, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
      </mesh>
      <mesh position={[2.4, -1.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.22, 0.22, 1.5, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.5} />
      </mesh>
      <Tag position={[3.2, 0.8, 0]} text="DISCH PULSATION BOTTLE" color="#94a3b8" />
      <Tag position={[3.2, -1.6, 0]} text="SUC PULSATION BOTTLE" color="#94a3b8" />

      {/* Connecting nozzles */}
      <mesh position={[2.4, 0.49, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[2.4, -1.29, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.5, 12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      <PartTooltip position={[1.2, 0.2, 0]} info={hover} />
    </group>
  );
}
