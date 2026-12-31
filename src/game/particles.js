import * as THREE from 'three';
import { clamp, makeRng } from './noise.js';

const EMPTY = Object.freeze({});
const PALETTES = {
    grass: [[0.10, 0.25, 0.045], [0.18, 0.34, 0.07], [0.28, 0.38, 0.10]],
    sand: [[0.72, 0.62, 0.43], [0.86, 0.77, 0.58], [0.55, 0.45, 0.29]],
    water: [[0.36, 0.68, 0.82], [0.68, 0.87, 0.94], [0.18, 0.43, 0.62]],
    leaves: [[0.08, 0.22, 0.045], [0.16, 0.32, 0.07], [0.30, 0.38, 0.10]],
    wood: [[0.20, 0.13, 0.07], [0.34, 0.23, 0.12], [0.45, 0.32, 0.18]]
};

export class ParticlePool {
    constructor(field, quality = { particles: 160 }) {
        this.field = field;
        this.max = Math.max(32, quality.particles || 160);
        this.cursor = 0;
        this.active = 0;
        this.rng = makeRng((field.seed || 1) * 7919 + 17);
        this.position = new Float32Array(this.max * 3);
        this.color = new Float32Array(this.max * 3);
        this.size = new Float32Array(this.max);
        this.alpha = new Float32Array(this.max);
        this.velocity = new Float32Array(this.max * 3);
        this.life = new Float32Array(this.max);
        this.ttl = new Float32Array(this.max);
        this.baseSize = new Float32Array(this.max);
        this.gravity = new Float32Array(this.max);
        this.floor = new Float32Array(this.max);
        this.alive = new Uint8Array(this.max);
        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage));
        this.geometry.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3).setUsage(THREE.DynamicDrawUsage));
        this.geometry.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
        this.geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
        this.material = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { uPixels: { value: 900 } },
            vertexShader: `
                attribute vec3 aColor;
                attribute float aSize;
                attribute float aAlpha;
                uniform float uPixels;
                varying vec3 vColor;
                varying float vAlpha;
                void main(){
                    vColor = aColor;
                    vAlpha = aAlpha;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_Position = projectionMatrix * mvPosition;
                    gl_PointSize = clamp(aSize * uPixels / max(0.1, -mvPosition.z), 1.0, 20.0);
                }`,
            fragmentShader: `
                varying vec3 vColor;
                varying float vAlpha;
                void main(){
                    vec2 p = gl_PointCoord - 0.5;
                    float d = dot(p, p);
                    if (d > 0.25) discard;
                    float a = vAlpha * (1.0 - smoothstep(0.08, 0.25, d));
                    gl_FragColor = vec4(vColor, a);
                    #include <colorspace_fragment>
                }`
        });
        this.mesh = new THREE.Points(this.geometry, this.material);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 3;
        this.mesh.visible = false;
    }

    resize(pixels) {
        this.material.uniforms.uPixels.value = pixels;
    }

    spawn(x, y, z, vx, vy, vz, r, g, b, size, life, gravity, floorY) {
        const i = this.cursor;
        const p = i * 3;
        this.cursor = (this.cursor + 1) % this.max;
        if (!this.alive[i]) this.active++;
        this.alive[i] = 1;
        this.position[p] = x;
        this.position[p + 1] = y;
        this.position[p + 2] = z;
        this.velocity[p] = vx;
        this.velocity[p + 1] = vy;
        this.velocity[p + 2] = vz;
        this.color[p] = r;
        this.color[p + 1] = g;
        this.color[p + 2] = b;
        this.baseSize[i] = size;
        this.size[i] = size;
        this.alpha[i] = 0.85;
        this.life[i] = life;
        this.ttl[i] = life;
        this.gravity[i] = gravity;
        this.floor[i] = floorY;
        this.geometry.attributes.aColor.needsUpdate = true;
    }

    emit(event, position, field = this.field) {
        const data = event || EMPTY;
        const type = data.type;
        if (type !== 'splash' && type !== 'land' && type !== 'bounce' && type !== 'leaves' && type !== 'trunk') return 0;
        const surface = type === 'splash' ? 'water' : data.surface || field.surfaceAt(position.x, position.z);
        const impact = clamp(data.impact || 4, 1, 20);
        let palette, count, speed, lift, size, life, gravity;
        if (type === 'splash') {
            palette = PALETTES.water;
            count = Math.min(34, 18 + impact * 2);
            speed = 1.2 + impact * 0.22;
            lift = 1.8 + impact * 0.32;
            size = 0.11;
            life = 0.75;
            gravity = 9.8;
        } else if (type === 'land' || type === 'bounce') {
            palette = surface === 'bunker' ? PALETTES.sand : surface === 'water' ? PALETTES.water : PALETTES.grass;
            count = Math.min(26, Math.round((type === 'land' ? 9 : 5) + impact * 0.8));
            speed = 0.7 + impact * 0.16;
            lift = 0.7 + impact * 0.20;
            size = surface === 'bunker' ? 0.085 : 0.065;
            life = 0.55;
            gravity = 5.5;
        } else if (type === 'leaves') {
            palette = PALETTES.leaves;
            count = 14;
            speed = 1.1;
            lift = 0.9;
            size = 0.09;
            life = 1.25;
            gravity = 1.8;
        } else {
            palette = PALETTES.wood;
            count = 8;
            speed = 0.8;
            lift = 0.6;
            size = 0.075;
            life = 0.65;
            gravity = 5;
        }
        const floorY = type === 'splash' ? field.waterLevelAt(position.x, position.z)
            : type === 'leaves' ? field.heightAt(position.x, position.z) : position.y;
        for (let n = 0; n < count; n++) {
            const angle = this.rng() * Math.PI * 2;
            const radial = this.rng() * speed;
            const c = palette[(this.rng() * palette.length) | 0];
            this.spawn(
                position.x + (this.rng() - 0.5) * 0.16,
                position.y + 0.035,
                position.z + (this.rng() - 0.5) * 0.16,
                Math.cos(angle) * radial,
                lift * (0.45 + this.rng() * 0.8),
                Math.sin(angle) * radial,
                c[0], c[1], c[2],
                size * (0.65 + this.rng() * 0.7),
                life * (0.7 + this.rng() * 0.6),
                gravity,
                floorY
            );
        }
        this.geometry.attributes.aColor.needsUpdate = true;
        return count;
    }

    update(dt) {
        if (!this.active) {
            this.mesh.visible = false;
            return;
        }
        let alive = 0;
        const drag = Math.exp(-1.4 * dt);
        for (let i = 0; i < this.max; i++) {
            if (!this.alive[i]) continue;
            this.life[i] -= dt;
            if (this.life[i] <= 0) {
                this.alive[i] = 0;
                this.alpha[i] = 0;
                continue;
            }
            alive++;
            const p = i * 3;
            this.velocity[p + 1] -= this.gravity[i] * dt;
            this.velocity[p] *= drag;
            this.velocity[p + 2] *= drag;
            this.position[p] += this.velocity[p] * dt;
            this.position[p + 1] += this.velocity[p + 1] * dt;
            this.position[p + 2] += this.velocity[p + 2] * dt;
            if (this.position[p + 1] < this.floor[i]) {
                this.position[p + 1] = this.floor[i];
                this.velocity[p + 1] = Math.abs(this.velocity[p + 1]) * 0.12;
                this.velocity[p] *= 0.65;
                this.velocity[p + 2] *= 0.65;
            }
            const t = 1 - this.life[i] / this.ttl[i];
            this.alpha[i] = Math.max(0, 1 - t * t) * 0.82;
            this.size[i] = this.baseSize[i] * (1 + t * 0.8);
        }
        this.active = alive;
        this.mesh.visible = alive > 0;
        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.aSize.needsUpdate = true;
        this.geometry.attributes.aAlpha.needsUpdate = true;
    }

    dispose() {
        this.geometry.dispose();
        this.material.dispose();
    }
}
