import React from 'react';

/**
 * Carte de Score Officielle 18 Trous (Scorecard)
 * 
 * - Affichage des 18 trous avec Par, HCP, Distances (Championship / Club)
 * - Découpage Aller (1-9, Par 36) et Retour (10-18, Par 36)
 * - Codes couleurs officiels du golf (Eagle = Jaune, Birdie = Rouge, Par = Vert, Bogey = Bleu, etc.)
 * - Possibilité de sauter directement sur n'importe quel trou pour le jouer
 */
export function ScorecardModal({
  holes = [],
  scores = {}, // { [holeNumber]: number }
  currentHoleNumber = 1,
  onSelectHole,
  onClose,
}) {
  // Calcul des sous-totaux
  const allerHoles = holes.slice(0, 9);
  const retourHoles = holes.slice(9, 18);

  const getScoreBadge = (par, score) => {
    if (!score) return <span className="text-slate-500 font-mono">-</span>;
    const diff = score - par;
    
    if (diff <= -2) {
      // Eagle ou mieux
      return (
        <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shadow-md shadow-amber-400/30 ring-2 ring-amber-300">
          {score}
        </span>
      );
    }
    if (diff === -1) {
      // Birdie
      return (
        <span className="w-6 h-6 rounded-full bg-rose-500 text-white font-black text-xs flex items-center justify-center shadow-md shadow-rose-500/30">
          {score}
        </span>
      );
    }
    if (diff === 0) {
      // Par
      return (
        <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-xs flex items-center justify-center">
          {score}
        </span>
      );
    }
    if (diff === 1) {
      // Bogey
      return (
        <span className="w-6 h-6 rounded-md bg-blue-500/30 text-blue-300 border border-blue-400/50 font-bold text-xs flex items-center justify-center">
          {score}
        </span>
      );
    }
    // Double Bogey ou pire
    return (
      <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-400 border border-slate-600 font-bold text-xs flex items-center justify-center">
        {score}
      </span>
    );
  };

  const calcTotal = (holeList) => {
    let parTot = 0;
    let distTot = 0;
    let strokesTot = 0;
    let playedCount = 0;

    holeList.forEach((h) => {
      parTot += h.par;
      distTot += h.distancesMeters.championship;
      if (scores[h.holeNumber]) {
        strokesTot += scores[h.holeNumber];
        playedCount++;
      }
    });

    return { parTot, distTot, strokesTot, playedCount };
  };

  const allerStats = calcTotal(allerHoles);
  const retourStats = calcTotal(retourHoles);
  const totalStrokes = allerStats.strokesTot + retourStats.strokesTot;
  const totalParPlayed = holes.filter((h) => scores[h.holeNumber]).reduce((acc, h) => acc + h.par, 0);
  const diffTotal = totalStrokes - totalParPlayed;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in font-sans text-white">
      <div className="bg-slate-900 border border-white/15 rounded-3xl p-5 md:p-7 max-w-4xl w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <h2 className="text-lg md:text-xl font-black uppercase tracking-wider text-white">
                Carte de Score Officielle
              </h2>
            </div>
            <p className="text-xs text-slate-400">L'Albatros • Le Golf National (Par 72)</p>
          </div>

          {/* BILAN DU SCORE LIVE */}
          <div className="flex items-center gap-3">
            <div className="bg-slate-800/80 px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase">Score Total :</span>
              <span className={`text-xl font-black ${
                diffTotal < 0 ? 'text-rose-400' : diffTotal === 0 ? 'text-emerald-400' : 'text-blue-400'
              }`}>
                {totalStrokes > 0 ? (diffTotal === 0 ? 'E (Par)' : diffTotal > 0 ? `+${diffTotal}` : `${diffTotal}`) : '-'}
              </span>
              <span className="text-xs text-slate-400 font-mono">({totalStrokes} coups)</span>
            </div>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition-all text-sm font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* CONTENU SCROLLABLE : TABLEAUX ALLER ET RETOUR */}
        <div className="overflow-y-auto space-y-5 pr-1">
          
          {/* 1. ALLER (Trous 1 à 9 - Par 36) */}
          <div className="bg-slate-950/60 rounded-2xl border border-white/5 overflow-hidden">
            <div className="px-4 py-2 bg-slate-800/50 border-b border-white/5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                ALLER (OUT) • PAR 36
              </span>
              <span className="text-[11px] text-slate-400">{allerStats.distTot} mètres</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold text-[11px]">
                    <th className="py-2.5 px-3 text-left">Trou</th>
                    <th className="py-2.5 px-2">Nom</th>
                    <th className="py-2.5 px-2">Dist</th>
                    <th className="py-2.5 px-2">HCP</th>
                    <th className="py-2.5 px-2">Par</th>
                    <th className="py-2.5 px-2">Score</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {allerHoles.map((h) => {
                    const isCurrent = h.holeNumber === currentHoleNumber;
                    return (
                      <tr key={h.holeNumber} className={isCurrent ? 'bg-emerald-500/10 font-bold' : 'hover:bg-white/[0.02]'}>
                        <td className="py-2 px-3 text-left flex items-center gap-1.5">
                          {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                          <span>#{h.holeNumber}</span>
                        </td>
                        <td className="py-2 px-2 text-slate-300 font-medium text-left">{h.name}</td>
                        <td className="py-2 px-2 font-mono text-slate-400">{h.distancesMeters.championship}m</td>
                        <td className="py-2 px-2 font-mono text-slate-400">{h.strokeIndex}</td>
                        <td className="py-2 px-2 font-black text-white">{h.par}</td>
                        <td className="py-2 px-2 flex justify-center">
                          {getScoreBadge(h.par, scores[h.holeNumber])}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => {
                              onSelectHole(h.holeNumber);
                              onClose();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                              isCurrent
                                ? 'bg-emerald-500 text-slate-950 font-black'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                            }`}
                          >
                            {isCurrent ? 'En cours' : 'Jouer'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Ligne Total Aller */}
                  <tr className="bg-slate-800/40 font-bold text-white border-t border-white/10">
                    <td className="py-2.5 px-3 text-left uppercase text-emerald-400">Total Aller</td>
                    <td></td>
                    <td className="py-2.5 px-2 font-mono text-slate-400">{allerStats.distTot}m</td>
                    <td></td>
                    <td className="py-2.5 px-2 font-black">{allerStats.parTot}</td>
                    <td className="py-2.5 px-2 font-black text-emerald-300">
                      {allerStats.playedCount > 0 ? allerStats.strokesTot : '-'}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. RETOUR (Trous 10 à 18 - Par 36) */}
          <div className="bg-slate-950/60 rounded-2xl border border-white/5 overflow-hidden">
            <div className="px-4 py-2 bg-slate-800/50 border-b border-white/5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-400">
                RETOUR (IN) • PAR 36
              </span>
              <span className="text-[11px] text-slate-400">{retourStats.distTot} mètres</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold text-[11px]">
                    <th className="py-2.5 px-3 text-left">Trou</th>
                    <th className="py-2.5 px-2">Nom</th>
                    <th className="py-2.5 px-2">Dist</th>
                    <th className="py-2.5 px-2">HCP</th>
                    <th className="py-2.5 px-2">Par</th>
                    <th className="py-2.5 px-2">Score</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {retourHoles.map((h) => {
                    const isCurrent = h.holeNumber === currentHoleNumber;
                    return (
                      <tr key={h.holeNumber} className={isCurrent ? 'bg-cyan-500/10 font-bold' : 'hover:bg-white/[0.02]'}>
                        <td className="py-2 px-3 text-left flex items-center gap-1.5">
                          {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                          <span>#{h.holeNumber}</span>
                        </td>
                        <td className="py-2 px-2 text-slate-300 font-medium text-left">{h.name}</td>
                        <td className="py-2 px-2 font-mono text-slate-400">{h.distancesMeters.championship}m</td>
                        <td className="py-2 px-2 font-mono text-slate-400">{h.strokeIndex}</td>
                        <td className="py-2 px-2 font-black text-white">{h.par}</td>
                        <td className="py-2 px-2 flex justify-center">
                          {getScoreBadge(h.par, scores[h.holeNumber])}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            onClick={() => {
                              onSelectHole(h.holeNumber);
                              onClose();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                              isCurrent
                                ? 'bg-cyan-500 text-slate-950 font-black'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                            }`}
                          >
                            {isCurrent ? 'En cours' : 'Jouer'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Ligne Total Retour */}
                  <tr className="bg-slate-800/40 font-bold text-white border-t border-white/10">
                    <td className="py-2.5 px-3 text-left uppercase text-cyan-400">Total Retour</td>
                    <td></td>
                    <td className="py-2.5 px-2 font-mono text-slate-400">{retourStats.distTot}m</td>
                    <td></td>
                    <td className="py-2.5 px-2 font-black">{retourStats.parTot}</td>
                    <td className="py-2.5 px-2 font-black text-cyan-300">
                      {retourStats.playedCount > 0 ? retourStats.strokesTot : '-'}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* FOOTER : LÉGENDE DES SCORES */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-300">Légende :</span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-400 inline-block" /> Eagle (-2)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-500 inline-block" /> Birdie (-1)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 inline-block" /> Par (0)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-md bg-blue-500/30 border border-blue-400/50 inline-block" /> Bogey (+1)
            </span>
          </div>

          <button
            onClick={onClose}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-5 py-2 rounded-xl transition-all active:scale-95 text-xs uppercase tracking-wider"
          >
            Fermer la Carte
          </button>
        </div>

      </div>
    </div>
  );
}
