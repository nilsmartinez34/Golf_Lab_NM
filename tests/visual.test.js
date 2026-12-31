import * as THREE from 'three';
import { ParticlePool } from '../src/game/particles.js';
import { qualityByName } from '../src/game/quality.js';
import { Trail, makeMarkers, SlopeGrid } from '../src/game/props.js';
import { CameraRig } from '../src/game/cameraRig.js';
import { ambientOcclusion } from '../src/game/occlusion.js';
import { PlanarReflection, reflectCamera } from '../src/game/reflection.js';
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

    test('l’occlusion suit le relief et laisse le sol plat lumineux', () => {
        const flat = { nx: 5, nz: 5, height: new Float32Array(25) };
        const flatResult = ambientOcclusion(flat);
        expect(flatResult.data.every((value) => value === 255)).toBe(true);
        const halfResult = ambientOcclusion(flat, 2);
        expect(halfResult.width).toBe(3);
        expect(halfResult.data.every((value) => value === 255)).toBe(true);
        const valley = { nx: 5, nz: 5, height: new Float32Array(25).fill(4) };
        valley.height[12] = 0;
        const valleyResult = ambientOcclusion(valley);
        expect(valleyResult.data[12 * 4]).toBeLessThan(255);
    });

    test('la caméra de reflet plan inverse la hauteur et conserve une matrice finie', () => {
        const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 1000);
        camera.position.set(4, 8, 10);
        camera.lookAt(0, 0, -20);
        camera.updateMatrixWorld(true);
        const mirror = new THREE.PerspectiveCamera();
        const matrix = new THREE.Matrix4();
        expect(reflectCamera(camera, 0, mirror, matrix)).toBe(true);
        expect(mirror.position.y).toBeCloseTo(-8, 5);
        expect(matrix.elements.every(Number.isFinite)).toBe(true);
    });

    test('le reflet plan clippe sans laisser le renderer dans un autre état', () => {
        const renderer = {
            toneMapping: THREE.ACESFilmicToneMapping,
            target: null,
            getRenderTarget() { return this.target; },
            setRenderTarget(target) { this.target = target; },
            clear() {},
            render(scene, camera) { expect(camera.projectionMatrix.elements.every(Number.isFinite)).toBe(true); }
        };
        const reflection = new PlanarReflection(renderer, qualityByName('lite'));
        const scene = new THREE.Scene();
        const water = new THREE.Group();
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
        water.add(mesh);
        scene.add(water);
        const camera = new THREE.PerspectiveCamera(50, 1.5, 0.1, 1000);
        camera.position.set(4, 8, 10);
        camera.lookAt(0, 0, -20);
        camera.updateMatrixWorld(true);
        expect(reflection.update(scene, camera, water, true)).toBe(true);
        expect(water.visible).toBe(true);
        expect(renderer.toneMapping).toBe(THREE.ACESFilmicToneMapping);
        expect(renderer.target).toBe(null);
        reflection.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
    });

    test('le preset lite réduit les ressources GPU', () => {
        const balanced = qualityByName('balanced');
        const lite = qualityByName('lite');
        expect(lite.shadowMap).toBeLessThan(balanced.shadowMap);
        expect(lite.grass).toBeLessThan(balanced.grass);
        expect(lite.skyWidth).toBeLessThan(balanced.skyWidth);
        expect(lite.reflectionWidth).toBeLessThan(balanced.reflectionWidth);
        expect(lite.aoStep).toBeGreaterThan(balanced.aoStep);
        expect(lite.postScale).toBeLessThan(balanced.postScale);
        expect(lite.volumetricSamples).toBeLessThan(balanced.volumetricSamples);
        expect(qualityByName('inconnu')).toBe(balanced);
    });
});
