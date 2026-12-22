# Golf Lab NM

Un jeu de golf 3D sur 18 trous (par 72) et trois modes de practice : swing, chip et putt.
Neuf trous dans une forêt vallonnée, puis neuf links au bord de la mer : doglegs, doubles fairways, ruisseaux et falaises.
Tout est en HTML, CSS et JavaScript, sans installation, sans compilation et sans connexion internet.

## Lancer le jeu

Double-cliquez sur `GolfLab.exe`. Il sert le dossier sur `http://localhost:8130` (ou le port libre suivant, jusqu'à 8139) et ouvre votre navigateur. Fermez sa fenêtre pour tout arrêter.

`index.html` ne s'ouvre pas directement par double-clic : les navigateurs refusent les modules JavaScript hors d'un serveur. N'importe quel serveur de fichiers statiques convient aussi.

Il faut un navigateur récent avec WebGL 2.

## Jouer

| Action | Souris ou doigt | Clavier |
| --- | --- | --- |
| Viser | glisser sur le décor, ou toucher le plan du trou | flèches gauche et droite |
| Changer de club | flèches du panneau | flèches haut et bas |
| Frapper | tirer la balle vers le bas, relâcher quand l'aiguille est au centre | barre d'espace, trois fois |
| Régler l'attaque et l'effet | faire tourner la balle du panneau, double-clic pour la remettre droite | Maj et flèches |
| Doser un chip | déplacer la balle entre les pieds : en haut elle monte, en bas elle roule | Page haut et Page bas |
| Changer de caméra | bouton Caméra | C |
| Annuler | ramener la balle | Échap |

Sur la jauge, le fanion jaune indique la force pour atteindre le drapeau, sans vent, et sur terrain plat au putting. Au-delà de 100 %, l'erreur de contact est amplifiée. L'aiguille est d'autant plus lente que le coup est petit. Hors de la zone jaune, la balle dévie et perd jusqu'à la moitié de son spin et de son effet.

La marque rouge de la balle est l'endroit où le club la prend : elle règle l'angle d'attaque et l'effet. En bas, la balle part plus bas avec beaucoup de backspin : un sand ou un lob wedge plein, joué du fairway, recule alors sur le green. Dans le rough, l'herbe mange le spin.

Au putting, le jeu affiche la distance et les deux pentes moyennes jusqu'au trou, sans calculer la visée. Règle AimPoint : du côté haut, 3,5 cm par mètre et par % de dévers (2°, un doigt bras tendu). Longueur : 8 % de plus par % de montée, de moins en descente, et 20 cm pour dépasser le trou. La visée se divise par ce même facteur de longueur.

À moins de 3 m du trou, « Donner le putt » compte un coup. L'eau et le hors limites coûtent un coup de pénalité. La partie est conservée dans le navigateur.

## Organisation

```
index.html              page unique : accueil, jeu, practice, fenêtres
GolfLab.exe             lanceur local
launcher/               source du lanceur et script de compilation
src/main.js             passage d'un écran à l'autre
src/physics/            moteur physique, commun au jeu et au practice
src/practice/           swing, chip, putt, historique, réglages
src/game/               jeu 3D
styles/                 app.css (accueil et jeu), practice.css
tests/                  tests à ouvrir dans le navigateur
vendor/                 Three.js r164
documentation/          moteur physique en détail
```

Dans `src/game/` :

- **Règles et physique, sans affichage** : `course.js` (les 18 trous), `path.js` (tracé, courbes et contours), `holeField.js` (relief et natures de sol), `ballSim.js` (rebond, roulement, trou, eau, arbres), `shot.js` (du geste au coup), `round.js` (score et sauvegarde).
- **Décor** : `world.js`, `terrain.js`, `water.js`, `vegetation.js`, `sky.js`, `props.js`, `shade.js`, `textures.js`, `noise.js`.
- **Jeu** : `game.js` (déroulement), `swingInput.js`, `strikeBall.js` (balle de frappe), `cameraRig.js`, `hud.js`, `minimap.js`, `audio.js`.

Pour modifier un trou ou en ajouter un, tout se passe dans `src/game/course.js` : coudes, altitudes, dévers, côte, ruisseaux et bunkers s'y placent en mètres le long du trou.

## Tests

Lancez `GolfLab.exe`, puis ouvrez `http://localhost:8130/tests/index.html`.
`tests/world.html` permet de survoler librement les trous.

## Recompiler le lanceur

Nécessaire seulement après une modification de `launcher/GolfLab.ps1` ou de l'icône (`launcher/icon.ps1` la dessine). Fermez d'abord le lanceur. Le module PS2EXE doit être installé (`Install-Module ps2exe -Scope CurrentUser`).

```powershell
powershell -ExecutionPolicy Bypass -File launcher\build.ps1
```

## Licences

Three.js est distribué sous licence MIT : voir `vendor/three.LICENSE`.
Les 18 trous sont des tracés originaux, dans l'esprit des parcours de forêt vallonnée et des links ; aucun trou réel n'est reproduit.
