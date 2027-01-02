/**
 * Ciel et soleil. Le ciel (dégradé, nuages, halo) est calculé une seule fois par trou dans
 * une image panoramique, puis réutilisé pour le fond et les reflets.
 */
import * as THREE from 'three';
import { makeRng } from './noise.js';
import { QUALITY } from './quality.js';

/**
 * Un ciel par temps : hauteur du soleil (degrés), couverture nuageuse, teintes des nuages
 * et de la lumière, épaisseur de la brume et lumière ambiante.
 */
export const SKIES = {
    sunny: { sun: 52, clouds: 0.3, light: '#fff2dc', power: 3.4, zenith: '#1f5fb4', horizon: '#c3dcf0', cloud: '#ffffff', haze: 1, ambient: 1.9 },
    cloudy: { sun: 40, clouds: 0.76, light: '#eef0f3', power: 1.8, zenith: '#6a829c', horizon: '#c2cbd3', cloud: '#cfd3da', haze: 1.5, ambient: 2.1 },
    windy: { sun: 45, clouds: 0.56, light: '#fff6ea', power: 2.9, zenith: '#2b69bd', horizon: '#d6e6f4', cloud: '#f2f5fa', haze: 0.9, ambient: 1.9 },
    rainy: { sun: 30, clouds: 0.95, light: '#c3ccd6', power: 0.9, zenith: '#46525f', horizon: '#8d98a3', cloud: '#868e99', haze: 2.8, ambient: 1.7 },
    sunrise: { sun: 15, clouds: 0.36, light: '#ffd3b0', power: 2.6, zenith: '#4d72ab', horizon: '#f5cdbb', cloud: '#ffe0d2', haze: 1.9, ambient: 1.5 },
    sunset: { sun: 12, clouds: 0.46, light: '#ff9a55', power: 2.8, zenith: '#33467c', horizon: '#f2a264', cloud: '#ffc09a', haze: 1.5, ambient: 1.35 }
};

const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const FRAGMENT = /* glsl */`
varying vec2 vUv;
uniform vec3 uSun, uZenith, uHorizon, uLight, uCloud;
uniform float uClouds, uSeed;
float hash(vec2 p){
    vec3 q = fract(vec3(mod(p, 289.0).xyx) * 0.1031); q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 7; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.52; }
    return s;
}
void main(){
    float phi = (vUv.x - 0.5) * 6.2831853, theta = (vUv.y - 0.5) * 3.14159265;
    vec3 dir = vec3(cos(theta) * cos(phi), sin(theta), cos(theta) * sin(phi));
    float up = max(dir.y, 0.0);
    vec3 col = mix(uHorizon, uZenith, 1.0 - exp(-up * 3.4));
    float s = max(dot(dir, uSun), 0.0);
    col += uLight * (pow(s, 6.0) * 0.10 + pow(s, 60.0) * 0.28);

    // Cumulus sur un plafond plat : la perspective les tasse vers l'horizon
    if (dir.y > 0.012) {
        vec2 p = dir.xz / (dir.y + 0.09) * 1.15 + uSeed;
        float base = fbm(p + 0.35 * fbm(p * 1.9));
        float cover = smoothstep(1.0 - uClouds, 1.0 - uClouds + 0.24, base);
        float toSun = fbm(p + normalize(uSun.xz + 1e-4) * 0.13 + 0.35 * fbm(p * 1.9));
        float lit = clamp(0.62 + (base - toSun) * 3.4, 0.0, 1.0);
        vec3 cloud = mix(vec3(0.55, 0.61, 0.70), vec3(1.0) * mix(vec3(1.0), uLight, 0.35) * 1.16, lit);
        cloud += uLight * pow(s, 14.0) * 0.45;
        float haze = smoothstep(0.015, 0.20, dir.y);
        col = mix(col, cloud * uCloud, cover * haze * 0.95);
    }
    // Le disque du soleil disparaît sous un ciel bouché
    col += uLight * smoothstep(0.99955, 0.99985, s) * 14.0 * (1.0 - smoothstep(0.6, 0.9, uClouds));
    // Sous l'horizon : sol moyen, utile aux reflets
    col = mix(col, vec3(0.10, 0.15, 0.07), smoothstep(0.0, -0.06, dir.y));
    gl_FragColor = vec4(col, 1.0);
}`;

export class Sky {
    constructor(renderer, quality = QUALITY.balanced) {
        this.renderer = renderer;
        this.quality = quality;
        this.target = new THREE.WebGLRenderTarget(quality.skyWidth, quality.skyHeight, { type: THREE.HalfFloatType, depthBuffer: false });
        this.target.texture.mapping = THREE.EquirectangularReflectionMapping;
        this.pmrem = new THREE.PMREMGenerator(renderer);
        this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            depthTest: false,
            depthWrite: false,
            uniforms: {
                uSun: { value: new THREE.Vector3() }, uZenith: { value: new THREE.Color() },
                uHorizon: { value: new THREE.Color() }, uLight: { value: new THREE.Color() },
                uCloud: { value: new THREE.Color() }, uClouds: { value: 0 }, uSeed: { value: 0 }
            }
        }));
        this.quad.frustumCulled = false;
        this.stage = new THREE.Scene();
        this.stage.add(this.quad);
        this.camera = new THREE.Camera();
        this.sunDir = new THREE.Vector3(0.3, 0.8, 0.2).normalize();
        this.sunColor = new THREE.Color('#fff2dc');
        this.horizon = new THREE.Color('#c3dcf0');
        this.sunPower = 3.3;
    }

    paint(seed, weather = 'sunny') {
        const rng = makeRng(seed * 31 + 5);
        const mood = SKIES[weather] ?? SKIES.sunny;
        this.mood = mood;
        // Soleil de côté et plutôt derrière le joueur : relief lisible sans contre-jour
        const side = rng() < 0.5 ? -1 : 1;
        const azimuth = side * (0.9 + rng() * 0.9);
        const elevation = mood.sun * Math.PI / 180;
        this.sunDir.set(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation) * 0.8).normalize();
        this.sunColor.set(mood.light);
        this.sunPower = mood.power;
        this.horizon.set(mood.horizon);

        const u = this.quad.material.uniforms;
        u.uSun.value.copy(this.sunDir);
        u.uZenith.value.set(mood.zenith);
        u.uHorizon.value.copy(this.horizon);
        u.uLight.value.copy(this.sunColor);
        u.uCloud.value.set(mood.cloud);
        u.uClouds.value = mood.clouds;
        u.uSeed.value = rng() * 40;

        const previous = this.renderer.getRenderTarget();
        this.renderer.setRenderTarget(this.target);
        this.renderer.render(this.stage, this.camera);
        this.renderer.setRenderTarget(previous);

        if (this.environment) this.environment.dispose();
        this.environment = this.pmrem.fromEquirectangular(this.target.texture);
        return this.environment.texture;
    }

    dispose() {
        this.environment?.dispose();
        this.target.dispose();
        this.pmrem.dispose();
        this.quad.geometry.dispose();
        this.quad.material.dispose();
    }
}
