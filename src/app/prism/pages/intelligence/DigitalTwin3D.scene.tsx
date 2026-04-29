/**
 * The actual @react-three/fiber scene for the refinery digital twin.
 * Split out from DigitalTwin3D.tsx so the main route shell renders
 * instantly and the heavy three.js bundle is loaded lazily.
 */

import { useMemo, type ComponentType } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Color, DoubleSide } from 'three';
import type { Equipment, SubsystemBlock } from './DigitalTwin3D.data';

interface Props {
  equipment: Equipment[];
  subsystems: SubsystemBlock[];
  selectedId: string | null;
  hoveredId: string | null;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  showLighting: boolean;
}

export function RefineryScene({
  equipment,
  subsystems,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  showLighting,
}: Props) {
  return (
    <Canvas
      shadows={false}
      dpr={[1, 1.6]}
      camera={{ position: [-160, 240, 320], fov: 38, near: 1, far: 4000 }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={['#040814']} />

      {/* Sky-floor grid, plot extents, subsystem blocks */}
      <SkyAndFloor />
      <SubsystemFloors subsystems={subsystems} />

      {/* Ambient + sun + amber accent rim lights */}
      <ambientLight intensity={showLighting ? 0.45 : 0.85} />
      {showLighting && (
        <>
          <directionalLight position={[200, 380, 240]} intensity={0.85} color="#fef3c7" />
          <directionalLight position={[-260, 220, -160]} intensity={0.35} color="#22d3ee" />
          <pointLight position={[280, 90, 175]} intensity={1.4} distance={220} color="#f59e0b" />
          <pointLight position={[ -45, 60, -10]} intensity={1.0} distance={160} color="#fb923c" />
          <pointLight position={[ 30, 60,  95]} intensity={0.8} distance={140} color="#fbbf24" />
        </>
      )}

      {/* All equipment instances */}
      {equipment.map((e) => (
        <Component
          key={e.id}
          eq={e}
          isSelected={e.id === selectedId}
          isHovered={e.id === hoveredId}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}

      <OrbitControls
        target={[0, 10, 60]}
        enablePan
        minDistance={40}
        maxDistance={900}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />
    </Canvas>
  );
}

// ---------------------------------------------------------------------------
// Floor / sky / grid
// ---------------------------------------------------------------------------
function SkyAndFloor() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 60]}>
        <planeGeometry args={[1200, 1000]} />
        <meshStandardMaterial color="#0b1326" side={DoubleSide} />
      </mesh>
      <gridHelper args={[1200, 60, '#1f2a44', '#152037']} position={[0, 0, 60]} />
    </>
  );
}

function SubsystemFloors({ subsystems }: { subsystems: SubsystemBlock[] }) {
  return (
    <group>
      {subsystems.map((s) => {
        const w = s.bbox.x1 - s.bbox.x0;
        const d = s.bbox.z1 - s.bbox.z0;
        const cx = (s.bbox.x0 + s.bbox.x1) / 2;
        const cz = (s.bbox.z0 + s.bbox.z1) / 2;
        return (
          <mesh
            key={s.id}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[cx, 0.05, cz]}
          >
            <planeGeometry args={[w, d]} />
            <meshBasicMaterial
              color={s.color}
              transparent
              opacity={0.07}
              side={DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// One equipment record → primitive(s)
// ---------------------------------------------------------------------------
function Component({
  eq,
  isSelected,
  isHovered,
  onSelect,
  onHover,
}: {
  eq: Equipment;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const baseColor = useMemo(() => new Color(eq.color), [eq.color]);
  const emissive = useMemo(() => {
    if (isSelected) return new Color('#f59e0b');
    if (isHovered)  return new Color('#fde68a');
    return new Color('#000000');
  }, [isHovered, isSelected]);
  const emissiveIntensity = isSelected ? 0.6 : isHovered ? 0.35 : 0;

  const handleClick = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onSelect(eq.id);
  };
  const handlePointerOver = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onHover(eq.id);
  };
  const handlePointerOut = () => onHover(null);

  // Dispatch by kind. All kinds use the same selection / hover handlers.
  switch (eq.kind) {
    case 'tower':
    case 'reactor':
    case 'stack':
    case 'flare':
      return (
        <mesh
          position={[eq.x, eq.h / 2, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[eq.w / 2, eq.w / 2, eq.h, 18]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.55}
            metalness={0.35}
          />
          {eq.kind === 'flare' && (
            <mesh position={[0, eq.h / 2 + 0.5, 0]}>
              <coneGeometry args={[eq.w * 0.7, 2.2, 12]} />
              <meshBasicMaterial color="#f97316" />
            </mesh>
          )}
        </mesh>
      );
    case 'drum':
      // Horizontal cylinder.
      return (
        <mesh
          position={[eq.x, eq.y || eq.h / 2, eq.z]}
          rotation={[0, 0, Math.PI / 2]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[eq.h / 2, eq.h / 2, eq.w, 14]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.6}
            metalness={0.3}
          />
        </mesh>
      );
    case 'tank-vert':
      return (
        <mesh
          position={[eq.x, eq.h / 2, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <cylinderGeometry args={[eq.w / 2, eq.w / 2, eq.h, 24]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.7}
            metalness={0.25}
          />
        </mesh>
      );
    case 'tank-sphere':
      return (
        <mesh
          position={[eq.x, eq.h / 2 + 1, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <sphereGeometry args={[eq.w / 2, 18, 14]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.4}
            metalness={0.5}
          />
        </mesh>
      );
    case 'fired-heater':
      // Wide square base + flue stack on top.
      return (
        <group
          position={[eq.x, 0, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <mesh position={[0, eq.h * 0.4, 0]}>
            <boxGeometry args={[eq.w, eq.h * 0.8, eq.d]} />
            <meshStandardMaterial
              color={baseColor}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
              roughness={0.6}
              metalness={0.2}
            />
          </mesh>
          <mesh position={[eq.w * 0.32, eq.h * 1.05, 0]}>
            <cylinderGeometry args={[eq.w * 0.08, eq.w * 0.1, eq.h * 0.5, 12]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
        </group>
      );
    case 'cooling-cell':
      // Box + fan disc on top.
      return (
        <group
          position={[eq.x, 0, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <mesh position={[0, eq.h / 2, 0]}>
            <boxGeometry args={[eq.w, eq.h, eq.d]} />
            <meshStandardMaterial
              color={baseColor}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
              roughness={0.7}
              metalness={0.15}
            />
          </mesh>
          <mesh position={[0, eq.h + 0.35, 0]}>
            <cylinderGeometry args={[eq.w * 0.42, eq.w * 0.42, 0.6, 18]} />
            <meshBasicMaterial color="#0ea5e9" />
          </mesh>
        </group>
      );
    case 'compressor':
    case 'pump':
    case 'electrical':
    case 'analyzer':
    case 'building':
    case 'pipe-rack':
    case 'misc':
    case 'exchanger':
    default:
      return (
        <mesh
          position={[eq.x, eq.y + eq.h / 2, eq.z]}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <boxGeometry args={[eq.w, eq.h, eq.d]} />
          <meshStandardMaterial
            color={baseColor}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
            roughness={0.5}
            metalness={0.3}
          />
        </mesh>
      );
  }
}

// (Default export so the lazy() in the page can resolve cleanly.)
export default RefineryScene as ComponentType<Props>;
