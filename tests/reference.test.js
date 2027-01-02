/**
 * Valeurs relevées sur le moteur après son calage sur les mesures radar (radar.test.js) :
 * elles signalent tout changement involontaire de la physique.
 */
import { PhysicsEngine, GOLF_BAG } from '../src/physics/PhysicsEngine.js';
import { describe, test, expect } from './runner.js';

// Vitesse des relevés du driver ; le jeu le frappe plus vite
const DRIVER_MPH = 105;
// [club, face, chemin, vent km/h, direction, carry, total, hauteur, écart latéral, points]
const SWINGS = [
    ['Dr', 0, 0, 0, 0, 211.3, 227.5, 23.6, 0, 584], ['Dr', 5, 0, 15, 90, 219.2, 234.7, 28.5, 47, 629],
    ['3W', 0, 0, 0, 0, 222.5, 235.3, 30.1, 0, 673], ['3W', 5, 0, 15, 90, 227.3, 240.6, 33.5, 55.9, 697],
    ['4i', 0, 0, 0, 0, 195.3, 206.1, 32.8, 0, 675], ['4i', 5, 0, 15, 90, 198.1, 209.7, 35.4, 50.4, 687],
    ['5i', 0, 0, 0, 0, 182.5, 192.6, 33.5, 0, 666], ['5i', 5, 0, 15, 90, 185, 195.9, 35.7, 47.2, 675],
    ['6i', 0, 0, 0, 0, 169.6, 179.1, 33.1, 0, 649], ['6i', 5, 0, 15, 90, 171.9, 182.2, 35, 43.5, 656],
    ['7i', 0, 0, 0, 0, 153.1, 162.2, 31, 0, 616], ['7i', 5, 0, 15, 90, 155.2, 165, 32.6, 38.3, 622],
    ['8i', 0, 0, 0, 0, 135.8, 144.3, 28.9, 0, 581], ['8i', 5, 0, 15, 90, 137.6, 146.8, 30.2, 32.8, 586],
    ['9i', 0, 0, 0, 0, 120.7, 128.7, 26.8, 0, 548], ['9i', 5, 0, 15, 90, 122.2, 130.8, 27.9, 28.1, 553],
    ['PW', 0, 0, 0, 0, 105.3, 112.7, 24.1, 0, 510], ['PW', 5, 0, 15, 90, 106.6, 114.6, 25.1, 23.5, 516],
    ['SW', 0, 0, 0, 0, 74.5, 80.5, 18.8, 0, 432], ['SW', 5, 0, 15, 90, 75.3, 81.5, 19.6, 15.1, 438],
    ['LW', 0, 0, 0, 0, 57, 62.4, 14.5, 0, 371], ['LW', 5, 0, 15, 90, 57.5, 63, 15.1, 10.6, 377]
];
// [club, mph, carry, roule, total]
const CHIPS = [
    ['PW', 10, 2.7, 7.1, 9.8], ['PW', 20, 10.7, 24.7, 35.4], ['PW', 30, 23.2, 44.6, 67.8],
    ['SW', 10, 2.3, 4.5, 6.8], ['SW', 20, 9.1, 15.8, 24.9], ['SW', 30, 19.5, 28.9, 48.4],
    ['LW', 10, 2, 3.4, 5.4], ['LW', 20, 7.8, 12.1, 19.9], ['LW', 30, 16.7, 22.6, 39.3]
];
// [distance, pente X, pente Y, x final, y final, total], visée 1 degré
const PUTTS = [
    [5, 0, 0, 0.086949, 4.981314, 4.982085], [5, 3, 0, 1.300703, 5.214224, 5.509431],
    [5, -2, 2, -0.418747, 3.972991, 4.035303], [5, 1, -3, 0.825707, 8.419449, 8.475884],
    [10, 0, 0, 0.174082, 9.973148, 9.974667], [10, 3, 0, 2.599101, 10.439419, 11.028362]
];
const near = (actual, expected, tolerance = 0.051) => expect(Math.abs(actual - expected)).toBeLessThan(tolerance);

describe('Référence moteur', () => {
    for (const [key, face, path, windSpeed, windDir, carry, total, height, side, points] of SWINGS) {
        test(`swing ${key} face ${face} vent ${windSpeed}`, () => {
            const club = GOLF_BAG[key];
            const input = { clubSpeedMph: key === 'Dr' ? DRIVER_MPH : club.standardSpeedMph, powerFactor: 1, efficiency: club.efficiency, clubFaceAngle: face, pathDeviationDeg: path, fullSwing: true };
            const r = PhysicsEngine.simulateTrajectory(PhysicsEngine.calculateLaunchParams(input, club), { altitude: 0, temp: 20, windSpeed, windDir });
            near(r.carryDistance, carry);
            near(r.totalDistance, total);
            near(r.maxHeight, height);
            near(r.lateralDeviation, side);
            expect(r.path.length).toBe(points);
        });
    }
    for (const [key, speed, carry, roll, total] of CHIPS) {
        test(`chip ${key} à ${speed} mph`, () => {
            const input = { clubSpeedMph: speed, powerFactor: 1, efficiency: 1, clubFaceAngle: 0, pathDeviationDeg: 0 };
            const r = PhysicsEngine.simulateChipping(PhysicsEngine.calculateLaunchParams(input, GOLF_BAG[key]), { altitude: 0, temp: 20, windSpeed: 0, windDir: 0 }, 10);
            near(r.carryDistance, carry);
            near(r.rollDistance, roll);
            near(r.totalDistance, total);
        });
    }
    for (const [distance, slopeX, slopeY, x, y, total] of PUTTS) {
        test(`putt ${distance} m, pentes ${slopeX} et ${slopeY}`, () => {
            const r = PhysicsEngine.calculatePutting(distance, slopeX, slopeY, 1);
            near(r.finalX, x, 1e-5);
            near(r.finalY, y, 1e-5);
            near(r.totalDistance, total, 1e-5);
        });
    }
});
