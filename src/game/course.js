/**
 * Parcours 18 trous, par 72 : neuf trous en forêt vallonnée, neuf en links au bord de la mer.
 * Tracés originaux, dans l'esprit des grands parcours : chaque départ propose un choix.
 *
 * Utilise le système de matrices pour des greens variés et un relief détaillé.
 *
 * Tout se mesure le long du trou : `s` = mètres depuis le départ, `off` = écart, positif à droite.
 *  - bends   : [s, degrés (positif = vers la droite), demi-longueur du virage]
 *  - rise    : [s, altitude], width : [s, demi-largeur du fairway], tilt : [s, dévers en %, positif = penche à droite]
 *  - from    : début du fairway, gaps : coupures [s, s], routes : seconds fairways { line: [[s, off]…], half }
 *  - greenMatrix : forme (ellipse/kidney/pear/custom), relief (pente, tiers, features), jeu (stimp)
 *  - pin     : position du drapeau par rapport au centre du green
 *  - bunkers : [s, off, largeur, longueur] ; moins de 8,5 m de large = pot bunker
 *  - water   : lacs [s, off, largeur, longueur], creeks : ruisseaux { line, width }
 *  - coast   : trait de côte [s, off], la mer à main droite en le parcourant ; beach = plage au lieu de falaise
 *  - knolls  : buttes [s, off, rayon travers, rayon long, hauteur]
 *  - drop    : zone de drop [s, off] quand la balle se noie avant elle
 *  - trees   : arbres isolés [s, off, essence, échelle]
 */
export const COURSE_NAME = 'Pins et Falaises';

export const HOLES = [
    // --- Aller : la forêt ---
    {
        n: 1, name: 'Le Grand Départ', par: 4, si: 7, length: 405, land: 'forest',
        bends: [[245, 22, 45]],
        rise: [[0, 15], [140, 3], [250, 2], [330, 7], [405, 13]],
        width: [[105, 15], [200, 18], [250, 14], [330, 12], [405, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 28, d: 30 } },
            elevation: {
                slope: { amount: 1.5, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.35 }
                ],
                features: [
                    { type: 'bump', at: { x: 5, z: -4 }, height: 0.3, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-4, -3],
        bunkers: [[238, 25, 17, 28], [392, -20, 12, 16]],
        advice: 'Le départ plonge dans la vallée. Frôlez le grand bunker à droite pour un second coup plus court.'
    },
    {
        n: 2, name: 'La Dégringolade', par: 5, si: 11, length: 525, land: 'forest',
        bends: [[255, -52, 50]],
        rise: [[0, 29], [110, 19], [230, 15], [320, 10], [430, 3], [525, 5]],
        width: [[105, 14], [230, 18], [330, 16], [460, 15], [525, 14]],
        tilt: [[0, 0], [190, -3], [300, -5], [400, 0]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 33, d: 23, indent: 0.25, rotation: 15 } },
            elevation: {
                slope: { amount: 1.4, direction: 'front_left' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'middle', height: 0.25 },
                    { zone: 'back', height: 0.5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [7, -5],
        bunkers: [[258, 27, 15, 28], [500, -15, 13, 16], [500, 15, 13, 16]],
        advice: 'Un draw suit la pente et gagne du terrain. Le green se touche en deux, entre les bunkers.'
    },
    {
        n: 3, name: 'Le Choix', par: 4, si: 15, length: 325, land: 'forest',
        bends: [[120, -16, 35], [235, 32, 40]],
        rise: [[0, 2], [120, 0], [230, 4], [290, 5], [325, 10]],
        width: [[105, 14], [200, 15], [260, 12], [325, 10]],
        routes: [{ line: [[118, 6], [165, 22], [215, 35], [262, 27], [300, 7]], half: 8 }],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 36, d: 19, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.6, direction: 'front' },
                features: [
                    { type: 'hollow', at: { x: -6, z: 2 }, depth: 0.25, radius: 4 },
                    { type: 'bump', at: { x: 8, z: -3 }, height: 0.2, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-10, 0],
        bunkers: [[182, 13, 9, 15], [205, 17, 10, 15], [228, 15, 9, 14], [311, 2, 16, 8]],
        advice: 'Deux fairways : à gauche, large et sûr ; à droite, un couloir direct entre sable et sapins.'
    },
    {
        n: 4, name: 'La Cathédrale', par: 3, si: 13, length: 185, land: 'forest',
        rise: [[0, 20], [110, 4], [185, 7]],
        greenMatrix: {
            shape: {
                type: 'custom',
                contour: [
                    { angle: 0, radius: 15 },
                    { angle: 45, radius: 16 },
                    { angle: 90, radius: 14 },
                    { angle: 135, radius: 13 },
                    { angle: 180, radius: 15 },
                    { angle: 225, radius: 14 },
                    { angle: 270, radius: 16 },
                    { angle: 315, radius: 14 }
                ]
            },
            elevation: {
                slope: { amount: 1.6, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.4 }
                ],
                features: [
                    { type: 'ridge', from: { x: -8, z: 0 }, to: { x: 8, z: 0 }, height: 0.35, width: 2.5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [7, -4],
        bunkers: [[166, -13, 15, 13], [168, 14, 17, 14], [202, 3, 22, 9]],
        advice: 'Entre les grands pins, tout en descente : prenez un club de moins et visez le milieu.'
    },
    {
        n: 5, name: 'Le Genou du Géant', par: 4, si: 1, length: 440, land: 'forest',
        bends: [[250, -38, 45]],
        rise: [[0, 6], [90, -3], [250, 9], [350, 13], [440, 20]],
        width: [[105, 14], [250, 15], [330, 13], [440, 13]],
        tilt: [[180, 0], [260, 3], [360, 2]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 28, d: 31 } },
            elevation: {
                slope: { amount: 1.9, direction: 'front_right' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'middle', height: 0.3 },
                    { zone: 'back', height: 0.6 }
                ],
                features: [
                    { type: 'bump', at: { x: -4, z: -5 }, height: 0.4, radius: 3.5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [2, -4],
        bunkers: [[222, -25, 14, 20], [246, -28, 13, 19], [456, 0, 18, 9]],
        advice: 'Deux gouffres de sable gardent le virage. Par-dessus, il faut un drive parfait ; à droite, le trou devient très long.'
    },
    {
        n: 6, name: 'Le Ruisseau', par: 3, si: 17, length: 150, land: 'forest',
        rise: [[0, 16], [95, 1], [150, 4]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 35, d: 16, indent: 0.3, rotation: -20 } },
            elevation: {
                slope: { amount: 1.2, direction: 'front' },
                features: [
                    { type: 'hollow', at: { x: 0, z: 3 }, depth: 0.2, radius: 5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [8, 0],
        creeks: [{ line: [[105, -110], [118, -50], [124, -12], [130, 22], [146, 60], [160, 110]], width: 9 }],
        bunkers: [[140, 0, 13, 7], [164, -11, 12, 7], [166, 12, 12, 7]],
        advice: "Green étroit en biais derrière l'eau. À gauche, c'est court ; à droite, il faut un club de plus."
    },
    {
        n: 7, name: 'Le Virage du Diable', par: 4, si: 5, length: 380, land: 'forest',
        bends: [[232, 64, 45]],
        rise: [[0, 7], [120, 0], [235, 1], [300, 5], [380, 13]],
        width: [[105, 14], [225, 18], [290, 13], [380, 12]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 26, d: 29, narrowEnd: 'back' } },
            elevation: {
                slope: { amount: 1.4, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'middle', height: 0.25 },
                    { zone: 'back', height: 0.5 }
                ],
                features: [
                    { type: 'bump', at: { x: 5, z: 2 }, height: 0.25, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-3, 4],
        bunkers: [[262, -26, 15, 24], [364, 15, 12, 14], [370, -17, 10, 15]],
        trees: [[205, 21, 'pine', 1.35], [214, 27, 'pine', 1.45], [226, 31, 'pine', 1.3]],
        advice: 'Virage à angle droit. Un bois 3 au coude, ou un fade par-dessus les grands pins pour les audacieux.'
    },
    {
        n: 8, name: 'Les Azalées', par: 4, si: 3, length: 415, land: 'forest',
        bends: [[165, 26, 45], [310, -40, 45]],
        rise: [[0, 14], [180, 5], [300, 2], [350, 0], [415, 2]],
        width: [[105, 15], [240, 16], [300, 13], [415, 12]],
        water: [[402, -33, 34, 46]],
        creeks: [{ line: [[330, -95], [338, -45], [344, 0], [350, 45], [345, 100]], width: 6 }],
        greenMatrix: {
            shape: {
                type: 'custom',
                contour: [
                    { angle: 0, radius: 13 },
                    { angle: 45, radius: 14 },
                    { angle: 90, radius: 15 },
                    { angle: 135, radius: 12 },
                    { angle: 180, radius: 13 },
                    { angle: 225, radius: 14 },
                    { angle: 270, radius: 15 },
                    { angle: 315, radius: 12 }
                ]
            },
            elevation: {
                slope: { amount: 1.6, direction: 'left' },
                bowl: { height: 1.5 },
                features: [
                    { type: 'hollow', at: { x: -5, z: 0 }, depth: 0.3, radius: 4 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-5, -5],
        bunkers: [[228, -25, 13, 22], [402, 19, 11, 17]],
        advice: "Un S entre les pins. Le green penche vers l'étang : la droite pardonne, la gauche jamais."
    },
    {
        n: 9, name: 'Le Boomerang', par: 5, si: 9, length: 490, land: 'forest',
        bends: [[252, -72, 55]],
        rise: [[0, 10], [150, 4], [250, 4], [400, 4], [462, 1], [490, 4]],
        width: [[105, 14], [250, 18], [340, 16], [440, 14], [490, 13]],
        tilt: [[170, 0], [240, -4], [420, -3], [450, 0]],
        creeks: [{ line: [[130, -75], [185, -42], [245, -30], [310, -29], [385, -26], [440, -17], [461, 0], [466, 26], [452, 80]], width: 6 }],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 33, d: 28 } },
            elevation: {
                slope: { amount: 1.5, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.3 }
                ],
                features: [
                    { type: 'bump', at: { x: -6, z: -3 }, height: 0.35, radius: 4 },
                    { type: 'bump', at: { x: 7, z: 2 }, height: 0.25, radius: 3 },
                    { type: 'hollow', at: { x: 0, z: -6 }, depth: 0.2, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-6, -4],
        bunkers: [[272, 28, 16, 26], [506, -10, 15, 10], [504, 13, 14, 10], [484, 22, 9, 15]],
        advice: 'Le ruisseau suit tout le virage puis coupe devant le green. En deux par-dessus, ou sagement en trois ?'
    },
    // --- Retour : les links ---
    {
        n: 10, name: 'La Descente à la Mer', par: 4, si: 8, length: 420, land: 'links',
        bends: [[250, 24, 50]],
        rise: [[0, 38], [150, 22], [280, 11], [420, 9]],
        width: [[105, 16], [230, 18], [330, 14], [420, 13]],
        coast: [[440, 300], [452, 110], [449, 25], [440, -40], [415, -95], [330, -190], [250, -330]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 29, d: 28, indent: 0.2, rotation: 30 } },
            elevation: {
                slope: { amount: 1.3, direction: 'back' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.25 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [5, 3],
        bunkers: [[222, -13, 6, 6], [233, -18, 6.5, 6.5], [258, 17, 7, 7], [268, 11, 6, 6], [404, -17, 6.5, 7], [408, 16, 6, 6]],
        landmark: [408, -60],
        advice: "La mer apparaît derrière le green, et l'horizon trompe l'œil. Faites rouler : le green fuit vers le large."
    },
    {
        n: 11, name: 'Le Cap', par: 4, si: 4, length: 395, land: 'links', from: 155,
        bends: [[240, 54, 65]],
        rise: [[0, 17], [120, 13], [240, 11], [395, 13]],
        width: [[155, 17], [250, 17], [330, 13], [395, 12]],
        coast: [[-220, 80], [-60, 45], [-5, 20], [26, 2], [52, -18], [88, -24], [122, -6], [150, 22], [200, 29], [260, 27], [320, 25], [375, 23], [410, 30], [432, 70], [440, 200]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 27, d: 30, narrowEnd: 'right' } },
            elevation: {
                slope: { amount: 1.5, direction: 'right' },
                features: [
                    { type: 'ridge', from: { x: -10, z: -5 }, to: { x: 10, z: 5 }, height: 0.3, width: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [5, -4],
        bunkers: [[232, -19, 7, 7], [250, -21, 6.5, 6.5], [268, -19, 7, 7], [386, -18, 7, 8]],
        advice: 'Départ par-dessus la crique. Plus vous visez à droite, plus le trou raccourcit… et plus la mer approche.'
    },
    {
        n: 12, name: "L'Aiguille", par: 3, si: 18, length: 125, land: 'links',
        rise: [[0, 27], [55, 17], [125, 11]],
        coast: [[-160, 130], [-20, 62], [50, 34], [98, 23], [130, 22], [147, 2], [132, -22], [96, -25], [45, -40], [-20, -72], [-160, -150]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 22, d: 21 } },
            elevation: {
                slope: { amount: 1.1, direction: 'front' },
                features: [
                    { type: 'bump', at: { x: 0, z: -3 }, height: 0.2, radius: 2.5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [3, -2],
        bunkers: [[113, -9, 6, 6], [112, 9, 6, 6], [128, 16, 6, 6], [126, -16, 6, 6]],
        landmark: [70, -28],
        advice: "Le plus court du parcours, posé sur l'océan. Un fer 9 par temps calme, bien plus long face au vent."
    },
    {
        n: 13, name: 'Les Montagnes Russes', par: 5, si: 10, length: 530, land: 'links',
        bends: [[205, -32, 45], [390, 38, 45]],
        rise: [[0, 16], [110, 10], [210, 19], [310, 10], [420, 17], [530, 11]],
        width: [[105, 14], [230, 19], [310, 15], [400, 17], [530, 13]],
        gaps: [[322, 350]],
        coast: [[-250, 170], [80, 130], [300, 135], [530, 105], [760, 120]],
        greenMatrix: {
            shape: {
                type: 'custom',
                contour: [
                    { angle: 0, radius: 16 },
                    { angle: 45, radius: 17 },
                    { angle: 90, radius: 18 },
                    { angle: 135, radius: 15 },
                    { angle: 180, radius: 16 },
                    { angle: 225, radius: 14 },
                    { angle: 270, radius: 17 },
                    { angle: 315, radius: 15 }
                ]
            },
            elevation: {
                slope: { amount: 1.3, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'middle', height: 0.3 },
                    { zone: 'back', height: 0.55 }
                ],
                features: [
                    { type: 'bump', at: { x: -5, z: -8 }, height: 0.4, radius: 4 },
                    { type: 'hollow', at: { x: 6, z: 3 }, depth: 0.25, radius: 3.5 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-4, -6],
        knolls: [[262, -52, 34, 60, 9], [320, 50, 36, 70, 10], [440, -46, 30, 60, 9]],
        bunkers: [[238, 15, 7, 7], [248, 19, 7, 7], [336, -5, 24, 13], [410, 14, 7, 7], [514, -14, 7, 7], [520, 17, 7, 8]],
        advice: 'Le fairway bondit entre les dunes. Au deuxième coup, passez la fosse de sable ou posez devant.'
    },
    {
        n: 14, name: 'La Cuvette', par: 4, si: 14, length: 345, land: 'links',
        bends: [[190, 18, 45]],
        rise: [[0, 14], [150, 9], [300, 7], [345, 8]],
        width: [[105, 17], [210, 24], [280, 15], [345, 13]],
        coast: [[600, -170], [345, -120], [120, -130], [-250, -190]],
        creeks: [{ line: [[295, -115], [308, -45], [312, 0], [318, 45], [330, 120]], width: 4.5 }],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 29, d: 27 } },
            elevation: {
                slope: { amount: 1, direction: 'front' },
                bowl: { height: 2.6 },
                features: [
                    { type: 'hollow', at: { x: 0, z: 0 }, depth: 0.4, radius: 6 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [0, -7],
        bunkers: [[198, -4, 7, 7], [208, 6, 7, 7], [218, -7, 7, 7], [231, 3, 7, 7], [330, 16, 6, 6]],
        advice: 'Quatre pots au milieu du fairway : passez à gauche, à droite, par-dessus, ou restez court. La cuvette ramène vers le trou.'
    },
    {
        n: 15, name: 'La Corniche', par: 4, si: 2, length: 435, land: 'links',
        bends: [[250, -36, 60]],
        rise: [[0, 20], [220, 14], [330, 13], [435, 16]],
        width: [[105, 15], [250, 16], [340, 13], [435, 12]],
        tilt: [[120, 0], [220, -3], [380, -2.5], [420, 0]],
        coast: [[700, -110], [500, -40], [440, -25], [380, -25], [300, -27], [240, -31], [150, -36], [60, -30], [0, -26], [-220, -70]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 26, d: 32, indent: 0.35, rotation: -15 } },
            elevation: {
                slope: { amount: 1.6, direction: 'left' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.35 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-4, -5],
        bunkers: [[232, 18, 7, 7], [246, 21, 7, 7], [262, 19, 7, 7], [424, 18, 7, 8]],
        landmark: [478, 30],
        advice: 'Tout penche vers le vide, à gauche, du départ au green. Partez à droite et laissez la pente travailler.'
    },
    {
        n: 16, name: 'La Traversée', par: 3, si: 12, length: 195, land: 'links',
        rise: [[0, 19], [195, 14]],
        coast: [[-220, 90], [-20, 32], [18, 14], [36, -14], [72, -36], [116, -34], [140, -20], [158, 12], [178, 24], [208, 22], [220, 0], [218, -45], [232, -120], [262, -280]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 31, d: 27, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.2, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'back', height: 0.3 }
                ],
                features: [
                    { type: 'bump', at: { x: 4, z: -4 }, height: 0.25, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [6, 5],
        bunkers: [[183, -17, 7, 7], [205, -16, 7, 7], [180, 10, 6, 6]],
        drop: [160, -30],
        advice: 'Près de cent quarante mètres de vide avant le green. Les prudents jouent à gauche et comptent sur leur chip.'
    },
    {
        n: 17, name: 'Le Double Fond', par: 4, si: 6, length: 400, land: 'links', beach: true,
        bends: [[190, -16, 40], [305, 27, 45]],
        rise: [[0, 14], [120, 9], [250, 12], [400, 9]],
        width: [[105, 14], [240, 15], [320, 13], [400, 12]],
        routes: [{ line: [[135, 6], [180, 26], [235, 36], [295, 29], [340, 9]], half: 9 }],
        coast: [[-250, 130], [0, 84], [150, 74], [260, 74], [335, 60], [400, 44], [470, 62], [700, 130]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 24, d: 34 } },
            elevation: {
                slope: { amount: 1.8, direction: 'back' },
                features: [
                    { type: 'ridge', from: { x: -8, z: -10 }, to: { x: 8, z: 10 }, height: 0.4, width: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [2, -7],
        bunkers: [[212, 12, 7, 8], [226, 15, 7, 7], [242, 17, 7, 7], [386, -11, 8, 8], [394, 15, 7, 7]],
        advice: 'En haut à gauche, sûr mais face au grand pot. En bas côté plage, étroit, mais le green s’ouvre.'
    },
    {
        n: 18, name: 'Le Retour au Phare', par: 5, si: 16, length: 505, land: 'links',
        bends: [[165, -26, 55], [375, -34, 60]],
        rise: [[0, 12], [120, 8], [250, 7], [400, 8], [505, 10]],
        width: [[105, 15], [240, 17], [360, 15], [505, 13]],
        coast: [[760, -130], [560, -42], [505, -26], [440, -26], [370, -29], [300, -30], [200, -28], [120, -23], [60, -20], [15, -15], [-30, -22], [-240, -90]],
        greenMatrix: {
            shape: {
                type: 'custom',
                contour: [
                    { angle: 0, radius: 14 },
                    { angle: 45, radius: 16 },
                    { angle: 90, radius: 17 },
                    { angle: 135, radius: 13 },
                    { angle: 180, radius: 14 },
                    { angle: 225, radius: 15 },
                    { angle: 270, radius: 16 },
                    { angle: 315, radius: 13 }
                ]
            },
            elevation: {
                slope: { amount: 1.4, direction: 'front' },
                tiers: [
                    { zone: 'front', height: 0 },
                    { zone: 'middle', height: 0.28 },
                    { zone: 'back', height: 0.52 }
                ],
                features: [
                    { type: 'bump', at: { x: -6, z: -5 }, height: 0.35, radius: 3.5 },
                    { type: 'hollow', at: { x: 5, z: 4 }, depth: 0.2, radius: 3 }
                ]
            },
            playability: { stimp: 10 }
        },
        pin: [-5, -5],
        bunkers: [[246, 20, 7, 7], [260, 23, 7, 7], [275, 20, 7, 7], [408, 16, 7, 7], [490, 17, 7, 8], [496, -16, 6, 6]],
        trees: [[405, 4, 'pine', 0.85]],
        landmark: [545, 34],
        advice: "L'océan borde tout le côté gauche. Coupez au-dessus des vagues pour l'eagle, ou longez les dunes pour le par."
    }
];

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
