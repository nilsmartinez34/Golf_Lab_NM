# Moteur Graphique 3D (R3F, Three.js & Drei)

Le moteur de rendu 3D de **Golf Lab NM** est architecturé autour de **React Three Fiber (R3F)**, **Three.js** et de composants open-source issus de la bibliothèque **@react-three/drei**.

---

## 1. Repères et Conversion d'Axes (Physics $\rightarrow$ Three.js)

Le moteur physique et le moteur 3D opèrent selon des conventions d'axes distinctes. Une étape de projection trigonométrique garantit l'alignement balistique :

### Conventions
- **Dans le moteur physique ([PhysicsEngine.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/physics/PhysicsEngine.js)) :**
  - $\text{pos.x}$ : Distance avant parcourue dans l'axe de frappe ($0$ à $250\text{m+}$).
  - $\text{pos.y}$ : Déviation latérale ($+X$ droite, $-X$ gauche).
  - $\text{pos.z}$ : Altitude / hauteur par rapport au sol.
- **Dans Three.js ([GolfBall.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/GolfBall.jsx)) :**
  - L'axe principal du fairway s'étend vers l'avant le long de **$-Z$** (Green à $Z = -500\text{m}$, Tee à $Z = 0$).
  - L'axe latéral gauche/droite est **$+X$**.
  - L'axe vertical (hauteur) est **$+Y$**.

### Formule de Projection 3D avec Angle de Visée $\theta$
Pour un point calculé $(x, y, z)$ avec un angle de visée $\theta$ (en radians) et une position d'origine $\vec{O}$ :
$$\begin{cases}
X_{3D} = O_x + (x \cdot \sin \theta + y \cdot \cos \theta) \\
Y_{3D} = \max(0.025, O_y + z) \\
Z_{3D} = O_z + (-x \cdot \cos \theta + y \cdot \sin \theta)
\end{cases}$$

---

## 2. Librairies Graphiques Open Source Utilisées

| Bibliothèque / Helper | Origine | Rôle & Apport Visuel |
| :--- | :--- | :--- |
| **`@react-three/fiber`** | Open Source (Poimandres) | Réconciliateur React pour Three.js. Permet d'exprimer la scène 3D sous forme d'arborescence JSX tout en autorisant les mutations directes à 60 FPS dans `useFrame`. |
| **`<Sky />`** | `@react-three/drei` | Modèle physique d'atmosphère Preetham simulant la dispersion de Rayleigh et la turbidité solaire naturelle. |
| **`<Cloud />`** | `@react-three/drei` | Nuages volumétriques 3D générés procéduralement avec ombrage doux et dérive éolienne au-dessus du fairway. |
| **`<Trail />`** | `@react-three/drei` | Ruban aérodynamique lumineux fixé à la balle pour l'effet traceur TV (style Toptracer / Ryder Cup). |
| **`<Text />`** | `@react-three/drei` | Rendu de polices SDF (*Signed Distance Field*) haute résolution pour les plaques et mires de distance (100m, 150m, 200m). |
| **`<OrbitControls />`** | `@react-three/drei` | Contrôles caméra à 360° avec amortissement inertiel (*damping*), restriction d'angle polaire et recentrage sur la balle. |

---

## 3. Géométrie Procédurale Organique du Terrain ([Terrain.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/Terrain.jsx))

Pour rompre avec les terrains polygonaux rigides, les éléments du parcours sont générés selon des courbes douces et arrondies :

### A. Fairway Organique
- **Joints d'inflexion circulaires :** Chaque transition (Tee $\rightarrow$ Landing Zone $\rightarrow$ Dogleg Pivot $\rightarrow$ Green) est raccordée par des cercles de jonction (`circleGeometry`) qui éliminent tout angle vif.
- **Matériau Fairway :** Teinte émeraude coupée (`#36832a`), rugosité calibrée à $0.6$ pour accrocher la lumière directionnelle du soleil sans spécularité excessive.

### B. Greens de Championnat
- **Double collier :** Le green intérieur (`circleGeometry` douce à rugosité $0.4$) est entouré d'une bordure de fringe / pré-green légèrement plus foncée (`#38862c`) créant un relief visuel réaliste.

### C. Bunkers de Sable Arrondis ([BunkerMesh.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/3D/BunkerMesh.jsx))
- Dépression ovale de sable beige doré (`#dfcca1`), cerclée d'une lèvre herbeuse surélevée (`#4a3925`) formant le rebord caractéristique des *pot bunkers* de L'Albatros.

### D. Plans d'Eau Naturels ([WaterLake.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/3D/WaterLake.jsx))
- Surface azur profonde (`#1e3a8a`, opacité $0.92$, rugosité $0.06$) avec animation de clapotis harmonique dans `useFrame` :
  $$Y_{\text{eau}}(t) = Y_0 + \sin(1.8 \cdot t) \times 0.015\text{ m}$$

### E. Végétation 3D ([Trees.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/3D/Trees.jsx))
- Génération procédurale de pins coniques (`coneGeometry` multi-étages) et de chênes volumétriques (`dodecahedronGeometry` texturée), projetant et recevant les ombres portées (`castShadow`, `receiveShadow`).

---

## 4. Système de Caméras Dynamiques

La caméra oscille entre deux modes automatiques sans intervention du joueur :

1. **Caméra d'Alignement au Sol (Statique) :**
   Placée à $3.6\text{m}$ derrière la balle et $1.35\text{m}$ de hauteur selon l'angle de visée, tournée vers le drapeau :
   $$\vec{P}_{\text{cam}} = \begin{pmatrix} X_{\text{balle}} - 3.6 \cdot \sin \theta \\ Y_{\text{balle}} + 1.35 \\ Z_{\text{balle}} + 3.6 \cdot \cos \theta \end{pmatrix}$$
2. **Chase Camera (Poursuite de Vol) :**
   Pendant le vol de la balle, la caméra s'élève et suit la trajectoire en douceur à l'aide d'une interpolation linéaire (`lerp(0.08)`) :
   $$\vec{P}_{\text{chase}} = \begin{pmatrix} X_{\text{balle}}(t) - 7.5 \cdot \sin \theta \\ \max(Y_{\text{balle}}(t) + 2.8, 3.2) \\ Z_{\text{balle}}(t) + 7.5 \cdot \cos \theta \end{pmatrix}$$
3. **Recentrage Automatique à l'Atterrissage :**
   Dès que la balle s'arrête, la caméra et les contrôles OrbitControls réancrent leur cible sur le nouvel emplacement de repos de la balle.
