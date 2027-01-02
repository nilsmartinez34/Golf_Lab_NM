/**
 * Tracés : chaque trou de chaque parcours est bien posé et se joue.
 * Un parcours ajouté dans `courses.js` est vérifié ici sans rien écrire de plus.
 */
import { COURSES } from '../src/game/courses.js';
import { HoleField } from '../src/game/holeField.js';
import { BallSim, runShot } from '../src/game/ballSim.js';
import { CLUBS, defaultAim, strike, suggest } from '../src/game/shot.js';
import { playHole } from './robot.js';
import { describe, test, expect } from './runner.js';

// ?parcours=identifiant : un seul parcours, pour lancer plusieurs pages en même temps
const only = new URLSearchParams(location.search).get('parcours');
const fields = new Map();
/** Terrain d'un trou, calculé une seule fois : les tests ne font que le lire. */
const fieldOf = (hole) => {
    if (!fields.has(hole)) fields.set(hole, new HoleField(hole));
    return fields.get(hole);
};
/** Parts d'eau et de sable à moins de 40 m de la ligne de jeu. */
function hazards({ holes }) {
    let cells = 0, water = 0, sand = 0;
    for (const { lateral, sdWater, sdBunker } of holes.map(fieldOf)) {
        for (let i = 0; i < lateral.length; i++) {
            if (Math.abs(lateral[i]) > 40) continue;
            cells++;
            if (sdWater[i] < 0) water++;
            else if (sdBunker[i] < 0) sand++;
        }
    }
    return { water: water / cells, sand: sand / cells };
}

for (const course of COURSES.filter(({ id }) => !only || id === only)) {
    const { holes } = course;
    describe(course.name, () => {
        test('dix-huit trous numérotés, handicaps de 1 à 18', () => {
            expect(holes.map((h) => h.n).join()).toBe(Array.from({ length: 18 }, (_, i) => i + 1).join());
            expect(new Set(holes.map((h) => h.si)).size).toBe(18);
            expect(Math.min(...holes.map((h) => h.si))).toBe(1);
            expect(Math.max(...holes.map((h) => h.si))).toBe(18);
        });
        if (course.id === 'sawgrass' || course.id === 'augusta') {
            test('les greens ont la vitesse du parcours', () => {
                const stimp = course.id === 'sawgrass' ? 13 : 14;
                expect(holes.every((hole) => hole.greenMatrix.playability.stimp === stimp)).toBe(true);
            });
        }
        for (const hole of holes) {
            test(`trou ${hole.n} : départ, drapeau et bunkers bien placés`, () => {
                const field = fieldOf(hole);
                expect(field.surfaceAt(0, 0)).toBe('tee');
                expect(field.surfaceAt(field.pin.x, field.pin.z)).toBe('green');
                const g = field.gradientAt(field.pin.x, field.pin.z);
                expect(Math.hypot(g.x, g.z)).toBeLessThan(0.08);
                for (const { x, z } of field.bunkers) expect(field.surfaceAt(x, z) === 'water').toBe(false);
            });
            test(`trou ${hole.n} : le caddie mène au green sans eau, en restant près du par`, () => {
                const { onGreen, wet, strokes } = playHole(fieldOf(hole));
                expect(onGreen).toBe(true);
                expect(wet).toBe(0);
                expect(strokes).toBeLessThanOrEqual(hole.par + 1);
            });
        }
        test('d\'un bunker, le caddie choisit un club qui passe la lèvre', () => {
            for (const hole of holes) {
                const field = fieldOf(hole);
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
}

if (!only || only === 'pins') {
    describe('Pins et Falaises, tracé d\'origine', () => {
        const { holes, par } = COURSES[0];
        test('par 72, fairway à 190 m', () => {
            expect(par).toBe(72);
            for (const hole of holes.filter((h) => h.par > 3)) {
                const field = fieldOf(hole), { x, z } = field.path.at(190);
                expect(field.surfaceAt(x, z)).toBe('fairway');
            }
        });
        test('neuf trous en forêt puis neuf en links, tous au bord de la mer', () => {
            holes.forEach((hole, i) => {
                expect(hole.land).toBe(i < 9 ? 'forest' : 'links');
                const { sdWater, coast } = fieldOf(hole);
                expect(Boolean(coast)).toBe(i >= 9);
                if (coast) expect(sdWater.some((d) => d < -10)).toBe(true);
            });
        });
        test('chaque par 4 et par 5 tourne, et le parcours monte et descend', () => {
            for (const hole of holes) {
                const heights = hole.rise.map(([, y]) => y);
                expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(3);
                if (hole.par > 3) expect(Math.max(...hole.bends.map(([, deg]) => Math.abs(deg)))).toBeGreaterThan(15);
            }
        });
    });
}
if (!only || only === 'archipel') {
    describe('L\'Archipel, target golf', () => {
        test('par 71, plus court, bien plus d\'eau et de sable que l\'autre parcours', () => {
            const [pines, islands] = COURSES;
            expect(islands.par).toBe(71);
            expect(islands.length).toBeLessThan(pines.length);
            const a = hazards(pines), b = hazards(islands);
            expect(b.water).toBeGreaterThan(a.water * 3);
            expect(b.sand).toBeGreaterThan(a.sand * 1.5);
        });
        test('première île manquée : on rejoue du départ ; île dépassée : on rejoue de l\'île', () => {
            const field = fieldOf(COURSES[1].holes[0]);
            const drive = (key, power) => {
                const sim = new BallSim(field);
                sim.place(0, 0);
                strike(sim, { type: 'full', club: CLUBS.find((c) => c.key === key), power, aim: 0, surface: 'tee' }, null);
                expect(runShot(sim).state).toBe('water');
                return sim.dropPoint();
            };
            const short = drive('4i', 0.6);
            expect(Math.hypot(short.x, short.z)).toBe(0);
            const long = drive('Dr', 1.1);
            expect(field.progress(long.x, long.z).s).toBeGreaterThan(field.firstTarget);
            expect(field.surfaceAt(long.x, long.z) === 'water').toBe(false);
        });
        test('de l\'eau en jeu à chaque trou', () => {
            for (const hole of COURSES[1].holes) {
                const { sdWater, lateral } = fieldOf(hole);
                expect(sdWater.some((d, i) => d < 0 && Math.abs(lateral[i]) < 25)).toBe(true);
            }
        });
    });
}
