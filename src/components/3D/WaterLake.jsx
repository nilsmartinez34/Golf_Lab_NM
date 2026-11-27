import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getWaterNormalMap } from '../../utils/proceduralTextures';

/**
 * Pièce d'eau 3D Texturée & Animée (Vagues normal-map, reflets Fresnel, écume de berge)
 */
export function WaterLake({ center3D = [0, -0.6, -200], dimensions = { width: 40, length: 120, depth: 2.5 } }) {
  const matRef = useRef(null);
  const foamRef = useRef(null);

  const radiusX = dimensions.width * 0.5;
  const radiusZ = dimensions.length * 0.5;

  const waterNormal = useMemo(() => {
    const tex = getWaterNormalMap().clone();
    tex.needsUpdate = true;
    // Adapter la répétition à la taille du lac
    const repX = Math.max(2, Math.round(dimensions.width / 12));
    const repZ = Math.max(2, Math.round(dimensions.length / 12));
    tex.repeat.set(repX, repZ);
    return tex;
  }, [dimensions.width, dimensions.length]);

  useFrame((_, delta) => {
    // Défilement fluide des vagues
    waterNormal.offset.x = (waterNormal.offset.x + delta * 0.035) % 1;
    waterNormal.offset.y = (waterNormal.offset.y + delta * 0.022) % 1;

    if (foamRef.current) {
      const pulse = 1 + Math.sin(performance.now() * 0.002) * 0.008;
      foamRef.current.scale.set(radiusX * pulse, radiusZ * pulse, 1);
    }
  });

  // Quelques rochers naturels sur la berge
  const shoreRocks = useMemo(() => {
    const rocks = [];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.18;
      const rx = Math.cos(angle) * (radiusX * 0.98);
      const rz = Math.sin(angle) * (radiusZ * 0.98);
      const s = 0.35 + ((i * 37) % 10) * 0.055;
      rocks.push({ pos: [rx, center3D[1] + 0.05, rz], scale: [s * 1.4, s * 0.7, s], rotY: angle });
    }
    return rocks;
  }, [radiusX, radiusZ, center3D]);

  return (
    <group position={[center3D[0], 0, center3D[2]]}>
      {/* Fond sombre du lac pour donner de la profondeur */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, center3D[1] - 0.35, 0]}
        scale={[radiusX * 0.96, radiusZ * 0.96, 1]}
      >
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial color="#071e2e" roughness={0.95} />
      </mesh>

      {/* Surface de l'eau avec normal map animée et reflets PBR */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, center3D[1], 0]}
        scale={[radiusX, radiusZ, 1]}
        receiveShadow
      >
        <circleGeometry args={[1, 64]} />
        <meshPhysicalMaterial
          ref={matRef}
          color="#0e4d7a"
          roughness={0.07}
          metalness={0.15}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
          reflectivity={0.95}
          normalMap={waterNormal}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          transparent
          opacity={0.88}
        />
      </mesh>

      {/* Légère écume/reflet de berge */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, center3D[1] + 0.01, 0]}
        scale={[radiusX, radiusZ, 1]}
      >
        <ringGeometry args={[0.95, 1.0, 64]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.22} />
      </mesh>

      {/* Rochers de berge */}
      {shoreRocks.map((r, idx) => (
        <mesh
          key={`rock_${idx}`}
          position={r.pos}
          scale={r.scale}
          rotation={[0, r.rotY, 0]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#57534e" roughness={0.88} />
        </mesh>
      ))}
    </group>
  );
}
