/**
 * Parcours 18 trous, par 72, librement inspiré de L'Albatros (Le Golf National).
 *
 * Repère : le départ est en (0, 0), le trou file vers les z négatifs, x positif = droite.
 *  - line    : ligne de jeu [x, altitude, z], du départ au centre du green
 *  - bend    : accentuation du dogleg (décale fairway, green et obstacles ensemble)
 *  - green   : w/d = largeur/profondeur (m), tiers = plateaux, slope = pente en %,
 *              dir = côté bas de la pente
 *  - pin     : position du drapeau relative au centre du green
 *  - bunkers : [x, z, largeur, longueur], water : [x, z, largeur, longueur]
 */
export const COURSE_NAME = "L'Albatros";

export const HOLES = [
    {
        n: 1, name: "L'Avertissement", par: 4, si: 7, length: 380, fairway: 28, bend: 2.2,
        line: [[0, 3.5, 0], [-7, 1.1, -242], [-18, 0, -380]],
        green: { w: 26, d: 32, tiers: 2, slope: 2.5, dir: 'front' }, pin: [2, -3],
        water: [[-35, -370, 30, 110]],
        bunkers: [[12, -225, 11, 22], [-5, -378, 9, 16]],
        advice: "L'eau attend à gauche. Un bois 3 côté droit ouvre l'angle vers le green."
    },
    {
        n: 2, name: "Le Défi de l'Île", par: 3, si: 17, length: 175, fairway: 22, bend: 1,
        line: [[0, 5, 0], [0, 0.5, -130], [0, 0, -175]],
        green: { w: 28, d: 24, tiers: 2, slope: 2.8, dir: 'left' }, pin: [3, -3],
        water: [[18, -170, 34, 80]],
        bunkers: [[-14, -172, 8, 18]],
        advice: 'Par 3 en descente, exposé au vent. Visez le centre gauche du green.'
    },
    {
        n: 3, name: 'Le Tranchant', par: 5, si: 11, length: 505, fairway: 30, bend: 2,
        line: [[0, 0, 0], [18, 0.6, -257], [35, 1.5, -505]],
        green: { w: 24, d: 36, tiers: 3, slope: 2.4, dir: 'front' }, pin: [-3, -5],
        water: [[38, -240, 30, 180]],
        bunkers: [[-5, -235, 10, 24], [28, -490, 12, 14]],
        advice: 'Longez le lac au drive pour raccourcir. Posez le deuxième à 90 m du green.'
    },
    {
        n: 4, name: 'La Vallée des Chênes', par: 4, si: 3, length: 420, fairway: 26, bend: 2,
        line: [[0, 0, 0], [14, 2.9, -250], [26, 6, -420]],
        green: { w: 25, d: 28, tiers: 2, slope: 3.1, dir: 'right' }, pin: [2, -5],
        water: [],
        bunkers: [[26, -225, 12, 26], [-4, -250, 10, 20], [20, -405, 14, 12]],
        advice: 'Montée constante : prenez un club de plus pour la seconde frappe.'
    },
    {
        n: 5, name: 'La Cime', par: 4, si: 9, length: 365, fairway: 27, bend: 2.4,
        line: [[0, 0, 0], [-12, 2, -232], [-22, 3.5, -365]],
        green: { w: 24, d: 30, tiers: 2, slope: 2.9, dir: 'front' }, pin: [-2, -5],
        water: [],
        bunkers: [[-24, -215, 9, 22], [-10, -360, 8, 15]],
        advice: 'Dogleg gauche franc. Un fade contrôlé au départ laisse un fer moyen.'
    },
    {
        n: 6, name: 'Le Couloir', par: 4, si: 13, length: 350, fairway: 24, bend: 1,
        line: [[0, 1, 0], [0, 0.3, -220], [0, 0, -350]],
        green: { w: 22, d: 33, tiers: 1, slope: 2.2, dir: 'left' }, pin: [2, -4],
        water: [],
        bunkers: [[15, -210, 8, 20], [-15, -230, 7, 18], [-3, -330, 10, 10]],
        advice: 'Fairway étroit entre les fétuques : la précision avant la longueur.'
    },
    {
        n: 7, name: "L'Éperon", par: 4, si: 1, length: 410, fairway: 25, bend: 2.2,
        line: [[0, 2.5, 0], [17, 0.6, -245], [34, 0, -410]],
        green: { w: 25, d: 29, tiers: 2, slope: 3.2, dir: 'back' }, pin: [2, -5],
        water: [[40, -260, 36, 140]],
        bunkers: [[-2, -225, 10, 25], [21, -405, 11, 16]],
        advice: "Le plus dur de l'aller. Jouez le plateau gauche, l'eau punit à droite."
    },
    {
        n: 8, name: 'Le Promontoire', par: 3, si: 15, length: 180, fairway: 20, bend: 1,
        line: [[0, 7.5, 0], [0, 1, -120], [0, 0, -180]],
        green: { w: 27, d: 26, tiers: 2, slope: 3, dir: 'front' }, pin: [-3, -3],
        water: [[21, -175, 30, 70]],
        bunkers: [[-6, -160, 12, 14]],
        advice: 'Départ en surplomb : jouez un demi-club de moins et surveillez le vent.'
    },
    {
        n: 9, name: 'Le Retour au Fort', par: 5, si: 5, length: 520, fairway: 32, bend: 2.4,
        line: [[0, 0, 0], [10, 2.5, -250], [-8, 4.8, -390], [0, 7, -520]],
        green: { w: 26, d: 34, tiers: 3, slope: 2.6, dir: 'front' }, pin: [2, -4],
        water: [],
        bunkers: [[26, -230, 10, 28], [-20, -375, 12, 22], [-14, -512, 10, 16]],
        advice: 'Long par 5 en montée. Trois coups bien rangés valent mieux que deux forcés.'
    },
    {
        n: 10, name: "L'Échappée", par: 4, si: 14, length: 340, fairway: 29, bend: 2.4,
        line: [[0, 2.5, 0], [-12, 0.6, -222], [-20, 0, -340]],
        green: { w: 24, d: 28, tiers: 2, slope: 2.3, dir: 'right' }, pin: [2, -3],
        water: [],
        bunkers: [[-22, -200, 8, 20], [-14, -328, 10, 12]],
        advice: 'Court : une occasion de birdie. Évitez le bunker du virage à gauche.'
    },
    {
        n: 11, name: 'La Sentinelle', par: 3, si: 16, length: 160, fairway: 20, bend: 1,
        line: [[0, 0.5, 0], [0, 0.2, -100], [0, 0.5, -160]],
        green: { w: 23, d: 27, tiers: 1, slope: 2.1, dir: 'front' }, pin: [-2, -4],
        water: [[18, -155, 24, 66]],
        bunkers: [[-13, -158, 7, 16]],
        advice: 'Assurez le centre du green, la pente ramène les balles vers le milieu.'
    },
    {
        n: 12, name: 'Le Guet-apens', par: 4, si: 10, length: 385, fairway: 27, bend: 2.2,
        line: [[0, 1.5, 0], [12, 0.3, -242], [22, 0, -385]],
        green: { w: 25, d: 31, tiers: 2, slope: 2.7, dir: 'left' }, pin: [2, -4],
        water: [],
        bunkers: [[25, -225, 9, 24], [-6, -240, 8, 18], [31, -378, 9, 15]],
        advice: 'Léger fade au départ. Le bunker à droite du green est très profond.'
    },
    {
        n: 13, name: "L'Île aux Saules", par: 4, si: 8, length: 375, fairway: 26, bend: 2,
        line: [[0, 3, 0], [15, 0.8, -238], [28, 0, -375]],
        green: { w: 23, d: 33, tiers: 2, slope: 3, dir: 'right' }, pin: [-2, -4],
        water: [[38, -260, 34, 170]],
        bunkers: [[-3, -220, 8, 20], [17, -368, 10, 18]],
        advice: "L'eau longe toute la droite. La gauche du fairway est la bonne route."
    },
    {
        n: 14, name: 'Le Plateau des Albatros', par: 5, si: 12, length: 500, fairway: 31, bend: 2.2,
        line: [[0, 0, 0], [13, 1.9, -255], [26, 4.5, -500]],
        green: { w: 25, d: 35, tiers: 3, slope: 2.8, dir: 'front' }, pin: [-2, -5],
        water: [],
        bunkers: [[26, -235, 11, 26], [-2, -360, 10, 22], [18, -485, 12, 14]],
        advice: 'Posez le deuxième coup avant les bunkers, à 80 m du green.'
    },
    {
        n: 15, name: 'La Forteresse', par: 4, si: 4, length: 365, fairway: 26, bend: 2,
        line: [[0, 2, 0], [12, 0.4, -235], [28, 0, -365]],
        green: { w: 27, d: 28, tiers: 2, slope: 3.4, dir: 'left' }, pin: [1, -3],
        water: [[34, -345, 62, 110]], carry: true,
        bunkers: [[-6, -215, 9, 20], [15, -372, 9, 12]],
        advice: "Green en presqu'île : le deuxième coup se joue entièrement par-dessus l'eau."
    },
    {
        n: 16, name: 'Le Sanctuaire', par: 3, si: 18, length: 155, fairway: 20, bend: 1,
        line: [[0, 4.5, 0], [0, 0.8, -100], [0, 0, -155]],
        green: { w: 28, d: 25, tiers: 2, slope: 3.2, dir: 'front' }, pin: [3, -3],
        water: [[5, -134, 48, 56]], carry: true,
        bunkers: [[-4, -172, 14, 9]],
        advice: "Amphithéâtre naturel, eau devant et à droite. Ne soyez pas court."
    },
    {
        n: 17, name: "L'Épreuve d'Endurance", par: 4, si: 2, length: 430, fairway: 26, bend: 2.2,
        line: [[0, 0, 0], [-10, 2.5, -255], [-18, 5, -430]],
        green: { w: 25, d: 32, tiers: 2, slope: 3.5, dir: 'back' }, pin: [2, -5],
        water: [],
        bunkers: [[-24, -230, 10, 28], [10, -255, 9, 22], [-26, -420, 11, 18]],
        advice: "Le par 4 le plus sévère. Le bogey n'y est jamais une catastrophe."
    },
    {
        n: 18, name: "L'Amphithéâtre", par: 5, si: 6, length: 485, fairway: 28, bend: 2,
        line: [[0, 3.5, 0], [-13, 0.6, -250], [-26, 0, -485]],
        green: { w: 28, d: 36, tiers: 3, slope: 3, dir: 'front' }, pin: [2, -5],
        water: [[-37, -280, 40, 260], [-40, -475, 34, 110]],
        bunkers: [[12, -230, 11, 26], [-12, -475, 12, 18]],
        advice: "L'eau borde tout le côté gauche. Attaquez en deux, ou assurez en trois par la droite."
    }
];

export const COURSE_PAR = HOLES.reduce((sum, hole) => sum + hole.par, 0);
