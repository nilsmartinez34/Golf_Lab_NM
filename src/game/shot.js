/**
 * Du geste au coup : clubs, effets du lie, puissance conseillée. Sans affichage.
 */
import { PhysicsEngine, GOLF_BAG } from '../physics/PhysicsEngine.js';
import { BallSim, SURFACES, greenStimp, runShot } from './ballSim.js';

const LABELS = {
    Dr: 'Driver', '3W': 'Bois 3', '4i': 'Fer 4', '5i': 'Fer 5', '6i': 'Fer 6', '7i': 'Fer 7',
    '8i': 'Fer 8', '9i': 'Fer 9', PW: 'Pitching wedge', SW: 'Sand wedge', LW: 'Lob wedge'
};
export const CLUBS = Object.keys(GOLF_BAG).filter((key) => key !== 'Put').map((key) => ({ key, label: LABELS[key] ?? key, spec: GOLF_BAG[key] }));

export const MAX_POWER = 1.1;
const CHIP_SPEED = 34; // mph à 100 %
export const DEAD_ZONE = 0.13;
const STEEPER = 7; // degrés d'attaque en plus, point de frappe tout en bas
const SHALLOWER = { tee: 5, ground: 2.5 }; // tout en haut ; au sol, l'herbe limite
// Position de balle au chip : même course que le practice, 20 cm de part et d'autre du milieu
const STANCE = { attack: 5, loft: 12, minLaunch: 4, longer: 0.25 };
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
 * @param stance au chip, -1 (balle pied droit, basse et roulante) à 1 (pied gauche, haute)
 */
export function launchParams({ type, club, power, error = 0, shape = 0, attack = 0, stance = 0, surface = 'fairway' }) {
    if (type !== 'chip') stance = 0;
    const lie = SURFACES[surface];
    const spec = club.spec;
    const clean = 1 - spinLoss(error);
    const overswing = power > 1 ? 1 + (power - 1) * 6 : 1;
    const speed = type === 'chip' ? CHIP_SPEED * (1 + STANCE.longer * Math.max(0, stance)) * power : spec.standardSpeedMph * power;
    const angle = attackAngle(club, attack, surface) + stance * STANCE.attack;
    const params = PhysicsEngine.calculateLaunchParams({
        clubSpeedMph: speed * lie.speed,
        // Le moteur donne déjà plus de spin loft en descendant ; s'y ajoute un contact plus franc
        powerFactor: lie.spin * clean * (1 + 0.2 * Math.max(0, -attack)),
        // La balle prise loin du centre part un peu moins vite
        efficiency: (type === 'chip' ? 1 : spec.efficiency) * (1 - 0.03 * attack * attack),
        clubFaceAngle: shape * clean * 5.2 + error * 5 * lie.spray * overswing,
        pathDeviationDeg: shape * clean * 12.7,
        fullSwing: type !== 'chip'
    }, spec, angle);
    if (!stance) return params;
    // Les mains devant ferment le club, derrière elles l'ouvrent. Le spin suit l'écart entre loft et attaque
    const { launchAngleDeg: before } = params;
    params.launchAngleDeg = Math.max(Math.min(before, STANCE.minLaunch), before + stance * STANCE.loft);
    const spin = (params.launchAngleDeg - angle) / (before - angle);
    params.totalSpinRpm *= spin;
    params.backSpinRpm *= spin;
    params.sideSpinRpm *= spin;
    return params;
}

/** Angle d'attaque du club, en degrés ; négatif = descendant. */
export function attackAngle(club, attack, surface) {
    const range = attack < 0 ? STEEPER : surface === 'tee' ? SHALLOWER.tee : SHALLOWER.ground;
    return club.spec.attackAngle + attack * range;
}

/** Pulsation de l'aiguille, en rad/s : un petit coup laisse bien plus de temps qu'un plein coup. */
export const needleRate = (power) => 1.3 + 3.3 * Math.max(0, power);

/** Échelle de la jauge de putting, en mètres : un peu plus que la distance au trou. */
export const puttScale = (distance, stimp = 10) => Math.max(4, Math.ceil(distance * 1.7)) * stimp / 10;

export function strike(sim, shot, wind) {
    if (shot.type === 'putt') sim.putt(shot.power * shot.scale, shot.aim + (shot.error ?? 0) * 0.03);
    else sim.launch(launchParams(shot), shot.aim, wind, NEUTRAL);
}

/** Déroule le coup sans vent ni arbres, depuis la balle, sur le vrai relief. */
export function previewShot(field, from, shot, ignorePin = false, conditions = {}) {
    const sim = new BallSim(field, [], Math.random, conditions.stimpModifier, conditions.stimp, conditions);
    sim.ignorePin = ignorePin;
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
    return { points, landing: landing ?? { ...sim.pos }, end: { ...sim.pos }, summary };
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

/** Pente à franchir devant la balle, en degrés : la lèvre d'un bunker. */
function lipAngle(field, ball, aim) {
    let steepest = 0;
    for (let d = 0.6; d < 14; d += 0.4) {
        const rise = field.heightAt(ball.x + Math.sin(aim) * d, ball.z - Math.cos(aim) * d) - ball.y + 0.15;
        steepest = Math.max(steepest, Math.atan2(rise, d));
    }
    return steepest * 180 / Math.PI;
}

/** Portée d'un plein coup dans ce lie, en mètres. */
const carryFrom = (club, surface) => clubRange(club, 'full').carry * SURFACES[surface].speed ** 1.6;

/**
 * Visée proposée : le drapeau s'il est à portée, sinon le point du trou le plus loin
 * que le club atteint sans finir dans l'eau.
 */
export function defaultAim(field, pos, { type, club, surface }) {
    const { pin, path } = field;
    const towards = (p) => Math.atan2(p.x - pos.x, -(p.z - pos.z));
    if (type !== 'full') return towards(pin);
    const distance = Math.hypot(pin.x - pos.x, pin.z - pos.z);
    const reach = carryFrom(club, surface);
    const ratio = Math.min(1, reach / distance);
    const short = field.waterDistance(pos.x + (pin.x - pos.x) * ratio, pos.z + (pin.z - pos.z) * ratio) < 4;
    if (ratio > 0.9 && !short) return towards(pin);
    let target = null;
    for (let s = field.progress(pos.x, pos.z).s + 3; s < path.length; s += 3) {
        const point = path.at(s);
        const far = Math.hypot(point.x - pos.x, point.z - pos.z) > reach;
        if (!target || field.waterDistance(point.x, point.z) > 4) target = point;
        if (far) break;
    }
    return towards(target ?? pin);
}

const SHORE_ROOM = 5; // mètres : en deçà, la balle finit trop près de l'eau pour un conseil

/**
 * Pose devant l'eau : si le club choisi se noie, ou finit au ras de l'eau, le plus long
 * qui reste au sec, de préférence sur une bonne herbe. Sur un trou en îles, le sable est aussi évité.
 */
function keepDry(field, ball, surface, club, usable) {
    const finish = (c) => {
        const aim = defaultAim(field, ball, { type: 'full', club: c, surface });
        const { summary, end } = previewShot(field, ball, { type: 'full', club: c, power: 1, aim, surface }, true);
        const dry = summary.state === 'rest' && field.waterDistance(end.x, end.z) >= SHORE_ROOM;
        return { dry, good: dry && ['fairway', 'semi', 'fringe', 'green'].includes(summary.surface) };
    };
    const first = finish(club);
    if (field.shore === null ? first.dry : first.good) return club; // entre des îles, on vise une cible
    let fallback = null;
    for (const c of usable.slice(usable.indexOf(club) + 1)) {
        const { dry, good } = finish(c);
        if (good) return c;
        if (dry) fallback ??= c;
    }
    return fallback ?? club;
}

/** Type de coup et club proposés pour la situation. */
export function suggest(field, ball, surface) {
    const distance = Math.hypot(field.pin.x - ball.x, field.pin.z - ball.z);
    const byKey = (key) => CLUBS.find((c) => c.key === key);
    if (surface === 'green' || (surface === 'fringe' && distance < 14)) return { type: 'putt', club: byKey('SW') };
    if (distance < 24) return { type: 'chip', club: byKey(surface === 'bunker' ? 'LW' : 'SW') };
    const playsLike = distance + (field.pin.y - ball.y);
    // Driver au départ seulement ; pas de bois dans le sable ni l'herbe épaisse
    const banned = surface === 'tee' ? [] : surface === 'bunker' || surface === 'deep' ? ['Dr', '3W'] : ['Dr'];
    const usable = CLUBS.filter((c) => !banned.includes(c.key));
    const enough = [...usable].reverse().find((c) => carryFrom(c, surface) >= playsLike * 0.985);
    let club = enough ?? keepDry(field, ball, surface, usable[0], usable);
    if (surface === 'bunker') {
        // D'abord sortir : le club le plus long dont la balle passe la lèvre
        const need = lipAngle(field, { ...ball, y: field.heightAt(ball.x, ball.z) }, defaultAim(field, ball, { type: 'full', club, surface })) + 4;
        const clears = (c) => launchParams({ type: 'full', club: c, power: 1, surface }).launchAngleDeg >= need;
        club = usable.slice(usable.indexOf(club)).find(clears) ?? usable.at(-1);
    }
    return { type: 'full', club };
}

/**
 * Lecture d'un putt : distance, stimp et pentes moyennes de la ligne balle-trou, en %.
 * climb > 0 : ça monte ; tilt > 0 : ça penche vers la droite.
 */
export function readPutt(field, from, stimp = greenStimp(field)) {
    const dx = field.pin.x - from.x, dz = field.pin.z - from.z;
    const distance = Math.hypot(dx, dz);
    const ux = dx / (distance || 1), uz = dz / (distance || 1);
    const SAMPLES = 20;
    let climb = 0, tilt = 0;
    for (let i = 0; i < SAMPLES; i++) {
        const t = (i + 0.5) / SAMPLES;
        const g = field.gradientAt(from.x + dx * t, from.z + dz * t);
        climb += g.x * ux + g.z * uz;
        tilt += g.x * uz - g.z * ux;
    }
    return { distance, climb: climb / SAMPLES * 100, tilt: tilt / SAMPLES * 100, stimp };
}

/** Puissance amenant la balle à hauteur du drapeau, sans vent ; null si hors de portée. */
export function powerToPin(field, from, shot, conditions = {}) {
    const dx = field.pin.x - from.x, dz = field.pin.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (shot.type === 'putt') return distance / shot.scale;
    const straight = { ...shot, aim: Math.atan2(dx, -dz), error: 0 };
    const reach = (power) => previewShot(field, from, { ...straight, power }, true, conditions).summary.total;
    if (reach(MAX_POWER) < distance) return null;
    let low = 0.05, high = MAX_POWER;
    for (let i = 0; i < 7; i++) {
        const mid = (low + high) / 2;
        if (reach(mid) < distance) low = mid;
        else high = mid;
    }
    return high;
}
