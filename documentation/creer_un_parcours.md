# Créer un parcours

Un parcours est une liste de trous. Un trou est un objet JavaScript d'une quinzaine de lignes : le relief, les arbres, la physique, le plan et les conseils de club en découlent. Aucun fichier 3D ni image à fabriquer.

## En cinq étapes

1. **Copiez un fichier de trous** dans `src/game/`, par exemple `courseMontagne.js`. Partez de [`course.js`](../src/game/course.js) pour un parcours classique, de [`courseIslands.js`](../src/game/courseIslands.js) pour des îles. Il doit exporter `COURSE_NAME`, `HOLES` et `COURSE_PAR`.
2. **Déclarez-le** dans [`courses.js`](../src/game/courses.js) :

   ```js
   import * as mountain from './courseMontagne.js';

   export const COURSES = [
       // … les parcours existants, à laisser en premier
       make('montagne', mountain, 'Forêt et grands dénivelés', 'golf_lab_nm_scores_montagne')
   ];
   ```

   L'identifiant (`montagne`) et la clé de sauvegarde sont définitifs : les cartes enregistrées s'y rattachent. L'accueil affiche le nouveau bouton tout seul.
3. **Dessinez les trous** en regardant la planche : `tests/parcours.html?parcours=montagne&trous=1-3`.
4. **Survolez-les en 3D** : `tests/world.html`, puis `go(3, 'montagne')` dans la console du navigateur.
5. **Lancez les tests** : `tests/index.html?seul=courses&parcours=montagne`.

Ces pages s'ouvrent à travers le lanceur, par exemple `http://localhost:8130/tests/parcours.html`.

## Le repère

Tout se mesure le long du trou, en mètres :

- `s` : distance depuis le départ en suivant la ligne de jeu, virages compris ;
- `off` : écart de côté, positif à droite, négatif à gauche.

`[230, -18]` se lit « à 230 m du départ, 18 m à gauche ». Déplacez un virage : bunkers, eau et arbres suivent.

## Un trou minimal

```js
{
    n: 1, name: 'La Clairière', par: 4, si: 9, length: 360, land: 'forest',
    bends: [[220, 25, 45]],
    rise: [[0, 12], [150, 4], [360, 9]],
    width: [[105, 15], [230, 17], [360, 12]],
    green: { w: 30, d: 27, tiers: 2, slope: 2.6, dir: 'front' }, pin: [5, -3],
    bunkers: [[225, 24, 14, 24], [345, -18, 12, 14]],
    advice: 'Restez à gauche du bunker pour ouvrir le green.'
}
```

## Tous les champs

### Obligatoires

| Champ | Sens |
| --- | --- |
| `n` | numéro du trou |
| `name` | nom affiché |
| `par` | 3, 4 ou 5 |
| `si` | handicap du trou, de 1 (le plus dur) à 18, chaque valeur une seule fois |
| `length` | longueur de la ligne de jeu, du départ au centre du green |
| `land` | terrain : `forest`, `links`, `lagoon` ou `sawgrass` (voir plus bas) |
| `rise` | altitudes `[s, mètres]`. Au bord de la mer, restez au-dessus de 0, le niveau de l'eau |
| `green` | voir plus bas |
| `pin` | drapeau `[travers, profondeur]` depuis le centre du green : positif = à droite, et **vers le joueur** |
| `bunkers` | liste `[s, off, largeur, longueur]`, vide si aucun : `[]` |
| `advice` | phrase affichée au départ |

### Tracé

| Champ | Sens | Sans lui |
| --- | --- | --- |
| `bends` | virages `[s, degrés, demi-longueur]`, positif = vers la droite | trou droit ; demi-longueur 40 m |
| `width` | demi-largeur du fairway `[s, mètres]` : 15 donne 30 m de large | 15 m, ou 9 m sur un par 3 |
| `tilt` | dévers `[s, %]`, positif = penche à droite | plat |
| `from` | début du fairway | 105 m ; sur un par 3, 22 m avant le green. `999` = aucun fairway |
| `gaps` | coupures du fairway `[début, fin]` | aucune |
| `routes` | autres fairways `{ line: [[s, off], …], half }`, `half` = demi-largeur | aucun |
| `knolls` | buttes `[s, off, rayon travers, rayon long, hauteur]` | aucune |

### Green

| Champ | Sens |
| --- | --- |
| `w`, `d` | largeur et profondeur, en mètres |
| `tiers` | nombre de plateaux : 1, 2 ou 3 |
| `slope` | pente générale en %, entre 1,8 et 3,4 sur les trous existants |
| `dir` | côté bas : `front` (vers le joueur, retient la balle), `back` (fuyant), `left`, `right` |
| `turn` | orientation en degrés, pour un green en biais (facultatif) |
| `bowl` | hauteur de la cuvette qui l'entoure, en mètres (facultatif) |
| `stimp` | vitesse du green : 10 par défaut, 13 à Sawgrass et 14 à Augusta (facultatif) |

### Sable

- Moins de 8,5 m de large : **pot bunker**, petit, profond, aux parois raides.
- À moins de 36 m du centre du green, le bunker est poussé automatiquement au ras de la surface de putt : sa position fixe surtout le côté.
- Un bunker ne déborde jamais sur le green et s'arrête à 3 m de l'eau.

### Eau

| Champ | Sens |
| --- | --- |
| `water` | lacs `[s, off, largeur, longueur]` |
| `creeks` | ruisseaux `{ line: [[s, off], …], width }` |
| `coast` | trait de côte `[[s, off], …]`. **La mer est à main droite** quand on parcourt les points dans l'ordre |
| `beach` | `true` : plage de sable au lieu d'une falaise |
| `waterLevel` | altitude commune des lacs et ruisseaux du trou. Sans lui, chacun se cale un peu sous le terrain |
| `drop` | zone de drop `[s, off]`, si la balle se noie avant ce point |

L'eau ne recouvre jamais le green ni le départ, et coupe le fairway qu'elle traverse.

### Îles (target golf)

| Champ | Sens |
| --- | --- |
| `islands` | `true` : dans l'emprise des lacs ou de la mer, seuls fairway, green, départ et bunkers restent à terre |
| `shore` | bande de rough entre le fairway et l'eau, 6 m par défaut. Plus petit = plus dur |

Recette d'un trou en îles :

1. `islands: true`, et `waterLevel: 1` avec un grand lac dans `water`, ou une `coast` qui enveloppe le trou ;
2. `from` = début de la première île, le départ restant sur sa berge ;
3. `gaps` = bras d'eau entre les îles. **Chaque bande de rough entame la coupure des deux côtés** : pour 10 m d'eau avec `shore: 6`, comptez au moins 22 m de coupure ;
4. par 3 avec le green pour seule île : `from: 999`.

Un lac trop large est coupé net au bord du terrain, à 88 m de part et d'autre de la ligne de jeu : la planche le montre.

Sur ces trous, une balle noyée avant la première île se rejoue du départ, avec un coup de pénalité.

### Décor

| Champ | Sens |
| --- | --- |
| `trees` | arbres isolés `[s, off, essence, échelle]`. Essences : `pine`, `oak`, `birch`, `azalea`, `gorse` |
| `landmark` | phare, en `[s, off]` |
| `seed` | graine du relief, des arbres et du ciel ; par défaut `n`. Un même nombre redonne exactement le même trou |

Pour un nouveau parcours, donnez des graines différentes de celles des autres (1 à 18, 41 à 58, 61 à 78 et 81 à 98 sont pris), par exemple à la fin du fichier :

```js
].map((hole) => ({ ...hole, seed: 100 + hole.n }));
```

## Les terrains

Le tableau `LANDS` est en tête de [`holeField.js`](../src/game/holeField.js).

| Terrain | Aspect |
| --- | --- |
| `forest` | bois denses, relief marqué, azalées |
| `links` | dunes, ajoncs, pas de forêt, herbes hautes |
| `lagoon` | bois clairsemés, relief doux |
| `sawgrass` | marais plat, herbe sèche, sable et bois très clairsemés |

Pour en créer un, ajoutez une ligne : `roll` (ondulation du fairway), `wild` (relief alentour), `fine` (petites bosses), `rise` (remontée des côtés), `dunes` (hauteur des dunes), `horizon` (collines au loin : base et variation), `trees` (densité des bois, 1 = forêt pleine). Seul le nom `links` déclenche le décor de bord de mer sans forêt.

## Doser la difficulté

Portées du jeu à 100 %, sur sol plat et sans vent. Ce sont des valeurs calculées par le moteur, pas des mesures.

| Club | Au vol | Total |
| --- | --- | --- |
| Driver (120 mph) | 269 m | 286 m |
| Bois 3 | 223 m | 239 m |
| Fer 4 | 196 m | 210 m |
| Fer 5 | 182 m | 195 m |
| Fer 6 | 169 m | 181 m |
| Fer 7 | 154 m | 165 m |
| Fer 8 | 136 m | 146 m |
| Fer 9 | 121 m | 130 m |
| Pitching wedge | 105 m | 113 m |
| Sand wedge | 74 m | 80 m |
| Lob wedge | 57 m | 61 m |

- **Une cible se tient** avec environ 30 m de long et 25 m de large pour un fer moyen.
- **Donnez un choix** : une ligne sûre avec un second coup long, une ligne risquée qui le raccourcit.
- **Un départ surélevé** allonge les coups et montre les îles. Le jeu compte 1 m de distance par mètre de dénivelé pour conseiller un club.
- **Un bunker à 230 m** ne gêne plus un plein driver ; il défend contre le bois 3.

## Vérifier

**La planche** (`tests/parcours.html`) dessine chaque trou et le parcours d'un joueur sans erreur et sans vent, qui suit les conseils du jeu et compte deux putts par green. Un trou en rouge a noyé une balle, n'atteint pas le green ou dépasse le par de plus d'un coup.

**Les tests** contrôlent pour chaque trou : départ, green et drapeau à leur place, pente sous 8 % au drapeau, bunkers hors de l'eau, green atteint sans balle à l'eau et en restant près du par.

| Problème | Remède |
| --- | --- |
| Drapeau sur une marche de green | changer `pin`, ou baisser `tiers` ou `slope` |
| Balle à l'eau sur la planche | allonger l'île, réduire une coupure, ou avancer `from` |
| Pas d'eau entre deux îles | élargir la coupure ou réduire `shore` |
| La mer est du mauvais côté | inverser l'ordre des points de `coast` |
| Un changement sans effet | recharger la page avec Ctrl + F5 |

Changer un trou d'un parcours déjà joué ne modifie pas les cartes enregistrées : elles gardent leurs pars et leurs longueurs. En revanche, ces trous changent pour la partie en cours. Un parcours doit garder son nombre de trous, sinon ses anciennes cartes ne sont plus lues.
