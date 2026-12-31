# Système de Matrices pour la Définition des Parcours

## Contexte

Actuellement, les greens du jeu Golf Lab sont des ellipses simples définies par quelques paramètres (`w`, `d`, `tiers`, `slope`, `dir`). Cela produit des greens :

- Tous de forme ronde/ovale
- Avec un relief limité (pente générale + plateaux)
- Peu de variété d'un trou à l'autre

De mêmes limitations existent pour les fairways (largeur variable le long de `s`) et les obstacles (bunkers et lacs en ellipses déformées).

## Proposition

Introduire un système de **matrices de définition** à plusieurs niveaux pour permettre une définition plus précise et variée des trous.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MATRICE GÉNÉRALE DU TROU                  │
│  (length, par, si, land, rise, bends, etc.)                 │
└─────────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            │               │               │
            ▼               ▼               ▼
    ┌───────────────┐ ┌───────────────┐ ┌───────────────┐
    │  MATRICE      │ │  MATRICE      │ │  MATRICE      │
    │  FAIRWAY      │ │  OBSTACLE     │ │  GREEN        │
    │  (×N)         │ │  (×N)         │ │  (×1)         │
    └───────────────┘ └───────────────┘ └───────────────┘
```

### 1. Matrice Générale du Trou

Enrichit l'existant avec des profils détaillés :

```js
{
    n: 1, name: 'Le Grand Départ', par: 4, si: 7, length: 405, land: 'forest',
    
    // Tracé (existant)
    bends: [[245, 22, 45]],
    rise: [[0, 15], [140, 3], [250, 2], [330, 7], [405, 13]],
    
    // NOUVEAU : Matrice de largeur détaillée
    widthMatrix: [
        { s: 0,   half: 12, shape: 'tee' },
        { s: 105, half: 15, shape: 'straight' },
        { s: 200, half: 18, shape: 'wide' },
        { s: 250, half: 14, shape: 'narrow' },
        { s: 330, half: 12, shape: 'straight' },
        { s: 405, half: 12, shape: 'green_approach' }
    ],
    
    // Les champs existants restent compatibles
    green: { /* soit ancien format, soit nouveau */ },
    bunkers: [ /* soit ancien format, soit nouveau */ ]
}
```

### 2. Matrice Fairway

Définition granulaire de la forme du fairway :

```js
fairwayMatrix: {
    sections: [
        { sStart: 0,   sEnd: 105,  halfWidth: 12, shape: 'tee_box' },
        { sStart: 105, sEnd: 200,  halfWidth: 15, shape: 'straight' },
        { sStart: 200, sEnd: 250,  halfWidth: 18, shape: 'bulge_right' },
        { sStart: 250, sEnd: 330,  halfWidth: 14, shape: 'dogleg_left' },
        { sStart: 330, sEnd: 405,  halfWidth: 12, shape: 'funnel' }
    ],
    shapes: {
        bulge_right: { offsetFn: (s) => 5 * Math.sin((s - 200) / 50 * Math.PI) },
        dogleg_left: { offsetFn: (s) => -8 * smoothstep(250, 290, s) },
        funnel: { widthFn: (s) => 12 - 4 * smoothstep(330, 405, s) }
    }
}
```

### 3. Matrice Obstacles

Bunkers et eau avec formes personnalisables :

```js
obstacleMatrix: {
    bunkers: [
        {
            id: 'bunker_1',
            anchor: { s: 238, off: 25 },
            shape: {
                type: 'custom',  // 'ellipse' | 'kidney' | 'pot' | 'custom'
                contour: [
                    { angle: 0,   radius: 8 },
                    { angle: 45,  radius: 12 },
                    { angle: 90,  radius: 10 }
                ]
            },
            depth: 1.1,
            wall: 2.6,
            greenside: true
        }
    ],
    water: [
        {
            id: 'lake_1',
            anchor: { s: 300, off: -45 },
            shape: { type: 'custom', contour: [ /* points */ ] },
            level: 2.5,
            bank: 24
        }
    ]
}
```

### 4. Matrice Green (Cœur de la demande)

Définition complète d'un green :

```js
greenMatrix: {
    // === FORME ===
    shape: {
        type: 'custom',  // 'ellipse' | 'kidney' | 'pear' | 'custom'
        // Matrice de contour : rayons à chaque angle
        contour: [
            { angle: 0,   radius: 14 },  // droite
            { angle: 45,  radius: 16 },
            { angle: 90,  radius: 15 },  // fond
            { angle: 135, radius: 13 },
            { angle: 180, radius: 14 },  // gauche
            { angle: 225, radius: 12 },
            { angle: 270, radius: 15 },  // avant (vers joueur)
            { angle: 315, radius: 13 }
        ]
    },
    
    // === RELIEF ===
    elevation: {
        // Pente générale
        slope: { amount: 2.8, direction: 'front' },
        // Plateaux (tiers)
        tiers: [
            { level: 0,    zone: 'front',  height: 0 },
            { level: 1,    zone: 'middle', height: 0.32 },
            { level: 2,    zone: 'back',   height: 0.58 }
        ],
        // Bosses et creux locaux
        features: [
            { type: 'bump',   at: { x: 5, z: -3 }, height: 0.4, radius: 3 },
            { type: 'hollow', at: { x: -4, z: 2 }, depth: 0.3, radius: 4 },
            { type: 'ridge',  from: { x: -10, z: 0 }, to: { x: 10, z: 0 }, height: 0.5, width: 2 }
        ],
        // Cuvette environnante
        bowl: { height: 2.6, innerRadius: 17, outerRadius: 46 }
    },
    
    // === JEU ===
    playability: {
        stimp: 10,
        firmness: 0.8
    },
    
    // === DRAPEAU ===
    pin: { x: -4, z: -3 },
    pinPositions: [
        { name: 'front',  x: 0,  z: 8 },
        { name: 'middle', x: 0,  z: 0 },
        { name: 'back',   x: 0,  z: -8 }
    ]
}
```

### Formes de Greens Prédéfinies

| Forme | Description | Paramètres |
|-------|-------------|------------|
| `ellipse` | Forme ovale classique | `w`, `d` |
| `kidney` | Green en haricot avec encoche | `w`, `d`, `indent`, `rotation` |
| `pear` | Green en poire, avec affinement `front`, `back`, `left`, `right` ou une taille `middle` | `w`, `d`, `narrowEnd` |
| `custom` | Contour défini point par point, angles en degrés ou radians | `contour: [{angle, radius}]` |

### Features de Relief

| Type | Description | Paramètres |
|------|-------------|------------|
| `bump` | Bosse locale | `at`, `height`, `radius` |
| `hollow` | Creux local | `at`, `depth`, `radius` |
| `ridge` | Crête linéaire | `from`, `to`, `height`, `width` |
| `plateau` | Zone surélevée | `zone`, `height` |

## Plan de Migration

### Phase 1 : Infrastructure (sans casser l'existant)

1. Créer `src/game/matrices/` avec les classes de base
2. Créer `greenMatrix.js` avec support des formes prédéfinies
3. Ajouter un mode "legacy" qui convertit l'existant vers le nouveau format

### Phase 2 : Migration progressive

1. Migrer un parcours test (ex: `course.js`) vers le nouveau format
2. Valider que le rendu et la physique sont identiques
3. Migrer les autres parcours

### Phase 3 : Enrichissement

1. Ajouter de nouvelles formes de greens (kidney, pear, custom)
2. Ajouter des features de relief (bosses, creux, crêtes)
3. Permettre des contours d'obstacles complexes

## Avantages

| Aspect | Avant | Après |
|--------|-------|-------|
| **Variété des greens** | Elliptiques similaires | Kidney, pear, custom, multi-niveaux |
| **Relief des greens** | Pente + tiers simples | Bosses, creux, crêtes, zones |
| **Fairways** | Largeur variable | Formes complexes (dogleg, bulge, funnel) |
| **Obstacles** | Ellipses | Contours custom, formes organiques |
| **Maintenabilité** | Paramètres dispersés | Matrices structurées et documentées |
| **Extensibilité** | Limitée | Facile d'ajouter de nouvelles formes |

## Fichiers Concernés

```
src/game/
├── matrices/           (NOUVEAU)
│   ├── holeMatrix.js
│   ├── fairwayMatrix.js
│   ├── obstacleMatrix.js
│   └── greenMatrix.js
├── holeField.js        (MODIFIÉ)
├── path.js             (MODIFIÉ)
└── course.js           (MODIFIÉ - exemple de migration)
```

## Compatibilité

- **Ascendant** : Les parcours existants continuent de fonctionner avec l'ancien format
- **Descendant** : Le nouveau format est un sur-ensemble de l'ancien
- **Migration** : Progressive, parcours par parcours

## Références visuelles pour les greens inspirés

- [Golf Digest — les trois styles de greens d’Augusta National](https://www.golfdigest.com/story/augusta-national-masters-greens-three-unique-styles)
- [Masters — architecture et descriptions des trous d’Augusta National](https://www.masters.com/en_US/interactive/augusta-national-golf-course-architecture)
- [The Players — descriptions trou par trou du Stadium Course](https://www.theplayers.com/course)
- [PGA TOUR — conception et relief de TPC Sawgrass](https://www.pgatour.com/article/news/long-form/2020/03/08/pete-dye-genius-course-design-tpc-sawgrass-the-players-championship)

Les contours d’Augusta et Sawgrass sont des inspirations jouables, pas des relevés topographiques des parcours réels.

## Références

- Analyse détaillée : voir le scratchpad `proposition_matrices_parcours.md`
- Code existant : `src/game/holeField.js`, `src/game/path.js`
- Documentation existante : `documentation/creer_un_parcours.md`
"
