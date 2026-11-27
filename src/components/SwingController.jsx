import React, { useState, useRef, useCallback } from 'react';

/**
 * Contrôleur de Swing Tactile / Souris (Mode Slingshot)
 * 
 * - Zone centrale basse entièrement libérée pour le swing (aucun indicateur bloquant)
 * - Glisser dans la zone supérieure : rotation de la visée / caméra
 * - Cliquer / tirer dans la zone inférieure : armement du coup
 * - Tirer vers l'arrière-gauche : Draw / Hook
 * - Tirer vers l'arrière-droit : Fade / Slice
 * - Puissance > 90% : Risque stochastique & alerte visuelle
 */
export function SwingController({
  isFlying,
  aimAngleDeg,
  onAimChange,
  onExecuteShot,
  onLivePowerChange,
}) {
  const containerRef = useRef(null);
  
  // État du geste de tirage
  const [isSlingshot, setIsSlingshot] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [dragCurrent, setDragCurrent] = useState({ x: 0, y: 0 });
  const [powerPercent, setPowerPercent] = useState(0);
  const [shotShape, setShotShape] = useState('STRAIGHT');
  const [pathDeg, setPathDeg] = useState(0);
  const [faceDeg, setFaceDeg] = useState(0);
  const [isExtremeRisk, setIsExtremeRisk] = useState(false);

  // État de la visée (zone haute)
  const isAimingRef = useRef(false);
  const lastPointerXRef = useRef(0);

  // Calcule les paramètres à partir du vecteur de tirage
  const updateDragMetrics = useCallback((dx, dy) => {
    // La puissance dépend de la distance de tirage vers l'arrière (vers le bas, dy > 0)
    const effectiveDy = Math.max(0, dy);
    const dragDist = Math.hypot(dx, effectiveDy);
    
    // 130px de tirage = 100% de puissance (plafond à 110%)
    const rawPower = Math.min(110, Math.round((dragDist / 130) * 100));
    setPowerPercent(rawPower);
    if (onLivePowerChange) onLivePowerChange(rawPower);

    // Inclinaison latérale :
    // Tirer à gauche (dx < 0) -> Draw
    // Tirer à droite (dx > 0) -> Fade
    const tilt = -dx;
    const calcPath = Math.max(-14, Math.min(14, tilt * 0.12));
    const calcFace = Math.max(-10, Math.min(10, tilt * 0.08));

    setPathDeg(calcPath);
    setFaceDeg(calcFace);

    if (Math.abs(calcPath) < 1.5 && Math.abs(calcFace) < 1.0) {
      setShotShape('STRAIGHT');
    } else if (tilt > 15) {
      setShotShape(tilt > 45 ? 'STRONG DRAW' : 'DRAW');
    } else if (tilt < -15) {
      setShotShape(tilt < -45 ? 'STRONG FADE' : 'FADE');
    } else {
      setShotShape('NEUTRE');
    }

    setIsExtremeRisk(rawPower > 90);
  }, [onLivePowerChange]);

  const handlePointerDown = (e) => {
    if (isFlying || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Si clic dans les 45% inférieurs : armement du coup
    if (y >= rect.height * 0.55) {
      setIsSlingshot(true);
      setDragStart({ x, y });
      setDragCurrent({ x, y });
      setPowerPercent(0);
      setIsExtremeRisk(false);
      if (onLivePowerChange) onLivePowerChange(0);
    } else {
      // Zone supérieure : rotation de la visée
      isAimingRef.current = true;
      lastPointerXRef.current = x;
    }
  };

  const handlePointerMove = (e) => {
    if (isFlying || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isSlingshot) {
      setDragCurrent({ x, y });
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      updateDragMetrics(dx, dy);
    } else if (isAimingRef.current) {
      const deltaX = x - lastPointerXRef.current;
      lastPointerXRef.current = x;
      onAimChange(aimAngleDeg - deltaX * 0.25);
    }
  };

  const handlePointerUp = () => {
    if (isSlingshot) {
      setIsSlingshot(false);
      const dx = dragCurrent.x - dragStart.x;
      const dy = dragCurrent.y - dragStart.y;

      if (dy > 18 && powerPercent >= 15) {
        onExecuteShot({
          powerPercent,
          pathDeg,
          faceDeg,
          aimAngleDeg,
          isOverhit: powerPercent > 90
        });
      }

      setPowerPercent(0);
      setIsExtremeRisk(false);
      if (onLivePowerChange) onLivePowerChange(0);
    }
    isAimingRef.current = false;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="absolute inset-0 z-20 touch-none select-none cursor-crosshair"
    >
      {/* 
        NOTE : Tous les indicateurs encombrants situés sous la balle ont été retirés 
        pour laisser la zone de swing parfaitement dégagée et visible.
      */}

      {/* OVERLAY DYNAMIQUE QUAND LE JOUEUR TIRE VERS L'ARRIÈRE */}
      {isSlingshot && (
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <defs>
            <linearGradient id="slingshotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="70%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Ligne élastique */}
          <line
            x1={dragStart.x}
            y1={dragStart.y}
            x2={dragCurrent.x}
            y2={dragCurrent.y}
            stroke={isExtremeRisk ? '#ef4444' : 'url(#slingshotGrad)'}
            strokeWidth={isExtremeRisk ? 5 : 3.5}
            strokeDasharray={isExtremeRisk ? "6,4" : "none"}
            filter="url(#glow)"
          />

          {/* Point d'origine */}
          <circle
            cx={dragStart.x}
            cy={dragStart.y}
            r="14"
            fill="#ffffff"
            opacity="0.25"
            stroke="#10b981"
            strokeWidth="2"
          />

          {/* Curseur de tirage */}
          <circle
            cx={dragCurrent.x}
            cy={dragCurrent.y}
            r={isExtremeRisk ? "18" : "14"}
            fill={isExtremeRisk ? "#ef4444" : "#10b981"}
            stroke="#ffffff"
            strokeWidth="2.5"
            filter="url(#glow)"
          />
        </svg>
      )}

      {/* BULLE D'INFOS FLOTTANTE SUIVANT LE CURSEUR PENDANT LE TIRAGE */}
      {isSlingshot && (
        <div
          className="absolute pointer-events-none -translate-x-1/2 -translate-y-20 bg-slate-900/95 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/20 shadow-2xl flex flex-col items-center gap-0.5"
          style={{ left: dragCurrent.x, top: dragCurrent.y }}
        >
          <div className="flex items-center gap-2">
            <span className={`text-base font-black ${isExtremeRisk ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
              {powerPercent}%
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-white">
              {shotShape}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-slate-300">
            <span>Path: {pathDeg > 0 ? `+${pathDeg.toFixed(1)}°` : `${pathDeg.toFixed(1)}°`}</span>
            <span>•</span>
            <span>Face: {faceDeg > 0 ? `+${faceDeg.toFixed(1)}°` : `${faceDeg.toFixed(1)}°`}</span>
          </div>

          {isExtremeRisk && (
            <div className="text-[9px] font-black text-rose-400 uppercase tracking-wider mt-0.5 animate-pulse">
              ⚠️ Risque Dispersion
            </div>
          )}
        </div>
      )}
    </div>
  );
}
