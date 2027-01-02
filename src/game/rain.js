/**
 * Pluie : des traits qui tombent dans une boîte qui suit la caméra. Tout le mouvement est
 * calculé par la carte graphique, sans travail par goutte à chaque image.
 */
import * as THREE from 'three';
import { makeRng } from './noise.js';

const BOX = { side: 44, height: 24 };
const STREAK = 0.75; // mètres
const FALL = 22; // m/s

const VERTEX = /* glsl */`
uniform float uTime;
uniform vec3 uCamera;
uniform vec2 uWind;
attribute float tip;
void main(){
    vec3 p = position;
    p.y = mod(p.y - uTime * ${FALL.toFixed(1)}, ${BOX.height.toFixed(1)});
    p.xz = mod(p.xz + uWind * uTime - uCamera.xz, ${BOX.side.toFixed(1)}) - ${(BOX.side / 2).toFixed(1)};
    p += vec3(uCamera.x, uCamera.y - ${(BOX.height / 2).toFixed(1)}, uCamera.z);
    p += tip * ${STREAK.toFixed(2)} * normalize(vec3(-uWind.x, ${FALL.toFixed(1)}, -uWind.y));
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = 'void main(){ gl_FragColor = vec4(0.82, 0.87, 0.93, 0.34); }';

export class Rain {
    /** @param wind { speed en km/h, heading en radians, 0 = vers -z } */
    constructor(drops, wind) {
        const rng = makeRng(9);
        const position = new Float32Array(drops * 6);
        const tip = new Float32Array(drops * 2);
        for (let i = 0; i < drops; i++) {
            const drop = [rng() * BOX.side, rng() * BOX.height, rng() * BOX.side];
            position.set(drop, i * 6);
            position.set(drop, i * 6 + 3);
            tip[i * 2 + 1] = 1;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
        geometry.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
        const speed = wind.speed / 3.6;
        this.material = new THREE.ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            transparent: true,
            depthWrite: false,
            uniforms: {
                uTime: { value: 0 },
                uCamera: { value: new THREE.Vector3() },
                uWind: { value: new THREE.Vector2(Math.sin(wind.heading) * speed, -Math.cos(wind.heading) * speed) }
            }
        });
        this.mesh = new THREE.LineSegments(geometry, this.material);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 20;
    }

    update(time, camera) {
        this.material.uniforms.uTime.value = time;
        this.material.uniforms.uCamera.value.copy(camera.position);
    }

    dispose() {
        this.mesh.geometry.dispose();
        this.material.dispose();
    }
}
