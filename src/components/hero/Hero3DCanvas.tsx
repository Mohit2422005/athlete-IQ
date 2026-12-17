import { Float } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface Hero3DCanvasProps {
  animate: boolean;
}

/**
 * Creates a smooth sculpted running athlete silhouette extruded from Bezier curves
 * (avoids crude blocky/stick human primitives).
 */
function createRunnerSilhouetteGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Sleek forward-leaning sprinter silhouette in local 2D space
  shape.moveTo(-0.55, -0.58); // trailing foot
  shape.quadraticCurveTo(-0.35, -0.32, -0.14, -0.12); // trailing shin
  shape.quadraticCurveTo(-0.22, 0.08, -0.08, 0.25); // back/hip
  shape.quadraticCurveTo(-0.3, 0.34, -0.44, 0.28); // trailing arm
  shape.quadraticCurveTo(-0.32, 0.42, -0.02, 0.48); // shoulder line
  shape.quadraticCurveTo(0.16, 0.62, 0.26, 0.72); // neck/head back
  shape.quadraticCurveTo(0.42, 0.78, 0.44, 0.62); // head front
  shape.quadraticCurveTo(0.4, 0.5, 0.24, 0.46); // chin/chest
  shape.quadraticCurveTo(0.45, 0.42, 0.56, 0.52); // driving front arm
  shape.quadraticCurveTo(0.46, 0.32, 0.22, 0.3); // torso front
  shape.quadraticCurveTo(0.28, 0.14, 0.44, 0.06); // driving thigh
  shape.quadraticCurveTo(0.54, 0.02, 0.46, -0.32); // front shin
  shape.quadraticCurveTo(0.36, -0.34, 0.34, -0.08); // knee inner
  shape.quadraticCurveTo(0.14, -0.02, 0.04, 0.04); // pelvis inner
  shape.quadraticCurveTo(-0.18, -0.25, -0.42, -0.62); // trailing leg inner
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geom.center();
  return geom;
}

function createSpeedRibbonGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.45, -0.18, -0.25),
    new THREE.Vector3(-0.9, 0.08, -0.12),
    new THREE.Vector3(-0.35, 0.22, -0.04),
    new THREE.Vector3(0.05, 0.26, 0),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.028, 10, false);
}

function AthleticsScene({ animate }: { animate: boolean }) {
  const runnerGroupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const trackGroupRef = useRef<THREE.Group>(null);

  const runnerGeom = useMemo(() => createRunnerSilhouetteGeometry(), []);
  const ribbonGeom = useMemo(() => createSpeedRibbonGeometry(), []);

  useEffect(() => {
    return () => {
      runnerGeom.dispose();
      ribbonGeom.dispose();
    };
  }, [runnerGeom, ribbonGeom]);

  useFrame(({ clock }) => {
    if (!animate) return;
    const t = clock.getElapsedTime();
    if (runnerGroupRef.current) {
      runnerGroupRef.current.position.y = 0.24 + Math.sin(t * 2.4) * 0.055;
      runnerGroupRef.current.rotation.z = -0.06 + Math.sin(t * 2.4) * 0.025;
      runnerGroupRef.current.rotation.y = 0.28 + Math.sin(t * 0.7) * 0.14;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.3;
    }
    if (trackGroupRef.current) {
      trackGroupRef.current.rotation.y = Math.sin(t * 0.35) * 0.08;
    }
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} color="#FFFBF7" />
      <directionalLight position={[-4, 2, -2]} intensity={0.6} color="#F15A36" />

      <group position={[0, -0.22, 0]} ref={trackGroupRef}>
        {/* Curved athletic track arcs */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.58, 0]}>
          <ringGeometry args={[1.25, 2.05, 64, 1, -Math.PI * 0.2, Math.PI * 1.4]} />
          <meshStandardMaterial color="#E8E8E2" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>

        {/* Coral primary lane arc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.565, 0]}>
          <ringGeometry args={[1.48, 1.62, 64, 1, -Math.PI * 0.2, Math.PI * 1.4]} />
          <meshStandardMaterial color="#F15A36" roughness={0.45} side={THREE.DoubleSide} />
        </mesh>

        {/* Performance green inner lane arc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.56, 0]}>
          <ringGeometry args={[1.3, 1.37, 64, 1, -Math.PI * 0.2, Math.PI * 1.4]} />
          <meshStandardMaterial color="#21865B" roughness={0.45} side={THREE.DoubleSide} />
        </mesh>

        {/* Sculpted runner silhouette + kinetic coral speed ribbon */}
        <group ref={runnerGroupRef} position={[0, 0.24, 0]} rotation={[0, 0.28, -0.06]}>
          <mesh geometry={runnerGeom} castShadow>
            <meshStandardMaterial color="#20211E" roughness={0.35} metalness={0.18} />
          </mesh>
          <mesh geometry={ribbonGeom}>
            <meshStandardMaterial
              color="#F15A36"
              emissive="#F15A36"
              emissiveIntensity={0.35}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Floating telemetry rings */}
        <mesh ref={outerRingRef} position={[0, 0.25, -0.25]} rotation={[0.45, -0.25, 0]}>
          <torusGeometry args={[1.42, 0.018, 16, 72]} />
          <meshStandardMaterial color="#21865B" roughness={0.35} metalness={0.2} />
        </mesh>

        <mesh ref={innerRingRef} position={[0, 0.25, -0.2]} rotation={[-0.35, 0.35, 0]}>
          <torusGeometry args={[1.08, 0.016, 16, 64]} />
          <meshStandardMaterial color="#F15A36" roughness={0.35} metalness={0.2} />
        </mesh>

        {/* Floating kinetic telemetry nodes */}
        <Float speed={animate ? 1.8 : 0} rotationIntensity={animate ? 0.4 : 0} floatIntensity={animate ? 0.35 : 0}>
          <mesh position={[-1.35, 0.72, 0.15]}>
            <octahedronGeometry args={[0.11, 0]} />
            <meshStandardMaterial color="#F15A36" roughness={0.3} metalness={0.25} />
          </mesh>
          <mesh position={[1.38, 0.52, 0.2]}>
            <icosahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial color="#21865B" roughness={0.3} metalness={0.25} />
          </mesh>
          <mesh position={[0.92, -0.25, 0.85]}>
            <sphereGeometry args={[0.075, 20, 20]} />
            <meshStandardMaterial color="#20211E" roughness={0.35} />
          </mesh>
        </Float>
      </group>
    </>
  );
}

export default function Hero3DCanvas({ animate }: Hero3DCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={animate ? 'always' : 'demand'}
      camera={{ position: [0, 0.65, 4.1], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <AthleticsScene animate={animate} />
    </Canvas>
  );
}
