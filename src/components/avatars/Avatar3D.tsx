"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AvatarState } from "@/types";

interface Avatar3DProps {
  state: AvatarState;
  volume?: number;
}

const STATE_COLORS: Record<AvatarState, string> = {
  idle: "#58a6ff",
  listening: "#7ee787",
  thinking: "#d2a8ff",
  speaking: "#58a6ff",
};

function Head({ state, volume }: Avatar3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const color = useMemo(() => new THREE.Color(STATE_COLORS[state]), [state]);

  useFrame((frameState) => {
    const t = frameState.clock.getElapsedTime();

    // Subtle head sway.
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.6) * 0.15;
      groupRef.current.rotation.x = Math.sin(t * 0.4) * 0.05;
      const breathe = state === "idle" ? 1 + Math.sin(t * 1.2) * 0.02 : 1;
      groupRef.current.scale.setScalar(breathe);
    }

    // Mouth animation synced to speech volume / thinking pulse.
    if (mouthRef.current) {
      let scaleY = 0.15;
      if (state === "speaking") {
        scaleY = 0.15 + Math.abs(Math.sin(t * 10)) * (0.3 + volume! * 0.6);
      } else if (state === "thinking") {
        scaleY = 0.15 + Math.sin(t * 3) * 0.1;
      }
      mouthRef.current.scale.y = Math.max(0.05, scaleY);
    }

    // Eye blinking every ~3s.
    const blinkPhase = (t % 3.2) > 3.05 ? 0.05 : 1;
    if (leftEyeRef.current) leftEyeRef.current.scale.y = blinkPhase;
    if (rightEyeRef.current) rightEyeRef.current.scale.y = blinkPhase;

    // Thinking / speaking glow pulse.
    if (glowRef.current) {
      const material = glowRef.current.material as THREE.MeshBasicMaterial;
      const pulse =
        state === "thinking"
          ? 0.25 + Math.abs(Math.sin(t * 4)) * 0.35
          : state === "speaking"
          ? 0.2 + volume! * 0.5
          : 0.12;
      material.opacity = pulse;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Glow sphere behind the head */}
      <mesh ref={glowRef} scale={1.6}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} />
      </mesh>

      {/* Head */}
      <mesh>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial
          color="#161b22"
          emissive={color}
          emissiveIntensity={0.15}
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>

      {/* Eyes */}
      <mesh ref={leftEyeRef} position={[-0.35, 0.15, 0.87]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={rightEyeRef} position={[0.35, 0.15, 0.87]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
      </mesh>

      {/* Mouth */}
      <mesh ref={mouthRef} position={[0, -0.35, 0.9]}>
        <boxGeometry args={[0.4, 0.15, 0.05]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

/**
 * A simple geometric 3D head rendered with React Three Fiber. Reacts to
 * conversation state with mouth movement, eye blinking, subtle head sway,
 * and a pulsing glow while thinking or speaking.
 */
export default function Avatar3D({ state, volume = 0 }: Avatar3DProps) {
  return (
    <div
      className="w-full h-full"
      style={{ width: 320, height: 320 }}
      aria-label={`3D avatar, state: ${state}`}
      role="img"
    >
      <Canvas camera={{ position: [0, 0, 3.2], fov: 45 }}>
        <ambientLight intensity={0.6} />
        <pointLight position={[2, 2, 2]} intensity={1.2} />
        <pointLight position={[-2, -1, 1]} intensity={0.4} color="#d2a8ff" />
        <Head state={state} volume={volume} />
      </Canvas>
    </div>
  );
}
