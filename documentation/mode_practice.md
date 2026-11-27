# Mode Practice & Simulation (2D Trackman Lab)

Le **Mode Practice** de Golf Lab NM est un laboratoire télémétrique dédié à l'entraînement analytique, reprenant l'intégralité du visuel 2D d'origine avec ses vues de coupe géométriques, ses profils paraboliques et ses métriques scientifiques.

---

## 1. Vue d'Ensemble des 3 Ateliers d'Entraînement

Le practice se compose de 3 modules accessibles par les onglets supérieurs :

```text
[ SWING (Grand Jeu) ]    [ CHIP (Approches) ]    [ PUTT (Green & Pentes) ]    [ JEU (Parcours 3D) ]
```

---

## 2. Atelier 1 : Grand Jeu (SWING 2D)

### Visualisation Graphique
- **Grille de Driving Range :** Plan en perspective avec ligne d'horizon, bandes de distances mères (50m, 100m, 150m, 200m, 250m, 300m) et point d'apex le plus haut.
- **Traceur Parabolique 2D :** Courbe de vol animée en direct puis mémorisée sous forme de traînée persistante (`drawPersistentSwingTrajectory`).

### Métriques Trackman Calculées
1. **Carry (Vol) :** Distance parcourue dans l'air avant le premier rebond (en mètres).
2. **Total Distance :** Distance totale incluant le roulement après impact.
3. **Déviation Latérale :** Écart par rapport à l'axe central (en mètres, noté *G* pour Gauche ou *D* pour Droite).
4. **Smash Factor :** Ratio d'efficacité de l'impact ($\frac{V_{\text{balle}}}{V_{\text{club}}}$).
5. **Backspin (RPM) :** Vitesse de rotation arrière assurant la portance de Magnus.
6. **Sidespin (RPM) :** Vitesse de rotation latérale responsable de la courbure Draw ou Fade.
7. **Club Head Speed :** Vitesse de la tête de club à l'impact (en MPH).
8. **Ball Speed :** Vitesse de décollage de la balle (en MPH).
9. **Swing Path :** Chemin de club à l'impact (+ pour In-Out, - pour Out-In).
10. **Face to Path :** Orientation de la face par rapport au chemin (+ ouverte, - fermée).

---

## 3. Atelier 2 : Chipping (CHIP 2D)

### Visualisation Graphique
- **Vue en Coupe Latérale :** Représentation du profil de vol avec sol étagé, zone de tombée de balle et roulement vers la corbeille cible.
- **Paramètres Ajustables :**
  - **Club de Chip :** Sélecteur étendu (SW, LW, PW, Fers).
  - **Position de Balle dans les pieds :** De $-20\text{ cm}$ (en arrière pour balle basse qui roule) à $+20\text{ cm}$ (en avant pour balle haute levée).
  - **Vitesse de Green (Stimpmeter) :** Vitesse ajustable de $6$ à $14$ pour calibrer le roulement.

---

## 4. Atelier 3 : Putting (PUTT 2D)

### Visualisation Graphique
- **Quadrillage de Pente 2D :** Vue du dessus d'un green avec grille orthogonale illustrant les breaks et dénivellations.
- **Vitesse Résiduelle :** Calcul de la vitesse de franchissement du trou pour valider si la balle tombe dans la boîte ou saute par-dessus le trou par excès de vitesse.

---

## 5. Architecture d'Intégration dans l'Application React

Le mode practice 2D historique repose sur [practice.html](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/practice.html) et les fichiers du dossier `js/` :
- [ui_manager.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/js/ui_manager.js) : Rendu Canvas 2D (`#golfCanvas`), gestion des événements resize et tracé vectoriel.
- [swing_logic.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/js/swing_logic.js), [chip_logic.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/js/chip_logic.js), [putt_logic.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/js/putt_logic.js) : Logiques de calcul et binding des sliders d'impact.
- [PracticeMode.jsx](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/components/PracticeMode.jsx) : Composant hôte React intégrant une barre de navigation supérieure pour retourner au menu d'accueil ou basculer en un clic sur le parcours 3D.
