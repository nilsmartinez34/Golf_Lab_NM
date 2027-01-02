/**
 * Parcours original inspiré d'Augusta National.
 * Principes repris : par 72, forêt de pins et d'azalées, dénivelés,
 * ruisseaux, greens ondulés et trous stratégiquement structurés.
 * Les tracés, les noms et les conseils ne reproduisent pas le parcours réel.
 *
 * Longueurs en mètres, approximativement converties de la scorecard de
 * 7 555 yards. Coordonnées (s, off) comme dans course.js.
 * Les graines 81 à 98 sont distinctes de celles des autres parcours.
 */
export const COURSE_NAME = 'Augusta National — Inspiré';

const FIRST_SEED = 80;

export const HOLES = [
    {
        n: 1, name: 'Le Cerisier de Magnolia Lane', par: 4, si: 7, length: 407, land: 'forest',
        bends: [[230, 18, 45]],
        rise: [[0, 12], [120, 6], [250, 4], [407, 10]],
        width: [[105, 15], [240, 16], [407, 14]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 32, d: 28 } },
            elevation: {
                slope: { amount: 1.7, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }],
                features: [{ type: 'hollow', at: { x: -8, z: 2 }, depth: 0.14, radius: 5 }]
            },
            playability: { stimp: 14 }
        },
        pin: [4, -3],
        bunkers: [[250, 20, 13, 18], [390, -17, 11, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[320, -42, 34, 60]],
        trees: [[180, 28, 'pine', 1.2]],
        advice: 'Le fairway monte doucement après le virage. Les pins et le lac à gauche encadrent la ligne.'
    },
    {
        n: 2, name: 'Le Long Cornouiller', par: 5, si: 11, length: 535, land: 'forest',
        bends: [[260, -32, 50]],
        rise: [[0, 18], [140, 10], [300, 6], [535, 12]],
        width: [[105, 14], [260, 16], [400, 14], [535, 13]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 33, d: 29, indent: 0.24, rotation: 0 } },
            elevation: {
                slope: { amount: 1.6, direction: 'front_left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'rear', height: 0.15 }, { zone: 'back', height: 0.15 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-5, -4],
        bunkers: [[270, 20, 14, 20], [515, -16, 11, 15]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[370, 44, 38, 70]],
        trees: [[180, 30, 'pine', 1.3]],
        advice: 'Un par 5 long qui descend puis remonte. La ligne prudente laisse un approach plus court.'
    },
    {
        n: 3, name: 'Le Pêcher en Fleurs', par: 4, si: 15, length: 320, land: 'forest',
        bends: [[160, 24, 40]],
        rise: [[0, 8], [90, 4], [200, 6], [320, 12]],
        width: [[105, 14], [180, 15], [320, 13]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 30, d: 26, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.8, direction: 'left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-4, -3],
        bunkers: [[190, -16, 12, 16], [300, 15, 10, 13]],
        creeks: [{ line: [[115, -100], [125, -45], [130, 0], [135, 45], [145, 100]], width: 8 }],
        water: [[245, 38, 32, 52]],
        trees: [[180, 28, 'pine', 1.2]],
        advice: 'Le green penche à gauche. Ne forcez pas le bunker droit pour gagner quelques mètres.'
    },
    {
        n: 4, name: 'Le Pommier Sauvage', par: 3, si: 17, length: 219, land: 'forest',
        rise: [[0, 18], [100, 10], [219, 16]],
        greenMatrix: {
            turn: -10,
            shape: { type: 'custom', contour: [{ angle: 0, radius: 15 }, { angle: 45, radius: 14 }, { angle: 90, radius: 13.5 }, { angle: 135, radius: 15 }, { angle: 180, radius: 14 }, { angle: 225, radius: 14.5 }, { angle: 270, radius: 13 }, { angle: 315, radius: 14 }] },
            elevation: {
                slope: { amount: 1.7, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 14 }
        },
        pin: [4, -3],
        bunkers: [[195, -14, 11, 13], [197, 14, 11, 13]],
        water: [[120, -40, 34, 58]],
        advice: 'Un par 3 long et surélevé. Le club doit tenir compte du vent et du dénivelé.'
    },
    {
        n: 5, name: 'La Magnolia', par: 4, si: 3, length: 453, land: 'forest',
        bends: [[240, -36, 45]],
        rise: [[0, 22], [120, 12], [280, 8], [453, 18]],
        width: [[105, 14], [240, 16], [360, 14], [453, 13]],
        routes: [{ line: [[130, 5], [190, 24], [260, 30], [340, 18], [410, 5]], half: 8 }],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 31, d: 28, indent: 0.22, rotation: 180 } },
            elevation: {
                slope: { amount: 1.6, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.28 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 14 }
        },
        pin: [5, 3],
        bunkers: [[250, 20, 13, 18], [435, -15, 11, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[330, -42, 36, 62]],
        trees: [[200, 30, 'pine', 1.3]],
        advice: 'La route intérieure raccourcit le trou, mais le green fuit vers l’arrière.'
    },
    {
        n: 6, name: 'Le Genévrier', par: 3, si: 18, length: 165, land: 'forest',
        rise: [[0, 24], [80, 16], [165, 20]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 28, d: 25 } },
            elevation: {
                slope: { amount: 2.0, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }]
            },
            playability: { stimp: 14 }
        },
        pin: [3, -2],
        creeks: [{ line: [[85, -100], [95, -45], [100, 0], [105, 45], [115, 100]], width: 8 }],
        bunkers: [[145, -12, 10, 12], [147, 12, 10, 12]],
        water: [[90, 38, 30, 48]],
        trees: [[100, 25, 'pine', 1.1]],
        advice: 'Un trou court mais vertical : le relief change la portée réelle du club.'
    },
    {
        n: 7, name: 'L’Herbe de Pampas', par: 4, si: 5, length: 411, land: 'forest',
        bends: [[220, 30, 45]],
        rise: [[0, 10], [110, 5], [250, 7], [411, 14]],
        width: [[105, 14], [220, 15], [330, 13], [411, 12]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 29, d: 27, narrowEnd: 'back' } },
            elevation: {
                slope: { amount: 1.6, direction: 'right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }],
                features: [{ type: 'bump', at: { x: -6, z: 2 }, height: 0.14, radius: 4 }]
            },
            playability: { stimp: 14 }
        },
        pin: [5, -4],
        bunkers: [[230, -17, 12, 16], [390, 15, 10, 14]],
        creeks: [{ line: [[180, -100], [220, -60], [260, -30], [290, 10], [330, 70]], width: 8 }],
        water: [[300, 42, 34, 60]],
        trees: [[180, 30, 'pine', 1.2]],
        advice: 'Le virage à droite ouvre le green. Le rough haut punit les coups trop larges.'
    },
    {
        n: 8, name: 'Le Jasmin Jaune', par: 5, si: 9, length: 521, land: 'forest',
        bends: [[250, -28, 50], [390, 24, 45]],
        rise: [[0, 16], [130, 9], [300, 7], [521, 13]],
        width: [[105, 14], [250, 16], [390, 14], [521, 13]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 34, d: 30 } },
            elevation: {
                slope: { amount: 1.4, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'rear', height: 0.22 }, { zone: 'back', height: 0.22 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-5, -4],
        bunkers: [[260, 20, 13, 20], [500, -16, 11, 15]],
        creeks: [{ line: [[180, -100], [220, -60], [270, -35], [320, -10], [380, 50]], width: 7 }],
        water: [[350, -44, 38, 72]],
        trees: [[200, 30, 'pine', 1.3]],
        advice: 'Deux virages et trois plateaux sur le green. Choisissez votre position avant le dernier coup.'
    },
    {
        n: 9, name: 'Le Cerisier de Caroline', par: 4, si: 13, length: 421, land: 'forest',
        bends: [[210, 22, 40]],
        rise: [[0, 12], [100, 6], [250, 8], [421, 15]],
        width: [[105, 14], [210, 15], [330, 13], [421, 12]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 31, d: 27, indent: 0.2, rotation: -90 } },
            elevation: {
                slope: { amount: 1.7, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 14 }
        },
        pin: [4, -3],
        bunkers: [[220, -17, 12, 16], [400, 15, 10, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[310, 42, 34, 60]],
        trees: [[180, 30, 'pine', 1.2]],
        advice: 'Le fairway se resserre avant le green. L’eau à droite demande une ligne contrôlée.'
    },
    {
        n: 10, name: 'Le Camélia', par: 4, si: 8, length: 453, land: 'forest',
        bends: [[230, -30, 45]],
        rise: [[0, 14], [120, 8], [280, 6], [453, 12]],
        width: [[105, 14], [230, 15], [360, 13], [453, 12]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 30, d: 28, narrowEnd: 'back' } },
            elevation: {
                slope: { amount: 1.8, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.25 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-4, 3],
        bunkers: [[240, 18, 12, 16], [435, -15, 11, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[340, -42, 36, 64]],
        advice: 'Le green fuit vers l’arrière. Un approach trop puissant peut dépasser le drapeau.'
    },
    {
        n: 11, name: 'Le Cornouiller Blanc', par: 4, si: 1, length: 475, land: 'forest',
        bends: [[250, 35, 50]],
        rise: [[0, 12], [130, 7], [300, 8], [475, 14]],
        width: [[105, 14], [250, 15], [390, 13], [475, 12]],
        tilt: [[120, 0], [250, 3], [400, 2]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 30, d: 28 } },
            elevation: {
                slope: { amount: 2.0, direction: 'right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }],
                features: [{ type: 'bump', at: { x: -7, z: -3 }, height: 0.16, radius: 5 }]
            },
            playability: { stimp: 14 }
        },
        pin: [5, -4],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        bunkers: [[270, 20, 12, 16], [455, -15, 11, 14]],
        advice: 'Le ruisseau suit la gauche et le green penche à droite. Placez le drive pour le second coup.'
    },
    {
        n: 12, name: 'La Cloche d’Or', par: 3, si: 16, length: 142, land: 'forest',
        rise: [[0, 8], [70, 5], [142, 7]],
        greenMatrix: {
            turn: 12,
            shape: { type: 'custom', contour: [{ angle: 0, radius: 10.5 }, { angle: 45, radius: 12 }, { angle: 90, radius: 17 }, { angle: 135, radius: 14 }, { angle: 180, radius: 13.5 }, { angle: 225, radius: 14.5 }, { angle: 270, radius: 17 }, { angle: 315, radius: 12 }] },
            elevation: {
                slope: { amount: 1.6, direction: 'front' },
                features: [{ type: 'hollow', at: { x: -6, z: 0 }, depth: 0.12, radius: 5 }]
            },
            playability: { stimp: 14 }
        },
        pin: [4, 0],
        creeks: [{ line: [[95, -100], [105, -45], [110, 0], [115, 45], [125, 100]], width: 8 }],
        bunkers: [[125, -12, 9, 11], [127, 12, 9, 11]],
        advice: 'Un green long et étroit derrière le ruisseau. Visez la partie large à gauche si le vent se lève.'
    },
    {
        n: 13, name: 'L’Azalée', par: 5, si: 4, length: 498, land: 'forest',
        bends: [[220, 32, 45], [360, -28, 45]],
        rise: [[0, 10], [120, 6], [280, 5], [498, 9]],
        width: [[105, 14], [220, 15], [360, 13], [498, 12]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 32, d: 29, indent: 0.24, rotation: 0 } },
            elevation: {
                slope: { amount: 1.8, direction: 'front_left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-5, -4],
        creeks: [{ line: [[150, -100], [210, -70], [270, -45], [340, -35], [420, -50], [500, -90]], width: 7 }],
        bunkers: [[250, 20, 13, 18], [480, -16, 11, 15]],
        advice: 'Le ruisseau longe la ligne de jeu. Les azalées et les pins cachent parfois le prochain virage.'
    },
    {
        n: 14, name: 'Le Sapin de Chine', par: 4, si: 12, length: 402, land: 'forest',
        bends: [[200, -24, 40]],
        rise: [[0, 12], [100, 7], [240, 8], [402, 14]],
        width: [[105, 14], [200, 15], [320, 13], [402, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 29, d: 27 } },
            elevation: {
                slope: { amount: 1.9, direction: 'left' },
                features: [{ type: 'ridge', from: { x: -2, z: -9 }, to: { x: 3, z: 7 }, height: 0.18, width: 3 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-5, -3],
        bunkers: [[210, -17, 12, 16], [385, 15, 10, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[300, 40, 34, 58]],
        advice: 'Le green penche à gauche. Le bunker droit protège la ligne la plus directe.'
    },
    {
        n: 15, name: 'L’Abord de Feu', par: 5, si: 6, length: 503, land: 'forest',
        bends: [[240, 30, 45], [370, -26, 40]],
        rise: [[0, 18], [130, 10], [300, 8], [503, 16]],
        width: [[105, 14], [240, 16], [380, 14], [503, 13]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 33, d: 30, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.4, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'rear', height: 0.22 }, { zone: 'back', height: 0.22 }]
            },
            playability: { stimp: 14 }
        },
        pin: [5, -4],
        bunkers: [[250, -18, 13, 18], [485, 16, 11, 15]],
        creeks: [{ line: [[180, -110], [220, -70], [270, -35], [320, -10], [380, 50]], width: 8 }],
        water: [[350, 44, 38, 70]],
        advice: 'Un par 5 vallonné avec trois plateaux. La position du second coup compte plus que la distance.'
    },
    {
        n: 16, name: 'Le Cercis', par: 3, si: 14, length: 155, land: 'forest',
        rise: [[0, 26], [70, 18], [155, 22]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 28, d: 25 } },
            elevation: {
                slope: { amount: 1.8, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.3 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 14 }
        },
        pin: [3, 2],
        creeks: [{ line: [[85, -100], [95, -45], [100, 0], [105, 45], [115, 100]], width: 8 }],
        bunkers: [[135, -12, 10, 12], [137, 12, 10, 12]],
        water: [[85, -38, 30, 48]],
        trees: [[90, 26, 'pine', 1.2]],
        advice: 'Le green est perché et fuit vers l’arrière. Prenez un club de plus si le vent est de face.'
    },
    {
        n: 17, name: 'Le Nandina', par: 4, si: 2, length: 402, land: 'forest',
        bends: [[210, -42, 45]],
        rise: [[0, 14], [110, 8], [250, 10], [402, 16]],
        width: [[105, 14], [210, 15], [320, 13], [402, 12]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 29, d: 28, indent: 0.22, rotation: 180 } },
            elevation: {
                slope: { amount: 1.9, direction: 'right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }],
                features: [{ type: 'bump', at: { x: -5, z: 3 }, height: 0.14, radius: 4 }]
            },
            playability: { stimp: 14 }
        },
        pin: [5, -4],
        bunkers: [[220, 18, 12, 16], [385, -15, 11, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[300, -42, 36, 62]],
        advice: 'Le virage à gauche cache le green. L’eau à gauche et le sable à droite ferment les deux issues.'
    },
    {
        n: 18, name: 'Le houx du Retour', par: 4, si: 10, length: 425, land: 'forest',
        bends: [[190, 24, 40], [320, -18, 40]],
        rise: [[0, 12], [110, 7], [260, 9], [425, 15]],
        width: [[105, 14], [200, 15], [330, 13], [425, 12]],
        greenMatrix: {
            shape: { type: 'custom', contour: [{ angle: 0, radius: 15.5 }, { angle: 45, radius: 14.5 }, { angle: 90, radius: 14 }, { angle: 135, radius: 15 }, { angle: 180, radius: 14.5 }, { angle: 225, radius: 13.5 }, { angle: 270, radius: 15 }, { angle: 315, radius: 14 }] },
            elevation: {
                slope: { amount: 1.7, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.28 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 14 }
        },
        pin: [-4, 3],
        bunkers: [[210, 18, 12, 16], [405, -15, 11, 14]],
        creeks: [{ line: [[180, -110], [220, -70], [250, -35], [280, 20], [330, 80]], width: 8 }],
        water: [[300, -42, 36, 62]],
        trees: [[340, 30, 'pine', 1.1]],
        advice: 'Le dernier trou demande un approach maîtrisé : le green fuit et l’eau reste à gauche.'
    }
].map((hole) => ({ ...hole, seed: FIRST_SEED + hole.n }));

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
