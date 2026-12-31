import { GREEN_SHAPES, greenMatrixFromLegacy, legacyGreenMatrix } from '../src/game/matrices/greenMatrix.js';
import { COURSES } from '../src/game/courses.js';
import { HoleField } from '../src/game/holeField.js';
import { describe, test, expect } from './runner.js';

describe('Formes de greens', () => {
    test('les contours custom acceptent les degrés et les radians', () => {
        const degrees = GREEN_SHAPES.custom([
            { angle: 0, radius: 10 }, { angle: 90, radius: 20 },
            { angle: 180, radius: 10 }, { angle: 270, radius: 20 }
        ]);
        expect(degrees(0)).toBeCloseTo(10);
        expect(degrees(Math.PI / 2)).toBeCloseTo(20);
        expect(degrees(Math.PI)).toBeCloseTo(10);
        expect(degrees(3 * Math.PI / 2)).toBeCloseTo(20);
        expect(degrees(-Math.PI / 2)).toBeCloseTo(20);
        const radians = GREEN_SHAPES.custom([
            { angle: 0, radius: 10 }, { angle: Math.PI / 2, radius: 20 },
            { angle: Math.PI, radius: 10 }, { angle: 3 * Math.PI / 2, radius: 20 }
        ]);
        expect(radians(Math.PI / 2)).toBeCloseTo(20);
        expect(radians(-Math.PI / 2)).toBeCloseTo(20);
    });

    test('les contours custom bouclent correctement entre le dernier et le premier point', () => {
        const radius = GREEN_SHAPES.custom([
            { angle: 0, radius: 12 }, { angle: 90, radius: 14 },
            { angle: 180, radius: 16 }, { angle: 270, radius: 18 }
        ]);
        expect(radius(0)).toBeCloseTo(12);
        expect(radius(Math.PI * 1.5)).toBeCloseTo(18);
        expect(radius(Math.PI * 1.75)).toBeCloseTo(15);
        expect(radius(Math.PI * 1.9)).toBeCloseTo(13.2);
    });

    test('pear affine réellement les quatre côtés', () => {
        const targets = { right: 0, back: Math.PI / 2, left: Math.PI, front: 3 * Math.PI / 2 };
        for (const [end, target] of Object.entries(targets)) {
            const radius = GREEN_SHAPES.pear(30, 30, end);
            expect(radius(target)).toBeLessThan(radius(target + Math.PI));
        }
    });

    test('pear middle forme une taille et kidney respecte sa rotation', () => {
        const waist = GREEN_SHAPES.pear(30, 30, 'middle');
        expect(waist(0)).toBeLessThan(waist(Math.PI / 2));
        expect(waist(Math.PI)).toBeLessThan(waist(Math.PI / 2));
        expect(waist(0)).toBeCloseTo(waist(Math.PI));
        const rotation = 270;
        const kidney = GREEN_SHAPES.kidney(30, 30, 0.3, rotation);
        const notch = Math.PI + rotation * Math.PI / 180;
        expect(kidney(notch)).toBeLessThan(kidney(notch + Math.PI));
    });

    test('la conversion legacy conserve le relief et le stimp', () => {
        const green = { w: 32, d: 28, tiers: 2, slope: 2.6, dir: 'left', stimp: 14 };
        const base = legacyGreenMatrix(green);
        expect(base.playability.stimp).toBe(14);
        expect(base.elevation.tiers.length).toBe(2);
        const styled = greenMatrixFromLegacy(green, {
            shape: { type: 'pear', params: { narrowEnd: 'right' } },
            elevation: { features: [{ type: 'bump', at: { x: 0, z: 0 }, height: 0.2, radius: 2 }] }
        });
        expect(styled.shape.params.w).toBe(32);
        expect(styled.shape.params.narrowEnd).toBe('right');
        expect(styled.elevation.slope.direction).toBe('left');
        expect(styled.elevation.features.length).toBe(1);
        expect(styled.playability.stimp).toBe(14);
    });

    test('Augusta et Sawgrass utilisent des matrices de greens variées', () => {
        for (const course of COURSES.filter(({ id }) => id === 'augusta' || id === 'sawgrass')) {
            const types = new Set(course.holes.map((hole) => hole.greenMatrix?.shape?.type));
            expect(course.holes.every((hole) => hole.greenMatrix && hole.green.stimp)).toBe(true);
            expect(types.size).toBeGreaterThan(1);
            for (const hole of course.holes) {
                const field = new HoleField(hole);
                expect(field.surfaceAt(field.pin.x, field.pin.z)).toBe('green');
            }
        }
    });
});
