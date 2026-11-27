import React, { useRef, useEffect, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Trail } from '@react-three/drei';
import * as THREE from 'three';
import { getBallDimpleNormalMap } from '../utils/proceduralTextures';
import { getTerrainHeight, getSurfaceType } from '../utils/terrainHeight';

/**
 * Balle de Golf 3D Texturée (alvéoles/dimples) + Tee Peg + Traceur TV + Particules d'impact
 */
export function GolfBall({
  currentPosition = [0, 0.025, 0],
  currentLie = 'tee',
  holeData = null,
  flightData = null,
  onFlightComplete,
  meshRef,
}) {
  const localBallRef = useRef(null);
  const ballRef = meshRef || localBallRef;
  const dimpleNormal = useMemo(() => getBallDimpleNormalMap(), []);

  // Particules d'impact au sol
  const [burst, setBurst] = useState(null);
  const burstGroupRef = useRef(null);
  const burstParticles = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
      const spd = 1.4 + (i % 4) * 0.55;
      return {
        vx: Math.cos(a) * spd,
        vy: 1.8 + (i % 3) * 0.7,
        vz: Math.sin(a) * spd,
        size: 0.035 + (i % 3) * 0.015,
      };
    });
  }, []);

  const flightStateRef = useRef({
    active: false,
    path: [],
    frameIndex: 0,
    origin: [0, 0.025, 0],
    aimAngleRad: 0,
    speedMultiplier: 1.25,
    finalPos: [0, 0.025, 0],
  });

  // Synchronise la position au repos sur la hauteur exacte du terrain
  useEffect(() => {
    if (ballRef.current && !flightStateRef.current.active) {
      const groundY = holeData
        ? getTerrainHeight(currentPosition[0], currentPosition[2], holeData)
        : currentPosition[1] - 0.025;
      const teeOffset = currentLie === 'tee' ? 0.045 : 0.025;
      ballRef.current.position.set(currentPosition[0], groundY + teeOffset, currentPosition[2]);
    }
  }, [currentPosition, currentLie, holeData, ballRef]);

  useEffect(() => {
    if (flightData && flightData.path && flightData.path.length > 0) {
      const origin = flightData.origin ? [...flightData.origin] : [...currentPosition];
      const aimAngleRad = (flightData.aimAngleDeg || 0) * (Math.PI / 180);
      const sinAim = Math.sin(aimAngleRad);
      const cosAim = Math.cos(aimAngleRad);

      const fullPath = [...flightData.path];
      const lastFlightPt = fullPath[fullPath.length - 1];

      const totalDist = flightData.totalDistance || lastFlightPt.x;
      const carryDist = flightData.carryDistance || lastFlightPt.x;
      const rollDist = Math.max(0, totalDist - carryDist);
      const lateralDev =
        flightData.lateralDeviation !== undefined ? flightData.lateralDeviation : lastFlightPt.y;

      if (rollDist > 0) {
        const rollFrames = 28;
        for (let i = 1; i <= rollFrames; i++) {
          const t = i / rollFrames;
          const easeProgress = 1 - Math.pow(1 - t, 2);
          fullPath.push({
            x: lastFlightPt.x + rollDist * easeProgress,
            y: lateralDev,
            z: 0.0,
            t: lastFlightPt.t + t * 1.5,
          });
        }
      }

      const finalX = origin[0] + (totalDist * sinAim + lateralDev * cosAim);
      const finalZ = origin[2] + (-totalDist * cosAim + lateralDev * sinAim);
      const finalGroundY = holeData ? getTerrainHeight(finalX, finalZ, holeData) : 0;

      const finalPos = [finalX, finalGroundY + 0.025, finalZ];

      flightStateRef.current = {
        active: true,
        path: fullPath,
        frameIndex: 0,
        origin,
        aimAngleRad,
        speedMultiplier: 1.3,
        finalPos,
      };
      setBurst(null);
    }
  }, [flightData, currentPosition, holeData]);

  useFrame((_, delta) => {
    // Animation des particules d'impact
    if (burst && burstGroupRef.current) {
      const elapsed = (performance.now() - burst.startTime) / 1000;
      if (elapsed > 0.75) {
        setBurst(null);
      } else {
        burstGroupRef.current.children.forEach((child, idx) => {
          const p = burstParticles[idx];
          if (!p) return;
          child.position.set(
            p.vx * elapsed,
            Math.max(0, p.vy * elapsed - 4.9 * elapsed * elapsed),
            p.vz * elapsed
          );
          const s = Math.max(0.01, 1 - elapsed / 0.75);
          child.scale.setScalar(s);
        });
      }
    }

    if (!ballRef.current) return;
    const flight = flightStateRef.current;

    if (flight.active && flight.path.length > 0) {
      flight.frameIndex += Math.max(1, Math.round(delta * 60 * flight.speedMultiplier));

      if (flight.frameIndex < flight.path.length) {
        const pt = flight.path[flight.frameIndex];
        const forwardDist = pt.x;
        const lateralDist = pt.y;
        const altitude = Math.max(0, pt.z);

        const sinAim = Math.sin(flight.aimAngleRad);
        const cosAim = Math.cos(flight.aimAngleRad);

        const worldX = flight.origin[0] + (forwardDist * sinAim + lateralDist * cosAim);
        const worldZ = flight.origin[2] + (-forwardDist * cosAim + lateralDist * sinAim);
        const groundY = holeData ? getTerrainHeight(worldX, worldZ, holeData) : 0;
        const startGroundY = flight.origin[1];
        const worldY = Math.max(groundY + 0.025, startGroundY + altitude);

        ballRef.current.position.set(worldX, worldY, worldZ);
        ballRef.current.rotation.x -= 22 * delta;
        ballRef.current.rotation.z += 4 * delta;
      } else {
        flight.active = false;
        const finalPos = flight.finalPos;
        ballRef.current.position.set(finalPos[0], finalPos[1], finalPos[2]);

        // Déclencher un effet d'impact selon la surface
        const surf = holeData ? getSurfaceType(finalPos[0], finalPos[2], holeData) : 'fairway';
        const color =
          surf === 'water'
            ? '#7dd3fc'
            : surf === 'bunker'
              ? '#fde68a'
              : '#4ade80';
        setBurst({ pos: finalPos, color, startTime: performance.now() });

        if (onFlightComplete) {
          onFlightComplete(finalPos);
        }
      }
    }
  });

  const teeGroundY = holeData
    ? getTerrainHeight(currentPosition[0], currentPosition[2], holeData)
    : 0;

  return (
    <group>
      {/* Tee Peg visible au départ */}
      {currentLie === 'tee' && !flightStateRef.current.active && (
        <mesh position={[currentPosition[0], teeGroundY + 0.015, currentPosition[2]]} castShadow>
          <cylinderGeometry args={[0.008, 0.004, 0.045, 10]} />
          <meshStandardMaterial color="#f5d0a9" roughness={0.6} />
        </mesh>
      )}

      {/* Balle de golf alvéolée + Traceur Toptracer */}
      <Trail
        width={0.14}
        length={16}
        color="#38bdf8"
        attenuation={(t) => t * t}
      >
        <mesh ref={ballRef} position={currentPosition} castShadow receiveShadow>
          <sphereGeometry args={[0.025, 32, 32]} />
          <meshPhysicalMaterial
            color="#ffffff"
            roughness={0.22}
            metalness={0.02}
            clearcoat={0.85}
            clearcoatRoughness={0.12}
            normalMap={dimpleNormal}
            normalScale={new THREE.Vector2(0.45, 0.45)}
          />
        </mesh>
      </Trail>

      {/* Particules d'impact au sol */}
      {burst && (
        <group ref={burstGroupRef} position={burst.pos}>
          {burstParticles.map((p, idx) => (
            <mesh key={idx}>
              <sphereGeometry args={[p.size, 6, 6]} />
              <meshBasicMaterial color={burst.color} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
