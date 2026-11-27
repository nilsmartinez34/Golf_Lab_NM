import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { getBarkTexture, getFoliageTexture } from '../../utils/proceduralTextures';
import { getTerrainHeight, getSurfaceType, getFairwayInfo } from '../../utils/terrainHeight';

/**
 * Forêt 3D Ultra-Fluide (InstancedMesh : ~5 draw calls pour 100+ arbres texturés)
 *
 * - Évite automatiquement le fairway, le green, le tee et les obstacles d'eau/bunker
 * - Ancrage exact sur l'élévation 3D getTerrainHeight(x, z)
 * - Essences variées : Pins élancés et Feuillus/Chênes texturés
 */
export function Trees({ holeData, holeLength = 400 }) {
  const barkMap = useMemo(() => getBarkTexture(), []);
  const foliageMap = useMemo(() => getFoliageTexture(), []);

  const pineTrunkRef = useRef(null);
  const pineCone1Ref = useRef(null);
  const pineCone2Ref = useRef(null);
  const pineCone3Ref = useRef(null);

  const oakTrunkRef = useRef(null);
  const oakCanopy1Ref = useRef(null);
  const oakCanopy2Ref = useRef(null);

  const { pines, oaks } = useMemo(() => {
    const pineList = [];
    const oakList = [];

    const hash = (n) => {
      const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return s - Math.floor(s);
    };

    const fwHalf = (holeData?.topography?.fairwayWidthAvgMeters || 28) * 0.5;
    const green = holeData?.waypoints3D?.greenCenter || [0, 0, -holeLength];

    const tryAddTree = (x, z, seedVal) => {
      if (holeData) {
        const surf = getSurfaceType(x, z, holeData);
        if (surf !== 'rough') return;
        const { distToCenterline } = getFairwayInfo(x, z, holeData);
        if (distToCenterline < fwHalf + 8) return;
        if (Math.hypot(x - green[0], z - green[2]) < 26) return;
      }

      const y = holeData ? getTerrainHeight(x, z, holeData) : 0;
      const scale = 0.8 + hash(seedVal * 3.1) * 0.65;
      const rotY = hash(seedVal * 7.3) * Math.PI * 2;
      const isPine = hash(seedVal * 1.7) > 0.42;

      const entry = { x, y, z, scale, rotY, tint: hash(seedVal * 5.9) };
      if (isPine) pineList.push(entry);
      else oakList.push(entry);
    };

    // Allées gauche et droite le long du trou
    for (let z = 15; z < holeLength + 55; z += 14) {
      const rL = hash(z * 1.13);
      const rR = hash(z * 2.41);
      tryAddTree(-30 - rL * 42, -z, z * 1.1);
      tryAddTree(30 + rR * 42, -z, z * 2.3);

      // Deuxième rangée plus profonde
      if (z % 28 === 0) {
        tryAddTree(-52 - rL * 35, -z - 6, z * 3.7);
        tryAddTree(52 + rR * 35, -z + 6, z * 4.9);
      }
    }

    // Bosquet d'amphithéâtre derrière le green
    for (let i = -3; i <= 3; i++) {
      const gx = green[0] + i * 11 + (hash(i * 9.1) - 0.5) * 4;
      const gz = green[2] - 32 - hash(i * 4.2) * 18;
      tryAddTree(gx, gz, 900 + i * 17);
    }

    return { pines: pineList, oaks: oakList };
  }, [holeData, holeLength]);

  // Mise à jour des matrices d'instances
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // 1. PINS
    pines.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.3 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      pineTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 3.0 * t.scale, t.z);
      dummy.updateMatrix();
      pineCone1Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.4 * t.scale, t.z);
      dummy.updateMatrix();
      pineCone2Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.7 * t.scale, t.z);
      dummy.updateMatrix();
      pineCone3Ref.current?.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.36 + (t.tint - 0.5) * 0.05, 0.52, 0.22 + t.tint * 0.08);
      pineCone1Ref.current?.setColorAt(i, color);
      pineCone2Ref.current?.setColorAt(i, color);
      pineCone3Ref.current?.setColorAt(i, color);
    });

    [pineTrunkRef, pineCone1Ref, pineCone2Ref, pineCone3Ref].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
      }
    });

    // 2. FEUILLUS / CHÊNES
    oaks.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.5 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      oakTrunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 3.9 * t.scale, t.z);
      dummy.updateMatrix();
      oakCanopy1Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(
        t.x + Math.cos(t.rotY) * 0.9 * t.scale,
        t.y + 4.5 * t.scale,
        t.z + Math.sin(t.rotY) * 0.9 * t.scale
      );
      dummy.updateMatrix();
      oakCanopy2Ref.current?.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.30 + (t.tint - 0.5) * 0.08, 0.48, 0.28 + t.tint * 0.1);
      oakCanopy1Ref.current?.setColorAt(i, color);
      oakCanopy2Ref.current?.setColorAt(i, color);
    });

    [oakTrunkRef, oakCanopy1Ref, oakCanopy2Ref].forEach((ref) => {
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
      }
    });
  }, [pines, oaks]);

  return (
    <group>
      {/* PINS INSTANCIÉS */}
      {pines.length > 0 && (
        <group>
          <instancedMesh ref={pineTrunkRef} args={[null, null, pines.length]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.34, 2.6, 8]} />
            <meshStandardMaterial map={barkMap} roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={pineCone1Ref} args={[null, null, pines.length]} castShadow receiveShadow>
            <coneGeometry args={[2.1, 2.6, 9]} />
            <meshStandardMaterial map={foliageMap} roughness={0.82} />
          </instancedMesh>
          <instancedMesh ref={pineCone2Ref} args={[null, null, pines.length]} castShadow receiveShadow>
            <coneGeometry args={[1.65, 2.3, 9]} />
            <meshStandardMaterial map={foliageMap} roughness={0.82} />
          </instancedMesh>
          <instancedMesh ref={pineCone3Ref} args={[null, null, pines.length]} castShadow receiveShadow>
            <coneGeometry args={[1.1, 1.9, 9]} />
            <meshStandardMaterial map={foliageMap} roughness={0.8} />
          </instancedMesh>
        </group>
      )}

      {/* FEUILLUS / CHÊNES INSTANCIÉS */}
      {oaks.length > 0 && (
        <group>
          <instancedMesh ref={oakTrunkRef} args={[null, null, oaks.length]} castShadow receiveShadow>
            <cylinderGeometry args={[0.32, 0.48, 3.0, 8]} />
            <meshStandardMaterial map={barkMap} roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={oakCanopy1Ref} args={[null, null, oaks.length]} castShadow receiveShadow>
            <dodecahedronGeometry args={[2.45, 1]} />
            <meshStandardMaterial map={foliageMap} roughness={0.78} />
          </instancedMesh>
          <instancedMesh ref={oakCanopy2Ref} args={[null, null, oaks.length]} castShadow receiveShadow>
            <dodecahedronGeometry args={[1.65, 1]} />
            <meshStandardMaterial map={foliageMap} roughness={0.78} />
          </instancedMesh>
        </group>
      )}
    </group>
  );
}
