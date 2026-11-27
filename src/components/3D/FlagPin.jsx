import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Drapeau & Trou 3D Réaliste avec animation au vent
 */
export function FlagPin({ position = [0, 0, -400], windSpeedKmh = 12, windDirectionDeg = 35 }) {
  const flagGeoRef = useRef(null);

  // Géométrie du fanion subdivisée pour l'ondulation au vent
  const { flagGeo, basePositions } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.56, 0.36, 16, 6);
    // Décaler le pivot sur le bord gauche (attaché au mât)
    geo.translate(0.28, 0, 0);
    const base = new Float32Array(geo.attributes.position.array);
    return { flagGeo: geo, basePositions: base };
  }, []);

  // Orientation du fanion dans la direction du vent
  const windRad = (windDirectionDeg * Math.PI) / 180;
  const flutterSpeed = 3.5 + (windSpeedKmh / 10) * 2.2;
  const flutterAmp = Math.min(0.11, 0.025 + (windSpeedKmh / 35) * 0.06);

  useFrame(({ clock }) => {
    const geo = flagGeoRef.current;
    if (!geo) return;
    const pos = geo.attributes.position;
    const t = clock.elapsedTime * flutterSpeed;

    for (let i = 0; i < pos.count; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      // Plus on s'éloigne du mât (bx grand), plus le tissu flotte
      const factor = Math.max(0, bx / 0.56);
      const wave =
        Math.sin(bx * 10.0 - t) * flutterAmp * factor +
        Math.cos(by * 8.0 - t * 1.3) * (flutterAmp * 0.35) * factor;
      pos.setZ(i, wave);
      // Légère retombée si vent faible
      const droop = (1 - Math.min(1, windSpeedKmh / 18)) * 0.06 * factor * factor;
      pos.setY(i, by - droop);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <group position={position}>
      {/* Zone de Gimme 3m discrète autour du trou */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[2.95, 3.0, 64]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.22} />
      </mesh>

      {/* Fond noir du trou */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <circleGeometry args={[0.108, 32]} />
        <meshBasicMaterial color="#050505" />
      </mesh>

      {/* Collerette blanche intérieure du trou (Cup Liner) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0]}>
        <ringGeometry args={[0.095, 0.112, 32]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
      </mesh>

      {/* Mât en fibre de verre */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.02, 2.7, 16]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.15} roughness={0.25} />
      </mesh>

      {/* Bague rouge de visée à mi-hauteur */}
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.18, 12]} />
        <meshStandardMaterial color="#e11d48" roughness={0.35} />
      </mesh>

      {/* Fanion ondulant dans le vent */}
      <mesh
        position={[0, 2.48, 0]}
        rotation={[0, -windRad, 0]}
        castShadow
      >
        <primitive object={flagGeo} ref={flagGeoRef} attach="geometry" />
        <meshStandardMaterial
          color="#e11d48"
          roughness={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Pommeau doré */}
      <mesh position={[0, 2.72, 0]} castShadow>
        <sphereGeometry args={[0.042, 16, 16]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.18} />
      </mesh>
    </group>
  );
}
