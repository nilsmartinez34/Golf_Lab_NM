import React, { useState } from 'react';

/**
 * HUD Ergonomique & Moderne (Coins dégagés, centre 100% libre pour le swing)
 * 
 * - Sélecteur de type de coup à l'approche (< 50m) : NORMAL, CHIP, PUTT
 * - Jauge de puissance agrandie avec échelle claire (Putt : 100% = 20m)
 * - Alerte visuelle intense d'incertitude aux puissances élevées (> 85%)
 * - Accès Scorecard 18 trous & Carnet de parcours
 */
export function HUD({
  currentHole,
  totalHolesCount = 18,
  onSelectHoleNumber,
  currentClubKey = 'Dr',
  onSelectClub,
  golfBag,
  distanceToHole = 500,
  strokeCount = 1,
  totalScoreDiff = 0,
  totalStrokesPlayed = 0,
  windSpeed = 10,
  windDirection = 0,
  aimAngleDeg = 0,
  onAimChange,
  lastShotResult = null,
  onContinueNextShot,
  onReTee,
  onReturnHome,
  onOpenScorecard,
  powerPercent = 0,
  currentLie = 'tee',
  shotType = 'normal', // 'normal' | 'chip' | 'putt'
  onSelectShotType,
  cameraMode = 'follow',
  onToggleCameraMode,
  onGimme,
}) {
  const [showClubDrawer, setShowClubDrawer] = useState(false);
  const [showHoleSelect, setShowHoleSelect] = useState(false);
  const [showAdvice, setShowAdvice] = useState(false);

  const currentClub = (golfBag && golfBag[currentClubKey]) || {
    name: 'Driver 1W',
    loft: 10.5,
    standardSpeedMph: 105,
    estDistance: '230-260m'
  };

  const isOverhit = powerPercent > 85;

  const lieLabels = {
    tee: { text: 'Tee de départ', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    fairway: { text: 'Fairway', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    green: { text: 'Sur le Green', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
    bunker: { text: 'Dans le Bunker (Sable)', color: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
    water: { text: 'Obstacle d\'Eau (+1 Pénalité)', color: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
    rough: { text: 'Rough Profond', color: 'bg-rose-500/20 text-rose-300 border-rose-500/40' }
  };

  const activeLie = lieLabels[currentLie] || lieLabels.fairway;

  // Calcul du texte explicatif d'échelle selon le coup
  const getScaleInfo = () => {
    if (shotType === 'putt') {
      const distEst = ((powerPercent / 100) * 20).toFixed(1);
      return `Putt : 100% = 20 m (Dose actuelle : ~${distEst} m)`;
    }
    if (shotType === 'chip') {
      const distEst = ((powerPercent / 100) * 35).toFixed(1);
      return `Chip : 100% = 35 m (Dose actuelle : ~${distEst} m)`;
    }
    return 'Plein Coup : 100% = Vitesse Max';
  };

  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 md:p-6 select-none font-sans text-white">
      
      {/* ================= HAUT DE L'ÉCRAN : MENU, SCORE LIVE, TROU, CARTE & VENT ================= */}
      <header className="flex justify-between items-start gap-2.5 w-full">
        
        {/* BLOC GAUCHE : ACCUEIL, INFOS TROU & SCORE LIVE */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={onReturnHome}
            className="bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md px-3 py-2.5 rounded-2xl border border-white/10 shadow-xl flex items-center gap-1.5 transition-all active:scale-95 text-slate-300 hover:text-white"
            title="Revenir à l'accueil"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </button>

          {/* Badge Trou & Sélecteur rapide */}
          <div className="relative">
            <div
              onClick={() => setShowHoleSelect(!showHoleSelect)}
              className="bg-slate-900/85 hover:bg-slate-800/90 cursor-pointer backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 shadow-xl flex items-center gap-3 transition-all"
            >
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase text-emerald-400">
                    Trou {currentHole?.holeNumber}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium truncate max-w-[100px] sm:max-w-[140px]">
                    • {currentHole?.name}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-black">PAR {currentHole?.par}</span>
                  <span className="text-[11px] text-slate-400">({currentHole?.distancesMeters?.championship}m)</span>
                </div>
              </div>

              <div className="h-6 w-px bg-white/15" />

              <div className="flex flex-col">
                <span className="text-[9px] text-slate-400 uppercase font-semibold">Coup</span>
                <span className="text-base font-black text-white">{strokeCount}</span>
              </div>
            </div>

            {/* Menu de sélection des 18 trous */}
            {showHoleSelect && (
              <div className="absolute top-14 left-0 bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-white/15 p-2.5 shadow-2xl grid grid-cols-6 gap-1.5 z-50 w-72 max-h-60 overflow-y-auto">
                {Array.from({ length: totalHolesCount }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      onSelectHoleNumber(n);
                      setShowHoleSelect(false);
                    }}
                    className={`py-1.5 rounded-xl text-xs font-bold transition-all ${
                      n === currentHole?.holeNumber
                        ? 'bg-emerald-500 text-slate-950 font-black'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    #{n}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Badge Score Live Global */}
          <div className="hidden sm:flex bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 shadow-xl flex-col">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Score Global</span>
            <div className="flex items-baseline gap-1">
              <span className={`text-sm font-black ${
                totalScoreDiff < 0 ? 'text-rose-400' : totalScoreDiff === 0 ? 'text-emerald-400' : 'text-blue-400'
              }`}>
                {totalStrokesPlayed > 0 ? (totalScoreDiff === 0 ? 'E' : totalScoreDiff > 0 ? `+${totalScoreDiff}` : `${totalScoreDiff}`) : 'E'}
              </span>
              <span className="text-[10px] text-slate-400">({totalStrokesPlayed} coups)</span>
            </div>
          </div>
        </div>

        {/* BLOC DROIT : CAMÉRA, SCORECARD, CONSEIL, VISÉE & VENT */}
        <div className="flex items-center gap-2 pointer-events-auto">

          {/* Bouton Vue Caméra (Balle / Survol / Green) */}
          {onToggleCameraMode && (
            <button
              onClick={onToggleCameraMode}
              className="bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 shadow-xl flex items-center gap-1.5 transition-all active:scale-95 text-xs font-bold text-cyan-300 hover:text-cyan-200"
              title="Changer de vue caméra"
            >
              <span>🎥</span>
              <span className="hidden md:inline uppercase tracking-wider text-[11px]">
                {cameraMode === 'follow' ? 'Vue Balle' : cameraMode === 'scout' ? 'Survol' : 'Green'}
              </span>
            </button>
          )}
          
          {/* Bouton Carte de Score */}
          <button
            onClick={onOpenScorecard}
            className="bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 shadow-xl flex items-center gap-1.5 transition-all active:scale-95 text-xs font-bold text-emerald-400 hover:text-emerald-300"
          >
            <span>📋</span>
            <span className="hidden md:inline uppercase tracking-wider text-[11px]">Scorecard</span>
          </button>

          {/* Bouton Conseil de Parcours */}
          {currentHole?.tacticalAdvice && (
            <div className="relative">
              <button
                onClick={() => setShowAdvice(!showAdvice)}
                className="bg-slate-900/85 hover:bg-slate-800 backdrop-blur-md px-2.5 py-2 rounded-2xl border border-white/10 shadow-xl text-xs font-bold text-amber-400"
                title="Conseil de parcours"
              >
                💡
              </button>
              {showAdvice && (
                <div className="absolute top-12 right-0 bg-slate-900/95 backdrop-blur-xl p-4 rounded-3xl border border-amber-400/30 shadow-2xl w-64 text-xs text-slate-200 z-50">
                  <div className="font-bold text-amber-400 mb-1 flex items-center gap-1">
                    <span>Carnet de Parcours</span>
                  </div>
                  <p className="leading-relaxed text-[11px] text-slate-300">{currentHole.tacticalAdvice}</p>
                </div>
              )}
            </div>
          )}

          {/* Réglage de visée fin */}
          <div className="bg-slate-900/85 backdrop-blur-md px-2 py-1.5 rounded-2xl border border-white/10 shadow-xl flex items-center gap-1">
            <button
              onClick={() => onAimChange(aimAngleDeg - 2)}
              className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 active:scale-90 transition-transform text-xs"
              title="Viser à gauche (-2°)"
            >
              ◀
            </button>
            <span className="text-xs font-mono font-bold px-1 min-w-[44px] text-center">
              {aimAngleDeg > 0 ? `+${aimAngleDeg.toFixed(1)}°` : `${aimAngleDeg.toFixed(1)}°`}
            </span>
            <button
              onClick={() => onAimChange(aimAngleDeg + 2)}
              className="w-7 h-7 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 active:scale-90 transition-transform text-xs"
              title="Viser à droite (+2°)"
            >
              ▶
            </button>
          </div>

          {/* Indicateur de Vent */}
          <div className="bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/10 shadow-xl flex items-center gap-2">
            <div className="flex flex-col items-end">
              <span className="text-[8px] font-bold tracking-widest text-slate-400 uppercase">Vent</span>
              <span className="text-xs font-black text-cyan-300">
                {windSpeed} <span className="text-[9px] font-normal text-slate-400">km/h</span>
              </span>
            </div>
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-cyan-400/30 flex items-center justify-center shadow-inner">
              <svg
                className="w-3.5 h-3.5 text-cyan-400 transition-transform duration-500"
                style={{ transform: `rotate(${windDirection}deg)` }}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z" />
              </svg>
            </div>
          </div>

        </div>

      </header>

      {/* ================= SÉLECTEUR DE TYPE DE COUP À L'APPROCHE (< 50m) ================= */}
      {distanceToHole <= 50 && (
        <div className="self-center flex flex-col items-center gap-2 pointer-events-auto">
          <div className="bg-slate-900/90 backdrop-blur-xl p-1.5 rounded-full border border-white/20 shadow-2xl flex items-center gap-1.5 animate-bounce-short">
            <button
              onClick={() => onSelectShotType('normal')}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                shotType === 'normal'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              Plein Coup
            </button>
            <button
              onClick={() => onSelectShotType('chip')}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                shotType === 'chip'
                  ? 'bg-amber-400 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              Chip
            </button>
            <button
              onClick={() => onSelectShotType('putt')}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition-all ${
                shotType === 'putt'
                  ? 'bg-cyan-400 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              Putt (Green)
            </button>
          </div>

          {/* Bouton Gimme (<= 3m du trou) */}
          {distanceToHole <= 3 && distanceToHole > 0.45 && onGimme && (
            <button
              onClick={onGimme}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-xl shadow-emerald-500/25 border border-white/40 transition-all active:scale-95 flex items-center gap-2"
            >
              <span>⛳</span>
              <span>Gimme ! ({distanceToHole}m — Valider le trou)</span>
            </button>
          )}
        </div>
      )}

      {/* ================= MODALE RÉSULTAT DU COUP ================= */}
      {lastShotResult && (
        <div className="self-center my-auto pointer-events-auto bg-slate-900/95 backdrop-blur-xl p-5 md:p-6 rounded-3xl border border-white/15 shadow-2xl max-w-sm w-full animate-fade-in flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-emerald-400">
                Données du Coup n°{lastShotResult.shotNumber || (strokeCount - 1)}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="bg-slate-800/80 p-2.5 rounded-2xl border border-white/5">
              <span className="text-[9px] font-semibold text-slate-400 uppercase">
                {lastShotResult.isPutt ? 'Roulement' : 'Carry (Vol)'}
              </span>
              <p className="text-lg font-black text-white">
                {lastShotResult.isPutt ? `${lastShotResult.totalDistance}m` : `${lastShotResult.carryDistance.toFixed(1)}m`}
              </p>
            </div>
            <div className="bg-slate-800/80 p-2.5 rounded-2xl border border-white/5">
              <span className="text-[9px] font-semibold text-emerald-400 uppercase">Distance Totale</span>
              <p className="text-lg font-black text-emerald-300">{lastShotResult.totalDistance.toFixed(1)} <span className="text-[10px] text-slate-400">m</span></p>
            </div>
            <div className="bg-slate-800/80 p-2.5 rounded-2xl border border-white/5">
              <span className="text-[9px] font-semibold text-slate-400 uppercase">Vitesse Balle</span>
              <p className="text-base font-bold text-white">{lastShotResult.ballSpeedMph.toFixed(1)} <span className="text-[10px] text-slate-400">mph</span></p>
            </div>
            <div className="bg-slate-800/80 p-2.5 rounded-2xl border border-white/5">
              <span className="text-[9px] font-semibold text-slate-400 uppercase">Déviation</span>
              <p className="text-base font-bold text-white">
                {Math.abs(lastShotResult.lateralDeviation).toFixed(1)}m {lastShotResult.lateralDeviation < 0 ? 'G' : 'D'}
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/30 rounded-2xl p-3 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">Reste à parcourir</span>
              <span className="text-xs text-slate-300">Distance jusqu'au trou</span>
            </div>
            <div className="text-xl font-black text-emerald-300">
              {distanceToHole} <span className="text-xs font-semibold text-slate-400">m</span>
            </div>
          </div>

          <button
            onClick={onContinueNextShot}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-2.5 rounded-xl transition-all active:scale-95 text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20"
          >
            Jouer le coup suivant (reste {distanceToHole}m)
          </button>

          {onReTee && (
            <button
              onClick={onReTee}
              className="text-[10px] text-slate-400 hover:text-rose-400 text-center transition-colors py-1"
            >
              ↺ Recommencer le trou depuis le départ (Re-tee)
            </button>
          )}
        </div>
      )}

      {/* ================= BAS DE L'ÉCRAN : JAUGE AGRANDIE & CLUBS (CENTRE 100% LIBRE) ================= */}
      <footer className="flex justify-between items-end gap-3 w-full pointer-events-none">
        
        {/* COIN INFÉRIEUR GAUCHE : SÉLECTEUR DE CLUB & LIE */}
        <div className="pointer-events-auto flex flex-col gap-2">
          
          {/* Badge du Lie */}
          <div className={`px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider w-fit backdrop-blur-md ${activeLie.color}`}>
            {activeLie.text}
          </div>

          <div className="relative">
            {/* Menu déroulant des clubs */}
            {showClubDrawer && (
              <div className="absolute bottom-16 left-0 bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-white/15 p-2.5 shadow-2xl grid grid-cols-4 gap-1.5 z-40 w-64">
                {['Dr', '3W', '5i', '7i', '9i', 'PW', 'SW', 'Put'].map((clubKey) => {
                  const isSelected = currentClubKey === clubKey;
                  const club = golfBag && golfBag[clubKey];
                  return (
                    <button
                      key={clubKey}
                      onClick={() => {
                        onSelectClub(clubKey);
                        setShowClubDrawer(false);
                      }}
                      className={`p-2 rounded-2xl border flex flex-col items-center gap-0.5 transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-black'
                          : 'bg-slate-800/80 border-white/5 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      <span className="text-xs font-bold">{clubKey}</span>
                      <span className="text-[9px] text-slate-400">{club ? `${club.loft}°` : ''}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Bouton Club Actif */}
            <div
              onClick={() => setShowClubDrawer(!showClubDrawer)}
              className="bg-slate-900/85 hover:bg-slate-800/95 cursor-pointer backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/10 shadow-xl flex items-center gap-3 transition-all"
            >
              <div className="flex flex-col">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Club Actif</span>
                <span className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  {currentClubKey} • {currentClub.loft}°
                </span>
              </div>

              <div className="w-7 h-7 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-emerald-400">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

        </div>

        {/* COIN INFÉRIEUR DROIT : JAUGE DE PUISSANCE AGRANDIE AVEC ÉCHELLE ET INCERTITUDE */}
        <div className="pointer-events-auto flex items-end gap-2.5">
          
          {/* JAUGE DE PUISSANCE AGRANDIE */}
          <div className={`bg-slate-900/90 backdrop-blur-xl p-3 rounded-3xl border shadow-2xl flex flex-col gap-1.5 w-64 sm:w-72 transition-all duration-200 ${
            isOverhit 
              ? 'border-rose-500/90 shadow-rose-500/30 ring-2 ring-rose-500/40 animate-pulse' 
              : 'border-white/15'
          }`}>
            
            {/* Ligne titre & % */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                  Puissance
                </span>
                {isOverhit && (
                  <span className="text-[9px] font-black uppercase tracking-wider bg-rose-500 text-white px-2 py-0.5 rounded-full animate-bounce">
                    ⚠️ Dispersion Max
                  </span>
                )}
              </div>

              <span className={`text-xl font-mono font-black ${
                isOverhit ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
              }`}>
                {powerPercent}%
              </span>
            </div>

            {/* Barre de puissance élargie et épaissie */}
            <div className="relative w-full h-5 bg-slate-950 rounded-xl overflow-hidden border border-slate-700/60 p-0.5 flex items-center">
              <div
                className={`h-full rounded-lg transition-all duration-75 ${
                  isOverhit
                    ? 'bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-600'
                    : 'bg-gradient-to-r from-emerald-500 via-yellow-400 to-emerald-400'
                }`}
                style={{ width: `${Math.min(100, (powerPercent / 110) * 100)}%` }}
              />

              {/* Ligne de seuil de risque à 85% */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-400/80 pointer-events-none"
                style={{ left: `${(85 / 110) * 100}%` }}
                title="Début de l'incertitude (85%)"
              />
            </div>

            {/* Texte d'échelle explicatif (Putt : 100% = 20m, Chip : 35m) */}
            <div className="flex justify-between items-center text-[10px] text-slate-400 px-0.5 font-medium">
              <span className="truncate">{getScaleInfo()}</span>
              {shotType === 'normal' && (
                <span className="text-rose-400 font-bold shrink-0">&gt;85% Risque</span>
              )}
            </div>

          </div>

          {/* Télémètre Distance au trou */}
          <div className="bg-slate-900/85 backdrop-blur-md px-3.5 py-3 rounded-2xl border border-white/10 shadow-xl flex flex-col items-center justify-center min-w-[85px]">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">Au Trou</span>
            <span className="text-base font-black text-white">
              {distanceToHole} <span className="text-[10px] font-semibold text-slate-400">m</span>
            </span>
          </div>

        </div>

      </footer>

    </div>
  );
}
