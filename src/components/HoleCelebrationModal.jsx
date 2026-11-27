import React from 'react';

/**
 * Modale de Célébration de Fin de Trou (Balle rentrée)
 * 
 * Calcule la qualification du score selon le Par :
 * - Trou en un / Albatross (-3)
 * - Eagle (-2)
 * - Birdie (-1)
 * - Par (0)
 * - Bogey (+1)
 * - Double Bogey (+2)
 */
export function HoleCelebrationModal({
  hole,
  strokeCount,
  onNextHole,
  onOpenScorecard,
}) {
  const diff = strokeCount - hole.par;

  let title = 'PAR';
  let badgeColor = 'bg-emerald-500 text-slate-950';
  let subtitle = 'Un trou solide et bien négocié !';

  if (strokeCount === 1) {
    title = 'HOLE IN ONE ! 🎯';
    badgeColor = 'bg-amber-400 text-slate-950 animate-bounce';
    subtitle = 'Coup de maître légendaire ! Directement dans la boîte !';
  } else if (diff <= -3) {
    title = 'ALBATROSS ! 🦅🦅';
    badgeColor = 'bg-amber-400 text-slate-950';
    subtitle = 'Exploit rarissime sur ce trou !';
  } else if (diff === -2) {
    title = 'EAGLE ! 🦅';
    badgeColor = 'bg-amber-400 text-slate-950';
    subtitle = 'Deux coups sous le par, magnifique performance !';
  } else if (diff === -1) {
    title = 'BIRDIE ! 🐥';
    badgeColor = 'bg-rose-500 text-white';
    subtitle = 'Superbe birdie glissé au fond de la boîte !';
  } else if (diff === 0) {
    title = 'PAR';
    badgeColor = 'bg-emerald-500 text-slate-950';
    subtitle = 'Dans les règles de l\'art, score parfait !';
  } else if (diff === 1) {
    title = 'BOGEY';
    badgeColor = 'bg-blue-500 text-white';
    subtitle = 'Un petit coup de trop mais les dégâts sont limités.';
  } else {
    title = `+${diff} (${diff === 2 ? 'DOUBLE BOGEY' : 'TRIPLE+'})`;
    badgeColor = 'bg-slate-700 text-slate-200';
    subtitle = 'Trou difficile, place au suivant pour se refaire !';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in font-sans text-white">
      <div className="bg-slate-900 border border-white/20 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl flex flex-col items-center text-center gap-4">
        
        {/* BADGE DU SCORE */}
        <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${badgeColor} shadow-lg`}>
          Trou #{hole.holeNumber} Terminé
        </span>

        {/* GRAND TITRE DU SCORE */}
        <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
          {title}
        </h2>

        <p className="text-xs text-slate-300 max-w-xs">{subtitle}</p>

        {/* BILAN CHIFFRÉ DU TROU */}
        <div className="w-full bg-slate-950/70 p-4 rounded-2xl border border-white/10 grid grid-cols-3 gap-2 my-2">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Par</span>
            <span className="text-xl font-black text-white">{hole.par}</span>
          </div>
          <div className="flex flex-col border-x border-white/10">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Coups</span>
            <span className="text-xl font-black text-emerald-400">{strokeCount}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Diff</span>
            <span className={`text-xl font-black ${diff < 0 ? 'text-rose-400' : diff === 0 ? 'text-emerald-400' : 'text-blue-400'}`}>
              {diff === 0 ? 'E' : diff > 0 ? `+${diff}` : `${diff}`}
            </span>
          </div>
        </div>

        {/* BOUTONS D'ACTION */}
        <div className="w-full flex flex-col gap-2.5 pt-2">
          <button
            onClick={onNextHole}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3 rounded-xl transition-all active:scale-95 text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20"
          >
            {hole.holeNumber < 18 ? `Passer au Trou #${hole.holeNumber + 1} ➔` : 'Terminer le Parcours 🏆'}
          </button>

          <button
            onClick={onOpenScorecard}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl transition-all active:scale-95 text-xs uppercase tracking-wider border border-white/5"
          >
            Consulter la Carte de Score
          </button>
        </div>

      </div>
    </div>
  );
}
