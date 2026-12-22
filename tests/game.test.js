/**
 * Règles et physique du parcours, sans affichage.
 */
import { COURSE_PAR, HOLES } from '../src/game/course.js';
import { HoleField } from '../src/game/holeField.js';
import { BallSim, runShot } from '../src/game/ballSim.js';
import { Round, scoreName } from '../src/game/round.js';
import { CLUBS, needleToError, powerToPin, puttScale, strike, suggest } from '../src/game/shot.js';
import { describe, test, expect } from './runner.js';

const memory = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
/** Terrain plat d'une seule nature. */
function flatField(kind) {
    const field = new HoleField(HOLES[5]);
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
            if (hole.par > 3) expect(field.surfaceAt(field.line.x(-190), -190)).toBe('fairway');
        });
    }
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

describe('Coup', () => {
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
