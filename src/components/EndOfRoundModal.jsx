import React from 'react';

/**
 * Modale de fin de partie (18 trous complétés)
 */
export function EndOfRoundModal({ holes, scores, onPlayAgain, onOpenScorecard, onReturnHome }) {
  const totalStrokes = Object.values(scores).reduce((a, b) => a + b, 0);
  const totalPar = holes.filter((h) => scores[h.holeNumber]).reduce((acc, h) => acc + h.par, 0);
  const diff = totalStrokes - totalPar;
  const diffLabel = diff === 0 ? 'E (Dans le Par)' : diff > 0 ? `+${diff}` : `${diff}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl p-7 max-w-md w-full shadow-2xl text-center text-white">
        <div className="text-4xl mb-3">🏆</div>
        <h2 className="text-2xl font-black tracking-tight mb-1">Partie Terminée !</h2>
        <p className="text-xs text-slate-400 mb-6">L'Albatros — Parcours Complet</p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-slate-800/70 rounded-2xl p-3 border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Total Coups</div>
            <div className="text-2xl font-black text-white">{totalStrokes}</div>
          </div>
          <div className="bg-slate-800/70 rounded-2xl p-3 border border-white/10">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Score vs Par</div>
            <div className={`text-2xl font-black ${diff <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {diffLabel}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={onOpenScorecard}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm transition-all"
          >
            Voir la Carte de Score
          </button>
          <button
            onClick={onPlayAgain}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition-all"
          >
            Nouvelle Partie
          </button>
          <button
            onClick={onReturnHome}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold transition-all"
          >
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  );
}
