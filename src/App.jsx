import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { HomePage } from './components/HomePage';
import { PracticeMode } from './components/PracticeMode';
import { GolfScene } from './components/GolfScene';
import { HUD } from './components/HUD';
import { SwingController } from './components/SwingController';
import { ScorecardModal } from './components/ScorecardModal';
import { HoleCelebrationModal } from './components/HoleCelebrationModal';
import { EndOfRoundModal } from './components/EndOfRoundModal';
import { HoleMinimap } from './components/HoleMinimap';
import * as THREE from 'three';
import PhysicsEngine, { GOLF_BAG } from './physics/PhysicsEngine';
import courseData from './Parcours/Nils_Golf_Club.json';
import { getSurfaceType, getTerrainHeight } from './utils/terrainHeight';

// ── Persistence localStorage ─────────────────────────────────────────────────
const LS_KEY = 'golf_lab_nm_scores';
function loadScores() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch { return {}; }
}
function saveScores(s) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch {}
}

/**
 * Application Principale Golf Lab NM - Simulateur 18 Trous Complet
 */
export default function App() {
  const [currentMode, setCurrentMode] = useState('home'); // 'home' | 'game' | 'practice'

  // ================= DONNÉES DU PARCOURS (18 TROUS) =================
  const holes = useMemo(() => courseData.holes || [], []);
  const [currentHoleIndex, setCurrentHoleIndex] = useState(0);
  const currentHole = holes[currentHoleIndex] || holes[0];

  // ================= SCORECARD & PROGRESSION =================
  const [scores, setScores] = useState(() => loadScores());
  const [showScorecard, setShowScorecard] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showEndOfRound, setShowEndOfRound] = useState(false);
  const [cameraMode, setCameraMode] = useState('follow'); // 'follow' | 'scout' | 'green'

  useEffect(() => {
    saveScores(scores);
  }, [scores]);

  // Position initiale du trou actuel
  const teePosition = currentHole.waypoints3D.teeChampionship || [0, 0, 0];
  const pinPosition = currentHole.waypoints3D.pinPosition || [0, 0, -currentHole.distancesMeters.championship];

  // ================= ÉTATS DU TROU EN COURS =================
  const [ballPosition, setBallPosition] = useState(teePosition);
  const [currentClubKey, setCurrentClubKey] = useState(currentHole.par === 3 ? '5i' : 'Dr');
  const [aimAngleDeg, setAimAngleDeg] = useState(0);
  const [strokeCount, setStrokeCount] = useState(1);
  const [distanceToHole, setDistanceToHole] = useState(currentHole.distancesMeters.championship);
  const [currentLie, setCurrentLie] = useState('tee'); // 'tee' | 'fairway' | 'green' | 'bunker' | 'rough'
  const [shotType, setShotType] = useState('normal'); // 'normal' | 'chip' | 'putt'

  // Météo réaliste
  const [weather] = useState({
    windSpeedKmh: 12,
    windDirectionDeg: 35,
    temperatureC: 21,
    altitudeM: 60,
  });

  // États du vol balistique
  const [isFlying, setIsFlying] = useState(false);
  const [flightData, setFlightData] = useState(null);
  const [lastShotResult, setLastShotResult] = useState(null);
  const [livePowerPercent, setLivePowerPercent] = useState(0);

  // Calcule la distance au drapeau
  const calculateDistanceToPin = useCallback((pos) => {
    const dx = pinPosition[0] - pos[0];
    const dz = pinPosition[2] - pos[2];
    return Math.round(Math.hypot(dx, dz));
  }, [pinPosition]);

  // Détecte la surface sur laquelle la balle est tombée (Lie)
  const detectLie = useCallback((pos, distToPin) => {
    const surf = getSurfaceType(pos[0], pos[2], currentHole);
    if (surf === 'water') return 'water';
    if (surf === 'bunker') return 'bunker';
    if (surf === 'green' || surf === 'fringe' || distToPin <= 15) return 'green';
    if (surf === 'tee') return 'tee';
    if (surf === 'fairway') return 'fairway';
    return 'rough';
  }, [currentHole]);

  // Changement de type de coup (Normal, Chip, Putt)
  const handleSelectShotType = useCallback((type) => {
    setShotType(type);
    if (type === 'putt') {
      setCurrentClubKey('Put');
    } else if (type === 'chip') {
      setCurrentClubKey('SW');
    } else {
      if (currentClubKey === 'Put') setCurrentClubKey('9i');
    }
  }, [currentClubKey]);

  // Passage à un trou spécifique
  const jumpToHole = useCallback((holeNumber) => {
    const idx = holes.findIndex((h) => h.holeNumber === holeNumber);
    if (idx === -1) return;

    const targetHole = holes[idx];
    setCurrentHoleIndex(idx);
    const newTee = targetHole.waypoints3D.teeChampionship || [0, 0, 0];
    setBallPosition(newTee);
    setDistanceToHole(targetHole.distancesMeters.championship);
    setStrokeCount(1);
    setCurrentClubKey(targetHole.par === 3 ? '5i' : 'Dr');
    setAimAngleDeg(0);
    setCurrentLie('tee');
    setShotType('normal');
    setLastShotResult(null);
    setFlightData(null);
    setIsFlying(false);
    setShowCelebration(false);
  }, [holes]);

  // Déclenchement du tir (Slingshot) avec calculs adaptés (Putt, Chip ou Plein coup)
  const handleExecuteShot = useCallback(({ powerPercent, pathDeg, faceDeg }) => {
    setIsFlying(true);
    setLastShotResult(null);

    // =========================================================================
    // 1. CAS DU PUTTING (Accessible : 100% de puissance = 20 mètres linéaires)
    // =========================================================================
    if (shotType === 'putt') {
      const putDistance = Math.max(0.2, (powerPercent / 100) * 20.0);
      
      // Léger push/pull si surpuissance > 85%
      let putBreak = faceDeg * 0.04;
      if (powerPercent > 85) {
        const err = ((Math.random() * 2) - 1) * 0.08 * ((powerPercent - 85) / 25);
        putBreak += err;
      }

      const rollSteps = 45;
      const path = [];
      for (let i = 0; i <= rollSteps; i++) {
        const t = i / rollSteps;
        const progress = 1 - Math.pow(1 - t, 2.2);
        path.push({
          x: putDistance * progress,
          y: putBreak * progress * putDistance,
          z: 0.0,
          t: t * 2.2,
        });
      }

      setFlightData({
        path,
        aimAngleDeg,
        resultMetrics: {
          carryDistance: 0,
          totalDistance: parseFloat(putDistance.toFixed(1)),
          lateralDeviation: parseFloat((putBreak * putDistance).toFixed(1)),
          ballSpeedMph: (powerPercent / 100) * 14.0,
          maxHeight: 0,
          isPutt: true,
        },
        origin: [...ballPosition],
        totalDistance: parseFloat(putDistance.toFixed(1)),
        carryDistance: 0,
        lateralDeviation: parseFloat((putBreak * putDistance).toFixed(1)),
      });
      return;
    }

    // =========================================================================
    // 2. CAS DU CHIPPING (Approche levée courte : 100% = 35 mètres)
    // =========================================================================
    if (shotType === 'chip') {
      const chipTotal = Math.max(1.0, (powerPercent / 100) * 35.0);
      const carry = chipTotal * 0.55;
      const roll = chipTotal * 0.45;
      const chipApex = Math.min(3.5, chipTotal * 0.12);

      const path = [];
      // Phase aérienne (25 points)
      for (let i = 0; i <= 25; i++) {
        const t = i / 25;
        path.push({
          x: carry * t,
          y: (faceDeg * 0.06) * t,
          z: Math.sin(t * Math.PI) * chipApex,
          t: t * 1.2,
        });
      }
      // Phase de roulement au sol (25 points)
      for (let i = 1; i <= 25; i++) {
        const t = i / 25;
        const easeRoll = 1 - Math.pow(1 - t, 2.0);
        path.push({
          x: carry + (roll * easeRoll),
          y: (faceDeg * 0.06),
          z: 0.0,
          t: 1.2 + t * 1.0,
        });
      }

      setFlightData({
        path,
        aimAngleDeg,
        resultMetrics: {
          carryDistance: parseFloat(carry.toFixed(1)),
          totalDistance: parseFloat(chipTotal.toFixed(1)),
          lateralDeviation: parseFloat(((faceDeg * 0.06) * chipTotal).toFixed(1)),
          ballSpeedMph: (powerPercent / 100) * 38.0,
          maxHeight: parseFloat(chipApex.toFixed(1)),
          isChip: true,
        },
        origin: [...ballPosition],
        totalDistance: parseFloat(chipTotal.toFixed(1)),
        carryDistance: parseFloat(carry.toFixed(1)),
        lateralDeviation: parseFloat(((faceDeg * 0.06) * chipTotal).toFixed(1)),
      });
      return;
    }

    // =========================================================================
    // 3. CAS DU PLEIN COUP (Moteur balistique complet avec forte incertitude > 85%)
    // =========================================================================
    const club = GOLF_BAG[currentClubKey] || GOLF_BAG['Dr'];
    const standardSpeed = club.standardSpeedMph || 105;
    let targetSpeedMph = standardSpeed * (powerPercent / 100);

    let effectiveFaceDeg = faceDeg;
    let effectivePathDeg = pathDeg;

    // INCERTITUDE EXTRÊME AUX PUISSANCES ÉLEVÉES (> 85%)
    if (powerPercent > 85) {
      const riskFactor = Math.pow((powerPercent - 85) / 25, 1.35); // Croissance exponentielle
      const rnd1 = (Math.random() * 2) - 1;
      const rnd2 = (Math.random() * 2) - 1;
      const rnd3 = (Math.random() * 2) - 1;

      // Forte dispersion jusqu'à +/- 6.5° sur la face et +/- 7.0° sur le path à 110%
      effectiveFaceDeg += rnd1 * (6.5 * riskFactor);
      effectivePathDeg += rnd2 * (7.0 * riskFactor);
      targetSpeedMph *= (1 + rnd3 * (0.08 * riskFactor));
    }

    const input = {
      clubSpeedMph: targetSpeedMph,
      powerFactor: 1.0,
      efficiency: club.efficiency || 1.0,
      pathDeviationDeg: effectivePathDeg,
      clubFaceAngle: effectiveFaceDeg,
    };

    const launchParams = PhysicsEngine.calculateLaunchParams(input, club, club.attackAngle);
    const result = PhysicsEngine.simulateTrajectory(launchParams, weather);

    setFlightData({
      path: result.path,
      aimAngleDeg,
      resultMetrics: result,
      origin: [...ballPosition],
      totalDistance: result.totalDistance,
      carryDistance: result.carryDistance,
      lateralDeviation: result.lateralDeviation,
    });
  }, [shotType, currentClubKey, aimAngleDeg, weather, ballPosition]);

  // Fin du vol balistique
  const handleFlightComplete = useCallback((finalPos) => {
    setIsFlying(false);
    setCameraMode('follow');

    let resolvedPos = finalPos;
    const rawRemaining = calculateDistanceToPin(finalPos);
    let lie = detectLie(finalPos, rawRemaining);
    let penaltyStrokes = 0;

    // Gestion d'obstacle d'eau : +1 coup de pénalité et drop au sec avant l'eau
    if (lie === 'water') {
      penaltyStrokes = 1;
      const dropX = ballPosition[0] + (finalPos[0] - ballPosition[0]) * 0.45;
      const dropZ = ballPosition[2] + (finalPos[2] - ballPosition[2]) * 0.45;
      const dropY = getTerrainHeight(dropX, dropZ, currentHole) + 0.025;
      resolvedPos = [dropX, dropY, dropZ];
      lie = detectLie(resolvedPos, calculateDistanceToPin(resolvedPos));
    }

    setBallPosition(resolvedPos);
    const remaining = calculateDistanceToPin(resolvedPos);
    setDistanceToHole(remaining);
    setCurrentLie(lie);

    // Réaligne la visée vers le drapeau
    const dx = pinPosition[0] - resolvedPos[0];
    const dz = pinPosition[2] - resolvedPos[2];
    const newAimDeg = Math.atan2(dx, -dz) * (180 / Math.PI);
    setAimAngleDeg(newAimDeg);

    // Bascule automatique de mode selon la distance restante
    if (remaining <= 16 || lie === 'green') {
      setShotType('putt');
      setCurrentClubKey('Put');
    } else if (remaining <= 45) {
      setShotType('chip');
      setCurrentClubKey('SW');
    } else {
      setShotType('normal');
      if (remaining > 210) setCurrentClubKey('3W');
      else if (remaining > 175) setCurrentClubKey('5i');
      else if (remaining > 145) setCurrentClubKey('7i');
      else if (remaining > 115) setCurrentClubKey('9i');
      else setCurrentClubKey('SW');
    }

    // VÉRIFICATION SI LA BALLE EST DANS LA BOÎTE (≤ 0.45m du mât)
    if (remaining <= 0.45) {
      const finalScore = strokeCount;
      setScores((prev) => ({ ...prev, [currentHole.holeNumber]: finalScore }));
      setShowCelebration(true);
    } else {
      setStrokeCount((s) => s + 1 + penaltyStrokes);
      if (flightData && flightData.resultMetrics) {
        setLastShotResult({
          ...flightData.resultMetrics,
          remainingDistance: remaining,
          shotNumber: strokeCount,
          waterPenalty: penaltyStrokes > 0,
        });
      }
    }

    setLivePowerPercent(0);
  }, [calculateDistanceToPin, detectLie, pinPosition, strokeCount, currentHole, flightData, ballPosition]);

  const handleContinueNextShot = useCallback(() => {
    setLastShotResult(null);
    setFlightData(null);
    setIsFlying(false);
    setLivePowerPercent(0);
  }, []);

  const handleReTee = useCallback(() => {
    setBallPosition(teePosition);
    setDistanceToHole(currentHole.distancesMeters.championship);
    setStrokeCount(1);
    setCurrentClubKey(currentHole.par === 3 ? '5i' : 'Dr');
    setAimAngleDeg(0);
    setCurrentLie('tee');
    setShotType('normal');
    setLastShotResult(null);
    setFlightData(null);
    setIsFlying(false);
    setLivePowerPercent(0);
  }, [teePosition, currentHole]);

  const handleNextHole = useCallback(() => {
    setShowCelebration(false);
    if (currentHoleIndex < holes.length - 1) {
      jumpToHole(holes[currentHoleIndex + 1].holeNumber);
    } else {
      setShowEndOfRound(true);
    }
  }, [currentHoleIndex, holes, jumpToHole]);

  const handleToggleCameraMode = useCallback(() => {
    setCameraMode((prev) => (prev === 'follow' ? 'scout' : prev === 'scout' ? 'green' : 'follow'));
  }, []);

  // Gimme : concède le putt si la balle est à <= 3m du trou (le coup en cours compte comme rentré)
  const handleGimme = useCallback(() => {
    if (distanceToHole > 3 || isFlying) return;
    setLastShotResult(null);
    setFlightData(null);
    setScores((prev) => ({ ...prev, [currentHole.holeNumber]: strokeCount }));
    setShowCelebration(true);
  }, [distanceToHole, isFlying, currentHole.holeNumber, strokeCount]);

  const totalStrokesPlayed = Object.values(scores).reduce((a, b) => a + b, 0);
  const totalParPlayed = holes.filter((h) => scores[h.holeNumber]).reduce((acc, h) => acc + h.par, 0);
  const totalScoreDiff = totalStrokesPlayed - totalParPlayed;

  // ================= ROUTAGE =================
  if (currentMode === 'home') {
    return <HomePage onSelectMode={setCurrentMode} />;
  }

  if (currentMode === 'practice') {
    return (
      <PracticeMode
        onReturnHome={() => setCurrentMode('home')}
        onSwitchToGame={() => setCurrentMode('game')}
      />
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      
      {/* 1. HUD DU JOUEUR */}
      <HUD
        currentHole={currentHole}
        totalHolesCount={holes.length}
        onSelectHoleNumber={jumpToHole}
        currentClubKey={currentClubKey}
        onSelectClub={setCurrentClubKey}
        golfBag={GOLF_BAG}
        distanceToHole={distanceToHole}
        strokeCount={strokeCount}
        totalScoreDiff={totalScoreDiff}
        totalStrokesPlayed={totalStrokesPlayed}
        windSpeed={weather.windSpeedKmh}
        windDirection={weather.windDirectionDeg}
        aimAngleDeg={aimAngleDeg}
        onAimChange={setAimAngleDeg}
        lastShotResult={lastShotResult}
        onContinueNextShot={handleContinueNextShot}
        onReTee={handleReTee}
        onReturnHome={() => setCurrentMode('home')}
        onOpenScorecard={() => setShowScorecard(true)}
        powerPercent={livePowerPercent}
        currentLie={currentLie}
        shotType={shotType}
        onSelectShotType={handleSelectShotType}
        cameraMode={cameraMode}
        onToggleCameraMode={handleToggleCameraMode}
        onGimme={handleGimme}
      />

      {/* 1b. MINIMAP TACTIQUE DU TROU */}
      <HoleMinimap
        holeData={currentHole}
        ballPosition={ballPosition}
        aimAngleDeg={aimAngleDeg}
      />

      {/* 2. CONTRÔLEUR DE SWING INTERACTIF */}
      <SwingController
        isFlying={isFlying}
        aimAngleDeg={aimAngleDeg}
        onAimChange={setAimAngleDeg}
        onExecuteShot={handleExecuteShot}
        onLivePowerChange={setLivePowerPercent}
      />

      {/* 3. MODALE CARTE DE SCORE */}
      {showScorecard && (
        <ScorecardModal
          holes={holes}
          scores={scores}
          currentHoleNumber={currentHole.holeNumber}
          onSelectHole={jumpToHole}
          onClose={() => setShowScorecard(false)}
        />
      )}

      {/* 4. MODALE DE CÉLÉBRATION */}
      {showCelebration && (
        <HoleCelebrationModal
          hole={currentHole}
          strokeCount={strokeCount}
          onNextHole={handleNextHole}
          onOpenScorecard={() => {
            setShowCelebration(false);
            setShowScorecard(true);
          }}
        />
      )}

      {/* 4b. MODALE FIN DE PARTIE */}
      {showEndOfRound && (
        <EndOfRoundModal
          holes={holes}
          scores={scores}
          onPlayAgain={() => {
            setScores({});
            setShowEndOfRound(false);
            jumpToHole(1);
          }}
          onOpenScorecard={() => {
            setShowEndOfRound(false);
            setShowScorecard(true);
          }}
          onReturnHome={() => {
            setShowEndOfRound(false);
            setCurrentMode('home');
          }}
        />
      )}

      {/* 5. MOTEUR 3D REACT THREE FIBER */}
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{
          position: [0, 1.4, 3.5],
          fov: 50,
          near: 0.05,
          far: 2200,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <GolfScene
          holeData={currentHole}
          ballPosition={ballPosition}
          aimAngleDeg={aimAngleDeg}
          flightData={flightData}
          isFlying={isFlying}
          onFlightComplete={handleFlightComplete}
          weather={weather}
          currentLie={currentLie}
          currentClubKey={currentClubKey}
          shotType={shotType}
          distanceToHole={distanceToHole}
          cameraMode={cameraMode}
        />
      </Canvas>
    </div>
  );
}
