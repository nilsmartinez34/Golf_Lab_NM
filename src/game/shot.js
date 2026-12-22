/**
 * Du geste au coup : clubs, effets du lie, puissance conseillée. Sans affichage.
 */
import { PhysicsEngine, GOLF_BAG } from '../physics/PhysicsEngine.js';
import { BallSim, SURFACES, runShot } from './ballSim.js';

const LABELS = {
    Dr: 'Driver', '3W': 'Bois 3', '4i': 'Fer 4', '5i': 'Fer 5', '6i': 'Fer 6', '7i': 'Fer 7',
    '8i': 'Fer 8', '9i': 'Fer 9', PW: 'Pitching wedge', SW: 'Sand wedge', LW: 'Lob wedge'
};
export const CLUBS = Object.keys(GOLF_BAG).filter((key) => key !== 'Put').map((key) => ({ key, label: LABELS[key] ?? key, spec: GOLF_BAG[key] }));

export const MAX_POWER = 1.1;
const CHIP_SPEED = 30; // mph à 100 %
export const DEAD_ZONE = 0.13;
const STEEPER = 7; // degrés d'attaque en plus, point de frappe tout en bas
const SHALLOWER = { tee: 5, ground: 2.5 }; // tout en haut ; au sol, l'herbe limite
const NEUTRAL = { altitude: 0, temp: 20 };

/** Position de l'aiguille (-1 à 1) vers une erreur de contact ; le centre est toléré. */
export function needleToError(needle) {
    const size = Math.max(0, Math.abs(needle) - DEAD_ZONE) / (1 - DEAD_ZONE);
    return Math.sign(needle) * size;
}

/** Part du spin et de l'effet perdue par un contact décentré : 0 dans la zone parfaite, jusqu'à la moitié. */
export const spinLoss = (error) => 0.5 * Math.min(1, Math.abs(error));

/**
 * Paramètres de lancement d'un coup levé.
 * @param shape -1 (fade, vers la droite) à 1 (draw, vers la gauche)
 * @param attack -1 (frappe très descendante, backspin) à 1 (remontante, balle haute qui roule)
 */
export function launchParams({ type, club, power, error = 0, shape = 0, attack = 0, surface = 'fairway' }) {
    const lie = SURFACES[surface];
    const spec = club.spec;
    const clean = 1 - spinLoss(error);
    const overswing = power > 1 ? 1 + (power - 1) * 6 : 1;
    const speed = type === 'chip' ? CHIP_SPEED * power : spec.standardSpeedMph * power;
    return PhysicsEngine.calculateLaunchParams({
        clubSpeedMph: speed * lie.speed,
        // Le moteur donne déjà plus de spin loft en descendant ; s'y ajoute un contact plus franc
        powerFactor: lie.spin * clean * (1 + 0.3 * Math.max(0, -attack)),
        // La balle prise loin du centre part un peu moins vite
        efficiency: (type === 'chip' ? 1 : spec.efficiency) * (1 - 0.03 * attack * attack),
        clubFaceAngle: shape * clean * 6 + error * 5 * lie.spray * overswing,
        pathDeviationDeg: shape * clean * 13
    }, spec, attackAngle(club, attack, surface));
}

/** Angle d'attaque du club, en degrés ; négatif = descendant. */
export function attackAngle(club, attack, surface) {
    const range = attack < 0 ? STEEPER : surface === 'tee' ? SHALLOWER.tee : SHALLOWER.ground;
    return club.spec.attackAngle + attack * range;
}

/** Pulsation de l'aiguille, en rad/s : un petit coup laisse bien plus de temps qu'un plein coup. */
export const needleRate = (power) => 1.3 + 3.3 * Math.max(0, power);

/** Échelle de la jauge de putting, en mètres : un peu plus que la distance au trou. */
export const puttScale = (distance) => Math.max(4, Math.ceil(distance * 1.7));

export function strike(sim, shot, wind) {
    if (shot.type === 'putt') sim.putt(shot.power * shot.scale, shot.aim + (shot.error ?? 0) * 0.03);
    else sim.launch(launchParams(shot), shot.aim, wind, NEUTRAL);
}

/** Déroule le coup sans vent ni arbres, depuis la balle, sur le vrai relief. */
export function previewShot(field, from, shot) {
    const sim = new BallSim(field, []);
    sim.place(from.x, from.z);
    strike(sim, shot, null);
    const points = [];
    let landing = null;
    const summary = runShot(sim, (s, i) => {
        if (landing) return;
        if (s.state === 'flight' && s.bounces === 0) {
            if (i % 6 === 0) points.push({ ...s.pos });
        } else landing = { ...s.pos };
    });
    return { points, landing: landing ?? { ...sim.pos }, summary };
}

const ranges = new Map();
/** Distance totale d'un club à 100 %, sur fairway plat et sans vent (valeurs du moteur). */
export function clubRange(club, type) {
    const id = `${type}-${club.key}`;
    if (!ranges.has(id)) {
        const params = launchParams({ type, club, power: 1 });
        const flat = { ...NEUTRAL, windSpeed: 0, windDir: 0 };
        const r = type === 'chip' ? PhysicsEngine.simulateChipping(params, flat, 10) : PhysicsEngine.simulateTrajectory(params, flat);
        ranges.set(id, { carry: r.carryDistance, total: r.totalDistance });
    }
    return ranges.get(id);
}

/** Type de coup et club proposés pour la situation. */
export function suggest(field, ball, surface) {
    const distance = Math.hypot(field.pin.x - ball.x, field.pin.z - ball.z);
    const byKey = (key) => CLUBS.find((c) => c.key === key);
    if (surface === 'green' || (surface === 'fringe' && distance < 14)) return { type: 'putt', club: byKey('SW') };
    if (distance < 24) return { type: 'chip', club: byKey(surface === 'bunker' ? 'LW' : 'SW') };
    const playsLike = distance + (field.pin.y - ball.y);
    const lie = SURFACES[surface].speed ** 1.6;
    // Driver au départ seulement ; pas de bois dans le sable ni l'herbe épaisse
    const banned = surface === 'tee' ? [] : surface === 'bunker' || surface === 'deep' ? ['Dr', '3W'] : ['Dr'];
    const usable = CLUBS.filter((c) => !banned.includes(c.key));
    const club = [...usable].reverse().find((c) => clubRange(c, 'full').carry * lie >= playsLike * 0.985) ?? usable[0];
    return { type: 'full', club };
}

/** Puissance amenant la balle à hauteur du drapeau, sans vent ; null si hors de portée. */
export function powerToPin(field, from, shot) {
    const dx = field.pin.x - from.x, dz = field.pin.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (shot.type === 'putt') return distance / shot.scale;
    const straight = { ...shot, aim: Math.atan2(dx, -dz), error: 0 };
    const reach = (power) => previewShot(field, from, { ...straight, power }).summary.total;
    if (reach(MAX_POWER) < distance) return null;
    let low = 0.05, high = MAX_POWER;
    for (let i = 0; i < 7; i++) {
        const mid = (low + high) / 2;
        if (reach(mid) < distance) low = mid;
        else high = mid;
    }
    return high;
}
