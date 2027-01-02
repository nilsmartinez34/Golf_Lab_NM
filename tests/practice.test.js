/**
 * Affichage du practice : nombres et cadrage des vues.
 */
import { PhysicsEngine, GOLF_BAG } from '../src/physics/PhysicsEngine.js';
import { fr, sideLabel, signed } from '../src/practice/widgets.js';
import { swingView } from '../src/practice/view-swing.js';
import { chipView } from '../src/practice/view-chip.js';
import { puttView } from '../src/practice/view-putt.js';
import { clubStats } from '../src/practice/stats.js';
import { describe, test, expect } from './runner.js';

const SCREENS = [[1100, 620], [375, 293]];
const calm = { altitude: 0, temp: 20, windSpeed: 0, windDir: 0 };
const launch = (key, mph, face = 0) => PhysicsEngine.calculateLaunchParams(
    { clubSpeedMph: mph, powerFactor: 1, efficiency: 1, clubFaceAngle: face, pathDeviationDeg: 0 }, GOLF_BAG[key]);

function expectInside(view, path, width, height) {
    for (const point of path) {
        const p = view.project(point);
        if (!(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height)) {
            throw new Error(`point (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) hors de ${width} x ${height}`);
        }
    }
}

describe('Practice', () => {
    test('nombres à la française', () => {
        expect(fr(12.345)).toBe('12,3');
        expect(fr(-0.01)).toBe('0,0');
        expect(fr(-2.5)).toBe('−2,5');
        expect(signed(4)).toBe('+4,0');
        expect(signed(0)).toBe('0,0');
        expect(sideLabel(-3)).toBe('m à gauche');
        expect(sideLabel(3)).toBe('m à droite');
    });
    test('face to path : positif si la face est ouverte par rapport au chemin', () => {
        const faceToPath = (face, path) => PhysicsEngine.simulateTrajectory(PhysicsEngine.calculateLaunchParams(
            { clubSpeedMph: 90, powerFactor: 1, efficiency: 1, clubFaceAngle: face, pathDeviationDeg: path }, GOLF_BAG.Dr), calm).faceToPath;
        expect(faceToPath(4, 0)).toBeCloseTo(4, 6);
        expect(faceToPath(-3, 0)).toBeCloseTo(-3, 6);
        expect(faceToPath(2, 5)).toBeCloseTo(-3, 6);
        expect(faceToPath(0, 0)).toBeCloseTo(0, 6);
    });
    for (const [width, height] of SCREENS) {
        for (const [key, mph, face] of [['Dr', 90, 0], ['Dr', 150, 15], ['7i', 90, -15], ['LW', 120, 0]]) {
            test(`swing ${key} à ${mph} mph, face ${face}, tient dans ${width} x ${height}`, () => {
                const result = PhysicsEngine.simulateTrajectory(launch(key, mph, face), calm);
                expectInside(swingView(width, height, { trajectoryResult: result }), result.path, width, height);
            });
        }
        for (const key of ['7i', 'SW', 'LW']) {
            test(`chip ${key} tient dans ${width} x ${height}`, () => {
                const result = PhysicsEngine.simulateChipping(launch(key, 30), calm, 14);
                const chipBounds = { maxDist: Math.ceil(result.totalDistance / 5) * 5, maxHeight: 10 };
                expectInside(chipView(width, height, { chipBounds, trajectoryResult: result }), result.path, width, height);
            });
        }
        for (const [distance, slopeX] of [[1, 0], [5, 3], [20, -5]]) {
            test(`putt de ${distance} m, dévers ${slopeX}, tient dans ${width} x ${height}`, () => {
                const result = PhysicsEngine.calculatePutting(distance, slopeX, 0, 0);
                const view = puttView(width, height, { puttDist: distance, puttAim: 0, puttPlayAs: distance, slopeX, slopeY: 0, trajectoryResult: result });
                expectInside(view, [...result.path, { x: 0, y: distance }], width, height);
            });
        }
    }
});

describe('Dispersion par club', () => {
    const shot = (club, distance, side, type = 'Swing') => ({ type, club, distance, side });
    test('moyenne et écart type, du club le plus long au plus court', () => {
        const [first, second] = clubStats([shot('7i', 150, -4), shot('7i', 160, 4), shot('Dr', 260, 0)]);
        expect(first.club).toBe('Dr');
        expect(first.distanceSpread).toBe(null);
        expect(second.count).toBe(2);
        expect(second.distance).toBeCloseTo(155, 5);
        expect(second.distanceSpread).toBeCloseTo(5, 5);
        expect(second.sideSpread).toBeCloseTo(4, 5);
    });
    test('les putts et les anciennes entrées sans nombres sont ignorés', () => {
        expect(clubStats([{ type: 'Swing', club: '7i', mainVal: '150 m' }, { type: 'Putt', club: 'Put' }]).length).toBe(0);
    });
});
