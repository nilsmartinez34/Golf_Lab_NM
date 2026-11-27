# Architecture Globale du Projet

Ce document détaille l'architecture logicielle, l'organisation des répertoires, les technologies employées et le flux de données de **Golf Lab NM**.

---

## 1. Stack Technique

| Domaine | Technologie | Rôle & Justification |
| :--- | :--- | :--- |
| **Framework UI** | React 18 (`react`, `react-dom`) | Gestion déclarative des états de jeu, des modales et du routage applicatif. |
| **Moteur Graphique 3D** | Three.js (`three` r164) | Rendu WebGL bas niveau, géométries, matériaux, lumières et calculs vectoriels. |
| **Bridge 3D React** | React Three Fiber (`@react-three/fiber` v8) | Intégration déclarative de Three.js dans l'arbre de composants React. |
| **Utilitaires Graphiques** | `@react-three/drei` v9 | Ciel physique (`<Sky />`), nuages volumétriques (`<Cloud />`), traceur Toptracer (`<Trail />`), textes 3D (`<Text />`) et contrôles (`<OrbitControls />`). |
| **Style & HUD** | Tailwind CSS v3 + PostCSS | Conception réactive et moderne de l'interface superposée (HUD, cartes, modales) avec effets de flou (*backdrop-blur*) et typographie soignée. |
| **Bundler & Dev Server** | Vite 5 | Compilation ultra-rapide avec Hot Module Replacement (HMR) et builds Rollup optimisés. |
| **Moteur Physique** | JavaScript ES Module pur | Calculs d'équations différentielles balistiques, effet Magnus, traînée, roulement et dispersion. |

---

## 2. Arborescence du Projet

```text
Golf_Lab_NM/
├── documentation/                    # Documentation technique complète
│   ├── README.md                     # Index de la documentation
│   ├── architecture.md               # Architecture globale et flux
│   ├── moteur_physique.md            # Spécifications balistiques et formules
│   ├── moteur_graphique.md           # Rendu 3D, Three.js, shaders et Drei
│   ├── mode_practice.md              # Documentation du mode practice 2D
│   └── mode_jeu.md                   # Documentation du parcours 18 trous
├── src/
│   ├── 3D/                           # Sous-composants graphiques 3D
│   │   ├── BunkerMesh.jsx            # Bunkers de sable organiques arrondis
│   │   ├── Trees.jsx                 # Arbres 3D (pins et chênes) procéduraux
│   │   └── WaterLake.jsx             # Plans d'eau avec reflets et berges
│   ├── components/                   # Composants React principaux
│   │   ├── GolfBall.jsx              # Balle 3D animée via useFrame & <Trail />
│   │   ├── GolfScene.jsx             # Scène 3D (Ciel, Lumières, Terrain, Caméra)
│   │   ├── HoleCelebrationModal.jsx  # Modale de célébration (Birdie, Par, etc.)
│   │   ├── HomePage.jsx              # Écran d'accueil et sélection du mode
│   │   ├── HUD.jsx                   # HUD 2D superposé ergonomique
│   │   ├── PracticeMode.jsx          # Conteneur du mode practice 2D
│   │   ├── ScorecardModal.jsx        # Carte de score officielle 18 trous
│   │   ├── SwingController.jsx       # Contrôleur tactile/souris Slingshot
│   │   └── Terrain.jsx               # Générateur dynamique de trou de golf 3D
│   ├── Parcours/
│   │   └── Nils_Golf_Club.json       # Base de données complète des 18 trous
│   ├── physics/
│   │   └── PhysicsEngine.js          # Moteur physique complet exporté en ES Module
│   ├── html/                         # Fragments HTML historiques (Swing, Chip, Putt)
│   ├── App.jsx                       # Orchestrateur racine des états et des modes
│   ├── main.jsx                      # Point d'entrée React 18 ReactDOM.createRoot
│   └── index.css                     # Directives Tailwind CSS et styles globaux
├── js/                               # Scripts historiques du simulateur
│   ├── physics_ultimate.js           # Moteur physique initial
│   ├── swing_logic.js                # Logique du Grand Jeu 2D
│   ├── chip_logic.js                 # Logique du Chipping 2D
│   ├── putt_logic.js                 # Logique du Putting 2D
│   └── ui_manager.js                 # Rendu Canvas 2D et dashboards
├── scripts/                          # Scripts utilitaires de validation et tests
├── index.html                        # Point d'entrée web principal pour Vite
├── practice.html                     # Application autonome du Practice 2D
├── package.json                      # Dépendances et scripts de build
├── tailwind.config.js                # Configuration de Tailwind CSS
└── vite.config.js                    # Configuration du serveur et des plugins Vite
```

---

## 3. Découplage de Performance : React VDOM vs 60 FPS Three.js

L'une des contraintes fondamentales d'un jeu 3D en temps réel est de **maintenir un framerate inconditionnel à 60/120 FPS**.

### Problème classique dans React
Déclencher un `setState` à chaque frame de vol (60 fois par seconde) entraîne une réconciliation complète du Virtual DOM de React, entraînant des saccades, des pertes d'images (*frame drops*) et une surcharge du ramasse-miettes (*garbage collection*).

### Solution implémentée dans Golf Lab NM
1. **Mutation directe des références Three.js :**
   Dans le composant [GolfBall.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/GolfBall.jsx), l'interpolation temporelle des coordonnées est gérée dans la boucle native `useFrame` :
   ```javascript
   useFrame((state, delta) => {
     if (flight.active) {
       // Mutation directe sans re-render React !
       ballRef.current.position.set(worldX, worldY, worldZ);
       ballRef.current.rotation.x += 20 * delta;
     }
   });
   ```
2. **Notification asynchrone à l'arrêt :**
   React n'est notifié (`setState`) qu'une seule fois : lorsque la balle a fini son roulement et s'est stabilisée sur son lie d'arrêt, ou lors d'un tirage de jauge.

---

## 4. Flux de Données et Cycle de Vie d'un Coup

```mermaid
sequenceDiagram
    autonumber
    actor Joueur
    participant Swing as SwingController
    participant App as App.jsx
    participant Phys as PhysicsEngine
    participant Scene as GolfScene (Canvas R3F)
    participant Ball as GolfBall (useFrame)
    participant HUD as HUD (React)

    Joueur->>Swing: Pression tactile et tirage arrière (Slingshot)
    Swing->>HUD: Met à jour livePowerPercent (Jauge dynamique)
    Joueur->>Swing: Relâchement (pointerup)
    Swing->>App: handleExecuteShot({ powerPercent, pathDeg, faceDeg })
    App->>Phys: calculateLaunchParams() & simulateTrajectory()
    Phys-->>App: Retourne { path, carryDistance, totalDistance, lateralDev }
    App->>Scene: Injecte flightData et active isFlying=true
    Scene->>Ball: Lance l'animation de vol et de roulement
    loop Chaque frame (60 FPS)
        Ball->>Ball: ballRef.current.position.set(worldX, worldY, worldZ)
        Scene->>Scene: Chase Camera poursuit la balle (camera.position.lerp)
    end
    Ball-->>App: onFlightComplete(finalPos)
    App->>App: Met à jour ballPosition, distanceToHole et lie
    App->>HUD: Affiche la modale de résultat du coup (Carry, Total, Reste)
    Joueur->>HUD: Clic sur "Jouer le coup suivant"
    HUD->>App: handleContinueNextShot() (Conserve la balle sur son lie)
```

---

## 5. Architecture Hybride pour le Mode Practice 2D

Afin de préserver fidèlement le visuel 2D de précision historique (courbes paraboliques en vue de coupe, profils de chipping et quadrillages de putting green), le mode Practice utilise une architecture d'encapsulation élégante :
- Le composant React [PracticeMode.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/PracticeMode.jsx) charge [practice.html](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/practice.html) via un conteneur `iframe` plein écran sans bordure.
- La communication bidirectionnelle entre l'iframe et l'application React parent est assurée par l'API standard `window.postMessage('SWITCH_TO_GAME', '*')`, permettant de basculer instantanément vers le parcours 3D sans rechargement lourd.
