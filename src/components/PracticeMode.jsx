import React, { useEffect } from 'react';

/**
 * Mode Practice / Simulation (2D Authentique - Grand Jeu, Chip & Putt)
 * 
 * Réintègre le visuel 2D d'origine avec :
 * - Navigation par onglets : SWING (Grand Jeu 2D), CHIP (Chipping profil 2D), PUTT (Putting green 2D)
 * - Canvas 2D interactif avec trajectoires, apex, cible de chip et pentes de putt
 * - Télémétrie complète et contrôles d'impact originaux
 */
export function PracticeMode({ onReturnHome, onSwitchToGame }) {
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data === 'SWITCH_TO_GAME') {
        if (onSwitchToGame) onSwitchToGame();
        else if (onReturnHome) onReturnHome();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onReturnHome, onSwitchToGame]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 flex flex-col">
      {/* BARRE SUPÉRIEURE FLOTTANTE POUR RETOURNER À L'ACCUEIL / MODE JEU 3D */}
      <div className="absolute top-2.5 left-3 z-50 flex items-center gap-2 pointer-events-auto">
        <button
          onClick={onReturnHome}
          className="bg-slate-900/90 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-xl border border-white/20 shadow-xl flex items-center gap-1.5 text-xs uppercase tracking-wider backdrop-blur-md active:scale-95 transition-all"
        >
          <span>← Menu Accueil</span>
        </button>

        {onSwitchToGame && (
          <button
            onClick={onSwitchToGame}
            className="bg-emerald-600/90 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-xl border border-emerald-400/30 shadow-xl flex items-center gap-1.5 text-xs uppercase tracking-wider backdrop-blur-md active:scale-95 transition-all"
          >
            <span>⛳ Aller au Parcours 3D</span>
          </button>
        )}
      </div>

      {/* IFRAME CHARGEANT LE MOTEUR 2D D'ORIGINE */}
      <iframe
        src="/practice.html"
        className="w-full h-full border-0 flex-1"
        title="Golf Lab 2D Practice"
      />
    </div>
  );
}
