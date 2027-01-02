/**
 * Parcours original inspiré du Stadium Course de TPC Sawgrass.
 * Principes repris : par 72, terrain plat de Floride, eau et sable,
 * greens entourés de relief et par 3 îlot signature au 17.
 * Les tracés, les noms et les conseils ne reproduisent pas le parcours réel.
 *
 * Les longueurs sont en mètres et les coordonnées en (s, off), comme dans
 * course.js. Les graines 61 à 78 sont distinctes de celles des autres parcours.
 */
export const COURSE_NAME = 'Sawgrass Stadium — Inspiré';

const FIRST_SEED = 60;

export const HOLES = [
    {
        n: 1, name: 'Le Départ du Stadium', par: 4, si: 7, length: 385, land: 'sawgrass',
        bends: [[220, 20, 45]],
        rise: [[0, 5], [130, 3], [260, 4], [385, 6]],
        width: [[105, 13], [230, 14], [385, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 31, d: 27 } },
            elevation: {
                slope: { amount: 1.8, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.28 }]
            },
            playability: { stimp: 13 }
        },
        pin: [4, -3],
        bunkers: [[240, 18, 13, 18], [370, -16, 10, 14]],
        water: [[300, -45, 36, 62]],
        trees: [[190, 30, 'pine', 1.1]],
        advice: 'Le fairway se resserre après le virage. Le lac à gauche punit les drives trop à gauche.'
    },
    {
        n: 2, name: 'La Longue Marche', par: 5, si: 11, length: 495, land: 'sawgrass',
        bends: [[260, -30, 50]],
        rise: [[0, 7], [140, 5], [290, 4], [495, 6]],
        width: [[105, 13], [260, 15], [370, 13], [495, 12]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 33, d: 29, indent: 0.22, rotation: 0 } },
            elevation: {
                slope: { amount: 1.7, direction: 'front_left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'rear', height: 0.15 }, { zone: 'back', height: 0.15 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-5, -4],
        bunkers: [[260, 20, 15, 22], [450, -17, 12, 15], [450, 17, 12, 15]],
        water: [[350, 50, 45, 75]],
        advice: 'Trois coups ou deux audacieux ? Le sable garde le virage et l’eau surveille la droite.'
    },
    {
        n: 3, name: 'Le Target du Marais', par: 3, si: 17, length: 155, land: 'sawgrass',
        rise: [[0, 6], [85, 4], [155, 5]],
        greenMatrix: {
            turn: -12,
            shape: { type: 'pear', params: { w: 29, d: 25, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.5, direction: 'front' },
                features: [{ type: 'bump', at: { x: 7, z: -3 }, height: 0.15, radius: 4 }]
            },
            playability: { stimp: 13 }
        },
        pin: [4, -2],
        bunkers: [[135, -13, 11, 12], [137, 13, 11, 12]],
        water: [[80, -40, 32, 55]],
        advice: 'Un green étroit entre deux pots. Visez le centre et laissez le vent faire son travail.'
    },
    {
        n: 4, name: 'Le Coude Sec', par: 4, si: 13, length: 340, land: 'sawgrass',
        bends: [[180, -24, 40]],
        rise: [[0, 4], [110, 3], [230, 4], [340, 5]],
        width: [[105, 12], [210, 13], [340, 11]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 30, d: 26 } },
            elevation: {
                slope: { amount: 1.8, direction: 'left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }],
                features: [{ type: 'hollow', at: { x: 6, z: 3 }, depth: 0.18, radius: 5 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-5, -3],
        bunkers: [[200, 16, 12, 16], [320, -15, 10, 13]],
        water: [[260, 40, 34, 60]],
        advice: 'Le couloir tourne à gauche. Ne vous laissez pas attirer par le bunker droit.'
    },
    {
        n: 5, name: 'La Route du Risque', par: 4, si: 3, length: 425, land: 'sawgrass',
        bends: [[245, 32, 45]],
        rise: [[0, 8], [130, 5], [270, 4], [425, 7]],
        width: [[105, 12], [250, 14], [340, 12], [425, 11]],
        routes: [{ line: [[130, 5], [180, 22], [240, 30], [300, 18], [360, 5]], half: 7 }],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 29, d: 28, indent: 0.24, rotation: 180 } },
            elevation: {
                slope: { amount: 2.0, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 13 }
        },
        pin: [5, -3],
        bunkers: [[255, 20, 13, 18], [400, -14, 11, 14]],
        water: [[310, -45, 38, 70]],
        advice: 'La route droite raccourcit le trou, mais le lac et le sable restent près du green.'
    },
    {
        n: 6, name: 'Le Par 4 à Tenter', par: 4, si: 15, length: 350, land: 'sawgrass',
        bends: [[160, 12, 35]],
        rise: [[0, 5], [110, 4], [250, 4], [350, 5]],
        width: [[105, 12], [250, 13], [350, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 30, d: 26 } },
            elevation: {
                slope: { amount: 1.6, direction: 'front' },
                features: [{ type: 'bump', at: { x: -6, z: 3 }, height: 0.15, radius: 4 }, { type: 'hollow', at: { x: 7, z: -4 }, depth: 0.14, radius: 5 }]
            },
            playability: { stimp: 13 }
        },
        pin: [3, -3],
        bunkers: [[255, -15, 10, 13], [255, 15, 10, 13], [285, 0, 14, 9]],
        water: [[260, 40, 34, 55]],
        advice: 'À 350 m, le driver peut suffire si la balle roule. Le milieu du green est la cible.'
    },
    {
        n: 7, name: 'Le Virage aux Roseaux', par: 4, si: 5, length: 398, land: 'sawgrass',
        bends: [[230, -38, 45]],
        rise: [[0, 6], [130, 4], [265, 5], [398, 7]],
        width: [[105, 12], [230, 14], [320, 12], [398, 11]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 27, d: 28, narrowEnd: 'back' } },
            elevation: {
                slope: { amount: 1.8, direction: 'right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }]
            },
            playability: { stimp: 13 }
        },
        pin: [5, -4],
        bunkers: [[240, -18, 12, 16], [375, 15, 10, 14]],
        water: [[305, 42, 38, 66]],
        advice: 'Le virage à droite cache le green. Le rough haut ralentit les coups trop larges.'
    },
    {
        n: 8, name: 'Le Ruisseau du Target', par: 3, si: 18, length: 165, land: 'sawgrass',
        rise: [[0, 7], [85, 5], [165, 6]],
        greenMatrix: {
            turn: 15,
            shape: { type: 'kidney', params: { w: 30, d: 25, indent: 0.18, rotation: -90 } },
            elevation: {
                slope: { amount: 1.7, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-4, -3],
        creeks: [{ line: [[125, -100], [135, -45], [140, 0], [145, 45], [155, 100]], width: 7 }],
        bunkers: [[148, -14, 11, 13], [150, 14, 11, 13]],
        advice: 'Le ruisseau coupe juste devant le green. Choisissez le club pour la distance réelle.'
    },
    {
        n: 9, name: 'Le Double Coude', par: 5, si: 9, length: 505, land: 'sawgrass',
        bends: [[270, 36, 50], [400, -28, 45]],
        rise: [[0, 6], [150, 4], [310, 5], [505, 7]],
        width: [[105, 13], [270, 15], [400, 13], [505, 12]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 32, d: 29, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.8, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'rear', height: 0.15 }, { zone: 'back', height: 0.15 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-5, -4],
        bunkers: [[280, 20, 13, 20], [485, -16, 11, 15]],
        water: [[365, -45, 42, 78]],
        advice: 'Deux virages et un lac à gauche. La ligne prudente laisse un second coup plus long.'
    },
    {
        n: 10, name: 'Le Green Fuyant', par: 4, si: 8, length: 356, land: 'sawgrass',
        bends: [[190, 22, 40]],
        rise: [[0, 5], [100, 4], [240, 5], [356, 6]],
        width: [[105, 12], [200, 13], [356, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 29, d: 26 } },
            elevation: {
                slope: { amount: 1.6, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.25 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 13 }
        },
        pin: [4, 3],
        bunkers: [[210, -17, 11, 15], [340, 15, 10, 13]],
        water: [[275, 40, 36, 64]],
        advice: 'Le green fuit vers l’arrière. Un coup qui roule trop peut finir derrière le drapeau.'
    },
    {
        n: 11, name: 'La Grande Boucle', par: 5, si: 12, length: 487, land: 'sawgrass',
        bends: [[250, -32, 50]],
        rise: [[0, 7], [140, 5], [310, 4], [487, 6]],
        width: [[105, 13], [250, 14], [380, 13], [487, 12]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 31, d: 28, indent: 0.22, rotation: 0 } },
            elevation: {
                slope: { amount: 1.8, direction: 'front_right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }],
                features: [{ type: 'bump', at: { x: 6, z: 3 }, height: 0.14, radius: 4 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-4, -3],
        bunkers: [[270, 18, 12, 18], [465, -15, 10, 14]],
        water: [[355, 46, 40, 74]],
        advice: 'Le fairway describe une large boucle. L’eau à droite ne pardonne pas un mauvais virage.'
    },
    {
        n: 12, name: 'Le Court Défi', par: 4, si: 16, length: 270, land: 'sawgrass',
        bends: [[140, -18, 35]],
        rise: [[0, 4], [95, 3], [220, 4], [270, 5]],
        width: [[105, 12], [200, 13], [270, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 30, d: 26 } },
            elevation: {
                slope: { amount: 1.5, direction: 'front' },
                features: [{ type: 'bump', at: { x: -7, z: -2 }, height: 0.18, radius: 5 }, { type: 'hollow', at: { x: 6, z: 2 }, depth: 0.15, radius: 5 }]
            },
            playability: { stimp: 13 }
        },
        pin: [3, -3],
        bunkers: [[220, -14, 10, 13], [220, 14, 10, 13], [255, 0, 13, 9]],
        water: [[245, 42, 34, 55]],
        advice: 'Un par 4 court où le driver devient une option. Les deux pots protègent l’axe.'
    },
    {
        n: 13, name: 'Le Pot de Floride', par: 3, si: 14, length: 159, land: 'sawgrass',
        rise: [[0, 6], [75, 4], [159, 5]],
        greenMatrix: {
            turn: -18,
            shape: { type: 'pear', params: { w: 27, d: 23, narrowEnd: 'front' } },
            elevation: {
                slope: { amount: 1.8, direction: 'left' },
                features: [{ type: 'bump', at: { x: 6, z: 0 }, height: 0.12, radius: 4 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-4, 0],
        bunkers: [[130, -12, 10, 12], [132, 12, 10, 12]],
        water: [[85, 40, 32, 52]],
        advice: 'Le green penche à gauche et les pots sont serrés. Visez large du bon côté.'
    },
    {
        n: 14, name: 'La Traversée du Sable', par: 4, si: 1, length: 405, land: 'sawgrass',
        bends: [[215, 28, 45]],
        rise: [[0, 6], [130, 4], [270, 5], [405, 7]],
        width: [[105, 12], [230, 13], [340, 11], [405, 11]],
        greenMatrix: {
            shape: { type: 'custom', contour: [{ angle: 0, radius: 14 }, { angle: 45, radius: 15 }, { angle: 90, radius: 13.5 }, { angle: 135, radius: 12 }, { angle: 180, radius: 14 }, { angle: 225, radius: 14.5 }, { angle: 270, radius: 13.5 }, { angle: 315, radius: 12.5 }] },
            elevation: {
                slope: { amount: 1.9, direction: 'front_left' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }]
            },
            playability: { stimp: 13 }
        },
        pin: [5, -4],
        bunkers: [[235, -17, 12, 16], [385, 15, 11, 14]],
        water: [[310, -45, 38, 70]],
        advice: 'Le trou le plus exigeant : le sable à gauche et l’eau à droite encadrent le second coup.'
    },
    {
        n: 15, name: 'Le Rough Haut', par: 4, si: 6, length: 390, land: 'sawgrass',
        bends: [[210, -26, 40]],
        rise: [[0, 5], [120, 4], [260, 5], [390, 6]],
        width: [[105, 12], [220, 14], [320, 12], [390, 11]],
        greenMatrix: {
            shape: { type: 'kidney', params: { w: 27, d: 26, indent: 0.2, rotation: 180 } },
            elevation: {
                slope: { amount: 1.8, direction: 'right' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.25 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-5, -3],
        bunkers: [[230, 17, 12, 16], [370, -14, 10, 13]],
        water: [[295, 44, 36, 64]],
        advice: 'Restez dans le couloir : l’herbe haute mange le spin et le green penche à droite.'
    },
    {
        n: 16, name: 'Le Dernier Risque', par: 5, si: 10, length: 455, land: 'sawgrass',
        bends: [[230, 30, 45], [350, -24, 40]],
        rise: [[0, 7], [130, 5], [270, 4], [455, 6]],
        width: [[105, 13], [230, 14], [340, 13], [455, 12]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 31, d: 28 } },
            elevation: {
                slope: { amount: 1.7, direction: 'front' },
                tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.2 }],
                features: [{ type: 'ridge', from: { x: -7, z: -1 }, to: { x: 7, z: -1 }, height: 0.16, width: 3 }]
            },
            playability: { stimp: 13 }
        },
        pin: [4, -4],
        bunkers: [[240, -18, 12, 17], [430, 15, 11, 14]],
        water: [[330, 46, 40, 72]],
        advice: 'Une dernière occasion de prendre un risque avant l’îlot. La ligne prudente laisse un wedge.'
    },
    {
        n: 17, name: 'L’Îlot du Stadium', par: 3, si: 4, length: 125, land: 'sawgrass',
        islands: true, waterLevel: 1, from: 999, shore: 6,
        rise: [[0, 7], [60, 4], [125, 3.5]],
        water: [[115, 0, 170, 170]],
        greenMatrix: {
            shape: { type: 'ellipse', params: { w: 26, d: 24 } },
            elevation: {
                slope: { amount: 1.3, direction: 'front' },
                features: [{ type: 'bump', at: { x: -5, z: -4 }, height: 0.12, radius: 4 }]
            },
            playability: { stimp: 13 }
        },
        pin: [3, 0],
        bunkers: [[115, 11, 7, 7]],
        advice: 'Le green est l’unique îlot : pas de fairway, pas de secours. Seul le centre ou l’eau.'
    },
    {
        n: 18, name: 'Le Retour au club-house', par: 4, si: 2, length: 420, land: 'sawgrass',
        bends: [[190, -22, 40], [310, 18, 40]],
        rise: [[0, 6], [130, 4], [270, 5], [420, 7]],
        width: [[105, 12], [210, 14], [310, 12], [420, 11]],
        greenMatrix: {
            shape: { type: 'pear', params: { w: 30, d: 28, narrowEnd: 'back' } },
            elevation: {
                slope: { amount: 1.7, direction: 'back' },
                tiers: [{ zone: 'front', height: 0.25 }, { zone: 'back', height: 0 }]
            },
            playability: { stimp: 13 }
        },
        pin: [-4, 3],
        bunkers: [[220, 18, 12, 16], [385, -15, 11, 14]],
        water: [[295, -45, 38, 66]],
        trees: [[340, 30, 'oak', 1.05]],
        advice: 'Le dernier trou demande un coup précis. Le green fuit et l’eau reste à gauche.'
    }
].map((hole) => ({ ...hole, seed: FIRST_SEED + hole.n }));

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
