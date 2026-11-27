# Golf Lab NM — Documentation Complète du Simulateur

Bienvenue dans la documentation technique et fonctionnelle de **Golf Lab NM**, un simulateur et jeu de golf web de nouvelle génération alliant :
- Un **moteur physique balistique de précision Trackman** (aérodynamique de Magnus, friction d'herbe, roulement et dispersion stochastique).
- Un **moteur graphique 3D moderne** sous **React**, **React Three Fiber (R3F)**, **Three.js** et **@react-three/drei**, optimisé pour tourner à **60/120 FPS**.
- Une interface utilisateur ergonomique sous **Tailwind CSS**.
- Un parcours complet de **18 trous de championnat (Par 72)** librement inspiré de **L'Albatros (Le Golf National, France)**.
- Deux modes de jeu complémentaires : **Mode Practice (Simulation 2D Trackman)** et **Mode Parcours 3D (Jeu complet avec Carte de Score)**.

---

## Sommaire de la Documentation

1. [Architecture Globale du Projet](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/documentation/architecture.md)
   *Structure des dossiers, stack technologique, cycle de vie, découplage physique/graphique et flux de données.*

2. [Moteur Physique Balistique & Télémétrique](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/documentation/moteur_physique.md)
   *Formules balistiques, modèle de Magnus, traînée, Reynolds, vent, frottement au sol, modèle stochastique d'incertitude (>85%), équations du Putt (100% = 20m) et du Chipping.*

3. [Moteur Graphique 3D (R3F & Three.js)](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/documentation/moteur_graphique.md)
   *Rendu Three.js/Drei, boucle d'animation `useFrame` découplée à 60 FPS, génération procédurale du terrain organique, lacs, bunkers, arbres 3D, traceur TV Toptracer `<Trail />` et Chase Camera.*

4. [Mode Practice & Simulation (2D Trackman Lab)](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/documentation/mode_practice.md)
   *Laboratoire d'entraînement, analyse du Grand Jeu (Swing 2D), Chipping (profil de trajectoire) et Putting (grilles de pente), télémétrie complète et architecture hybride iframe.*

5. [Mode Parcours 3D & Gameplay](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/documentation/mode_jeu.md)
   *Contrôleur de swing Slingshot tactile, façonnage des effets Draw/Fade, sélecteur de coup à l'approche (<50m), gestion des 18 trous, détection du lie, carte de score officielle et célébrations.*

---

## Démarrage Rapide

### Prérequis
- **Node.js** (v18+ ou v20/v22 recommandé)
- **npm** (v9+)

### Installation et Lancement
```powershell
# 1. Cloner ou ouvrir le dossier du projet
cd C:\Users\nm\Documents\Dev_NM\Golf_Lab_NM

# 2. Installer les dépendances
npm install

# 3. Lancer le serveur de développement local
npm run dev

# 4. Compiler pour la production
npm run build
```

Le serveur démarre instantanément sur `http://localhost:3000`.
