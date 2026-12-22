/**
 * Plans d'eau : reflet du ciel, vaguelettes, éclat du soleil et bord transparent.
 */
import * as THREE from 'three';
import { waterNormals } from './textures.js';

const VERTEX = /* glsl */`
attribute float depth;
varying vec3 vWorld; varying float vDepth;
#include <common>
#include <fog_pars_vertex>
void main(){
    vWorld = position; vDepth = depth;
    vec4 mvPosition = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */`
uniform sampler2D uNormals, uSky; uniform float uTime; uniform vec3 uSun, uLight; uniform vec2 uWind;
varying vec3 vWorld; varying float vDepth;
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
    vec2 n = (n1 * 0.42 + n2 * 0.38 + n3 * 0.2 * smoothstep(60.0, 8.0, dist)) * mix(0.42, 0.13, smoothstep(20.0, 260.0, dist));
    vec3 N = normalize(vec3(n.x, 1.0, n.y));
    vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
    float fresnel = 0.025 + 0.975 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 deep = mix(vec3(0.050, 0.105, 0.085), vec3(0.012, 0.042, 0.050), smoothstep(0.1, 1.6, vDepth));
    // La lisière des arbres se reflète sous le ciel
    float trees = smoothstep(0.17, 0.06, R.y + n1.x * 0.12) * 0.86;
    vec3 mirror = mix(skyAt(normalize(R)) * 0.72, vec3(0.030, 0.062, 0.026), trees);
    vec3 col = mix(deep, mirror, clamp(fresnel * 1.1 + 0.05, 0.0, 1.0));
    float glint = pow(max(dot(normalize(R), uSun), 0.0), 420.0);
    col += uLight * glint * 5.0;
    gl_FragColor = vec4(col, smoothstep(-0.02, 0.32, vDepth));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
}`;

export class Water {
    constructor(field, sky, wind) {
        this.group = new THREE.Group();
        this.material = new THREE.ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            transparent: true,
            depthWrite: false,
            fog: true,
            uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
                uNormals: { value: null }, uSky: { value: null }, uTime: { value: 0 },
                uSun: { value: new THREE.Vector3() }, uLight: { value: new THREE.Color() },
                uWind: { value: new THREE.Vector2() }
            }])
        });
        const u = this.material.uniforms;
        u.uNormals.value = waterNormals();
        u.uSky.value = sky.target.texture;
        u.uSun.value.copy(sky.sunDir);
        u.uLight.value.copy(sky.sunColor);
        u.uWind.value.set(-Math.sin(wind.heading), Math.cos(wind.heading));

        for (const lake of field.lakes) {
            const [hx, hz] = lake.half;
            const geometry = new THREE.PlaneGeometry(hx * 2, hz * 2, Math.ceil(hx / 1.5), Math.ceil(hz / 1.5));
            geometry.rotateX(-Math.PI / 2);
            geometry.translate(lake.x, lake.level, lake.z);
            const p = geometry.attributes.position;
            const depth = new Float32Array(p.count);
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i), z = p.getZ(i);
                // Pas de flaque dans les creux voisins du lac
                depth[i] = Math.min(lake.level - field.heightAt(x, z), (1.5 - field.waterDistance(x, z)) * 0.4);
            }
            geometry.setAttribute('depth', new THREE.BufferAttribute(depth, 1));
            const mesh = new THREE.Mesh(geometry, this.material);
            mesh.renderOrder = 1;
            this.group.add(mesh);
        }
    }

    update(time) { this.material.uniforms.uTime.value = time; }

    dispose() {
        this.group.children.forEach((m) => m.geometry.dispose());
        this.material.dispose();
    }
}
