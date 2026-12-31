/**
 * Parcours original inspiré du Stadium Course de TPC Sawgrass.
 * Principes repris : par 72, terrain plat de Floride, eau et sable,
 * greens entourés de relief et par 3 îlot signature au 17.
 * Les tracés, les noms et les conseils ne reproduisent pas le parcours réel.
 *
 * Les longueurs sont en mètres et les coordonnées en (s, off), comme dans
 * course.js. Les graines 61 à 78 sont distinctes de celles des autres parcours.
 */
import {
    greenMatrixFromLegacy, greenKidney as kidney, greenPear as pear, greenCustom as custom,
    greenBump as bump, greenHollow as hollow, greenRidge as ridge
} from './matrices/greenMatrix.js';

export const COURSE_NAME = 'Sawgrass Stadium — Inspiré';

const FIRST_SEED = 60;

const GREEN_STYLES = {
    1: { shape: pear('front'), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.3 }], features: [ridge(-8, 0, 8, 0, 0.25, 3)] } },
    2: { shape: kidney(0.18, -15), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [bump(-5, -3, 0.3, 4), bump(6, 3, 0.25, 4), hollow(0, 5, 0.2, 3)] } },
    3: { shape: pear('front'), elevation: { slope: { amount: 2.4, direction: 'back' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-7, 0, 7, 0, 0.25, 3)] } },
    4: { shape: custom([12, 16, 16, 12, 10, 12, 16, 17]), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.4 }], features: [bump(-5, -3, 0.3, 3), hollow(5, 3, 0.3, 3), ridge(-8, 0, 8, 0, 0.25, 2.5)] } },
    5: { shape: pear('front'), elevation: { features: [ridge(-8, -3, 8, 3, 0.35, 3), hollow(4, 4, 0.25, 3)] } },
    6: { shape: custom([14, 15, 14, 12, 11, 12, 14, 15]), elevation: { slope: { amount: 2.5, direction: 'left' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-7, 0, 7, 0, 0.3, 2.5)] } },
    7: { shape: kidney(0.2, 25), elevation: { slope: { amount: 2.8, direction: 'back' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.4 }], features: [hollow(4, -3, 0.25, 3)] } },
    8: { shape: custom([9, 12, 17, 16, 10, 9, 11, 12]), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-6, -2, 6, 2, 0.3, 2.5)] } },
    9: { shape: custom([8, 11, 16, 15, 9, 8, 11, 12]), elevation: { slope: { amount: 2.8, direction: 'back_right' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.4 }], features: [ridge(-7, 0, 7, 0, 0.3, 2.5)] } },
    10: { shape: pear('back'), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-7, 0, 7, 0, 0.25, 3), hollow(4, 3, 0.2, 3)] } },
    11: { shape: kidney(0.2, -30), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [hollow(-4, 3, 0.25, 3), ridge(-8, -2, 8, 2, 0.25, 3)] } },
    12: { shape: custom([12, 16, 16, 12, 10, 12, 16, 17]), elevation: { slope: { amount: 2.5, direction: 'left' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'middle', height: 0.25 }, { zone: 'back', height: 0.5 }], features: [bump(-4, -3, 0.25, 3), hollow(5, 3, 0.25, 3)] } },
    13: { shape: custom([13, 17, 15, 11, 9, 11, 15, 16]), elevation: { slope: { amount: 2.4, direction: 'left' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'middle', height: 0.25 }, { zone: 'back', height: 0.5 }], features: [bump(5, 4, 0.3, 3), hollow(-5, 0, 0.3, 3)] } },
    14: { shape: custom([15, 20, 18, 14, 14, 16, 20, 18]), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'middle', height: 0.25 }, { zone: 'back', height: 0.5 }], features: [bump(-5, -4, 0.35, 4), bump(6, 3, 0.35, 4), hollow(0, 6, 0.3, 4), ridge(-10, 0, 10, 0, 0.3, 3)] } },
    15: { shape: pear('front'), elevation: { tiers: [{ zone: 'front', height: 0 }, { zone: 'middle', height: 0.25 }, { zone: 'back', height: 0.5 }], features: [ridge(-8, 0, 8, 0, 0.3, 3), hollow(4, 4, 0.25, 3)] } },
    16: { shape: kidney(0.18, 15), elevation: { slope: { amount: 2.6, direction: 'right' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-8, -2, 8, 2, 0.3, 3), hollow(4, 4, 0.25, 3)] } },
    17: { shape: custom([9, 12, 15, 17, 18, 16, 14, 11]), elevation: { slope: { amount: 1.6, direction: 'front' }, features: [bump(-3, 2, 0.18, 4), hollow(5, -2, 0.12, 3)] } },
    18: { shape: kidney(0.28, -20), elevation: { slope: { amount: 2.7, direction: 'back' }, tiers: [{ zone: 'front', height: 0 }, { zone: 'back', height: 0.35 }], features: [ridge(-8, 0, 8, 0, 0.25, 3), hollow(4, 4, 0.2, 3)] } }
};

export const HOLES = [
    {
        n: 1, name: 'Le Départ du Stadium', par: 4, si: 7, length: 385, land: 'sawgrass',
        bends: [[220, 20, 45]],
        rise: [[0, 5], [130, 3], [260, 4], [385, 6]],
        width: [[105, 13], [230, 14], [385, 12]],
        green: { w: 31, d: 27, tiers: 2, slope: 2.4, dir: 'front' }, pin: [4, -3],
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
        green: { w: 33, d: 29, tiers: 2, slope: 2.6, dir: 'front' }, pin: [-5, -4],
        bunkers: [[260, 20, 15, 22], [450, -17, 12, 15], [450, 17, 12, 15]],
        water: [[350, 50, 45, 75]],
        advice: 'Trois coups ou deux audacieux ? Le sable garde le virage et l’eau surveille la droite.'
    },
    {
        n: 3, name: 'Le Target du Marais', par: 3, si: 17, length: 155, land: 'sawgrass',
        rise: [[0, 6], [85, 4], [155, 5]],
        green: { w: 29, d: 25, tiers: 1, slope: 2.2, dir: 'front', turn: -12 }, pin: [4, -2],
        bunkers: [[135, -13, 11, 12], [137, 13, 11, 12]],
        water: [[80, -40, 32, 55]],
        advice: 'Un green étroit entre deux pots. Visez le centre et laissez le vent faire son travail.'
    },
    {
        n: 4, name: 'Le Coude Sec', par: 4, si: 13, length: 340, land: 'sawgrass',
        bends: [[180, -24, 40]],
        rise: [[0, 4], [110, 3], [230, 4], [340, 5]],
        width: [[105, 12], [210, 13], [340, 11]],
        green: { w: 30, d: 26, tiers: 2, slope: 2.5, dir: 'left' }, pin: [-5, -3],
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
        green: { w: 29, d: 28, tiers: 2, slope: 2.8, dir: 'front' }, pin: [5, -4],
        bunkers: [[255, 20, 13, 18], [400, -14, 11, 14]],
        water: [[310, -45, 38, 70]],
        advice: 'La route droite raccourcit le trou, mais le lac et le sable restent près du green.'
    },
    {
        n: 6, name: 'Le Par 4 à Tenter', par: 4, si: 15, length: 350, land: 'sawgrass',
        bends: [[160, 12, 35]],
        rise: [[0, 5], [110, 4], [250, 4], [350, 5]],
        width: [[105, 12], [250, 13], [350, 12]],
        green: { w: 30, d: 26, tiers: 1, slope: 2.3, dir: 'front' }, pin: [3, -3],
        bunkers: [[255, -15, 10, 13], [255, 15, 10, 13], [285, 0, 14, 9]],
        water: [[260, 40, 34, 55]],
        advice: 'À 350 m, le driver peut suffire si la balle roule. Le milieu du green est la cible.'
    },
    {
        n: 7, name: 'Le Virage aux Roseaux', par: 4, si: 5, length: 398, land: 'sawgrass',
        bends: [[230, -38, 45]],
        rise: [[0, 6], [130, 4], [265, 5], [398, 7]],
        width: [[105, 12], [230, 14], [320, 12], [398, 11]],
        green: { w: 27, d: 28, tiers: 2, slope: 2.7, dir: 'right' }, pin: [5, -4],
        bunkers: [[240, -18, 12, 16], [375, 15, 10, 14]],
        water: [[305, 42, 38, 66]],
        advice: 'Le virage à droite cache le green. Le rough haut ralentit les coups trop larges.'
    },
    {
        n: 8, name: 'Le Ruisseau du Target', par: 3, si: 18, length: 165, land: 'sawgrass',
        rise: [[0, 7], [85, 5], [165, 6]],
        green: { w: 30, d: 25, tiers: 2, slope: 2.4, dir: 'front', turn: 15 }, pin: [-4, -3],
        creeks: [{ line: [[125, -100], [135, -45], [140, 0], [145, 45], [155, 100]], width: 7 }],
        bunkers: [[148, -14, 11, 13], [150, 14, 11, 13]],
        advice: 'Le ruisseau coupe juste devant le green. Choisissez le club pour la distance réelle.'
    },
    {
        n: 9, name: 'Le Double Coude', par: 5, si: 9, length: 505, land: 'sawgrass',
        bends: [[270, 36, 50], [400, -28, 45]],
        rise: [[0, 6], [150, 4], [310, 5], [505, 7]],
        width: [[105, 13], [270, 15], [400, 13], [505, 12]],
        green: { w: 32, d: 29, tiers: 2, slope: 2.5, dir: 'front' }, pin: [-5, -4],
        bunkers: [[280, 20, 13, 20], [485, -16, 11, 15]],
        water: [[365, -45, 42, 78]],
        advice: 'Deux virages et un lac à gauche. La ligne prudente laisse un second coup plus long.'
    },
    {
        n: 10, name: 'Le Green Fuyant', par: 4, si: 8, length: 356, land: 'sawgrass',
        bends: [[190, 22, 40]],
        rise: [[0, 5], [100, 4], [240, 5], [356, 6]],
        width: [[105, 12], [200, 13], [356, 12]],
        green: { w: 29, d: 26, tiers: 2, slope: 2.6, dir: 'back' }, pin: [4, 3],
        bunkers: [[210, -17, 11, 15], [340, 15, 10, 13]],
        water: [[275, 40, 36, 64]],
        advice: 'Le green fuit vers l’arrière. Un coup qui roule trop peut finir derrière le drapeau.'
    },
    {
        n: 11, name: 'La Grande Boucle', par: 5, si: 12, length: 487, land: 'sawgrass',
        bends: [[250, -32, 50]],
        rise: [[0, 7], [140, 5], [310, 4], [487, 6]],
        width: [[105, 13], [250, 14], [380, 13], [487, 12]],
        green: { w: 31, d: 28, tiers: 2, slope: 2.7, dir: 'front' }, pin: [-4, -4],
        bunkers: [[270, 18, 12, 18], [465, -15, 10, 14]],
        water: [[355, 46, 40, 74]],
        advice: 'Le fairway describe une large boucle. L’eau à droite ne pardonne pas un mauvais virage.'
    },
    {
        n: 12, name: 'Le Court Défi', par: 4, si: 16, length: 270, land: 'sawgrass',
        bends: [[140, -18, 35]],
        rise: [[0, 4], [95, 3], [220, 4], [270, 5]],
        width: [[105, 12], [200, 13], [270, 12]],
        green: { w: 30, d: 26, tiers: 1, slope: 2.2, dir: 'front' }, pin: [3, -3],
        bunkers: [[220, -14, 10, 13], [220, 14, 10, 13], [255, 0, 13, 9]],
        water: [[245, 42, 34, 55]],
        advice: 'Un par 4 court où le driver devient une option. Les deux pots protègent l’axe.'
    },
    {
        n: 13, name: 'Le Pot de Floride', par: 3, si: 14, length: 159, land: 'sawgrass',
        rise: [[0, 6], [75, 4], [159, 5]],
        green: { w: 27, d: 23, tiers: 1, slope: 2.1, dir: 'left', turn: -18 }, pin: [-4, 0],
        bunkers: [[130, -12, 10, 12], [132, 12, 10, 12]],
        water: [[85, 40, 32, 52]],
        advice: 'Le green penche à gauche et les pots sont serrés. Visez large du bon côté.'
    },
    {
        n: 14, name: 'La Traversée du Sable', par: 4, si: 1, length: 405, land: 'sawgrass',
        bends: [[215, 28, 45]],
        rise: [[0, 6], [130, 4], [270, 5], [405, 7]],
        width: [[105, 12], [230, 13], [340, 11], [405, 11]],
        green: { w: 28, d: 27, tiers: 2, slope: 2.8, dir: 'front' }, pin: [5, -4],
        bunkers: [[235, -17, 12, 16], [385, 15, 11, 14]],
        water: [[310, -45, 38, 70]],
        advice: 'Le trou le plus exigeant : le sable à gauche et l’eau à droite encadrent le second coup.'
    },
    {
        n: 15, name: 'Le Rough Haut', par: 4, si: 6, length: 390, land: 'sawgrass',
        bends: [[210, -26, 40]],
        rise: [[0, 5], [120, 4], [260, 5], [390, 6]],
        width: [[105, 12], [220, 14], [320, 12], [390, 11]],
        green: { w: 27, d: 26, tiers: 2, slope: 2.5, dir: 'right' }, pin: [-5, -3],
        bunkers: [[230, 17, 12, 16], [370, -14, 10, 13]],
        water: [[295, 44, 36, 64]],
        advice: 'Restez dans le couloir : l’herbe haute mange le spin et le green penche à droite.'
    },
    {
        n: 16, name: 'Le Dernier Risque', par: 5, si: 10, length: 455, land: 'sawgrass',
        bends: [[230, 30, 45], [350, -24, 40]],
        rise: [[0, 7], [130, 5], [270, 4], [455, 6]],
        width: [[105, 13], [230, 14], [340, 13], [455, 12]],
        green: { w: 31, d: 28, tiers: 2, slope: 2.6, dir: 'front' }, pin: [4, -4],
        bunkers: [[240, -18, 12, 17], [430, 15, 11, 14]],
        water: [[330, 46, 40, 72]],
        advice: 'Une dernière occasion de prendre un risque avant l’îlot. La ligne prudente laisse un wedge.'
    },
    {
        n: 17, name: 'L’Îlot du Stadium', par: 3, si: 4, length: 125, land: 'sawgrass',
        islands: true, waterLevel: 1, from: 999, shore: 6,
        rise: [[0, 7], [60, 4], [125, 3.5]],
        water: [[115, 0, 170, 170]],
        green: { w: 26, d: 24, tiers: 1, slope: 2, dir: 'front' }, pin: [3, 0],
        bunkers: [[115, 11, 7, 7]],
        advice: 'Le green est l’unique îlot : pas de fairway, pas de secours. Seul le centre ou l’eau.'
    },
    {
        n: 18, name: 'Le Retour au club-house', par: 4, si: 2, length: 420, land: 'sawgrass',
        bends: [[190, -22, 40], [310, 18, 40]],
        rise: [[0, 6], [130, 4], [270, 5], [420, 7]],
        width: [[105, 12], [210, 14], [310, 12], [420, 11]],
        green: { w: 30, d: 28, tiers: 2, slope: 2.7, dir: 'back' }, pin: [-4, 3],
        bunkers: [[220, 18, 12, 16], [385, -15, 11, 14]],
        water: [[295, -45, 38, 66]],
        trees: [[340, 30, 'oak', 1.05]],
        advice: 'Le dernier trou demande un coup précis. Le green fuit et l’eau reste à gauche.'
    }
].map((hole) => {
    const green = { ...hole.green, stimp: 13 };
    return { ...hole, green, greenMatrix: greenMatrixFromLegacy(green, GREEN_STYLES[hole.n]), seed: FIRST_SEED + hole.n };
});

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
