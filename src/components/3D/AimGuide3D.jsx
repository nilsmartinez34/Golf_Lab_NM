import React, { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { getTerrainHeight } from '../../utils/terrainHeight';

// Portée estimée (carry + roll moyen) par club pour l'indicateur de visée 3D
const CLUB_ESTIMATED_RANGE_M = {
  Dr: 245,
  '3W': 218,
  '4i': 192,
  '5i': 178,
  '6i': 164,
  '7i': 150,
  '8i': 136,
  '9i': 122,
  PW: 108,
  SW: 85,
  LW: 68,
  Put: 12,
};

/**
 * Guide de visée 3D (Arc balistique ou ligne de putt + anneau d'atterrissage au sol)
 */
export function AimGuide3D({
  ballPosition,
  aimAngleDeg = 0,
  currentClubKey = 'Dr',
  shotType = 'normal',
  distanceToHole = 400,
  holeData,
}) {
  const rad = (aimAngleDeg * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);

  const targetDist = useMemo(() => {
    if (shotType === 'putt') return Math.min(20, Math.max(1.5, distanceToHole));
    if (shotType === 'chip') return Math.min(35, Math.max(4, distanceToHole));
    return CLUB_ESTIMATED_RANGE_M[currentClubKey] || 150;
  }, [shotType, currentClubKey, distanceToHole]);

  const { arcPoints, targetPos } = useMemo(() => {
    const pts = [];
    const steps = shotType === 'putt' ? 18 : 28;
    const apex = shotType === 'putt' ? 0.04 : shotType === 'chip' ? 2.4 : Math.min(24, targetDist * 0.11);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const d = targetDist * t;
      const x = ballPosition[0] + sinA * d;
      const z = ballPosition[2] - cosA * d;
      const groundY = holeData ? getTerrainHeight(x, z, holeData) : 0;

      if (shotType === 'putt') {
        pts.push([x, groundY + 0.035, z]);
      } else {
        const arcY = Math.sin(t * Math.PI) * apex;
        const startY = ballPosition[1];
        const endY = groundY;
        const baseY = startY + (endY - startY) * t;
        pts.push([x, Math.max(groundY + 0.04, baseY + arcY), z]);
      }
    }

    const tx = ballPosition[0] + sinA * targetDist;
    const tz = ballPosition[2] - cosA * targetDist;
    const ty = holeData ? getTerrainHeight(tx, tz, holeData) : 0;

    return { arcPoints: pts, targetPos: [tx, ty + 0.06, tz] };
  }, [ballPosition, sinA, cosA, targetDist, shotType, holeData]);

  const lineColor = shotType === 'putt' ? '#22d3ee' : shotType === 'chip' ? '#fbbf24' : '#34d399';

  return (
    <group>
      {/* Ligne / Arc de visée */}
      <Line
        points={arcPoints}
        color={lineColor}
        lineWidth={shotType === 'putt' ? 2.5 : 1.8}
        dashed
        dashSize={shotType === 'putt' ? 0.45 : 2.2}
        gapSize={shotType === 'putt' ? 0.25 : 1.4}
        transparent
        opacity={0.78}
      />

      {/* Anneau cible au sol */}
      <group position={targetPos}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[
              shotType === 'putt' ? 0.18 : 1.4,
              shotType === 'putt' ? 0.28 : 2.1,
              32,
            ]}
          />
          <meshBasicMaterial color={lineColor} transparent opacity={0.75} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[shotType === 'putt' ? 0.08 : 0.45, 24]} />
          <meshBasicMaterial color={lineColor} transparent opacity={0.45} />
        </mesh>
      </group>
    </group>
  );
}
