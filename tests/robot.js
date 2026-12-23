/**
 * Joueur sans erreur et sans vent : suit les conseils du jeu, puis compte deux putts.
 * Sert à vérifier qu'un trou se joue, dans les tests et sur la planche `parcours.html`.
 */
import { BallSim, runShot } from '../src/game/ballSim.js';
import { defaultAim, powerToPin, strike, suggest } from '../src/game/shot.js';

const MAX_SHOTS = 9;

/** @returns {{ strokes, wet, onGreen, points, clubs }} wet = balles à l'eau ou hors limites */
export function playHole(field, trees = []) {
    const sim = new BallSim(field, trees, () => 0.5);
    sim.place(0, 0);
    const points = [{ ...sim.pos }], clubs = [];
    let strokes = 0, wet = 0;
    while (strokes < MAX_SHOTS) {
        const surface = field.surfaceAt(sim.pos.x, sim.pos.z);
        if (surface === 'green') return { strokes: strokes + 2, wet, onGreen: true, points, clubs };
        const shot = { ...suggest(field, sim.pos, surface), surface };
        if (shot.type === 'putt') return { strokes: strokes + 2, wet, onGreen: true, points, clubs }; // avant-green
        shot.aim = defaultAim(field, sim.pos, shot);
        shot.power = powerToPin(field, sim.pos, shot) ?? 1;
        const from = { ...sim.pos };
        strike(sim, shot, null);
        const { state } = runShot(sim);
        strokes++;
        clubs.push(shot.type === 'chip' ? 'chip' : `${shot.club.key} ${Math.round(shot.power * 100)}`);
        if (state === 'holed') return { strokes, wet, onGreen: true, points, clubs };
        if (state !== 'rest') {
            wet++;
            strokes++;
            const drop = state === 'water' ? sim.dropPoint() : from;
            sim.place(drop.x, drop.z);
        }
        points.push({ ...sim.pos });
    }
    return { strokes, wet, onGreen: false, points, clubs };
}
