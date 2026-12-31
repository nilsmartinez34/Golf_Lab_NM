/**
 * Scène 3D : assemble un trou (terrain, eau, arbres, drapeau), la lumière et le rendu.
 */
import * as THREE from 'three';
import { HoleField } from './holeField.js';
import { Terrain } from './terrain.js';
import { Water } from './water.js';
import { Vegetation, plantTrees } from './vegetation.js';
import { ShadeMap } from './shade.js';
import { Sky } from './sky.js';
import { Ball, Flag, LandingRing, SlopeGrid, Trail, makeMarkers } from './props.js';
import { ParticlePool } from './particles.js';
import { detectQuality } from './quality.js';

const EXPOSURE = 1;

/** Même courbe ACES que Three.js : le brouillard doit se fondre dans le ciel affiché. */
function toneMapped(color) {
    const k = EXPOSURE / 0.6;
    const [r, g, b] = [color.r * k, color.g * k, color.b * k];
    const inR = 0.59719 * r + 0.35458 * g + 0.04823 * b;
    const inG = 0.076 * r + 0.90834 * g + 0.01566 * b;
    const inB = 0.0284 * r + 0.13383 * g + 0.83777 * b;
    const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
    const [x, y, z] = [fit(inR), fit(inG), fit(inB)];
    return new THREE.Color(
        Math.min(1, Math.max(0, 1.60475 * x - 0.53108 * y - 0.07367 * z)),
        Math.min(1, Math.max(0, -0.10208 * x + 1.10813 * y - 0.00605 * z)),
        Math.min(1, Math.max(0, -0.00327 * x - 0.07276 * y + 1.07602 * z))
    );
}

export class World {
    constructor(canvas) {
        this.canvas = canvas;
        this.quality = detectQuality();
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.quality.antialias, powerPreference: 'high-performance' });
        this.contextLost = false;
        this.canvas.addEventListener('webglcontextlost', (event) => {
            event.preventDefault();
            this.contextLost = true;
        });
        this.canvas.addEventListener('webglcontextrestored', () => this.#restoreContext());
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = EXPOSURE;
        // Fond par défaut couleur "enamel-deep" du body (#092a1f) pour éviter le noir pur
        this.renderer.setClearColor(new THREE.Color(0x092a1f), 1);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;
        this.renderer.shadowMap.autoUpdate = false;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(50, 1, 0.08, 3000);
        this.sky = new Sky(this.renderer, this.quality);
        this.shade = new ShadeMap(this.renderer, this.quality);
        this.dome = new THREE.Mesh(
            new THREE.SphereGeometry(2000, this.quality.domeWidth, this.quality.domeHeight),
            new THREE.ShaderMaterial({
                side: THREE.BackSide, depthWrite: false,
                uniforms: { uSky: { value: this.sky.target.texture } },
                vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }',
                fragmentShader: /* glsl */`
                    uniform sampler2D uSky; varying vec3 vDir;
                    void main(){
                        vec3 d = normalize(vDir);
                        vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(max(d.y, 0.004), -1.0, 1.0)) * 0.31830989 + 0.5);
                        gl_FragColor = vec4(textureLod(uSky, uv, 0.0).rgb, 1.0);
                        #include <tonemapping_fragment>
                        #include <colorspace_fragment>
                        gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0; // évite les bandes du dégradé
                    }`
            })
        );
        this.dome.frustumCulled = false;
        this.dome.renderOrder = 10; // en dernier : seuls les pixels encore vides sont peints

        this.sun = new THREE.DirectionalLight();
        this.ambient = new THREE.HemisphereLight('#c4dbf5', '#66753c', 1.9);

        this.ball = new Ball();
        this.trail = new Trail();
        this.preview = new Trail({ max: 420, color: '#fff3cf', width: 0.0016, opacity: 0.75, dashed: true });
        this.ring = new LandingRing();
        this.scene.add(this.dome, this.sun, this.sun.target, this.ambient,
            this.ball.mesh, this.ball.shadow, this.trail.mesh, this.preview.mesh, this.ring.mesh);

        this.time = 0;
        this.ratio = Math.min(window.devicePixelRatio || 1, 2);
        this.slowFrames = 0;
        this.statTime = 0;
        this.statFrames = 0;
        this.stats = {
            fps: 0, drawCalls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0,
            pixelRatio: this.ratio, quality: this.quality.name
        };
        this.resize();
    }

    loadHole(hole, wind) {
        this.#clearHole();
        this.wind = wind;
        try {
            const field = new HoleField(hole);
            const trees = plantTrees(field);
            this.particles = new ParticlePool(field, this.quality);
            this.field = field;
            this.trees = trees;

            this.scene.environment = this.sky.paint(field.seed);
            this.scene.fog = new THREE.FogExp2(new THREE.Color(), 0.00115);
            const haze = toneMapped(this.sky.horizon);
            // Le brouillard est mélangé après conversion d'affichage : on fournit la valeur finale
            this.scene.fog.color.copy(haze);

            this.terrain = new Terrain(field, this.shade);
            this.water = new Water(field, this.sky, wind, this.quality);
            this.vegetation = new Vegetation(field, trees, this.renderer, this.sky, wind, this.shade, this.quality);
            this.flag = new Flag(field, wind);
            this.markers = makeMarkers(field);
            this.slopes = new SlopeGrid(field);
            this.holeGroup = new THREE.Group();
            this.holeGroup.add(this.terrain.group, this.water.group, this.vegetation.group,
                this.flag.group, this.markers, this.slopes.mesh, this.particles.mesh);
            this.particles.resize((this.canvas.clientHeight || window.innerHeight) * this.ratio);
            this.scene.add(this.holeGroup);
            this.sun.color.copy(this.sky.sunColor);
            this.sun.intensity = this.sky.sunPower;
            this.sun.position.copy(this.sky.sunDir);
            this.shade.bake(field, this.sky.sunDir, this.vegetation.casters, this.terrain.group);
            this.vegetation.sortTrees(this.camera.position, true);
            return field;
        } catch (error) {
            this.#clearHole();
            throw error;
        }
    }

    #clearHole() {
        if (this.holeGroup) this.scene.remove(this.holeGroup);
        for (const part of [this.terrain, this.water, this.vegetation, this.flag, this.slopes, this.particles]) part?.dispose();
        this.markers?.children.forEach((m) => {
            m.dispose?.();
            m.geometry.dispose();
            m.material.dispose();
        });
        this.trail.clear();
        this.preview.clear();
        this.ring.mesh.visible = false;
        this.holeGroup = null;
        this.field = null;
    }

    resize() {
        const width = Math.max(1, this.canvas.clientWidth || window.innerWidth || 1);
        const height = Math.max(1, this.canvas.clientHeight || window.innerHeight || 1);
        this.renderer.setPixelRatio(this.ratio);
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        if (this.slopes) this.slopes.material.uniforms.uPixels.value = height * this.ratio;
        this.particles?.resize(height * this.ratio);
        this.stats.pixelRatio = this.ratio;
    }

    /** Baisse la définition si la machine ne suit pas. */
    #adapt(dt) {
        if (dt > 0.25 || document.hidden) return;
        this.slowFrames = Math.max(0, this.slowFrames + (dt > 0.024 ? 1 : -1));
        if (this.slowFrames > 45 && this.ratio > 0.6) {
            this.ratio = Math.max(0.6, this.ratio * 0.85);
            this.slowFrames = 0;
            this.resize();
        }
    }

    #restoreContext() {
        if (!this.field || !this.holeGroup || !this.vegetation || !this.terrain) {
            this.contextLost = false;
            return;
        }
        try {
            this.scene.environment = this.sky.paint(this.field.seed);
            this.vegetation.restoreContext(this.renderer, this.sky);
            this.shade.bake(this.field, this.sky.sunDir, this.vegetation.casters, this.terrain.group);
            this.contextLost = false;
        } catch (error) {
            console.error('[GolfLab] Restauration WebGL impossible:', error);
        }
    }

    render(dt) {
        if (this.contextLost) return;
        if (!this.field) {
            // Render the scene even without a loaded hole (sky, lights, dome)
            // so the screen isn't completely black.
            this.renderer.render(this.scene, this.camera);
            return;
        }
        this.time += dt;
        this.#adapt(dt);
        this.water.update(this.time);
        this.vegetation.update(this.time);
        this.vegetation.sortTrees(this.camera.position);
        this.slopes.update(this.time);
        this.flag.update(this.time, this.camera);
        this.particles.update(dt);
        this.renderer.render(this.scene, this.camera);
        this.#sampleStats(dt);
    }

    #sampleStats(dt) {
        this.statTime += dt;
        this.statFrames++;
        if (this.statTime < 1) return;
        const info = this.renderer.info;
        this.stats.fps = Math.round(this.statFrames / this.statTime);
        this.stats.drawCalls = info.render.calls;
        this.stats.triangles = info.render.triangles;
        this.stats.geometries = info.memory.geometries;
        this.stats.textures = info.memory.textures;
        this.stats.programs = info.programs?.length || 0;
        this.stats.pixelRatio = this.ratio;
        this.statTime = 0;
        this.statFrames = 0;
    }
}
