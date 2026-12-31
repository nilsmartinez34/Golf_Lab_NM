/**
 * Objets du parcours : drapeau, trou, marques de départ, balle, traçante et repères de visée.
 */
import * as THREE from 'three';
import { clamp } from './noise.js';
import { ballDimples } from './textures.js';
import { BALL_R, CUP_R } from './ballSim.js';

const FLAG_COLOR = '#e2432a';
const UP = new THREE.Vector3(0, 1, 0);

/** Mât, tissu et trou. */
export class Flag {
    constructor(field, wind) {
        this.group = new THREE.Group();
        const { pin } = field;
        this.group.position.set(pin.x, pin.y, pin.z);

        this.pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.011, 0.013, 2.2, 8).translate(0, 1.1, 0),
            new THREE.MeshLambertMaterial({ color: '#f4efe0' })
        );
        this.pole.castShadow = true;

        this.time = { value: 0 };
        const cloth = new THREE.PlaneGeometry(0.62, 0.42, 14, 6).translate(0.31, 1.96, 0);
        const material = new THREE.MeshLambertMaterial({ color: FLAG_COLOR, side: THREE.DoubleSide, emissive: FLAG_COLOR, emissiveIntensity: 0.22 });
        const force = clamp(wind.speed / 18, 0.12, 1);
        material.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = this.time;
            shader.uniforms.uForce = { value: force };
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nuniform float uTime, uForce;')
                .replace('#include <begin_vertex>', `#include <begin_vertex>
                    float along = position.x / 0.62;
                    transformed.z += sin(along * 7.0 - uTime * (4.0 + 7.0 * uForce)) * 0.075 * along;
                    transformed.y -= along * along * 0.34 * (1.0 - uForce);
                    transformed.x *= 0.62 + 0.38 * uForce;`);
        };
        this.cloth = new THREE.Mesh(cloth, material);
        this.cloth.rotation.y = Math.PI / 2 - wind.heading;
        this.cloth.castShadow = true;

        this.stick = new THREE.Group();
        this.stick.add(this.pole, this.cloth);

        // Trou : disque sombre et liseré clair, posés sur la pente du green
        const g = field.gradientAt(pin.x, pin.z);
        const normal = new THREE.Vector3(-g.x, 1, -g.z).normalize();
        this.cup = new THREE.Group();
        this.cup.quaternion.setFromUnitVectors(UP, normal);
        const flat = (geometry, color, lift) => {
            const mesh = new THREE.Mesh(geometry.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
                color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8
            }));
            mesh.position.y = lift;
            return mesh;
        };
        this.cup.add(
            flat(new THREE.CircleGeometry(CUP_R, 28), '#0b0f08', 0.004),
            flat(new THREE.RingGeometry(CUP_R * 0.97, CUP_R * 1.12, 28), '#e9e6da', 0.005)
        );
        this.group.add(this.stick, this.cup);
    }

    update(time, camera) {
        this.time.value = time;
        // Grossi au loin pour rester lisible depuis le départ
        const distance = camera.position.distanceTo(this.group.position);
        this.stick.scale.setScalar(clamp(distance / 70, 1, 3.6));
    }

    /** Le mât s'efface pour les putts courts. */
    setPulled(pulled) { this.stick.visible = !pulled; }

    dispose() {
        this.group.traverse((o) => {
            if (o.isMesh) {
                o.geometry.dispose();
                o.material.dispose();
            }
        });
    }
}

/** Marques de départ, jalons à 150 m du green et phare des trous de bord de mer. */
export function makeMarkers(field) {
    const group = new THREE.Group();
    const position = [], normal = [], color = [], index = [];
    const matrix = new THREE.Matrix4(), tint = new THREE.Color();
    const add = (geometry, hex, x, z, lift) => {
        geometry.applyMatrix4(matrix.makeTranslation(x, field.heightAt(x, z) + lift, z));
        const p = geometry.attributes.position, n = geometry.attributes.normal;
        const base = position.length / 3;
        tint.set(hex);
        for (let i = 0; i < p.count; i++) {
            position.push(p.getX(i), p.getY(i), p.getZ(i));
            normal.push(n.getX(i), n.getY(i), n.getZ(i));
            color.push(tint.r, tint.g, tint.b);
        }
        if (geometry.index) {
            for (let i = 0; i < geometry.index.count; i++) index.push(geometry.index.getX(i) + base);
        } else {
            for (let i = 0; i < p.count; i++) index.push(base + i);
        }
        geometry.dispose();
    };
    for (const side of [-1, 1]) add(new THREE.SphereGeometry(0.11, 14, 10), '#f2c230', side * 2.4, -1.6, 0.07);
    if (field.hole.par > 3) {
        const s = field.length - 150;
        for (const side of [-1, 1]) {
            const { x, z } = field.path.at(s, side * (field.halfAt(s) + 5));
            if (field.waterDistance(x, z) < 2 || field.bunkerDistance(x, z) < 1) continue;
            add(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), '#f4efe0', x, z, 0.6);
            add(new THREE.CylinderGeometry(0.052, 0.052, 0.22, 8), FLAG_COLOR, x, z, 1.05);
        }
    }
    if (field.hole.landmark) {
        const { x, z } = field.path.at(...field.hole.landmark);
        const tower = [
            [2.6, 2.3, 4.5, '#f1ede2'], [2.3, 2.05, 3.5, FLAG_COLOR], [2.05, 1.8, 4, '#f1ede2'], [1.8, 1.6, 3.2, FLAG_COLOR],
            [2.3, 2.3, 0.35, '#3b4046'], [1.15, 1.15, 1.9, '#ffe9ad'], [1.6, 0.1, 1.5, FLAG_COLOR]
        ];
        let base = -1;
        for (const [low, top, height, hex] of tower) {
            add(new THREE.CylinderGeometry(top, low, height, 20), hex, x, z, base + height / 2);
            base += height;
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.castShadow = true;
    group.add(mesh);
    return group;
}

/** Balle, avec une taille apparente minimale pour la suivre en vol. */
export class Ball {
    constructor() {
        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(BALL_R, 28, 20),
            new THREE.MeshStandardMaterial({
                color: '#ffffff', roughness: 0.38, normalMap: ballDimples(), envMapIntensity: 0.75,
                emissive: '#ffffff', emissiveIntensity: 0.06
            })
        );
        this.shadow = new THREE.Mesh(
            new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
            new THREE.ShaderMaterial({
                transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
                uniforms: { uAlpha: { value: 0.5 } },
                vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                fragmentShader: 'varying vec2 vP; uniform float uAlpha; void main(){ float d = length(vP); gl_FragColor = vec4(0.01, 0.02, 0.0, uAlpha * smoothstep(1.0, 0.25, d)); }'
            })
        );
        this.shadow.renderOrder = 2;
        this.axis = new THREE.Vector3();
    }

    update(sim, field, camera, dt) {
        const { pos, vel } = sim;
        const distance = Math.hypot(camera.position.x - pos.x, camera.position.y - pos.y, camera.position.z - pos.z);
        const scale = Math.max(1, distance * 0.0042 / BALL_R * Math.tan(camera.fov * Math.PI / 360));
        const r = BALL_R * scale;
        this.mesh.scale.setScalar(scale);
        this.mesh.position.set(pos.x, pos.y + r * 0.96, pos.z);

        const speed = Math.hypot(vel.x, vel.z);
        if (speed > 0.01) {
            this.axis.set(vel.z / speed, 0, -vel.x / speed);
            this.mesh.rotateOnWorldAxis(this.axis, Math.min(speed / BALL_R * dt, 0.9));
        }

        const ground = field.heightAt(pos.x, pos.z);
        const lift = Math.max(0, pos.y - ground);
        const g = field.gradientAt(pos.x, pos.z);
        this.shadow.position.set(pos.x, ground + 0.006, pos.z);
        this.shadow.quaternion.setFromUnitVectors(UP, this.axis.set(-g.x, 1, -g.z).normalize());
        this.shadow.scale.setScalar(r * (1.5 + lift * 0.05));
        this.shadow.material.uniforms.uAlpha.value = 0.55 / (1 + lift * 0.12);
        this.shadow.visible = sim.state !== 'holed' && sim.state !== 'water';
        this.mesh.visible = sim.state !== 'water';
    }
}

/** Ruban face caméra : traçante de la balle ou trajectoire prévue. */
export class Trail {
    constructor({ max = 1400, color = '#ffffff', width = 0.0022, opacity = 0.85, dashed = false } = {}) {
        this.max = max;
        this.count = 0;
        this.position = new Float32Array(max * 6);
        this.tangent = new Float32Array(max * 6);
        this.info = new Float32Array(max * 4); // côté, rang
        const index = new Uint16Array((max - 1) * 6);
        for (let i = 0; i < max; i++) {
            this.info.set([-1, i, 1, i], i * 4);
            if (i < max - 1) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
        }
        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
        this.geometry.setAttribute('tangent3', new THREE.BufferAttribute(this.tangent, 3));
        this.geometry.setAttribute('info', new THREE.BufferAttribute(this.info, 2));
        this.geometry.setIndex(new THREE.BufferAttribute(index, 1));
        this.material = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
            uniforms: {
                uColor: { value: new THREE.Color(color) }, uWidth: { value: width }, uOpacity: { value: opacity },
                uCount: { value: 1 }, uDash: { value: dashed ? 1 : 0 }
            },
            vertexShader: /* glsl */`
                attribute vec3 tangent3; attribute vec2 info; uniform float uWidth, uCount; varying float vT, vRank, vSide;
                void main(){
                    vec3 eye = cameraPosition - position;
                    vec3 side = normalize(cross(tangent3, eye) + 1e-6);
                    vT = info.y / uCount; vRank = info.y; vSide = info.x;
                    gl_Position = projectionMatrix * viewMatrix * vec4(position + side * info.x * length(eye) * uWidth, 1.0);
                }`,
            fragmentShader: /* glsl */`
                uniform vec3 uColor; uniform float uOpacity, uDash; varying float vT, vRank, vSide;
                void main(){
                    float a = uOpacity * smoothstep(1.0, 0.45, abs(vSide));
                    a *= uDash > 0.5 ? smoothstep(0.42, 0.5, abs(fract(vRank / 6.0) - 0.5) + 0.2) * smoothstep(0.0, 0.08, vT) : 0.25 + 0.75 * vT;
                    gl_FragColor = vec4(uColor, a);
                    #include <colorspace_fragment>
                }`
        });
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 4;
        this.clear();
    }

    clear() {
        this.count = 0;
        this.geometry.setDrawRange(0, 0);
    }

    push(x, y, z) {
        if (this.count >= this.max) return;
        const i = this.count++;
        const p = i * 6;
        this.position[p] = this.position[p + 3] = x;
        this.position[p + 1] = this.position[p + 4] = y;
        this.position[p + 2] = this.position[p + 5] = z;
        const previous = Math.max(0, i - 1) * 6;
        const tx = x - this.position[previous], ty = y - this.position[previous + 1], tz = z - this.position[previous + 2];
        this.tangent[p] = this.tangent[p + 3] = tx;
        this.tangent[p + 1] = this.tangent[p + 4] = ty;
        this.tangent[p + 2] = this.tangent[p + 5] = tz;
        if (i === 1) {
            this.tangent[0] = this.tangent[3] = tx;
            this.tangent[1] = this.tangent[4] = ty;
            this.tangent[2] = this.tangent[5] = tz;
        }
        this.geometry.setDrawRange(0, i * 6);
        this.material.uniforms.uCount.value = Math.max(1, i);
        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.tangent3.needsUpdate = true;
    }

    setPoints(points) {
        this.clear();
        for (const p of points) this.push(p.x, p.y, p.z);
    }
}

/** Anneau posé au sol : point de chute prévu. */
export class LandingRing {
    constructor() {
        this.mesh = new THREE.Mesh(
            new THREE.RingGeometry(0.62, 1, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false })
        );
        this.mesh.renderOrder = 5;
        this.mesh.visible = false;
    }

    place(field, x, z, camera) {
        const g = field.gradientAt(x, z, 2);
        this.mesh.position.set(x, field.heightAt(x, z) + 0.1, z);
        this.mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-g.x, 1, -g.z).normalize());
        this.mesh.scale.setScalar(Math.max(1.2, camera.position.distanceTo(this.mesh.position) * 0.018));
        this.mesh.visible = true;
    }
}

/** Lecture de green : des points glissent dans le sens de la pente, d'autant plus vite qu'elle est forte. */
export class SlopeGrid {
    constructor(field) {
        const position = [], slope = [], phase = [];
        const green = field.green.center ?? field.green;
        const { x: cx, z: cz } = green;
        const { reach } = field.green;
        for (let z = cz - reach; z <= cz + reach; z += 1.1) {
            for (let x = cx - reach; x <= cx + reach; x += 1.1) {
                if (field.greenDistance(x, z) > -0.4) continue;
                const g = field.gradientAt(x, z);
                for (let k = 0; k < 2; k++) {
                    position.push(x, field.heightAt(x, z) + 0.02, z);
                    slope.push(-g.x, -g.z);
                    phase.push(k / 2 + ((x * 7.3 + z * 3.1) % 1) * 0.3);
                }
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute('slope', new THREE.Float32BufferAttribute(slope, 2));
        geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
        this.material = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false,
            uniforms: { uTime: { value: 0 }, uPixels: { value: 900 } },
            vertexShader: /* glsl */`
                attribute vec2 slope; attribute float phase; uniform float uTime, uPixels; varying float vSteep, vFade;
                void main(){
                    float s = length(slope); vec2 dir = slope / max(s, 1e-4);
                    float t = fract(phase + uTime * (0.12 + s * 9.0));
                    float run = 0.95 * (t - 0.5) * smoothstep(0.0, 0.006, s);
                    vec3 p = position; p.xz += dir * run; p.y -= s * run;
                    vSteep = s;
                    vec4 mv = viewMatrix * vec4(p, 1.0);
                    vFade = sin(t * 3.14159) * smoothstep(48.0, 22.0, -mv.z);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = clamp(0.036 * uPixels / -mv.z, 2.0, 7.0);
                }`,
            fragmentShader: /* glsl */`
                varying float vSteep, vFade;
                void main(){
                    float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
                    vec3 c = mix(vec3(0.85, 0.97, 1.0), vec3(1.0, 0.83, 0.25), smoothstep(0.008, 0.028, vSteep));
                    c = mix(c, vec3(1.0, 0.33, 0.18), smoothstep(0.028, 0.055, vSteep));
                    gl_FragColor = vec4(c, vFade * 0.9);
                }`
        });
        this.mesh = new THREE.Points(geometry, this.material);
        this.mesh.renderOrder = 3;
        this.mesh.visible = false;
    }

    update(time) { this.material.uniforms.uTime.value = time; }

    dispose() {
        this.mesh.geometry.dispose();
        this.material.dispose();
    }
}
