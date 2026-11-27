import React from 'react';
import { getTerrainHeight } from '../../utils/terrainHeight';

/**
 * Détails 3D de Bunker (La cuvette & le sable texturé sont sculptés dans le maillage du Terrain).
 * Ajoute un râteau de bunker réaliste posé sur le rebord.
 */
export function BunkerMesh({
  center3D = [0, 0, -200],
  dimensions = { width: 12, length: 22, depth: 1.8 },
  holeData,
}) {
  const rakeX = center3D[0] + dimensions.width * 0.42;
  const rakeZ = center3D[2] + dimensions.length * 0.25;
  const rakeY = holeData ? getTerrainHeight(rakeX, rakeZ, holeData) : center3D[1];

  return (
    <group position={[rakeX, rakeY + 0.06, rakeZ]} rotation={[0, 0.6, 0]}>
      {/* Manche du râteau */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 1.4, 8]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Tête du râteau */}
      <mesh position={[0.7, 0, 0]} castShadow>
        <boxGeometry args={[0.04, 0.05, 0.42]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
    </group>
  );
}
