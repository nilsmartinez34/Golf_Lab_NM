/**
 * Règles et physique du parcours, sans affichage.
 */
import { COURSE_PAR, HOLES } from '../src/game/course.js';
import { HoleField } from '../src/game/holeField.js';
import { BallSim, runShot } from '../src/game/ballSim.js';
import { Round, scoreName } from '../src/game/round.js';
import { CLUBS, DEAD_ZONE, attackAngle, launchParams, needleRate, needleToError, powerToPin, puttScale, readPutt, strike, suggest, defaultAim } from '../src/game/shot.js';
import { describe, test, expect } from './runner.js';

const memory = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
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

describe('Parcours', () => {
    test('dix-huit trous, par 72', () => {
        expect(HOLES.length).toBe(18);
        expect(COURSE_PAR).toBe(72);
        expect(new Set(HOLES.map((h) => h.si)).size).toBe(18);
    });
    for (const hole of HOLES) {
        test(`trou ${hole.n} : départ, drapeau et fairway bien placés`, () => {
            const field = new HoleField(hole);
            expect(field.surfaceAt(0, 0)).toBe('tee');
            expect(field.surfaceAt(field.pin.x, field.pin.z)).toBe('green');
            const g = field.gradientAt(field.pin.x, field.pin.z);
            expect(Math.hypot(g.x, g.z)).toBeLessThan(0.08);
            if (hole.par === 3) return;
            const { x, z } = field.path.at(190);
            expect(field.surfaceAt(x, z)).toBe('fairway');
        });
    }
    test('neuf trous en forêt puis neuf en links, tous au bord de la mer', () => {
        HOLES.forEach((hole, i) => {
            expect(hole.land).toBe(i < 9 ? 'forest' : 'links');
            const { sdWater, coast } = new HoleField(hole);
            expect(Boolean(coast)).toBe(i >= 9);
            if (coast) expect(sdWater.some((d) => d < -10)).toBe(true);
        });
    });
    test('chaque par 4 et par 5 tourne, et le parcours monte et descend', () => {
        for (const hole of HOLES) {
            const heights = hole.rise.map(([, y]) => y);
            expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(3);
            if (hole.par > 3) expect(Math.max(...hole.bends.map(([, deg]) => Math.abs(deg)))).toBeGreaterThan(15);
        }
    });
    test('la visée proposée et le club conseillé ne visent jamais l\'eau depuis le départ', () => {
        for (const hole of HOLES) {
            const field = new HoleField(hole);
            const sim = new BallSim(field);
            sim.place(0, 0);
            const shot = { ...suggest(field, sim.pos, 'tee'), surface: 'tee', power: 1 };
            shot.aim = defaultAim(field, sim.pos, shot);
            strike(sim, shot, null);
            expect(runShot(sim).state === 'water').toBe(false);
        }
    });
    test('d\'un bunker, le caddie choisit un club qui passe la lèvre', () => {
        for (const hole of HOLES) {
            const field = new HoleField(hole);
            for (const { x, z } of field.bunkers) {
                const surface = field.surfaceAt(x, z);
                if (surface !== 'bunker') continue;
                const sim = new BallSim(field);
                sim.place(x, z);
                const shot = { ...suggest(field, sim.pos, surface), surface, power: 1 };
                if (shot.type !== 'full') continue;
                shot.aim = defaultAim(field, sim.pos, shot);
                strike(sim, shot, null);
                runShot(sim);
                expect(field.surfaceAt(sim.pos.x, sim.pos.z) === 'bunker' && Math.hypot(sim.pos.x - x, sim.pos.z - z) < 10).toBe(false);
            }
        }
    });
});

describe('Balle', () => {
    test('un putt sur green plat parcourt la distance demandée', () => {
        for (const distance of [1, 5, 15]) {
            const sim = new BallSim(flatField('green'));
            sim.place(0, 0);
            sim.putt(distance, 0);
            expect(Math.abs(runShot(sim).total - distance)).toBeLessThan(0.05);
        }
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
            strike(sim, { type: 'full', club, power: 1, aim: 0, surface: 'fairway' }, null);
            const r = runShot(sim);
            const reference = { Dr: 223.8, '7i': 153.6, LW: 56.9 };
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
    test('sans réglage, les roulements restent ceux d\'avant', () => {
        // Mesurés avec l'ancien rebond, avant le bilan de rotation
        const before = { Dr: 13.4, '3W': 9.1, '4i': 6.5, '5i': 5.5, '6i': 4.7, '7i': 3.9, '8i': 3, '9i': 2.2, PW: 1.5, SW: 0.3, LW: -0.1 };
        for (const [key, release] of Object.entries(before)) expect(Math.abs(play(flat, key).release - release)).toBeLessThan(1);
        const fairway = flatField('fairway');
        for (const [key, release] of [['Dr', 21.4], ['7i', 7.6], ['PW', 3.8]]) expect(Math.abs(play(fairway, key).release - release)).toBeLessThan(1);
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
    test('la règle AimPoint donnée dans l\'aide rentre le putt', () => {
        for (const distance of [2, 4, 6]) {
            for (const climb of [-2, 0, 2]) {
                for (const tilt of [-2.5, -1, 1, 2.5]) {
                    const f = tilted(climb, tilt, distance);
                    const read = readPutt(f, { x: 0, z: 0 });
                    const factor = 1 + 0.08 * read.climb;
                    const sim = new BallSim(f, []);
                    sim.place(0, 0);
                    sim.putt((read.distance + 0.2) * factor, -0.035 * read.tilt / factor);
                    expect(runShot(sim).state).toBe('holed');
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

describe('Partie', () => {
    test('noms des scores', () => {
        expect(scoreName(1, 3)).toBe('Trou en un');
        expect(scoreName(3, 4)).toBe('Birdie');
        expect(scoreName(4, 4)).toBe('Par');
        expect(scoreName(9, 4)).toBe('+5');
    });
    test('les pénalités comptent et la partie se recharge', () => {
        const storage = memory();
        const round = new Round(storage);
        round.addStroke();
        round.addPenalty();
        round.addStroke();
        round.completeHole();
        round.goTo(round.nextIndex());
        const again = new Round(storage);
        expect(again.index).toBe(1);
        expect(again.scores[0]).toBe(3);
        expect(again.totals().diff).toBe(-1);
    });
    test('une sauvegarde illisible donne une partie neuve', () => {
        const round = new Round({ getItem: () => '{oups', setItem() {} });
        expect(round.index).toBe(0);
        expect(round.started).toBe(false);
    });
    test('partie finie après dix-huit trous', () => {
        const round = new Round(memory());
        for (let i = 0; i < 18; i++) {
            round.goTo(i);
            round.addStroke();
            round.completeHole();
        }
        expect(round.finished).toBe(true);
        expect(round.nextIndex()).toBe(null);
    });
});
