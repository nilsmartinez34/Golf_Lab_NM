import React, { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sky, Cloud, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { Terrain } from './Terrain';
import { GolfBall } from './GolfBall';
import { AimGuide3D } from './3D/AimGuide3D';
import { getTerrainHeight } from '../utils/terrainHeight';

/**
 * Scène 3D Complète avec R3F & Drei (100% Open Source & Procédural)
 *
 * - Ciel physique <Sky />, nuages volumétriques <Cloud />, environnement IBL procédural <Lightformer />
 * - Terrain 3D continu sculpté et multi-texturé
 * - Guide de visée 3D (arc balistique / ligne de putt + anneau cible)
 * - 3 modes caméra fluides : 'follow' (derrière la balle), 'scout' (vue aérienne), 'green' (vue du green)
 */
export function GolfScene({
  holeData,
  ballPosition = [0, 0.025, 0],
  aimAngleDeg = 0,
  flightData = null,
  isFlying = false,
  onFlightComplete,
  weather = { windSpeedKmh: 12, windDirectionDeg: 35 },
  currentLie = 'tee',
  currentClubKey = 'Dr',
  shotType = 'normal',
  distanceToHole = 400,
  cameraMode = 'follow', // 'follow' | 'scout' | 'green'
}) {
  const controlsRef = useRef(null);
  const ballMeshRef = useRef(null);
  const desiredCamPos = useRef(new THREE.Vector3(0, 2, 4));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.2, 0));
  const { camera } = useThree();

  const ballGroundY = holeData
    ? getTerrainHeight(ballPosition[0], ballPosition[2], holeData)
    : ballPosition[1];

  // Calcul de la cible caméra selon le mode choisi
  useEffect(() => {
    if (isFlying) return;

    if (cameraMode === 'scout' && holeData) {
      const holeLen = holeData.distancesMeters?.championship || 400;
      const green = holeData.waypoints3D?.greenCenter || [0, 0, -holeLen];
      const midX = (ballPosition[0] + green[0]) * 0.5;
      const midZ = (ballPosition[2] + green[2]) * 0.5;
      desiredCamPos.current.set(midX + 45, Math.min(130, holeLen * 0.34), midZ + 65);
      desiredTarget.current.set(midX, 0, midZ - 15);
      return;
    }

    if (cameraMode === 'green' && holeData) {
      const pin = holeData.waypoints3D?.pinPosition || [0, 0, -400];
      const pinY = getTerrainHeight(pin[0], pin[2], holeData);
      desiredCamPos.current.set(pin[0] + 10, pinY + 9.5, pin[2] + 18);
      desiredTarget.current.set(pin[0], pinY + 0.5, pin[2]);
      return;
    }

    // Mode 'follow' par défaut : derrière la balle dans l'axe de visée
    const rad = aimAngleDeg * (Math.PI / 180);
    const sin = Math.sin(rad);
    const cos = Math.cos(rad);
    const dist = shotType === 'putt' ? 2.4 : 3.8;
    const height = shotType === 'putt' ? 1.05 : 1.45;

    desiredCamPos.current.set(
      ballPosition[0] - sin * dist,
      ballGroundY + height,
      ballPosition[2] + cos * dist
    );
    desiredTarget.current.set(
      ballPosition[0] + sin * 2.0,
      ballGroundY + 0.3,
      ballPosition[2] - cos * 2.0
    );
  }, [aimAngleDeg, ballPosition, ballGroundY, isFlying, cameraMode, holeData, shotType]);

  // Animation fluide de la caméra (interpolation amortie)
  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const lerpFactor = 1 - Math.exp(-delta * 6.5);

    if (isFlying && ballMeshRef.current) {
      const bPos = ballMeshRef.current.position;
      controlsRef.current.target.lerp(bPos, 0.14);

      const rad = aimAngleDeg * (Math.PI / 180);
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);

      const chaseX = bPos.x - sin * 7.8;
      const chaseY = Math.max(bPos.y + 2.8, ballGroundY + 3.2);
      const chaseZ = bPos.z + cos * 7.8;

      camera.position.lerp(new THREE.Vector3(chaseX, chaseY, chaseZ), 0.09);
      controlsRef.current.update();
    } else if (cameraMode !== 'follow' || controlsRef.current) {
      // Suivi doux sans bloquer OrbitControls si l'utilisateur orbite manuellement
      if (camera.position.distanceTo(desiredCamPos.current) > 0.05 && cameraMode === 'follow') {
        camera.position.lerp(desiredCamPos.current, lerpFactor);
        controlsRef.current.target.lerp(desiredTarget.current, lerpFactor);
        controlsRef.current.update();
      } else if (cameraMode !== 'follow' && camera.position.distanceTo(desiredCamPos.current) > 0.2) {
        camera.position.lerp(desiredCamPos.current, lerpFactor * 0.7);
        controlsRef.current.target.lerp(desiredTarget.current, lerpFactor * 0.7);
        controlsRef.current.update();
      }
    }
  });

  return (
    <>
      {/* 1. ATMOSPHÈRE, CIEL & REFLETS IBL PROCÉDURAUX */}
      <Sky
        distance={450000}
        sunPosition={[110, 95, 70]}
        turbidity={5.5}
        rayleigh={2.8}
        mieCoefficient={0.004}
        mieDirectionalG={0.82}
      />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#fff7ed"
          position={[40, 50, 30]}
          scale={[60, 30, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#bae6fd"
          position={[0, 40, -50]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={80}
        />
        <Lightformer
          form="rect"
          intensity={0.6}
          color="#365314"
          position={[0, -10, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[100, 100, 1]}
        />
      </Environment>

      {/* Nuages volumétriques */}
      <Cloud position={[-65, 85, -180]} speed={0.14} opacity={0.38} width={48} depth={20} segments={8} />
      <Cloud position={[75, 95, -340]} speed={0.18} opacity={0.32} width={54} depth={24} segments={10} />

      {/* Brume atmosphérique d'horizon */}
      <fog attach="fog" args={['#cfe9fb', 150, 950]} />

      {/* 2. ÉCLAIRAGE SOLAIRE ET OMBRES */}
      <directionalLight
        position={[110, 135, 75]}
        intensity={2.4}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={750}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-bias={-0.00035}
      />

      <ambientLight intensity={0.38} />
      <hemisphereLight args={['#bae6fd', '#244f20', 0.48]} position={[0, 60, 0]} />

      {/* 3. TERRAIN 3D SCULPTÉ & MULTI-TEXTURÉ */}
      <Terrain holeData={holeData} weather={weather} />

      {/* 4. GUIDE DE VISÉE 3D (ARC / PUTT + ANNEAU CIBLE) */}
      {!isFlying && (
        <AimGuide3D
          ballPosition={[ballPosition[0], ballGroundY + 0.025, ballPosition[2]]}
          aimAngleDeg={aimAngleDeg}
          currentClubKey={currentClubKey}
          shotType={shotType}
          distanceToHole={distanceToHole}
          holeData={holeData}
        />
      )}

      {/* 5. BALLE DE GOLF ALVÉOLÉE + TEE + TRACEUR TOPTRACER */}
      <GolfBall
        meshRef={ballMeshRef}
        currentPosition={ballPosition}
        currentLie={currentLie}
        holeData={holeData}
        flightData={flightData}
        onFlightComplete={onFlightComplete}
      />

      {/* 6. CONTRÔLE DE CAMÉRA */}
      <OrbitControls
        ref={controlsRef}
        target={ballPosition}
        makeDefault
        enableDamping
        dampingFactor={0.06}
        minDistance={0.5}
        maxDistance={650}
        maxPolarAngle={Math.PI / 2 - 0.03}
      />
    </>
  );
}
