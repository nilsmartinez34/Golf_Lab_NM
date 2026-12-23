/**
 * Parcours expert, 18 trous, par 71 : du target golf. Court, mais chaque coup vise une île.
 * Neuf trous dans les lagunes, puis neuf sur des îlots rocheux en pleine mer.
 *
 * Même format que `course.js` (guide : documentation/creer_un_parcours.md), avec en plus :
 *  - islands    : l'eau prend tout ce qui n'est pas fairway, green, départ ou bunker.
 *                 Les coupures (`gaps`) séparent les îles ; `shore` = largeur du rough autour (6 m par défaut)
 *  - waterLevel : altitude commune des lacs du trou
 */
export const COURSE_NAME = "L'Archipel";

const FIRST_SEED = 40; // tirages du relief, distincts de ceux de l'autre parcours

export const HOLES = [
    // --- Aller : les lagunes ---
    {
        n: 1, name: 'Le Premier Saut', par: 4, si: 13, length: 340, land: 'lagoon', islands: true, waterLevel: 1, from: 158,
        bends: [[205, 24, 40]],
        rise: [[0, 9], [150, 3], [250, 3], [340, 4]],
        width: [[158, 15], [210, 15], [270, 11], [340, 12]],
        gaps: [[236, 258], [288, 312]],
        water: [[205, 0, 150, 330]],
        green: { w: 29, d: 26, tiers: 2, slope: 2.4, dir: 'front' }, pin: [-5, -3],
        bunkers: [[188, -19, 11, 22], [216, 19, 11, 24], [332, -20, 9, 13], [348, 18, 10, 12]],
        advice: 'Première île à 200 m : un fer 4 suffit. La seconde, minuscule, ne se tente qu\'au driver.'
    },
    {
        n: 2, name: 'Le Timbre-Poste', par: 3, si: 11, length: 132, land: 'lagoon', islands: true, waterLevel: 1, from: 999,
        rise: [[0, 8], [70, 4], [132, 3.4]],
        water: [[122, 0, 150, 160]],
        green: { w: 27, d: 23, tiers: 1, slope: 2, dir: 'front' }, pin: [4, 2],
        bunkers: [[122, 12, 7, 7]],
        advice: "Le green est l'île. Oubliez le drapeau : le milieu, et rien d'autre."
    },
    {
        n: 3, name: 'Le Serpent de Mer', par: 5, si: 5, length: 475, land: 'lagoon', islands: true, waterLevel: 1, from: 125,
        bends: [[215, 42, 45], [345, -48, 45]],
        rise: [[0, 9], [125, 3], [300, 3], [475, 4]],
        width: [[125, 13], [230, 15], [330, 15], [400, 13], [475, 12]],
        gaps: [[256, 288], [402, 442]],
        water: [[120, 8, 118, 210], [330, 0, 136, 330]],
        green: { w: 30, d: 25, tiers: 2, slope: 2.6, dir: 'front' }, pin: [6, -3],
        bunkers: [[190, -21, 14, 46], [236, 20, 11, 20], [338, 21, 13, 40], [386, -17, 9, 14], [464, -20, 10, 14], [488, 6, 20, 8]],
        advice: 'Trois îles en S. Un bois 3 au bout de la première ouvre le green en deux, tout en porté.'
    },
    {
        n: 4, name: 'Le Radeau', par: 4, si: 15, length: 298, land: 'lagoon', islands: true, waterLevel: 1, from: 148,
        bends: [[190, -34, 45]],
        rise: [[0, 14], [148, 4], [220, 3], [298, 4]],
        width: [[148, 13], [185, 14], [225, 11], [298, 11]],
        gaps: [[218, 300]],
        water: [[180, -8, 165, 300]],
        green: { w: 31, d: 24, tiers: 1, slope: 2.2, dir: 'front' }, pin: [-4, 0],
        bunkers: [[182, 20, 12, 40], [206, -17, 8, 14], [284, 15, 9, 9], [304, -18, 9, 13]],
        advice: 'Le driver touche le green par-dessus la lagune. La raison dit fer 5, puis un wedge.'
    },
    {
        n: 5, name: 'La Griffe', par: 4, si: 3, length: 385, land: 'lagoon', islands: true, waterLevel: 1, from: 118,
        bends: [[222, -58, 50]],
        rise: [[0, 10], [118, 4], [240, 3.4], [385, 5]],
        width: [[118, 13], [215, 15], [290, 12], [385, 12]],
        gaps: [[312, 348]],
        water: [[205, -62, 150, 230], [340, 0, 130, 120], [70, 0, 90, 110]],
        green: { w: 26, d: 29, tiers: 2, slope: 2.8, dir: 'left' }, pin: [-4, -4],
        bunkers: [[168, 23, 15, 40], [214, 28, 18, 34], [250, 27, 15, 34], [238, -19, 9, 9], [376, 19, 10, 16], [394, -17, 9, 10]],
        advice: "Plus vous mordez sur la lagune, plus le second coup raccourcit. À droite, trois griffes de sable attendent."
    },
    {
        n: 6, name: 'Le Sablier', par: 3, si: 17, length: 158, land: 'lagoon', islands: true, waterLevel: 1, from: 999,
        rise: [[0, 11], [90, 4], [158, 5]],
        water: [[78, 0, 140, 84], [160, 62, 60, 120]],
        green: { w: 24, d: 30, tiers: 2, slope: 2.6, dir: 'front' }, pin: [2, 5],
        bunkers: [[136, 0, 34, 15], [148, -26, 22, 26], [168, -26, 20, 24], [150, 24, 15, 24], [170, 22, 14, 18], [182, 0, 26, 11]],
        advice: 'Un green serré à la taille, du sable sur tout le tour. Court, long ou large, c\'est le râteau.'
    },
    {
        n: 7, name: 'Les Deux Rives', par: 4, si: 7, length: 362, land: 'lagoon', islands: true, waterLevel: 1, from: 135,
        bends: [[210, 30, 45]],
        rise: [[0, 10], [135, 3.4], [260, 3], [362, 4.4]],
        width: [[135, 14], [200, 16], [240, 13], [362, 12]],
        gaps: [[232, 334]],
        routes: [{ line: [[236, 41], [262, 38], [292, 26]], half: 10 }],
        water: [[225, 5, 170, 330]],
        green: { w: 34, d: 22, tiers: 2, slope: 2.4, dir: 'front', turn: 20 }, pin: [-8, 5],
        bunkers: [[176, -21, 12, 36], [206, 21, 9, 12], [262, 25, 7, 12], [350, -20, 11, 13], [372, 8, 22, 8]],
        advice: 'Rive gauche, large, avec un long fer à jouer sur l\'eau. Rive droite, une langue étroite, mais un simple wedge derrière.'
    },
    {
        n: 8, name: "L'Isthme", par: 4, si: 1, length: 405, land: 'lagoon', islands: true, waterLevel: 1, from: 110, shore: 4,
        bends: [[180, -22, 40], [300, 26, 45]],
        rise: [[0, 9], [110, 4], [250, 3.4], [405, 5]],
        width: [[110, 13], [200, 12], [245, 14], [300, 10], [405, 11]],
        water: [[230, -38, 76, 320], [235, 38, 76, 310], [395, 0, 100, 90]],
        gaps: [[356, 378]],
        green: { w: 25, d: 30, tiers: 3, slope: 2.4, dir: 'front' }, pin: [3, -7],
        bunkers: [[214, -2, 7, 9], [262, 17, 9, 20], [282, -14, 8, 16], [396, -17, 8, 14], [404, 16, 8, 12]],
        advice: "Une langue de terre, l'eau des deux côtés, un pot au milieu. Le trou le plus dur : le bogey n'y est pas une honte."
    },
    {
        n: 9, name: 'Le Delta', par: 5, si: 9, length: 482, land: 'lagoon', islands: true, waterLevel: 1, from: 120,
        bends: [[230, -40, 50], [390, -30, 45]],
        rise: [[0, 10], [120, 4], [300, 3], [482, 4.6]],
        width: [[120, 14], [235, 16], [340, 15], [430, 12], [482, 12]],
        gaps: [[252, 286], [388, 412], [440, 462]],
        water: [[180, -20, 150, 260], [380, 0, 170, 280]],
        green: { w: 32, d: 27, tiers: 2, slope: 2.6, dir: 'right' }, pin: [7, -3],
        bunkers: [[184, 23, 15, 44], [232, 24, 13, 26], [318, -21, 12, 34], [352, 21, 12, 28], [474, -21, 10, 16], [492, 17, 11, 11]],
        advice: 'Le fleuve se divise en quatre îles. Comptez vos mètres : chaque bras d\'eau punit un club de trop.'
    },
    // --- Retour : les îlots ---
    {
        n: 10, name: "Le Saut de l'Ange", par: 4, si: 12, length: 335, land: 'links', islands: true, from: 158,
        bends: [[200, 20, 40]],
        rise: [[0, 36], [60, 26], [150, 11], [250, 9], [335, 11]],
        width: [[158, 16], [215, 16], [335, 12]],
        gaps: [[246, 314]],
        coast: [[-160, 330], [20, 110], [46, 40], [40, 0], [44, -40], [20, -110], [-160, -330]],
        green: { w: 28, d: 28, tiers: 2, slope: 2.4, dir: 'back' }, pin: [4, 2],
        bunkers: [[190, -20, 7, 8], [202, -21, 7, 7], [222, 20, 7, 8], [234, 16, 7, 7], [322, -18, 7, 7], [328, 18, 7, 7]],
        advice: 'Vingt-cinq mètres de chute vers un îlot posé sur la mer. La balle vole plus loin que prévu : retirez un club.'
    },
    {
        n: 11, name: 'Le Nid', par: 3, si: 18, length: 108, land: 'links', islands: true, from: 999,
        rise: [[0, 24], [50, 16], [108, 13]],
        coast: [[-170, 330], [0, 110], [24, 40], [20, 0], [24, -40], [0, -110], [-170, -330]],
        green: { w: 21, d: 19, tiers: 1, slope: 1.8, dir: 'front' }, pin: [-3, 0],
        bunkers: [[98, -10, 6, 6], [116, 11, 6, 6]],
        advice: 'Cent mètres, un wedge, un rocher. Le plus court du parcours, et le vent décide de tout.'
    },
    {
        n: 12, name: 'Les Marches du Large', par: 5, si: 6, length: 468, land: 'links', islands: true, from: 120,
        bends: [[225, 38, 45], [360, 28, 45]],
        rise: [[0, 24], [120, 15], [250, 12], [380, 10], [468, 9]],
        width: [[120, 15], [225, 16], [330, 15], [400, 13], [468, 12]],
        gaps: [[254, 290], [382, 440]],
        coast: [[-180, 330], [10, 110], [38, 40], [34, 0], [38, -40], [10, -110], [-180, -330]],
        green: { w: 28, d: 30, tiers: 2, slope: 2.6, dir: 'front' }, pin: [-5, -4],
        bunkers: [[182, 20, 7, 7], [194, 22, 7, 7], [206, 20, 7, 7], [240, -18, 7, 8], [322, 0, 8, 8], [346, -19, 7, 7], [358, -18, 7, 7], [458, 18, 7, 8], [476, -17, 7, 7]],
        landmark: [520, -34],
        advice: 'Trois marches descendent vers le large. En deux, il faut un bois 3 parfait ; en trois, trois cibles nettes.'
    },
    {
        n: 13, name: 'La Faucille', par: 4, si: 4, length: 378, land: 'links', islands: true, from: 112,
        bends: [[225, 74, 65]],
        rise: [[0, 17], [112, 13], [240, 11], [378, 12]],
        width: [[112, 14], [225, 15], [320, 12], [378, 11]],
        coast: [[-240, 70], [-60, 40], [10, 22], [60, 8], [130, 10], [230, 12], [330, 10], [378, 10], [420, 30], [440, 150], [430, 380]],
        gaps: [[318, 344]],
        green: { w: 25, d: 31, tiers: 2, slope: 2.8, dir: 'right' }, pin: [5, -5],
        bunkers: [[188, -21, 7, 8], [202, -22, 7, 7], [218, -22, 7, 7], [234, -22, 7, 7], [252, -21, 7, 8], [370, -17, 7, 8], [386, -16, 7, 7]],
        advice: 'Le fairway épouse la baie comme une lame. Coupez au-dessus de la mer, à la mesure de votre courage.'
    },
    {
        n: 14, name: 'Le Champ de Mines', par: 4, si: 16, length: 292, land: 'links', beach: true,
        bends: [[165, -20, 40]],
        rise: [[0, 14], [110, 9], [220, 9], [292, 11]],
        width: [[105, 18], [180, 24], [250, 18], [292, 13]],
        coast: [[-250, 110], [0, 62], [120, 52], [220, 50], [292, 42], [350, 60], [520, 150]],
        green: { w: 27, d: 25, tiers: 2, slope: 2.6, dir: 'front' }, pin: [0, 5],
        bunkers: [[150, -10, 7, 7], [158, 12, 7, 7], [172, 2, 8, 8], [186, -14, 7, 7], [190, 14, 7, 7], [208, -4, 8, 8], [222, 12, 7, 7], [228, -15, 7, 7], [246, 1, 8, 8], [258, -13, 7, 7], [262, 13, 7, 7], [282, -16, 7, 7], [284, 16, 7, 7]],
        creeks: [{ line: [[262, -110], [266, -40], [270, 0], [272, 30], [276, 70]], width: 6 }],
        advice: 'Treize pots, un ruisseau, et un green à portée de driver. Choisissez votre couloir avant votre club.'
    },
    {
        n: 15, name: 'La Dent', par: 3, si: 10, length: 176, land: 'links', islands: true, from: 999,
        rise: [[0, 20], [90, 15], [176, 14]],
        coast: [[-170, 330], [0, 110], [28, 40], [22, 0], [28, -40], [0, -110], [-170, -330]],
        green: { w: 36, d: 20, tiers: 2, slope: 2.2, dir: 'front', turn: -26 }, pin: [-9, 5],
        bunkers: [[166, 13, 7, 7], [166, -4, 7, 7], [188, -12, 7, 7]],
        advice: 'Green en biais, planté dans la houle. À gauche, il faut un club de plus ; à droite, on respire à peine mieux.'
    },
    {
        n: 16, name: 'La Chaussée', par: 4, si: 2, length: 398, land: 'links', islands: true, from: 112, shore: 5,
        bends: [[190, 20, 45], [305, -34, 45]],
        rise: [[0, 20], [112, 14], [260, 11], [398, 13]],
        width: [[112, 13], [230, 13], [310, 11], [398, 11]],
        gaps: [[344, 372]],
        coast: [[-180, 330], [10, 110], [38, 40], [34, 0], [38, -40], [10, -110], [-180, -330]],
        green: { w: 24, d: 30, tiers: 2, slope: 2.8, dir: 'left' }, pin: [-3, -6],
        bunkers: [[196, 17, 7, 9], [226, -17, 7, 8], [238, -16, 7, 7], [262, 15, 7, 7], [292, -1, 7, 7], [388, 15, 7, 8], [404, -15, 7, 7]],
        advice: 'Un ruban de roche au milieu des vagues. Rien à gauche, rien à droite : visez, respirez, frappez.'
    },
    {
        n: 17, name: 'Le Rocher du Sorcier', par: 3, si: 14, length: 146, land: 'links', islands: true, from: 999,
        rise: [[0, 26], [80, 16], [146, 12]],
        coast: [[-170, 330], [0, 110], [28, 40], [22, 0], [28, -40], [0, -110], [-170, -330]],
        green: { w: 25, d: 27, tiers: 2, slope: 2.6, dir: 'back' }, pin: [2, 5],
        bunkers: [[136, 0, 13, 7], [150, -16, 7, 9], [150, 16, 7, 9]],
        landmark: [196, 40],
        advice: "Le green fuit vers le large. Devant, le sable ; derrière, l'océan. Du spin, beaucoup de spin."
    },
    {
        n: 18, name: "Le Bout de l'Archipel", par: 5, si: 8, length: 488, land: 'links', islands: true, from: 122,
        bends: [[230, -46, 50], [385, -36, 50]],
        rise: [[0, 26], [122, 15], [250, 12], [390, 11], [488, 13]],
        width: [[122, 15], [230, 17], [340, 15], [430, 12], [488, 13]],
        gaps: [[260, 294], [396, 416], [440, 462]],
        coast: [[-180, 330], [10, 110], [38, 40], [34, 0], [38, -40], [10, -110], [-180, -330]],
        green: { w: 31, d: 30, tiers: 3, slope: 2.4, dir: 'front' }, pin: [-6, -5],
        bunkers: [[190, 21, 7, 8], [206, 23, 7, 7], [222, 23, 7, 7], [240, -18, 7, 7], [330, 19, 7, 8], [344, 19, 7, 7], [366, -18, 7, 8], [428, 0, 7, 7], [480, 18, 7, 9], [498, -17, 7, 8]],
        landmark: [540, 26],
        advice: "Quatre îlots jusqu'au phare. L'eagle existe, en deux coups de rêve par-dessus la baie. Le naufrage aussi."
    }
].map((hole) => ({ ...hole, seed: FIRST_SEED + hole.n }));

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
