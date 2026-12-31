# Architecture et technologies

## Technologies

| Rôle | Choix |
| --- | --- |
| Langage | JavaScript, modules natifs du navigateur, sans compilation ni gestionnaire de paquets |
| 3D | Three.js r164, copié dans `vendor/`, sur WebGL 2 |
| Practice | Canvas 2D |
| Interface | HTML et CSS, fenêtres `<dialog>`, gabarits `<template>` |
| Son | Web Audio : tout est synthétisé, aucun fichier audio |
| Images | textures calculées au démarrage, aucune image |
| Sauvegarde | `localStorage` du navigateur |
| Lanceur | script PowerShell compilé en `GolfLab.exe` avec PS2EXE |
| Tests | mini-lanceur maison, dans le navigateur |

Rien n'est téléchargé pendant le jeu. Modifier un fichier `.js` puis recharger la page suffit.

## Vue d'ensemble

```
index.html ── src/main.js ─┬─ src/practice/   swing, chip, putt (2D) ─┐
                           │                                          ├─ src/physics/PhysicsEngine.js
                           └─ src/game/       parcours (3D) ──────────┘
```

Une seule physique de vol. Le parcours y ajoute relief, rebonds, obstacles et trou.

## Du trou à l'écran

```
course.js, courseIslands.js   description des trous
        ↓
courses.js                    liste des parcours
        ↓
holeField.js (+ path.js)      grilles d'un mètre : hauteur, distances au fairway, green, eau…
        ├──→ ballSim.js, shot.js                          physique, conseils
        └──→ terrain.js, water.js, vegetation.js…         affichage
```

**Affichage et physique lisent les mêmes grilles** : la balle roule sur le terrain que l'on voit. Une correction dans `holeField.js` vaut donc pour les deux.

Les contours sont des distances en mètres, négatives à l'intérieur : `waterDistance(x, z) < 0` veut dire « dans l'eau ».

Tirages au sort à graine fixe : un trou donné est toujours identique. Le vent, lui, change à chaque chargement.

## Repères

- **Parcours** : `x` à droite, `y` en haut, et le départ regarde vers les `z` négatifs. Départ en (0, 0).
- **Moteur de vol** : `x` vers la cible, `y` à droite, `z` en haut. `ballSim.js` fait la conversion.
- **Le long du trou** : `s` et `off`, voir [Créer un parcours](creer_un_parcours.md).

## Fichiers de `src/game/`

**Sans affichage, testables seuls**

| Fichier | Rôle |
| --- | --- |
| `course.js`, `courseIslands.js`, `courseSawgrass.js`, `courseAugusta.js` | les trous de chaque parcours |
| `courses.js` | liste des parcours |
| `path.js` | ligne de jeu, courbes et contours |
| `holeField.js` | relief, natures de sol, terrains `LANDS` |
| `ballSim.js` | rebond, roulement, trou, arbres, eau, drop |
| `shot.js` | du geste au coup, clubs et visées conseillés |
| `round.js` | partie en cours et score |
| `cards.js` | cartes terminées, copie par fichier |
| `noise.js` | bruit et hasard à graine |

**Décor**

| Fichier | Rôle |
| --- | --- |
| `world.js` | assemble la scène, adapte la qualité et fait le rendu |
| `terrain.js`, `water.js`, `sky.js` | sol PBR à rugosité variable, eau avec reflets plans, HDRI procédural et lumière |
| `vegetation.js` | arbres, buissons, herbes instanciés, translucidité des feuilles. `plantTrees` sert aussi à la physique |
| `props.js` | drapeau, balle, traçante, repères statiques fusionnés, lecture de pente |
| `particles.js` | pool de particules sans allocation pendant la mise à jour |
| `quality.js` | presets balanced/lite pour les ressources GPU |
| `shade.js`, `occlusion.js` | ombres douces des arbres et occlusion ambiante issue du relief |
| `reflection.js` | caméra miroir, clipping oblique et texture des reflets plans |
| `postfx.js` | passage HDR, lumière volumétrique, ACES et étalonnage |
| `textures.js` | textures procédurales calculées au démarrage |

**Jeu**

| Fichier | Rôle |
| --- | --- |
| `game.js` | déroulement d'une partie, clavier et boutons |
| `swingInput.js` | geste de frappe |
| `strikeBall.js`, `stance.js` | réglages de l'attaque, de l'effet et de la position de balle |
| `cameraRig.js` | caméras |
| `hud.js`, `minimap.js`, `audio.js` | affichage, plan du trou, sons |

Les modules du practice sont décrits dans [Modes de jeu](modes_de_jeu.md).

## Sauvegardes

Tout reste dans le navigateur, sur ce poste :

| Clé | Contenu |
| --- | --- |
| `golf_lab_nm_scores_2` | partie en cours sur Pins et Falaises |
| `golf_lab_nm_scores_archipel` | partie en cours sur L'Archipel |
| `golf_lab_nm_scores_sawgrass` | partie en cours sur Sawgrass Stadium — Inspiré |
| `golf_lab_nm_scores_augusta` | partie en cours sur Augusta National — Inspiré |
| `golf_lab_nm_cards` | cartes terminées |
| `golf_lab_nm_course` | dernier parcours choisi |
| `golf_lab_nm_sound` | son activé ou coupé |
| `golf_history` | historique du practice |

Une carte :

```js
{ id, course: 'archipel', date: '2026-12-23T07:44:42.248Z', scores: [4, 3, …], pars: [4, 3, …], lengths: [340, 132, …] }
```

`date` vaut `null` pour une partie finie avant l'existence des cartes.

**Ces données sont liées au navigateur et à l'adresse, port compris.** Un autre navigateur, un autre port ou un nettoyage des données de navigation : les cartes ne sont plus là. D'où les boutons de copie dans « Mes cartes » : le fichier se relit ailleurs, sans créer de doublon. Une page web ne peut pas écrire seule dans un dossier du PC, et le lanceur ne fait que servir les fichiers.

## Tests et outils

À ouvrir à travers le lanceur, `http://localhost:8130/…` :

| Page | Usage |
| --- | --- |
| `tests/index.html` | tous les tests |
| `tests/index.html?seul=game,cards` | quelques fichiers seulement |
| `tests/index.html?seul=courses&parcours=archipel` | un seul parcours |
| `tests/parcours.html?parcours=archipel&trous=1-9` | plan des trous, joués par un robot |
| `tests/world.html` | vol libre en 3D, depuis la console : `go(3, 'archipel')`, `look(…)`, `bench()`, `stats()` |

Le preset de qualité est `balanced` par défaut sur les appareils récents et `lite` sur mobile ou configuration limitée. Forcer `?quality=balanced` ou `?quality=lite` dans l’URL permet de comparer les deux. Balanced utilise des reflets plans 768 px, un post-traitement HDR à pleine résolution et 8 échantillons volumétriques ; Lite réduit ces ressources, sous-échantillonne l’occlusion et utilise 4 échantillons. `stats()` donne les FPS, draw calls, triangles, géométries, textures, programmes et ratio de pixels ; le ratio est plafonné à 2 et réduit automatiquement si la machine ne suit pas. Dans le jeu, les mêmes valeurs sont disponibles via `golf.world.stats`.

Les tests des parcours sont les plus longs : ils construisent chaque trou. Un onglet par parcours les fait avancer en même temps.

Dans le jeu, `window.golf` donne accès à la partie depuis la console.
