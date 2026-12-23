/**
 * Valeurs relevées sur le moteur d'origine avant le refactoring : la physique ne doit pas bouger.
 */
import { PhysicsEngine, GOLF_BAG } from '../src/physics/PhysicsEngine.js';
import { describe, test, expect } from './runner.js';

// Vitesse des relevés du driver ; le jeu le frappe plus vite
const DRIVER_MPH = 105;
// [club, face, chemin, vent km/h, direction, carry, total, hauteur, écart latéral, points]
const SWINGS = [
    ['Dr', 0, 0, 0, 0, 223.8, 244.1, 22.9, 0, 589], ['Dr', 5, 0, 15, 90, 235.7, 255.1, 28.4, 50.4, 645],
    ['3W', 0, 0, 0, 0, 223.1, 239.3, 30.5, 0, 681], ['3W', 5, 0, 15, 90, 229.5, 245.9, 35.1, 56.7, 716],
    ['4i', 0, 0, 0, 0, 195.8, 209.6, 33.8, 0, 690], ['4i', 5, 0, 15, 90, 199, 213.4, 37.1, 51, 708],
    ['5i', 0, 0, 0, 0, 182.1, 194.9, 34.6, 0, 684], ['5i', 5, 0, 15, 90, 184.4, 197.9, 37.4, 47.4, 697],
    ['6i', 0, 0, 0, 0, 169.2, 181.2, 35, 0, 674], ['6i', 5, 0, 15, 90, 171.1, 183.7, 37.3, 43.9, 684],
    ['7i', 0, 0, 0, 0, 153.6, 164.8, 34.2, 0, 652], ['7i', 5, 0, 15, 90, 154.8, 166.7, 36.2, 39, 659],
    ['8i', 0, 0, 0, 0, 136, 146.2, 33.4, 0, 626], ['8i', 5, 0, 15, 90, 136.9, 147.6, 35, 33.7, 632],
    ['9i', 0, 0, 0, 0, 120.8, 129.9, 32.6, 0, 603], ['9i', 5, 0, 15, 90, 121.2, 130.8, 34.1, 29.2, 608],
    ['PW', 0, 0, 0, 0, 105.3, 113.3, 30.8, 0, 573], ['PW', 5, 0, 15, 90, 105.3, 113.8, 32.1, 24.6, 577],
    ['SW', 0, 0, 0, 0, 74.3, 79.8, 26.2, 0, 505], ['SW', 5, 0, 15, 90, 73.8, 79.4, 27.2, 16.1, 509],
    ['LW', 0, 0, 0, 0, 56.9, 61.2, 20.8, 0, 440], ['LW', 5, 0, 15, 90, 56.5, 60.8, 21.5, 11.4, 446]
];
// [club, mph, carry, roule, total]
const CHIPS = [
    ['PW', 10, 2.7, 7.2, 9.9], ['PW', 20, 10.9, 26, 36.9], ['PW', 30, 24.5, 49.8, 74.3],
    ['SW', 10, 2.3, 4.6, 6.9], ['SW', 20, 9.3, 16.5, 25.8], ['SW', 30, 20.4, 31.8, 52.2],
    ['LW', 10, 2, 3.5, 5.5], ['LW', 20, 7.9, 12.6, 20.5], ['LW', 30, 17.3, 24.6, 41.9]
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
            const input = { clubSpeedMph: key === 'Dr' ? DRIVER_MPH : club.standardSpeedMph, powerFactor: 1, efficiency: club.efficiency, clubFaceAngle: face, pathDeviationDeg: path };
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
