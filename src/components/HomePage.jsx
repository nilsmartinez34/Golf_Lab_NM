import React from 'react';

/**
 * Page d'Accueil - Sélection du Mode
 * Permet au joueur de choisir entre :
 * 1. Mode Jeu / Parcours (Sur le Par 5 500m avec mécanique de swing au doigt/souris)
 * 2. Mode Practice / Simulation (Laboratoire Trackman avec télémétrie complète et réglages précis)
 */
export function HomePage({ onSelectMode }) {
  return (
    <div className="relative w-screen h-screen flex flex-col justify-between p-6 md:p-12 bg-slate-950 text-white select-none overflow-hidden font-sans">
      
      {/* Arrière-plan stylisé avec dégradés d'ambiance */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-96 h-96 bg-cyan-600/20 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] bg-emerald-900/15 rounded-full blur-[160px]" />
        {/* Grille géométrique subtile */}
        <div 
          className="absolute inset-0 opacity-[0.03]" 
          style={{ 
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', 
            backgroundSize: '40px 40px' 
          }} 
        />
      </div>

      {/* HEADER : LOGO & TITRE */}
      <header className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="3" fill="currentColor" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 2v4m0 12v4M2 12h4m12 0h4" />
              </svg>
            </div>
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              GOLF LAB <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">NM 3D</span>
            </h1>
            <p className="text-xs text-slate-400 font-medium">Simulateur & Moteur Physique Trackman-Grade</p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 px-3.5 py-1.5 rounded-full border border-white/10">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Moteur 3D R3F Prêt</span>
        </div>
      </header>

      {/* ZONE CENTRALE : CARTES DE CHOIX DES MODES */}
      <main className="relative z-10 my-auto max-w-5xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 py-8">
        
        {/* CARTE 1 : MODE JEU / PARCOURS */}
        <div
          onClick={() => onSelectMode('game')}
          className="group relative cursor-pointer bg-slate-900/70 hover:bg-slate-900/90 rounded-3xl p-7 md:p-9 border border-white/10 hover:border-emerald-500/50 shadow-2xl transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all duration-500" />
          
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v18M5 5l14 4-14 4" />
                </svg>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Course 3D
              </span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white group-hover:text-emerald-400 transition-colors mb-3">
              Mode Parcours / Jeu
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Affrontez le trou test <strong>Par 5 (500m)</strong>. Prenez vos clubs, visez le fairway, et déclenchez vos swings grâce au geste de tirage tactile avec gestion du <strong>Draw, Fade et de l'incertitude</strong> à pleine puissance.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Système de swing slingshot (tirer en arrière pour armer)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Contrôle d'effets Draw / Fade par inclinaison latérale</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-amber-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span>Risque & dispersion stochastique au-delà de 90% de puissance</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-sm font-bold text-emerald-400 group-hover:translate-x-1 transition-transform">
            <span>Démarrer le Parcours</span>
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </div>
        </div>

        {/* CARTE 2 : MODE PRACTICE / SIMULATION */}
        <div
          onClick={() => onSelectMode('practice')}
          className="group relative cursor-pointer bg-slate-900/70 hover:bg-slate-900/90 rounded-3xl p-7 md:p-9 border border-white/10 hover:border-cyan-500/50 shadow-2xl transition-all duration-300 hover:scale-[1.02] flex flex-col justify-between"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all duration-500" />

          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Trackman Lab
              </span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black text-white group-hover:text-cyan-400 transition-colors mb-3">
              Practice & Simulation
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Laboratoire d'entraînement télémétrique. Ajustez manuellement tous les paramètres (vitesse de tête, angle d'attaque, angle de face, chemin de swing) et analysez les métriques balistiques exactes.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Télémétrie complète (Smash Factor, Carry, Spin Back & Side)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Sélection de l'ensemble du sac de golf (Driver au Wedge)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-4 h-4 text-cyan-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Aérodynamique réaliste (Effet Magnus & vent paramétrable)</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 pt-5 border-t border-white/10 flex items-center justify-between text-sm font-bold text-cyan-400 group-hover:translate-x-1 transition-transform">
            <span>Ouvrir le Laboratoire</span>
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </div>
        </div>

      </main>

      {/* FOOTER */}
      <footer className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 border-t border-white/5 pt-4">
        <span>© 2026 Golf Lab NM • Version R3F React v1.0</span>
        <div className="flex items-center gap-4">
          <span>Inspiré de L'Albatros • Le Golf National</span>
          <span>•</span>
          <span>Three.js + R3F + Tailwind</span>
        </div>
      </footer>

    </div>
  );
}
