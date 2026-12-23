# Modes de jeu

Quatre modes, un seul moteur physique :

| Mode | Écran | Code |
| --- | --- | --- |
| Parcours | jeu 3D | `src/game/` |
| Swing | practice 2D | `src/practice/swing.js`, `view-swing.js` |
| Chip | practice 2D | `src/practice/chip.js`, `view-chip.js` |
| Putt | practice 2D | `src/practice/putt.js`, `view-putt.js` |

[`main.js`](../src/main.js) passe d'un écran à l'autre avec l'attribut `data-screen` de la page (`home`, `game`, `practice`) ; le CSS affiche le bon.

---

## Parcours

[`game.js`](../src/game/game.js) déroule la partie par phases :

```
attract → intro → ready → moving → done → ready …
accueil   survol   visée    balle     message
                            en jeu    ou fin de trou
```

1. **`ready`** : `suggest` choisit type de coup et club, `defaultAim` la visée. Les réglages mettent à jour l'objet `shot`, et `previewShot` redessine la trajectoire prévue, sans vent ni arbres.
2. **Frappe** : [`swingInput.js`](../src/game/swingInput.js) transforme le geste en `{ power, needle, shape }`. `strike` lance la balle.
3. **`moving`** : `BallSim.step()` avance par pas de 0,01 s.
4. **`done`** : trou, eau, hors limites ou coup suivant.

### Les trois coups

| Coup | 100 % de la jauge | Réglages |
| --- | --- | --- |
| Plein coup | vitesse `standardSpeedMph` du club : 120 mph au driver | attaque et effet, avec la balle rouge |
| Chip | 34 mph | attaque, effet, et position de la balle entre les pieds |
| Putt | distance de l'échelle, selon l'éloignement du trou | visée seulement |

La jauge monte à 110 % (`MAX_POWER`). Au-delà de 100 %, l'erreur de contact est amplifiée.

### Règles

| Règle | Où |
| --- | --- |
| Eau et hors limites : un coup de pénalité | `#ballStopped` dans `game.js` |
| Point de drop après l'eau | `dropPoint` dans `ballSim.js` |
| Putt donné à moins de 3 m | `GIMME` dans `game.js` |
| Vent tiré à chaque chargement de trou, de 3 à 28 km/h | `#loadHole` dans `game.js` |
| Score, trou suivant | `round.js` |
| Carte enregistrée quand les 18 trous sont finis | `round.js` et `cards.js` |

### Adapter

| Pour… | Changez |
| --- | --- |
| la vitesse d'un club à 100 % | `standardSpeedMph` dans `GOLF_BAG`, `PhysicsEngine.js` |
| la force maximale d'un chip | `CHIP_SPEED` dans `shot.js` |
| la tolérance au contact | `DEAD_ZONE` dans `shot.js` : plus grand = plus facile |
| la vitesse de l'aiguille | `needleRate` dans `shot.js` |
| la sanction d'un contact décentré | `spinLoss` et `launchParams` dans `shot.js` |
| la course du geste à la souris | `PULL` dans `swingInput.js` |
| l'effet du rough, du sable, la vitesse des greens | tableau `SURFACES` dans `ballSim.js` |
| le vent | `#loadHole` dans `game.js` |
| la durée du survol | `FLYOVER` dans `cameraRig.js` |
| la distance des putts donnés | `GIMME` dans `game.js` |
| les clubs conseillés | `suggest` et `keepDry` dans `shot.js` |

Le parcours et le practice partagent `GOLF_BAG`. `standardSpeedMph` ne sert qu'au parcours : au practice, la vitesse vient du curseur. Loft, smash factor, angle d'attaque et efficacité agissent sur les deux.

**Variante de règles** (match play, trous limités, départs avancés…) : `Round` tient le score sans rien savoir de l'affichage. Passez-lui un parcours, dérivez-en une version et branchez-la dans le constructeur de `Game` et dans `setCourse`. `hud.js` contient l'affichage de la carte.

---

## Practice, ce qui est commun

- [`index.js`](../src/practice/index.js) : change de mode et injecte dans la page le gabarit `tpl-swing`, `tpl-chip` ou `tpl-putt` d'`index.html`. Chaque gabarit a deux parties : `data` (les résultats) et `console` (les commandes).
- [`state.js`](../src/practice/state.js) : `appState`, tous les réglages en cours et leurs valeurs de départ.
- [`canvas.js`](../src/practice/canvas.js) : animation et tracé de la trajectoire.
- [`panels.js`](../src/practice/panels.js) : météo, historique, mémo.
- `widgets.js` et `draw.js` : boutons, nombres à la française, couleurs, ciel, drapeau.

La météo (altitude, température, vent) agit sur le swing et le chip, pas sur le putt. Le facteur de vitesse, de 0,5 à 2, agit sur le swing seul.

## Swing

**Entrées** : club, vitesse de 10 à 150 mph, chemin (±20°), face (±15°), angle d'attaque (±10°).
**Calcul** : `calculateLaunchParams` puis `simulateTrajectory`.
**Résultats** : portée au vol, distance totale, écart, spins, smash factor, vitesses, chemin, face par rapport au chemin.

| Pour… | Changez |
| --- | --- |
| les limites et le pas des angles | `bindAngle` et ses appels dans `swing.js` |
| la plage de vitesse | `input-power` dans `index.html` |
| les valeurs de départ | `appState` dans `state.js` |
| les panneaux de distance du décor | `TARGETS` dans `view-swing.js` |

## Chip

**Entrées** : club, vitesse de 5 à 30 mph, position de la balle (±20 cm), vitesse du green (6, 8, 10, 12 ou 14).
**Calcul** : la position modifie l'angle d'attaque et l'angle de départ de 0,5° par cm, puis `simulateChipping` enchaîne vol et roulement.
**Résultats** : vol, roulement, total, hauteur, part de roulement, angle, spin.

| Pour… | Changez |
| --- | --- |
| les vitesses de green | `GREEN_SPEEDS` dans `chip.js` |
| l'effet de la position de balle | les deux `pos * 0.5` de `calculateChip` |
| le freinage au sol | `calculateRoll` dans `PhysicsEngine.js` |

Le chip du parcours est un autre calcul : voir `STANCE` dans `shot.js`.

## Putt

**Entrées** : distance de 1 à 20 m, dévers (±5°), pente (±10°). Ce sont des **degrés** ; le parcours, lui, affiche des **%**.
**Calcul** : `solvePerfectPutt` cherche en huit essais la visée et la force qui rentrent le putt, avec `calculatePutting`.
**Résultats** : visée à côté du trou, distance à jouer, sommet de la courbe.

| Pour… | Changez |
| --- | --- |
| les limites et les pas | les appels à `bind` dans `putt.js` |
| la vitesse du green | `MU_STIMP_10` dans `calculatePutting` |
| la précision de la recherche | le nombre d'essais dans `solvePerfectPutt` |

Le parcours ne donne pas la visée d'un putt, seulement la distance et les pentes (`readPutt` dans `shot.js`) : c'est voulu.

---

## Ajouter un mode au practice

Exemple avec un mode `bunker` :

1. **`index.html`** : un `<template id="tpl-bunker">` avec ses deux parties `data-part="data"` et `data-part="console"`, un onglet `id="tab-bunker"`, et un bouton d'accueil `data-practice="bunker"`.
2. **`src/practice/bunker.js`** : une fonction `initBunkerUI()` qui relie les commandes, calcule avec `PhysicsEngine`, range le résultat dans `appState.trajectoryResult`, puis appelle `animate(result)`.
3. **`src/practice/view-bunker.js`** : une fonction `(width, height, state)` qui renvoie `key`, `project`, `backdrop`, `ball` et `marks`. `view-chip.js` est un bon modèle.
4. **Déclarez-le** dans `INIT` (`index.js`), `VIEWS` (`canvas.js`) et `HISTORY_FORMAT` (`panels.js`).
5. **`styles/practice.css`** si la mise en page diffère, et un test dans `tests/practice.test.js`.

`result.path` est une liste de points `{ x, y, z, t, speed }` : pour le swing et le chip, `x` vers la cible, `y` vers la droite, `z` en hauteur. Pour le putt, `x` vers la droite et `y` vers le trou.
