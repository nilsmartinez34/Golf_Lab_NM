/**
 * Balle, coups et lecture de putt, sans affichage. Les tracés sont dans courses.test.js, les scores dans cards.test.js.
 */
import { HOLES } from '../src/game/course.js';
import { HoleField } from '../src/game/holeField.js';
import { BallSim, runShot } from '../src/game/ballSim.js';
import { CLUBS, DEAD_ZONE, attackAngle, launchParams, needleRate, needleToError, powerToPin, puttScale, readPutt, strike, suggest } from '../src/game/shot.js';
import { describe, test, expect } from './runner.js';

/** Puissance qui redonne 105 mph au driver, la vitesse des relevés d'origine ; plein coup pour les autres. */
const recorded = (key) => (key === 'Dr' ? 105 / 122 : 1);
/** Terrain plat d'une seule nature. */
function flatField(kind) {
    const field = new HoleField({
        n: 6, par: 4, length: 350, land: 'forest', rise: [[0, 0]], bunkers: [],
        green: { w: 30, d: 30, tiers: 1, slope: 0, dir: 'front' }, pin: [0, 0]
    });
    for (const grid of [field.sdBunker, field.sdWater, field.sdGreen, field.sdFairway]) grid.fill(99);
    field.height.fill(0);
    field[{ green: 'sdGreen', fairway: 'sdFairway', water: 'sdWater' }[kind]].fill(-5);
    field.pin = { x: 0, y: 0, z: -900 };
    field.waterLevelAt = () => 0;
    return field;
}

describe('Balle', () => {
    test('100 % au driver, c\'est 122 mph', () => {
        const at = (power) => launchParams({ type: 'full', club: CLUBS[0], power, surface: 'tee' }).clubHeadSpeedMph;
        expect(CLUBS[0].key).toBe('Dr');
        expect(at(1)).toBe(122);
        expect(at(0.5)).toBe(61);
    });
    test('un putt sur green plat parcourt la distance demandée', () => {
        for (const distance of [1, 5, 15]) {
            const sim = new BallSim(flatField('green'));
            sim.place(0, 0);
            sim.putt(distance, 0);
            expect(Math.abs(runShot(sim).total - distance)).toBeLessThan(0.05);
        }
    });
    test('le stimp effectif combine la base personnalisée et la météo', () => {
        const field = flatField('green');
        const sim = new BallSim(field, [], Math.random, 2, 12);
        expect(sim.stimp).toBe(14);
        expect(readPutt(field, { x: 0, z: 0 }, sim.stimp).stimp).toBe(14);
    });
    test('un green plus rapide allonge le putt à puissance égale', () => {
        const roll = (stimp) => {
            const field = flatField('green');
            field.hole.green.stimp = stimp;
            const sim = new BallSim(field);
            sim.place(0, 0);
            const shot = { type: 'putt', power: 0.5, scale: puttScale(5, stimp), aim: 0 };
            strike(sim, shot, null);
            return runShot(sim).total;
        };
        expect(roll(14)).toBeGreaterThan(roll(10) * 1.3);
    });
    test('un putt droit et bien dosé tombe, un putt trop fort passe', () => {
        const field = flatField('green');
        field.pin = { x: 0, y: 0, z: -3 };
        const roll = (distance) => {
            const sim = new BallSim(field);
            sim.place(0, 0);
            sim.putt(distance, 0);
            return runShot(sim).state;
        };
        expect(roll(3.3)).toBe('holed');
        expect(roll(2.5)).toBe('rest');
        expect(roll(14)).toBe('rest');
    });
    test('les portées sur fairway plat suivent le moteur', () => {
        const field = flatField('fairway');
        for (const club of CLUBS) {
            const sim = new BallSim(field);
            sim.place(0, 0);
            strike(sim, { type: 'full', club, power: recorded(club.key), aim: 0, surface: 'fairway' }, null);
            const r = runShot(sim);
            const reference = { Dr: 211.3, '7i': 153.1, LW: 57 };
            if (reference[club.key]) expect(Math.abs(r.carry - reference[club.key])).toBeLessThan(1.5);
        }
    });
    test('l\'eau arrête la balle', () => {
        const sim = new BallSim(flatField('water'));
        sim.place(0, 0);
        strike(sim, { type: 'full', club: CLUBS[5], power: 1, aim: 0, surface: 'fairway' }, null);
        expect(runShot(sim).state).toBe('water');
    });
    test('le vent de travers pousse du bon côté', () => {
        const side = (heading) => {
            const sim = new BallSim(flatField('fairway'));
            sim.place(0, 0);
            strike(sim, { type: 'full', club: CLUBS[5], power: 1, aim: 0, surface: 'fairway' }, { speed: 20, heading });
            runShot(sim);
            return sim.pos.x;
        };
        expect(side(Math.PI / 2)).toBeGreaterThan(3);
        expect(side(-Math.PI / 2)).toBeLessThan(-3);
    });
    test('la visée tourne la trajectoire vers la droite', () => {
        const sim = new BallSim(flatField('fairway'));
        sim.place(0, 0);
        strike(sim, { type: 'full', club: CLUBS[10], power: 1, aim: 0.5, surface: 'fairway' }, null);
        runShot(sim);
        expect(sim.pos.x).toBeGreaterThan(20);
    });
});

/** Green plat, ou en pente régulière : positif = descend vers le joueur. */
function greenRamp(slope) {
    const field = flatField('green');
    field.heightAt = (x, z) => -z * slope;
    field.gradientAt = () => ({ x: 0, z: -slope });
    return field;
}
/** Joue un coup vers -z ; release = avance (positif) ou recul (négatif) après la première chute. */
function play(field, key, options = {}) {
    const sim = new BallSim(field);
    sim.place(0, 0);
    strike(sim, { type: 'full', club: CLUBS.find((c) => c.key === key), power: 1, aim: 0, surface: 'fairway', ...options }, null);
    let landX = null;
    const r = runShot(sim, (s) => { if (landX === null && s.bounces > 0) landX = s.pos.x; });
    return { ...r, x: sim.pos.x, landX, release: -sim.pos.z - r.carry };
}

describe('Spin', () => {
    const flat = greenRamp(0);
    test('sans réglage, les roulements ne bougent pas', () => {
        // Valeurs figées : elles signalent un changement involontaire du rebond
        const before = { Dr: 11.2, '3W': 7.2, '4i': 4.7, '5i': 3.5, '6i': 2.7, '7i': 2.1, '8i': 1.4, '9i': 0.9, PW: 0.4, SW: -0.2, LW: -0.4 };
        for (const [key, release] of Object.entries(before)) expect(Math.abs(play(flat, key, { power: recorded(key) }).release - release)).toBeLessThan(1);
        const fairway = flatField('fairway');
        for (const [key, release] of [['Dr', 16.3], ['7i', 4.5], ['PW', 2]]) expect(Math.abs(play(fairway, key, { power: recorded(key) }).release - release)).toBeLessThan(1);
    });
    test('frappe descendante : plus de spin, départ plus bas', () => {
        const club = CLUBS.find((c) => c.key === 'SW');
        const neutral = launchParams({ type: 'full', club, power: 1 }), down = launchParams({ type: 'full', club, power: 1, attack: -1 });
        expect(down.totalSpinRpm).toBeGreaterThan(neutral.totalSpinRpm * 1.25);
        expect(down.launchAngleDeg).toBeLessThan(neutral.launchAngleDeg - 2);
        expect(attackAngle(club, -1, 'fairway')).toBe(-13);
    });
    test('un wedge plein et descendant recule sur le green, davantage en pente', () => {
        for (const key of ['SW', 'LW']) {
            const back = play(flat, key, { attack: -1 }).release;
            expect(back).toBeLessThan(-1);
            expect(back).toBeGreaterThan(-6);
            expect(play(greenRamp(0.03), key, { attack: -1 }).release).toBeLessThan(back);
        }
    });
    test('pas de recul avec un fer long, un petit coup ou depuis le rough', () => {
        expect(play(flat, '7i', { attack: -1 }).release).toBeGreaterThan(0.5);
        expect(play(flat, 'SW', { attack: -1, power: 0.5 }).release).toBeGreaterThan(0);
        expect(play(flat, 'SW', { attack: -1, surface: 'rough' }).release).toBeGreaterThan(-0.2);
    });
    test('l\'effet courbe la balle et la fait sauter du même côté', () => {
        for (const key of ['7i', 'PW']) {
            const draw = play(flat, key, { shape: 1 }), fade = play(flat, key, { shape: -1 });
            expect(draw.x).toBeLessThan(draw.landX - 0.5);
            expect(fade.x).toBeGreaterThan(fade.landX + 0.5);
            expect(draw.x).toBeLessThan(-1);
            expect(fade.x).toBeGreaterThan(1);
        }
    });
    test('la balle finit toujours par s\'arrêter, même en pente', () => {
        for (const slope of [-0.06, 0, 0.06]) for (const attack of [-1, 1]) expect(play(greenRamp(slope), 'LW', { attack }).state).toBe('rest');
    });
});

describe('Chip', () => {
    const green = greenRamp(0);
    const spec = (key) => CLUBS.find((c) => c.key === key);
    /** Chip dosé pour s'arrêter à 12 m, selon la position de balle. */
    const chip = (key, stance) => {
        const shot = { type: 'chip', club: spec(key), stance, surface: 'fairway' };
        green.pin = { x: 0, y: 0, z: -12 };
        const power = powerToPin(green, { x: 0, z: 0 }, shot);
        green.pin = { x: 0, y: 0, z: -900 };
        return play(green, key, { ...shot, power });
    };
    test('balle pied gauche : plus haute, plus de spin et moins de roule', () => {
        for (const key of ['7i', 'PW', 'SW', 'LW']) {
            const [low, mid, high] = [-1, 0, 1].map((stance) => chip(key, stance));
            expect(mid.apex).toBeGreaterThan(low.apex * 1.4);
            expect(high.apex).toBeGreaterThan(mid.apex * 1.4);
            expect(low.release).toBeGreaterThan(mid.release + 1);
            expect(mid.release).toBeGreaterThan(high.release + 0.6);
            const rpm = (stance) => launchParams({ type: 'chip', club: spec(key), power: 0.6, stance }).totalSpinRpm;
            expect(rpm(1)).toBeGreaterThan(rpm(0));
            expect(rpm(0)).toBeGreaterThan(rpm(-1));
        }
    });
    test('un fer 7 pied droit roule plus qu\'il ne vole', () => {
        const low = chip('7i', -1);
        expect(low.release).toBeGreaterThan(low.carry * 2);
    });
    test('la position de balle ne change pas un plein coup', () => {
        const at = (stance) => launchParams({ type: 'full', club: spec('PW'), power: 1, stance }).launchAngleDeg;
        expect(at(1)).toBe(at(0));
    });
});

describe('Lecture de putt', () => {
    /** Green incliné : montée vers le trou et dévers vers la droite, en %. */
    const tilted = (climb, tilt, distance) => {
        const f = greenRamp(0);
        const g = { x: -tilt / 100, z: -climb / 100 };
        f.heightAt = (x, z) => g.x * x + g.z * z;
        f.gradientAt = () => g;
        f.pin = { x: 0, y: f.heightAt(0, -distance), z: -distance };
        return f;
    };
    test('distance, montée et dévers avec leur signe', () => {
        const read = readPutt(tilted(2, 1.5, 5), { x: 0, z: 0 });
        expect(read.distance).toBeCloseTo(5, 5);
        expect(read.climb).toBeCloseTo(2, 5);
        expect(read.tilt).toBeCloseTo(1.5, 5);
        expect(readPutt(tilted(-2, -1.5, 5), { x: 0, z: 0 }).tilt).toBeCloseTo(-1.5, 5);
    });
    test('la règle AimPoint adaptée au stimp rentre le putt', () => {
        for (const stimp of [10, 13, 14]) {
            for (const distance of [2, 4, 6]) {
                for (const climb of [-2, 0, 2]) {
                    for (const tilt of [-2.5, -1, 1, 2.5]) {
                        const f = tilted(climb, tilt, distance);
                        f.hole.green.stimp = stimp;
                        const read = readPutt(f, { x: 0, z: 0 });
                        const factor = 1 + 0.08 * read.climb;
                        const speed = Math.sqrt(read.stimp / 10);
                        const sim = new BallSim(f, []);
                        sim.place(0, 0);
                        sim.putt((read.distance + 0.2) * factor * speed, -0.035 * read.tilt / factor);
                        expect(runShot(sim).state).toBe('holed');
                    }
                }
            }
        }
    });
});

describe('Coup', () => {
    test('un contact décentré perd du spin et de l\'effet, jamais dans la zone jaune', () => {
        const club = CLUBS.find((c) => c.key === 'SW');
        const at = (needle) => launchParams({ type: 'full', club, power: 1, attack: -1, shape: 0.5, error: needleToError(needle) });
        expect(at(DEAD_ZONE * 0.9).totalSpinRpm).toBe(at(0).totalSpinRpm);
        expect(at(0.5).totalSpinRpm).toBeLessThan(at(0.2).totalSpinRpm);
        expect(at(-1).totalSpinRpm / at(0).totalSpinRpm).toBeLessThan(0.55);
        const curve = (needle) => play(greenRamp(0), 'SW', { attack: -1, error: needleToError(needle) }).release;
        expect(curve(0.7)).toBeGreaterThan(curve(0) + 0.8);
        // L'effet voulu fond des deux côtés : la moyenne des deux erreurs opposées le montre
        const tilt = (n) => (at(n).spinAxisTiltDeg + at(-n).spinAxisTiltDeg) / 2;
        expect(Math.abs(tilt(1))).toBeLessThan(Math.abs(tilt(0)) * 0.55);
    });
    test('l\'aiguille ralentit quand la puissance baisse', () => {
        expect(needleRate(0.3)).toBeLessThan(needleRate(1) * 0.55);
        expect(needleRate(1)).toBeLessThan(5);
        expect(needleToError(DEAD_ZONE)).toBe(0);
    });
    test('le centre de l\'aiguille est toléré', () => {
        expect(Math.abs(needleToError(0.05))).toBe(0);
        expect(needleToError(1)).toBe(1);
        expect(needleToError(-1)).toBe(-1);
    });
    test('driver proposé au départ d\'un par 4, putt sur le green', () => {
        const field = new HoleField(HOLES[0]);
        expect(suggest(field, field.tee, 'tee').club.key).toBe('Dr');
        expect(suggest(field, { x: field.pin.x + 2, y: field.pin.y, z: field.pin.z + 3 }, 'green').type).toBe('putt');
    });
    test('le repère de putting correspond à la distance', () => {
        const field = new HoleField(HOLES[0]);
        const from = { x: field.pin.x, y: field.pin.y, z: field.pin.z + 4 };
        const scale = puttScale(4);
        expect(powerToPin(field, from, { type: 'putt', scale }) * scale).toBeCloseTo(4, 3);
    });
});
