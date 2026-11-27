# Mode Parcours 3D & Gameplay

Le **Mode Parcours 3D** propose une expérience de simulation de golf complète sur un tracé de **18 trous de championnat (Par 72)** inspiré de **L'Albatros (Le Golf National)**.

---

## 1. Mécanique de Swing Tactile & Souris (Slingshot Drag)

Le système de swing repose sur un geste intuitif inspiré du tir à l'élastique (*slingshot*) :

```text
       [ MOITIÉ SUPÉRIEURE DE L'ÉCRAN : VISÉE / ORIENTATION ]
       ↔ Glisser horizontalement pour tourner la caméra et viser ↔
-----------------------------------------------------------------------
       [ MOITIÉ INFÉRIEURE : ZONE DE SWING TOTALEMENT DÉGAGÉE ]
       
                         ( Balle de Golf )
                                 │
                   Tirer vers    │   Tirer vers
                    l'AR-G       │    l'AR-D
                       ↙         ↓       ↘
                    [DRAW]    [DROIT]   [FADE]
                       
   [ 0% à 85% : Contrôle & Sweet Spot ][ 85% à 110% : DISPERSION ÉLEVÉE ]
```

### Règles du Geste
1. **Armer :** Cliquer ou appuyer avec le doigt dans la zone basse de l'écran.
2. **Charger la puissance :** Tirer vers le bas. L'élongation remplit la grande jauge de puissance ($0\%$ à $110\%$).
3. **Façonner la trajectoire (Shape) :**
   - **Tirer tout droit vers le bas :** Trajectoire rectiligne (*Straight*).
   - **Tirer vers l'arrière-gauche :** Donne un chemin intérieur-extérieur $\rightarrow$ **Draw / Hook**.
   - **Tirer vers l'arrière-droit :** Donne un chemin extérieur-intérieur $\rightarrow$ **Fade / Slice**.
4. **Gestion du Risque / Incertitude (> 85%) :**
   - Jusqu'à $85\%$ : précision maximale, zéro altération.
   - Au-delà de $85\%$ : la jauge passe au rouge ardent avec le badge **⚠️ Dispersion Max**. Une dispersion aléatoire frappe l'angle de face ($\pm 6.5^\circ$), le chemin ($\pm 7.0^\circ$) et la vitesse ($\pm 8\%$).
5. **Déclencher le coup :** Relâcher pour frapper. La balle part en vol balistique 3D avec traceur Toptracer.

---

## 2. Sélecteur de Coup à l'Approche (< 50 m)

À l'approche du drapeau ($\le 50\text{m}$), un sélecteur à 3 boutons apparaît en haut pour adapter votre jeu :

| Mode | Distance Max | Comportement & Échelle | Club Auto |
| :--- | :---: | :--- | :---: |
| **Plein Coup** | Variable selon club | Moteur balistique complet avec loft et spin réguliers | Fers / Wedges |
| **Chip** | $35\text{ m}$ | Trajectoire basse ($55\%$ vol, $45\%$ roulement au sol) | Sand Wedge (SW) |
| **Putt** | $20\text{ m}$ | **Échelle directe : $100\% = 20\text{m}$** ($50\% = 10\text{m}$, $25\% = 5\text{m}$). Roulement pur au sol sans décollage | Putter (Put) |

---

## 3. Déroulement du Jeu et Gestion du Lie

1. **Conservation de l'Emplacement (Lie) :**
   À l'atterrissage, la balle **reste exactement sur son point d'arrêt**. Un clic sur **"Jouer le coup suivant"** place la caméra et la visée derrière la balle à son nouvel emplacement sur le fairway, dans le rough ou sur le green.
2. **Calcul de la Distance Restante en Temps Réel :**
   La distance au drapeau est recalculée immédiatement après chaque coup :
   $$\text{Reste à parcourir} = \sqrt{(X_{\text{trou}} - X_{\text{balle}})^2 + (Z_{\text{trou}} - Z_{\text{balle}})^2}$$
3. **Réalignement Automatique de la Visée :**
   L'axe de tir et la caméra pivotent automatiquement pour faire face au drapeau depuis votre nouvel emplacement.
4. **Détection du Lie :**
   Le badge en bas à gauche signale la nature du terrain : *Tee de départ*, *Fairway*, *Sur le Green*, *Dans le Bunker (Sable)* ou *Rough Profond*.
5. **Option Re-tee :**
   Un bouton discret permet à tout moment de replacer la balle sur le tee de départ si vous souhaitez rejouer le trou.

---

## 4. Carte de Score & Célébrations de Fin de Trou

### A. Validation du Trou
- La balle est considérée comme **rentrée** lorsqu'elle s'arrête à **moins de 0.45 m** du trou (ou rentre lors d'un putt).
- Une modale de célébration animée s'ouvre, félicitant le joueur selon le barème officiel du golf :
  - **Hole in One / Albatross (-3)** : Jaune doré
  - **Eagle (-2)** : Jaune doré
  - **Birdie (-1)** : Rouge
  - **Par (0)** : Vert
  - **Bogey (+1)** : Bleu
  - **Double Bogey (+2)** : Gris
- Le bouton **"Passer au Trou Suivant ➔"** charge instantanément le trou d'après avec son tee, ses distances et ses obstacles.

### B. Carte de Score Officielle (Scorecard 18 Trous)
- Accessible par le bouton **"Scorecard"** dans le coin haut-droit.
- Affiche les 18 trous répartis en **Aller (1 à 9, Par 36)** et **Retour (10 à 18, Par 36)**.
- Calcule le score total live relatif au Par (`E`, `-2`, `+3`).
- Permet de sauter directement sur n'importe lequel des 18 trous grâce au bouton *Jouer*.
