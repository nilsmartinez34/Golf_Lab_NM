import * as THREE from 'three';
import { ParticlePool } from '../src/game/particles.js';
import { qualityByName } from '../src/game/quality.js';
import { Trail, makeMarkers, SlopeGrid } from '../src/game/props.js';
import { CameraRig } from '../src/game/cameraRig.js';
import { HoleField } from '../src/game/holeField.js';
import { HOLES } from '../src/game/course.js';
import { describe, test, expect } from './runner.js';

const field = {
    seed: 7,
    surfaceAt: () => 'bunker',
    waterLevelAt: () => 0,
    heightAt: () => 0
};
const event = { type: 'land', surface: 'bunker', impact: 8 };
const position = { x: 1, y: 2, z: 3 };

describe('Rendu procédural', () => {
    test('le pool de particules s’active puis se libère', () => {
        const pool = new ParticlePool(field, qualityByName('lite'));
        const emitted = pool.emit(event, position, field);
        expect(emitted).toBeGreaterThan(0);
        expect(pool.active).toBe(emitted);
        pool.update(1 / 60);
        expect(pool.active).toBeGreaterThan(0);
        pool.update(2);
        expect(pool.active).toBe(0);
        expect(pool.mesh.visible).toBe(false);
        pool.dispose();
    });

    test('le décor et les particules restent déterministes', () => {
        const a = new ParticlePool(field, qualityByName('lite'));
        const b = new ParticlePool(field, qualityByName('lite'));
        a.emit(event, position, field);
        b.emit(event, position, field);
        expect(Array.from(a.position).join(',')).toBe(Array.from(b.position).join(','));
        expect(Array.from(a.velocity).join(',')).toBe(Array.from(b.velocity).join(','));
        a.dispose();
        b.dispose();
    });

    test('la traçante conserve ses positions et tangentes', () => {
        const trail = new Trail({ max: 4 });
        trail.push(0, 0, 0);
        trail.push(1, 0, 0);
        trail.push(2, 0, 0);
        expect(trail.count).toBe(3);
        expect(trail.position.slice(0, 12).join(',')).toBe('0,0,0,0,0,0,1,0,0,1,0,0');
        expect(trail.tangent.slice(0, 12).join(',')).toBe('1,0,0,1,0,0,1,0,0,1,0,0');
        trail.geometry.dispose();
        trail.material.dispose();
    });

    test('les repères statiques forment un seul maillage coloré', () => {
        const markerField = {
            heightAt: () => 0,
            hole: { par: 4, landmark: [0, -10] },
            length: 200,
            path: { at: (s, off) => ({ x: off, z: -s }) },
            halfAt: () => 10,
            waterDistance: () => 99,
            bunkerDistance: () => 99
        };
        const markers = makeMarkers(markerField);
        expect(markers.children.length).toBe(1);
        const mesh = markers.children[0];
        expect(mesh.geometry.attributes.position.count).toBeGreaterThan(0);
        expect(mesh.geometry.attributes.color.count).toBe(mesh.geometry.attributes.position.count);
        mesh.geometry.dispose();
        mesh.material.dispose();
    });

    test('la caméra et la grille de pente utilisent le centre GreenMatrix', () => {
        const field = new HoleField(HOLES[0]);
        const camera = new THREE.PerspectiveCamera(50, 1.6, 0.08, 3000);
        const rig = new CameraRig(camera);
        rig.setField(field);
        rig.orbit();
        const sim = { pos: { x: 0, y: field.teeY, z: 0 } };
        rig.update(1 / 60, { sim, aim: 0, putting: false });
        expect(camera.position.toArray().every(Number.isFinite)).toBe(true);
        expect(rig.look.toArray().every(Number.isFinite)).toBe(true);
        const slopes = new SlopeGrid(field);
        expect(slopes.mesh.geometry.attributes.position.count).toBeGreaterThan(0);
        slopes.dispose();
    });

    test('le preset lite réduit les ressources GPU', () => {
        const balanced = qualityByName('balanced');
        const lite = qualityByName('lite');
        expect(lite.shadowMap).toBeLessThan(balanced.shadowMap);
        expect(lite.grass).toBeLessThan(balanced.grass);
        expect(lite.skyWidth).toBeLessThan(balanced.skyWidth);
        expect(qualityByName('inconnu')).toBe(balanced);
    });
});
