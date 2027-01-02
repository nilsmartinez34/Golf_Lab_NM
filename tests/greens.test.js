/** Les greens : les pentes, les formes et les contours annoncés sont bien ceux que l'on joue. */
import { GreenMatrix, GREEN_SHAPES } from '../src/game/matrices/greenMatrix.js';
import { COURSES } from '../src/game/courses.js';
import { HoleField } from '../src/game/holeField.js';
import { describe, test, expect } from './runner.js';

const green = (greenDef) => new GreenMatrix(greenDef, { x: 0, z: 0 }, 0);
const DEG = Math.PI / 180;

describe('Formes et pentes des greens', () => {
    test('une pente de 2 % fait 2 cm par mètre, basse du côté annoncé', () => {
        const g = green({ shape: { type: 'ellipse', params: { w: 30, d: 30 } }, elevation: { slope: { amount: 2, direction: 'front' } } });
        expect(g.heightAt(0, 5, 0)).toBeCloseTo(-0.1, 5); // z positif : côté joueur
        expect(g.heightAt(0, -5, 0)).toBeCloseTo(0.1, 5);
    });
    test('le haricot et la poire ont un contour sans marche', () => {
        for (const radius of [GREEN_SHAPES.kidney(30, 26, 0.3, 15), GREEN_SHAPES.kidney(30, 26, 0.3, 180), GREEN_SHAPES.pear(30, 26, 'front'), GREEN_SHAPES.pear(30, 26, 'back')]) {
            let jump = 0;
            for (let a = -180; a < 180; a++) jump = Math.max(jump, Math.abs(radius((a + 1) * DEG) - radius(a * DEG)));
            expect(jump).toBeLessThan(0.4);
        }
    });
    test('la poire s\'affine du côté annoncé', () => {
        const front = GREEN_SHAPES.pear(30, 30, 'front'), back = GREEN_SHAPES.pear(30, 30, 'back');
        expect(front(90 * DEG)).toBeLessThan(front(-90 * DEG) - 3);
        expect(back(-90 * DEG)).toBeLessThan(back(90 * DEG) - 3);
    });
    test('un contour personnalisé, donné en degrés, est respecté', () => {
        const radius = GREEN_SHAPES.custom([{ angle: 0, radius: 10 }, { angle: 90, radius: 20 }, { angle: 180, radius: 12 }, { angle: 270, radius: 16 }]);
        expect(radius(0)).toBeCloseTo(10, 5);
        expect(radius(90 * DEG)).toBeCloseTo(20, 5);
        expect(radius(-90 * DEG)).toBeCloseTo(16, 5);
        expect(radius(-45 * DEG)).toBeCloseTo(13, 5);
    });
});

describe('Greens des parcours', () => {
    for (const course of COURSES) {
        test(`${course.name} : dix-huit greens dessinés, jouables au drapeau`, () => {
            for (const hole of course.holes) {
                expect(Boolean(hole.greenMatrix)).toBe(true);
                const field = new HoleField(hole);
                const g = field.gradientAt(field.pin.x, field.pin.z);
                // Au-delà de 4,5 %, une balle ne tient plus au bord du trou sur un green rapide
                expect(Math.hypot(g.x, g.z)).toBeLessThan(0.045);
            }
        });
    }
});
