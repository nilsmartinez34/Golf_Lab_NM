/**
 * Plans d'eau : reflets plans du décor et du ciel, vaguelettes, éclat du soleil et bord transparent.
 * La mer ajoute la houle, une teinte plus bleue et l'écume du rivage.
 */
import * as THREE from 'three';
import { SEA_LEVEL } from './holeField.js';
import { waterNormals } from './textures.js';
import { QUALITY } from './quality.js';
import { PlanarReflection } from './reflection.js';

const VERTEX = /* glsl */`
attribute float depth;
uniform mat4 uReflectionMatrix;
varying vec3 vWorld; varying float vDepth; varying vec4 vReflection;
#include <common>
#include <fog_pars_vertex>
void main(){
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorld = worldPosition.xyz; vDepth = depth;
    vReflection = uReflectionMatrix * worldPosition;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D uNormals, uSky, uReflection;
uniform float uTime, uSea, uReflectionStrength;
uniform vec3 uSun, uLight; uniform vec2 uWind;
varying vec3 vWorld; varying float vDepth; varying vec4 vReflection;
#include <common>
#include <fog_pars_fragment>
vec3 skyAt(vec3 d){
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
    return textureLod(uSky, uv, 0.0).rgb;
}
void main(){
    vec3 toEye = cameraPosition - vWorld; float dist = length(toEye); vec3 V = toEye / dist;
    vec2 p = vWorld.xz;
    vec2 n1 = texture2D(uNormals, p * 0.085 + uWind * uTime * 0.018).xy - 0.5;
    vec2 n2 = texture2D(uNormals, p.yx * 0.031 - uWind.yx * uTime * 0.007).xy - 0.5;
    vec2 n3 = texture2D(uNormals, p * 0.31 + uWind * uTime * 0.05).xy - 0.5;
    // Houle : lente, large, visible de loin
    vec2 swell = texture2D(uNormals, p * 0.0085 + uWind * uTime * 0.006).xy - 0.5;
    vec2 n = (n1 * 0.42 + n2 * 0.38 + n3 * 0.2 * smoothstep(60.0, 8.0, dist)) * mix(0.42, 0.13, smoothstep(20.0, 260.0, dist));
    n += swell * 0.34 * uSea;
    vec3 N = normalize(vec3(n.x, 1.0, n.y));
    vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
    float fresnel = 0.025 + 0.975 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 deep = mix(vec3(0.050, 0.105, 0.085), vec3(0.012, 0.042, 0.050), smoothstep(0.1, 1.6, vDepth));
    deep = mix(deep, mix(vec3(0.050, 0.200, 0.205), vec3(0.008, 0.062, 0.105), smoothstep(0.2, 4.5, vDepth)), uSea);
    // La lisière des arbres se reflète sous le ciel
    float trees = smoothstep(0.17, 0.06, R.y + n1.x * 0.12) * 0.86 * (1.0 - uSea);
    vec3 mirror = mix(skyAt(normalize(R)) * 0.72, vec3(0.030, 0.062, 0.026), trees);
    vec2 reflectionUv = vReflection.xy / max(vReflection.w, 0.0001) + n * 0.018;
    vec3 planar = texture2D(uReflection, clamp(reflectionUv, 0.001, 0.999)).rgb;
    mirror = mix(mirror, planar, uReflectionStrength * (1.0 - smoothstep(500.0, 1500.0, dist) * 0.5));
    vec3 col = mix(deep, mirror, clamp(fresnel * 1.1 + 0.05, 0.0, 1.0));
    // Écume : franges qui avancent vers la côte, et moutons au large
    float fringe = sin(vDepth * 3.2 + uTime * 0.9 + n2.x * 14.0) * 0.5 + 0.5;
    float foam = smoothstep(1.7, 0.0, vDepth) * (0.35 + 0.65 * fringe) * smoothstep(-0.12, 0.16, n1.x + n3.y);
    foam += smoothstep(0.30, 0.40, swell.x + n1.y * 0.5) * 0.35 * smoothstep(500.0, 60.0, dist);
    col = mix(col, vec3(0.80, 0.86, 0.88), clamp(foam, 0.0, 0.9) * uSea);
    float glint = pow(max(dot(normalize(R), uSun), 0.0), 420.0);
    col += uLight * glint * 5.0;
    gl_FragColor = vec4(col, smoothstep(-0.02, 0.32, vDepth));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
}`;

export class Water {
    constructor(field, sky, wind, quality = QUALITY.balanced, renderer = sky.renderer) {
        this.group = new THREE.Group();
        this.quality = quality;
        this.reflections = [];
        this.reflectionMap = new Map();
        this.lakeMaterials = new Map();
        this.materials = [];
        this.reflectionCursor = 0;
        this.reflectionTick = 0;
        this.reflectionPrimed = false;
        const reflectionAt = (level) => {
            const key = level.toFixed(4);
            if (!this.reflectionMap.has(key)) {
                const reflection = new PlanarReflection(renderer, quality);
                reflection.setLevel(level);
                this.reflectionMap.set(key, reflection);
                this.reflections.push(reflection);
            }
            return this.reflectionMap.get(key);
        };
        const materialAt = (level, sea) => {
            const reflection = reflectionAt(level);
            const material = new THREE.ShaderMaterial({
                vertexShader: VERTEX,
                fragmentShader: FRAGMENT,
                transparent: true,
                depthWrite: false,
                fog: true,
                uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
                    uNormals: { value: null }, uSky: { value: null }, uTime: { value: 0 }, uSea: { value: sea },
                    uSun: { value: new THREE.Vector3() }, uLight: { value: new THREE.Color() },
                    uWind: { value: new THREE.Vector2() }, uReflection: { value: null },
                    uReflectionMatrix: { value: new THREE.Matrix4() }, uReflectionStrength: { value: quality.reflectionStrength }
                }])
            });
            const u = material.uniforms;
            u.uNormals.value = waterNormals();
            u.uSky.value = sky.target.texture;
            u.uSun.value.copy(sky.sunDir);
            u.uLight.value.copy(sky.sunColor);
            u.uWind.value.set(-Math.sin(wind.heading), Math.cos(wind.heading));
            u.uReflection.value = reflection.target.texture;
            u.uReflectionMatrix.value = reflection.textureMatrix;
            this.materials.push(material);
            return material;
        };
        for (const lake of field.lakes) {
            const key = lake.level.toFixed(4);
            if (!this.lakeMaterials.has(key)) this.lakeMaterials.set(key, materialAt(lake.level, 0));
        }
        if (field.coast) this.seaMaterial = materialAt(SEA_LEVEL, 1);
        this.#addLakes(field);
        if (field.coast) this.#addSea(field);
    }

    #addLakes(field) {
        for (const lake of field.lakes) {
            const { x0, x1, z0, z1 } = lake.box;
            const w = x1 - x0 + 8, d = z1 - z0 + 8;
            const geometry = new THREE.PlaneGeometry(w, d, Math.ceil(w / this.quality.waterStep), Math.ceil(d / this.quality.waterStep));
            geometry.rotateX(-Math.PI / 2);
            geometry.translate((x0 + x1) / 2, lake.level, (z0 + z1) / 2);
            const p = geometry.attributes.position;
            const depth = new Float32Array(p.count);
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i), z = p.getZ(i);
                // Pas de flaque dans les creux voisins du lac
                depth[i] = Math.min(lake.level - field.heightAt(x, z), (1.5 - field.waterDistance(x, z)) * 0.4);
            }
            geometry.setAttribute('depth', new THREE.BufferAttribute(depth, 1));
            const mesh = new THREE.Mesh(geometry, this.lakeMaterials.get(lake.level.toFixed(4)));
            mesh.renderOrder = 1;
            this.group.add(mesh);
        }
    }

    /** Nappe jusqu'à l'horizon : fine près du trou, large au large, absente sous les terres. */
    #addSea(field) {
        const axis = (a, b) => {
            const out = [];
            for (let v = a; v <= b; v += this.quality.waterStep + 1) out.push(v);
            for (let step = 4; out[0] > a - 2400; step *= 1.22) out.unshift(out[0] - step);
            for (let step = 4; out[out.length - 1] < b + 2400; step *= 1.22) out.push(out[out.length - 1] + step);
            return out;
        };
        const xs = axis(field.x0, field.x0 + field.nx), zs = axis(field.z0, field.z0 + field.nz);
        const position = [], depth = [], index = [];
        for (const z of zs) {
            for (const x of xs) {
                position.push(x, SEA_LEVEL, z);
                depth.push(SEA_LEVEL - field.farHeight(x, z));
            }
        }
        const nx = xs.length;
        for (let j = 0; j < zs.length - 1; j++) {
            for (let k = 0; k < nx - 1; k++) {
                const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1;
                if (Math.max(depth[a], depth[b], depth[c], depth[d]) < 0) continue;
                index.push(a, c, b, b, c, d);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
        geometry.setIndex(index);
        const mesh = new THREE.Mesh(geometry, this.seaMaterial);
        mesh.frustumCulled = false;
        mesh.renderOrder = 1;
        this.group.add(mesh);
    }

    update(time, scene, camera) {
        for (const material of this.materials) material.uniforms.uTime.value = time;
        if (!this.reflections.length) return;
        if (!this.reflectionPrimed) {
            for (const reflection of this.reflections) reflection.update(scene, camera, this.group, true);
            this.reflectionPrimed = true;
            return;
        }
        if (this.reflectionTick++ % this.quality.reflectionInterval !== 0) return;
        const reflection = this.reflections[this.reflectionCursor++ % this.reflections.length];
        reflection.update(scene, camera, this.group, true);
    }

    dispose() {
        this.group.children.forEach((m) => m.geometry.dispose());
        this.materials.forEach((m) => m.dispose());
        this.reflections.forEach((reflection) => reflection.dispose());
    }
}
