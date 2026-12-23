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
        n: 1, name: 'Le Départ du Stadium', par: 4, si: 7, length: 360, land: 'sawgrass',
        bends: [[205, 20, 45]],
        rise: [[0, 5], [120, 3], [240, 4], [360, 6]],
        width: [[105, 13], [220, 14], [360, 12]],
        green: { w: 30, d: 26, tiers: 2, slope: 2.4, dir: 'front' }, pin: [4, -3],
        bunkers: [[220, 18, 12, 18], [345, -16, 10, 14]],
        water: [[285, -42, 34, 58]],
        trees: [[180, 30, 'pine', 1.1]],
        advice: 'Le fairway se resserre après le virage. Le lac à gauche punit les drives trop à gauche.'
    },
    {
        n: 2, name: 'La Longue Marche', par: 5, si: 11, length: 465, land: 'sawgrass',
        bends: [[245, -30, 50]],
        rise: [[0, 7], [130, 5], [280, 4], [465, 6]],
        width: [[105, 13], [250, 15], [360, 13], [465, 12]],
        green: { w: 32, d: 28, tiers: 2, slope: 2.6, dir: 'front' }, pin: [-5, -4],
        bunkers: [[250, 20, 14, 22], [445, -17, 11, 15], [445, 17, 11, 15]],
        water: [[330, 45, 42, 70]],
        advice: 'Trois coups ou deux audacieux ? Le sable garde le virage et l’eau surveille la droite.'
    },
    {
        n: 3, name: 'Le Target du Marais', par: 3, si: 17, length: 145, land: 'sawgrass',
        rise: [[0, 6], [80, 4], [145, 5]],
        green: { w: 28, d: 24, tiers: 1, slope: 2.2, dir: 'front', turn: -12 }, pin: [4, -2],
        bunkers: [[128, -13, 10, 12], [130, 13, 10, 12]],
        water: [[70, -38, 30, 50]],
        advice: 'Un green étroit entre deux pots. Visez le centre et laissez le vent faire son travail.'
    },
    {
        n: 4, name: 'Le Coude Sec', par: 4, si: 13, length: 328, land: 'sawgrass',
        bends: [[170, -24, 40]],
        rise: [[0, 4], [100, 3], [220, 4], [328, 5]],
        width: [[105, 12], [200, 13], [328, 11]],
        green: { w: 29, d: 25, tiers: 2, slope: 2.5, dir: 'left' }, pin: [-5, -3],
        bunkers: [[190, 16, 11, 16], [310, -15, 10, 13]],
        water: [[245, 38, 32, 55]],
        advice: 'Le couloir tourne à gauche. Ne vous laissez pas attirer par le bunker droit.'
    },
    {
        n: 5, name: 'La Route du Risque', par: 4, si: 3, length: 408, land: 'sawgrass',
        bends: [[235, 32, 45]],
        rise: [[0, 8], [120, 5], [260, 4], [408, 7]],
        width: [[105, 12], [240, 14], [330, 12], [408, 11]],
        routes: [{ line: [[130, 5], [180, 22], [240, 30], [300, 18], [360, 5]], half: 7 }],
        green: { w: 28, d: 27, tiers: 2, slope: 2.8, dir: 'front' }, pin: [5, -4],
        bunkers: [[245, 20, 12, 18], [390, -14, 10, 14]],
        water: [[300, -42, 36, 65]],
        advice: 'La route droite raccourcit le trou, mais le lac et le sable restent près du green.'
    },
    {
        n: 6, name: 'Le Par 4 à Tenter', par: 4, si: 15, length: 300, land: 'sawgrass',
        bends: [[150, 12, 35]],
        rise: [[0, 5], [100, 4], [220, 4], [300, 5]],
        width: [[105, 12], [220, 13], [300, 12]],
        green: { w: 30, d: 26, tiers: 1, slope: 2.3, dir: 'front' }, pin: [3, -3],
        bunkers: [[255, -15, 10, 13], [255, 15, 10, 13], [285, 0, 14, 9]],
        water: [[260, 40, 32, 52]],
        advice: 'À 300 m, le driver peut suffire si la balle roule. Le milieu du green est la cible.'
    },
    {
        n: 7, name: 'Le Virage aux Roseaux', par: 4, si: 5, length: 372, land: 'sawgrass',
        bends: [[220, -38, 45]],
        rise: [[0, 6], [120, 4], [250, 5], [372, 7]],
        width: [[105, 12], [220, 14], [300, 12], [372, 11]],
        green: { w: 27, d: 28, tiers: 2, slope: 2.7, dir: 'right' }, pin: [5, -4],
        bunkers: [[230, -18, 12, 16], [350, 15, 10, 14]],
        water: [[290, 40, 36, 62]],
        advice: 'Le virage à droite cache le green. Le rough haut ralentit les coups trop larges.'
    },
    {
        n: 8, name: 'Le Ruisseau du Target', par: 3, si: 18, length: 178, land: 'sawgrass',
        rise: [[0, 7], [90, 5], [178, 6]],
        green: { w: 30, d: 25, tiers: 2, slope: 2.4, dir: 'front', turn: 15 }, pin: [-4, -3],
        creeks: [{ line: [[135, -100], [145, -45], [150, 0], [155, 45], [165, 100]], width: 7 }],
        bunkers: [[158, -14, 11, 13], [160, 14, 11, 13]],
        advice: 'Le ruisseau coupe juste devant le green. Choisissez le club pour la distance réelle.'
    },
    {
        n: 9, name: 'Le Double Coude', par: 5, si: 9, length: 500, land: 'sawgrass',
        bends: [[260, 36, 50], [390, -28, 45]],
        rise: [[0, 6], [140, 4], [300, 5], [500, 7]],
        width: [[105, 13], [260, 15], [390, 13], [500, 12]],
        green: { w: 32, d: 29, tiers: 2, slope: 2.5, dir: 'front' }, pin: [-5, -4],
        bunkers: [[270, 20, 13, 20], [480, -16, 11, 15]],
        water: [[350, -45, 40, 75]],
        advice: 'Deux virages et un lac à gauche. La ligne prudente laisse un second coup plus long.'
    },
    {
        n: 10, name: 'Le Green Fuyant', par: 4, si: 8, length: 358, land: 'sawgrass',
        bends: [[190, 22, 40]],
        rise: [[0, 5], [100, 4], [240, 5], [358, 6]],
        width: [[105, 12], [200, 13], [358, 12]],
        green: { w: 29, d: 26, tiers: 2, slope: 2.6, dir: 'back' }, pin: [4, 3],
        bunkers: [[210, -17, 11, 15], [340, 15, 10, 13]],
        water: [[275, 40, 34, 60]],
        advice: 'Le green fuit vers l’arrière. Un coup qui roule trop peut finir derrière le drapeau.'
    },
    {
        n: 11, name: 'La Grande Boucle', par: 5, si: 12, length: 475, land: 'sawgrass',
        bends: [[250, -32, 50]],
        rise: [[0, 7], [130, 5], [300, 4], [475, 6]],
        width: [[105, 13], [250, 14], [370, 13], [475, 12]],
        green: { w: 31, d: 28, tiers: 2, slope: 2.7, dir: 'front' }, pin: [-4, -4],
        bunkers: [[260, 18, 12, 18], [455, -15, 10, 14]],
        water: [[340, 44, 38, 70]],
        advice: 'Le fairway describe une large boucle. L’eau à droite ne pardonne pas un mauvais virage.'
    },
    {
        n: 12, name: 'Le Court Défi', par: 4, si: 16, length: 300, land: 'sawgrass',
        bends: [[135, -18, 35]],
        rise: [[0, 4], [90, 3], [200, 4], [300, 5]],
        width: [[105, 12], [200, 13], [300, 12]],
        green: { w: 30, d: 26, tiers: 1, slope: 2.2, dir: 'front' }, pin: [3, -3],
        bunkers: [[235, -14, 10, 13], [235, 14, 10, 13], [285, 0, 13, 9]],
        water: [[260, 40, 32, 52]],
        advice: 'Un par 4 court où le driver devient une option. Les deux pots protègent l’axe.'
    },
    {
        n: 13, name: 'Le Pot de Floride', par: 3, si: 14, length: 143, land: 'sawgrass',
        rise: [[0, 6], [70, 4], [143, 5]],
        green: { w: 27, d: 23, tiers: 1, slope: 2.1, dir: 'left', turn: -18 }, pin: [-4, 0],
        bunkers: [[125, -12, 10, 12], [127, 12, 10, 12]],
        water: [[75, 38, 30, 48]],
        advice: 'Le green penche à gauche et les pots sont serrés. Visez large du bon côté.'
    },
    {
        n: 14, name: 'La Traversée du Sable', par: 4, si: 1, length: 399, land: 'sawgrass',
        bends: [[210, 28, 45]],
        rise: [[0, 6], [120, 4], [260, 5], [399, 7]],
        width: [[105, 12], [220, 13], [330, 11], [399, 11]],
        green: { w: 28, d: 27, tiers: 2, slope: 2.8, dir: 'front' }, pin: [5, -4],
        bunkers: [[230, -17, 12, 16], [380, 15, 11, 14]],
        water: [[300, -42, 36, 65]],
        advice: 'Le trou le plus exigeant : le sable à gauche et l’eau à droite encadrent le second coup.'
    },
    {
        n: 15, name: 'Le Rough Haut', par: 4, si: 6, length: 385, land: 'sawgrass',
        bends: [[200, -26, 40]],
        rise: [[0, 5], [110, 4], [250, 5], [385, 6]],
        width: [[105, 12], [210, 14], [300, 12], [385, 11]],
        green: { w: 27, d: 26, tiers: 2, slope: 2.5, dir: 'right' }, pin: [-5, -3],
        bunkers: [[220, 17, 12, 16], [365, -14, 10, 13]],
        water: [[285, 42, 34, 60]],
        advice: 'Restez dans le couloir : l’herbe haute mange le spin et le green penche à droite.'
    },
    {
        n: 16, name: 'Le Dernier Risque', par: 5, si: 10, length: 445, land: 'sawgrass',
        bends: [[220, 30, 45], [340, -24, 40]],
        rise: [[0, 7], [120, 5], [260, 4], [445, 6]],
        width: [[105, 13], [220, 14], [330, 13], [445, 12]],
        green: { w: 31, d: 28, tiers: 2, slope: 2.6, dir: 'front' }, pin: [4, -4],
        bunkers: [[230, -18, 12, 17], [425, 15, 11, 14]],
        water: [[320, 44, 38, 68]],
        advice: 'Une dernière occasion de prendre un risque avant l’îlot. La ligne prudente laisse un wedge.'
    },
    {
        n: 17, name: 'L’Îlot du Stadium', par: 3, si: 4, length: 125, land: 'sawgrass',
        islands: true, waterLevel: 1, from: 999, shore: 6,
        rise: [[0, 7], [60, 4], [125, 3.5]],
        water: [[115, 0, 150, 160]],
        green: { w: 26, d: 24, tiers: 1, slope: 2, dir: 'front' }, pin: [3, 0],
        bunkers: [[115, 11, 7, 7]],
        advice: 'Le green est l’unique îlot. Pas de fairway, pas de secours : seulement le centre ou l’eau.'
    },
    {
        n: 18, name: 'Le Retour au club-house', par: 4, si: 2, length: 390, land: 'sawgrass',
        bends: [[180, -22, 40], [300, 18, 40]],
        rise: [[0, 6], [120, 4], [260, 5], [390, 7]],
        width: [[105, 12], [200, 14], [300, 12], [390, 11]],
        green: { w: 30, d: 28, tiers: 2, slope: 2.7, dir: 'back' }, pin: [-4, 3],
        bunkers: [[210, 18, 12, 16], [370, -15, 11, 14]],
        water: [[285, -42, 36, 62]],
        trees: [[330, 30, 'oak', 1.05]],
        advice: 'Le dernier trou demande un coup précis. Le green fuit et l’eau reste à gauche.'
    }
].map((hole) => ({ ...hole, seed: FIRST_SEED + hole.n }));

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
