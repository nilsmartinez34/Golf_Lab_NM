# Documentation des évolutions Golf Lab

Ce document récapitule toutes les demandes et implémentations réalisées sur le projet Golf Lab.

---

## 1. Système de matrices pour les parcours

### Demande
Améliorer la définition des parcours, surtout des greens. Actuellement les greens sont ronds et semblables d'un trou à l'autre. Mise en place d'un système de matrice pour définir un trou, fairway, obstacles et greens avec plus de précision.

### Implémentation

#### Nouveau fichier : `src/game/matrices/greenMatrix.js`
Système de matrices pour définir les greens avec :
- **Formes prédéfinies** : ellipse, kidney (haricot), pear (poire), custom (contour point par point)
- **Relief détaillé** : pente directionnelle, plateaux multiples, bosses, creux, crêtes
- **Jeu** : stimp personnalisable
- **Compatibilité** avec l'ancien format (`green: { w, d, tiers, slope, dir }`)

#### Fichiers modifiés
- `src/game/holeField.js` : utilise `GreenMatrix` au lieu de `makeBlob`
- `src/game/ballSim.js` : `greenStimp()` supporte le nouveau format

#### Parcours redessinés
- `src/game/course.js` (Pins et Falaises) : 18 greens uniques avec formes variées
- `src/game/courseIslands.js` (L'Archipel) : 18 greens insulaires uniques

**Formes utilisées** :
| Trou | Forme | Relief distinctif |
|------|-------|-------------------|
| 1 | Ellipse | Bosse à droite |
| 2 | Kidney (15°) | 3 plateaux + pente diagonale |
| 3 | Pear (étroit devant) | Creux + bosse |
| 4 | Custom (8 points) | Crête centrale |
| ... | Variété continue | ... |

---

## 2. Système météorologique

### Demande
Météo constante mais évolutive pendant une partie. Conditions : pluie, vent, beau temps, soleil couchant/levant. Page de configuration au lancement pour choisir le temps, la vitesse des greens, etc.

### Implémentation

#### Nouveau fichier : `src/game/weather.js`
Système météo complet avec :
- **6 types de conditions** : sunny, cloudy, windy, rainy, sunrise, sunset
- **Évolution progressive** : vent et direction varient par trou, 10% de chance de changement de type
- **Impact sur le jeu** : vent affecte le vol, stimp modifié par la météo
- **Présets** : configurations rapides (calm, breezy, rainy, etc.)

#### Page de configuration
Dialog `weather-config-modal` dans `index.html` avec :
- Choix du type de météo (6 boutons avec icônes)
- Évolution météo (checkbox)
- Vitesse des greens (slider stimp 6-16)

#### Fichiers modifiés
- `src/game/game.js` : intégration Weather, méthodes `setWeatherConfig()`, `setRandomWeather()`, `setStimpBase()`
- `src/game/ballSim.js` : support `stimpModifier` et `stimpBase`
- `src/main.js` : gestion du dialog de configuration
- `src/game/hud.js` : méthode `setWeather()`
- `styles/app.css` : styles pour le dialog météo

---

## 3. Modes de jeu (Normal / Aller / Retour)

### Demande
Dans la page de config, pouvoir choisir :
- La météo
- La vitesse des greens
- Jouer seulement l'aller ou le retour du parcours
- Mode normal avec météo aléatoire et stimp par défaut

### Implémentation

#### Modes de jeu
| Mode | Description |
|------|-------------|
| **Normal** | 18 trous, météo aléatoire, stimp par défaut |
| **Aller** | Trous 1-9 seulement, config météo personnalisée |
| **Retour** | Trous 10-18 seulement, config météo personnalisée |

#### Fichiers modifiés
- `index.html` : section "Mode de jeu" avec 3 boutons
- `src/game/round.js` : support `playRange` pour limiter les trous joués
- `src/main.js` : gestion des modes, configuration conditionnelle
- `styles/app.css` : styles pour les boutons de mode

---

## 4. Modes d'affichage (Simple / Guidé)

### Demande
Enlever la distance du drapeau des jauges de puissance, ou avoir un mode guidé. Juste une idée des distances 50% et 100%.

### Implémentation

#### Modes d'affichage
| Mode | Description |
|------|-------------|
| **Simple** | Distances arrondies (10m), jauge 50%/100% seulement, pas de marqueur |
| **Guidé** | Distance exacte, échelle complète (25/50/75/100%), marqueur de puissance idéale |

#### Fichiers modifiés
- `index.html` : section "Affichage" avec 2 boutons
- `src/game/hud.js` : support des deux modes dans `showGauge()` et `setSituation()`
- `src/game/game.js` : méthode `setDisplayMode()`
- `src/main.js` : gestion du mode d'affichage
- `styles/app.css` : styles pour les boutons d'affichage

---

## Résumé des fichiers

### Nouveaux fichiers
| Fichier | Description |
|---------|-------------|
| `src/game/matrices/greenMatrix.js` | Système de matrices pour greens |
| `src/game/weather.js` | Système météorologique |
| `documentation/matrices_parcours.md` | Documentation du système de matrices |

### Fichiers modifiés
| Fichier | Changements principaux |
|---------|------------------------|
| `src/game/course.js` | 18 greens avec matrices variées |
| `src/game/courseIslands.js` | 18 greens insulaires avec matrices |
| `src/game/holeField.js` | Utilisation de GreenMatrix |
| `src/game/ballSim.js` | Support stimpModifier et stimpBase |
| `src/game/game.js` | Intégration météo, modes de jeu, modes d'affichage |
| `src/game/round.js` | Support playRange (aller/retour) |
| `src/game/hud.js` | Modes d'affichage simple/guidé |
| `src/main.js` | Dialog de configuration complet |
| `index.html` | Dialog de configuration avec modes |
| `styles/app.css` | Styles pour tous les nouveaux composants |
| `src/game/vegetation.js` | Correction référence `hole.green.d` → `greenMatrix` |

---

## Corrections de bugs

### Référence `hole.green.d` obsolète (vegetation.js)
**Problème** : `vegetation.js` utilisait `field.hole.green.d` qui n'existe plus avec le nouveau format `greenMatrix`.
**Correction** : Remplacé par `field.greenMatrix?.matrix?.shape?.params?.d || 27`.

---

## Compatibilité

- **Ancien format des greens** (`green: { w, d, ... }`) continue de fonctionner via conversion automatique
- **Sawgrass et Augusta** n'ont pas été modifiés (utilisent l'ancien format)
- Les cartes enregistrées restent compatibles
