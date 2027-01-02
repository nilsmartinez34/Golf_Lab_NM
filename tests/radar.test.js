/**
 * Le vol comparé à des mesures radar : moyennes TrackMan du PGA Tour, saison 2023.
 * Publiées par TrackMan le 2 mai 2024 (https://www.trackman.com/blog/golf/introducing-updated-tour-averages),
 * recopiées depuis https://carryandspin.com/learn/trackman-pga-tour-averages/
 */
import { PhysicsEngine } from '../src/physics/PhysicsEngine.js';
import { describe, test, expect } from './runner.js';

const YARD = 0.9144;
// [club, vitesse de balle (mph), angle de départ (°), spin (tr/min), hauteur (yd), portée (yd)]
export const TOUR = [
    ['Driver', 171, 10.4, 2545, 35, 282], ['Bois 3', 162, 9.3, 3663, 32, 249], ['Bois 5', 156, 9.7, 4322, 33, 236],
    ['Hybride', 149, 10.2, 4587, 31, 231], ['Fer 3', 145, 10.3, 4404, 30, 218], ['Fer 4', 140, 10.8, 4782, 31, 209],
    ['Fer 5', 135, 11.9, 5280, 33, 199], ['Fer 6', 130, 14, 6204, 32, 188], ['Fer 7', 123, 16.1, 7124, 34, 176],
    ['Fer 8', 118, 17.8, 8078, 33, 164], ['Fer 9', 112, 20, 8793, 32, 152], ['Pitching wedge', 104, 23.7, 9316, 32, 142]
];

const fly = (mph, angle, rpm) => PhysicsEngine.simulateTrajectory({
    ballSpeedMps: mph * 0.44704, launchAngleDeg: angle, launchDirectionDeg: 0,
    spinAxisTiltDeg: 0, totalSpinRpm: rpm, backSpinRpm: rpm, sideSpinRpm: 0
}, { altitude: 0, temp: 20 });

describe('Mesures radar', () => {
    for (const [club, mph, angle, rpm, height, carry] of TOUR) {
        test(`${club} : portée à moins de 5 %, hauteur à moins de 20 %`, () => {
            const r = fly(mph, angle, rpm);
            expect(Math.abs(r.carryDistance / (carry * YARD) - 1)).toBeLessThan(0.05);
            expect(Math.abs(r.maxHeight / (height * YARD) - 1)).toBeLessThan(0.2);
        });
    }
});
