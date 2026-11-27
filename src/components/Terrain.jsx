import React, { useMemo, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import { Trees } from './3D/Trees';
import { WaterLake } from './3D/WaterLake';
import { BunkerMesh } from './3D/BunkerMesh';
import { FlagPin } from './3D/FlagPin';
import {
  getFairwayTexture,
  getGreenTexture,
  getRoughTextures,
  getSandTextures,
} from '../utils/proceduralTextures';
import { getTerrainHeight, getHoleWaypoints } from '../utils/terrainHeight';

const MAX_WAYPOINTS = 4;
const MAX_BUNKERS = 8;

/**
 * Terrain 3D Continu, Sculpté & Multi-Texturé (Style L'Albatros)
 *
 * - Maillage 3D continu haute résolution (élévation réelle du trou, cuvettes de bunkers, buttes de spectateurs)
 * - Blending SDF multi-textures en GLSL (Rough, Fairway rayé, Fringe, Green velouté, Sable de bunker)
 * - Zéro z-fighting, ombres PBR complètes, 100% procédural & open-source
 */
export function Terrain({ holeData, weather = { windSpeedKmh: 12, windDirectionDeg: 35 } }) {
  if (!holeData) return null;

  const { waypoints3D, greenSpecs, hazards = [], distancesMeters, topography } = holeData;
  const holeLength = distancesMeters?.championship || 400;

  const teePos = waypoints3D.teeChampionship || [0, 0, 0];
  const greenCenter = waypoints3D.greenCenter || [0, 0, -holeLength];
  const rawPin = waypoints3D.pinPosition || [greenCenter[0], greenCenter[1], greenCenter[2]];
  const pinY = getTerrainHeight(rawPin[0], rawPin[2], holeData);
  const pinPos = [rawPin[0], pinY, rawPin[2]];

  const greenRx = (greenSpecs?.widthMeters || 26) * 0.5;
  const greenRz = (greenSpecs?.depthMeters || 30) * 0.5;
  const fwHalf = (topography?.fairwayWidthAvgMeters || 28) * 0.5;

  const teeY = getTerrainHeight(teePos[0], teePos[2], holeData);

  // Textures procédurales en cache
  const textures = useMemo(() => {
    const fw = getFairwayTexture();
    const gr = getGreenTexture();
    const rg = getRoughTextures();
    const sd = getSandTextures();
    return { fw, gr, rgMap: rg.map, sdMap: sd.map };
  }, []);

  // Géométrie 3D continue centrée sur le trou
  const { geometry, centerX, centerZ } = useMemo(() => {
    const width = 260;
    const length = holeLength + 170;
    const cx = greenCenter[0] * 0.5;
    const cz = -holeLength * 0.5 - 10;

    const segX = 140;
    const segZ = 220;
    const geo = new THREE.PlaneGeometry(width, length, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      const wy = getTerrainHeight(wx, wz, holeData);
      pos.setXYZ(i, wx, wy, wz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    return { geometry: geo, centerX: cx, centerZ: cz };
  }, [holeData, holeLength, greenCenter]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  // Données uniformes pour le shader de splatting SDF
  const uniformsRef = useRef({
    uFairwayMap: { value: textures.fw },
    uGreenMap: { value: textures.gr },
    uRoughMap: { value: textures.rgMap },
    uSandMap: { value: textures.sdMap },
    uWaypoints: { value: Array.from({ length: MAX_WAYPOINTS }, () => new THREE.Vector2(0, 0)) },
    uNumWaypoints: { value: 2 },
    uFairwayHalfWidth: { value: 14 },
    uGreenCenter: { value: new THREE.Vector2(0, -400) },
    uGreenRadii: { value: new THREE.Vector2(13, 15) },
    uTeeCenter: { value: new THREE.Vector2(0, -2) },
    uBunkers: { value: Array.from({ length: MAX_BUNKERS }, () => new THREE.Vector4(0, 0, 1, 1)) },
    uNumBunkers: { value: 0 },
  });

  // Mettre à jour les uniformes quand le trou change
  useMemo(() => {
    const u = uniformsRef.current;
    const wps = getHoleWaypoints(holeData);
    u.uNumWaypoints.value = Math.min(MAX_WAYPOINTS, wps.length);
    for (let i = 0; i < MAX_WAYPOINTS; i++) {
      if (i < wps.length) {
        u.uWaypoints.value[i].set(wps[i][0], wps[i][2]);
      } else {
        u.uWaypoints.value[i].set(0, 0);
      }
    }
    u.uFairwayHalfWidth.value = fwHalf;
    u.uGreenCenter.value.set(greenCenter[0], greenCenter[2]);
    u.uGreenRadii.value.set(greenRx, greenRz);
    u.uTeeCenter.value.set(teePos[0], teePos[2] - 2.0);

    const bunkers = hazards.filter((h) => h.type === 'bunker' && h.center3D && h.dimensionsMeters);
    u.uNumBunkers.value = Math.min(MAX_BUNKERS, bunkers.length);
    for (let i = 0; i < MAX_BUNKERS; i++) {
      if (i < bunkers.length) {
        const b = bunkers[i];
        u.uBunkers.value[i].set(
          b.center3D[0],
          b.center3D[2],
          b.dimensionsMeters.width * 0.5,
          b.dimensionsMeters.length * 0.5
        );
      } else {
        u.uBunkers.value[i].set(0, 0, 1, 1);
      }
    }
  }, [holeData, fwHalf, greenCenter, greenRx, greenRz, teePos, hazards]);

  const handleBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformsRef.current);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWorldPos;
         uniform sampler2D uFairwayMap;
         uniform sampler2D uGreenMap;
         uniform sampler2D uRoughMap;
         uniform sampler2D uSandMap;
         uniform vec2 uWaypoints[${MAX_WAYPOINTS}];
         uniform int uNumWaypoints;
         uniform float uFairwayHalfWidth;
         uniform vec2 uGreenCenter;
         uniform vec2 uGreenRadii;
         uniform vec2 uTeeCenter;
         uniform vec4 uBunkers[${MAX_BUNKERS}];
         uniform int uNumBunkers;

         float segDistXZ(vec2 p, vec2 a, vec2 b) {
           vec2 pa = p - a;
           vec2 ba = b - a;
           float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
           return length(pa - ba * h);
         }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         vec2 pXZ = vWorldPos.xz;

         // Distance au fairway
         float fwDist = 9999.0;
         for (int i = 0; i < ${MAX_WAYPOINTS - 1}; i++) {
           if (i < uNumWaypoints - 1) {
             fwDist = min(fwDist, segDistXZ(pXZ, uWaypoints[i], uWaypoints[i + 1]));
           }
         }
         float fwMask = 1.0 - smoothstep(uFairwayHalfWidth - 1.5, uFairwayHalfWidth + 1.8, fwDist);

         // Distance au tee box
         float teeDist = length(pXZ - uTeeCenter);
         float teeMask = 1.0 - smoothstep(6.2, 7.6, teeDist);

         // Distance au green & fringe
         vec2 gDelta = (pXZ - uGreenCenter) / uGreenRadii;
         float gNorm = length(gDelta);
         float fringeMask = 1.0 - smoothstep(1.06, 1.18, gNorm);
         float greenMask = 1.0 - smoothstep(0.94, 1.02, gNorm);

         // Distance aux bunkers
         float bunkerMask = 0.0;
         for (int i = 0; i < ${MAX_BUNKERS}; i++) {
           if (i < uNumBunkers) {
             vec4 bk = uBunkers[i];
             vec2 bDelta = (pXZ - bk.xy) / bk.zw;
             float bNorm = length(bDelta);
             bunkerMask = max(bunkerMask, 1.0 - smoothstep(0.86, 1.02, bNorm));
           }
         }

         // Échantillonnage des textures procédurales en coordonnées monde
         vec3 colRough = texture2D(uRoughMap, pXZ * 0.08).rgb;
         vec3 colFairway = texture2D(uFairwayMap, pXZ * 0.06).rgb;
         vec3 colGreen = texture2D(uGreenMap, pXZ * 0.14).rgb;
         vec3 colSand = texture2D(uSandMap, pXZ * 0.12).rgb;

         // Mélange hiérarchique propre : Rough -> Fairway/Tee -> Fringe -> Green -> Bunker
         vec3 terrainCol = colRough;
         terrainCol = mix(terrainCol, colFairway, clamp(fwMask + teeMask, 0.0, 1.0));
         terrainCol = mix(terrainCol, colFairway * 1.06, fringeMask);
         terrainCol = mix(terrainCol, colGreen, greenMask);
         terrainCol = mix(terrainCol, colSand, bunkerMask);

         diffuseColor.rgb = terrainCol;`
      );
  };

  return (
    <group>
      {/* 1. MAILLAGE DE TERRAIN 3D CONTINU & MULTI-TEXTURÉ */}
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial
          roughness={0.82}
          metalness={0.02}
          onBeforeCompile={handleBeforeCompile}
          customProgramCacheKey={() => 'golf-terrain-splat-v1'}
        />
      </mesh>

      {/* 2. BOULES DE DÉPART SUR LE TEE BOX */}
      <group position={[teePos[0], teeY, teePos[2]]}>
        <mesh position={[-2.6, 0.08, 0]} castShadow>
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.1} />
        </mesh>
        <mesh position={[2.6, 0.08, 0]} castShadow>
          <sphereGeometry args={[0.11, 20, 20]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.1} />
        </mesh>
      </group>

      {/* 3. DRAPEAU & TROU ANIMÉ AU VENT */}
      <FlagPin
        position={pinPos}
        windSpeedKmh={weather?.windSpeedKmh ?? 12}
        windDirectionDeg={weather?.windDirectionDeg ?? 35}
      />

      {/* 4. LACS & DÉTAILS DE BUNKERS */}
      {hazards.map((h, idx) => {
        if (h.type === 'water') {
          return (
            <WaterLake
              key={`hazard_water_${idx}`}
              center3D={h.center3D}
              dimensions={h.dimensionsMeters}
            />
          );
        }
        if (h.type === 'bunker') {
          return (
            <BunkerMesh
              key={`hazard_bunker_${idx}`}
              center3D={h.center3D}
              dimensions={h.dimensionsMeters}
              holeData={holeData}
            />
          );
        }
        return null;
      })}

      {/* 5. FORÊT 3D INSTANCIÉE */}
      <Trees holeData={holeData} holeLength={holeLength} />

      {/* 6. POTEAUX DE DISTANCE 3D (100m, 150m, 200m) ANCRÉS AU SOL */}
      {[100, 150, 200].map((dist) => {
        if (dist >= holeLength - 20) return null;
        const markerX = -fwHalf - 3.5;
        const markerZ = greenCenter[2] + dist;
        const markerY = getTerrainHeight(markerX, markerZ, holeData);
        return (
          <group key={`yardage_${dist}`} position={[markerX, markerY + 0.6, markerZ]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.075, 0.075, 1.2, 16]} />
              <meshStandardMaterial
                color={dist === 100 ? '#ef4444' : dist === 150 ? '#3b82f6' : '#f8fafc'}
                roughness={0.3}
              />
            </mesh>
            <Text
              position={[0, 0.85, 0]}
              rotation={[0, Math.PI / 2, 0]}
              fontSize={0.42}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.03}
              outlineColor="#0f172a"
            >
              {`${dist}m`}
            </Text>
          </group>
        );
      })}
    </group>
  );
}
