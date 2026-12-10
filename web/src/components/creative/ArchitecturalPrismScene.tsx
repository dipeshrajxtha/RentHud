import { Component, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function ArchitecturalBlocks() {
  const groupRef = useRef<THREE.Group>(null);
  const floatRef = useRef<THREE.Group>(null);

  const plinthEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(3.4, 0.22, 2.5)), []);
  const towerEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 2.05, 1.35)), []);
  const glassEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1.35, 0.92, 1.05)), []);
  const acousticEdges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.92, 0.9, 0.95)), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.24 + 0.42;
      groupRef.current.rotation.x = Math.cos(t * 0.18) * 0.04 + 0.14;
    }
    if (floatRef.current) {
      floatRef.current.position.y = Math.sin(t * 1.3) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.15, 0]}>
      {/* Base limestone plinth */}
      <group position={[0, -0.95, 0]}>
        <mesh>
          <boxGeometry args={[3.4, 0.22, 2.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.55} metalness={0.05} />
        </mesh>
        <lineSegments geometry={plinthEdges}>
          <lineBasicMaterial color="#0b1b2b" />
        </lineSegments>
      </group>

      <group ref={floatRef}>
        {/* Main residence tower — crisp white */}
        <group position={[-0.35, 0.18, 0]}>
          <mesh>
            <boxGeometry args={[1.6, 2.05, 1.35]} />
            <meshStandardMaterial color="#ffffff" roughness={0.28} metalness={0.06} />
          </mesh>
          <lineSegments geometry={towerEdges}>
            <lineBasicMaterial color="#132d45" />
          </lineSegments>
        </group>

        {/* Glass cantilever volume — sky azure telemetry tint */}
        <group position={[0.62, 0.46, 0.22]}>
          <mesh>
            <boxGeometry args={[1.35, 0.92, 1.05]} />
            <meshPhysicalMaterial
              color="#38bdf8"
              transparent
              opacity={0.34}
              roughness={0.1}
              metalness={0.12}
            />
          </mesh>
          <lineSegments geometry={glassEdges}>
            <lineBasicMaterial color="#1565c0" />
          </lineSegments>
        </group>

        {/* Secondary deep navy architectural wing */}
        <group position={[0.82, -0.4, -0.35]}>
          <mesh>
            <boxGeometry args={[0.92, 0.9, 0.95]} />
            <meshStandardMaterial color="#132d45" roughness={0.4} metalness={0.22} />
          </mesh>
          <lineSegments geometry={acousticEdges}>
            <lineBasicMaterial color="#0b1b2b" />
          </lineSegments>
        </group>
      </group>
    </group>
  );
}

class SceneFallbackBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function ArchitecturalPrismScene({ className }: { className?: string }) {
  const staticFallback = (
    <div className="flex h-full w-full items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-[#EFF6FF] p-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto h-16 w-16 rounded-xl border border-[#1565C0]/30 bg-[#E0F2FE]/70" />
        <p className="font-mono text-[11px] uppercase tracking-widest text-[#1565C0]">
          Kathmandu Spatial Engine
        </p>
      </div>
    </div>
  );

  return (
    <SceneFallbackBoundary fallback={staticFallback}>
      <div className={className} aria-label="Interactive 3D architectural volume">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [4.2, 2.7, 4.6], fov: 36 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <ambientLight intensity={1.15} color="#ffffff" />
          <directionalLight position={[5, 8, 5]} intensity={1.35} color="#ffffff" />
          <directionalLight position={[-4, 3, -4]} intensity={0.45} color="#38bdf8" />
          <ArchitecturalBlocks />
        </Canvas>
      </div>
    </SceneFallbackBoundary>
  );
}
