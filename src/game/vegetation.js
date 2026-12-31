/**
 * Arbres, fétuques et brins d'herbe, tout en instances.
 * `plantTrees` est pur : la physique utilise la même liste que l'affichage.
 */
import * as THREE from 'three';
import { makeRng, makeNoise, clamp, smoothstep } from './noise.js';
import { foliage, bark } from './textures.js';
import { QUALITY } from './quality.js';

/** Gabarits en mètres pour un arbre d'échelle 1. */
const SPECIES = {
    oak: { height: 12, crownR: 4.6, crownY: 7.6, crownH: 4.6, trunkR: 0.34 },
    birch: { height: 15, crownR: 2.7, crownY: 9.2, crownH: 6, trunkR: 0.2 },
    pine: { height: 17, crownR: 3.9, crownY: 9.4, crownH: 7.6, trunkR: 0.28 },
    // Buissons fleuris : azalées de la forêt, ajoncs des links
    azalea: { height: 1.8, crownR: 1.7, crownY: 0.85, crownH: 1.05, trunkR: 0.09, bush: true },
    gorse: { height: 1.6, crownR: 1.6, crownY: 0.65, crownH: 0.9, trunkR: 0.09, bush: true }
};
const NAMES = Object.keys(SPECIES);
const TALL = NAMES.filter((name) => !SPECIES[name].bush);

/** Plante décrite pour l'affichage et pour la physique. */
function makePlant(field, x, z, species, scale, turn, tint) {
    const s = SPECIES[species];
    return {
        x, z, y: field.heightAt(x, z) - 0.15, species, scale, turn, tint,
        trunkR: s.trunkR * scale, trunkH: s.crownY * scale,
        crownR: s.crownR * scale, crownY: s.crownY * scale, crownH: s.crownH * scale
    };
}

export function plantTrees(field) {
    const plants = field.links ? [] : plantForest(field);
    for (const [s, off, species, scale] of field.hole.trees ?? []) {
        const { x, z } = field.path.at(s, off);
        plants.push(makePlant(field, x, z, species, scale, s, 0.4));
    }
    return plants.concat(plantBushes(field));
}

/** Massifs : azalées autour des greens et en lisière, ajoncs en plaques dans les dunes. */
function plantBushes(field) {
    const { links, sawgrass } = field;
    const dry = links || sawgrass;
    const rng = makeRng(field.seed * 1409);
    const patch = makeNoise(field.seed * 1511);
    const bushes = [];
    for (let gz = field.z0 + 3; gz < field.z0 + field.nz - 3; gz += 3) {
        for (let gx = field.x0 + 3; gx < field.x0 + field.nx - 3; gx += 3) {
            const x = gx + (rng() - 0.5) * 2.6, z = gz + (rng() - 0.5) * 2.6;
            const pick = rng(), size = rng(), turn = rng() * Math.PI * 2, tint = rng();
            const fairway = field.fairwayDistance(x, z), green = field.greenDistance(x, z);
            if (fairway < (dry ? 13 : 9) || field.waterDistance(x, z) < (dry ? 5 : 2.5) || field.bunkerDistance(x, z) < 3.5) continue;
            if (field.teeDistance(x, z) < 9 || green < 13) continue;
            const { s, lateral } = field.path.project(x, z, {});
            if (s < field.fairwayStart && Math.abs(lateral) < 14 + s * 0.05) continue; // ligne de départ dégagée
            const thick = patch(x / 21, z / 21);
            // Derrière et sur les côtés du green, les azalées forment un décor continu
            const greenDepth = field.greenMatrix?.matrix?.shape?.params?.d || 27;
            const behind = !dry && green < 34 && s > field.length - greenDepth * 0.5;
            const chance = dry ? (thick - 0.3) * 1.5 * (fairway < 75 ? 1 : 0.35) : behind ? 0.3 + thick * 0.7 : fairway < 19 ? (thick - 0.22) * 1.2 : 0;
            if (pick > chance) continue;
            bushes.push(makePlant(field, x, z, dry ? 'gorse' : 'azalea', 0.7 + size * 0.65, turn, tint));
        }
    }
    return bushes;
}

function plantForest(field) {
    const rng = makeRng(field.seed * 613);
    const density = makeNoise(field.seed * 977);
    const trees = [];
    for (let gz = field.z0 + 4; gz < field.z0 + field.nz - 4; gz += 8) {
        for (let gx = field.x0 + 4; gx < field.x0 + field.nx - 4; gx += 8) {
            const x = gx + (rng() - 0.5) * 7, z = gz + (rng() - 0.5) * 7;
            const roll = rng(), size = rng(), pick = rng(), turn = rng();
            const fairway = field.fairwayDistance(x, z);
            if (fairway < 11 || field.greenDistance(x, z) < 19 || field.waterDistance(x, z) < 5) continue;
            if (field.bunkerDistance(x, z) < 6) continue;
            // Couloir de départ dégagé
            const { along, s, lateral } = field.path.project(x, z, {});
            if (along > -12 && s < field.fairwayStart + 10 && Math.abs(lateral) < 16 + s * 0.04) continue;
            if (along <= -12 && along > -30 && Math.abs(lateral) < 12) continue;
            // La lisière reste claire par endroits, le cœur du bois est serré
            const grove = density(x / 46, z / 46) * 0.8 + 0.22 + Math.min(0.45, (fairway - 11) / 60);
            if (roll > grove * (field.land.trees ?? 1)) continue;

            const mix = density(x / 80 + 50, z / 80) + (pick - 0.5) * 0.7;
            const species = mix > -0.08 ? 'pine' : mix > -0.3 ? 'oak' : 'birch';
            const scale = (species === 'pine' ? 0.9 : 0.75) + size * 0.55;
            trees.push(makePlant(field, x, z, species, scale, turn * Math.PI * 2, rng()));
        }
    }
    return trees;
}

// --- Modèles ---
function makeTrunk(species) {
    const s = SPECIES[species];
    const g = new THREE.CylinderGeometry(s.trunkR * 0.3, s.trunkR * 1.25, s.height * 0.72, 7, 3, true);
    g.translate(0, s.height * 0.36, 0);
    return g;
}

/** Couronne : plans de feuillage orientés, normales gonflées en boule pour un ombrage doux. */
function makeCrown(species) {
    const s = SPECIES[species];
    const rng = makeRng(NAMES.indexOf(species) * 17 + 3);
    const position = [], normal = [], uv = [], color = [], index = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
    const one = new THREE.Vector3(1, 1, 1);

    const card = (cx, cy, cz, size, ex, ey, ez, center) => {
        m.compose(new THREE.Vector3(cx, cy, cz), q.setFromEuler(e.set(ex, ey, ez, 'YXZ')), one);
        const base = position.length / 3;
        for (const [px, py] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
            v.set(px * size, py * size, 0).applyMatrix4(m);
            position.push(v.x, v.y, v.z);
            uv.push(px + 0.5, py + 0.5);
            // Plus sombre au cœur et en bas
            const out = Math.hypot(v.x / s.crownR, (v.y - s.crownY) / s.crownH, v.z / s.crownR);
            const shade = clamp(0.5 + out * 0.4 + (v.y - s.crownY) / s.crownH * 0.2, 0.42, 1.1);
            color.push(shade, shade, shade);
            v.sub(center).normalize();
            v.y += 0.25;
            v.normalize();
            normal.push(v.x, v.y, v.z);
        }
        index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    const center = new THREE.Vector3(0, s.crownY - s.crownH * 0.2, 0);
    if (species === 'pine') {
        const levels = 15;
        for (let l = 0; l < levels; l++) {
            const t = l / (levels - 1);
            const y = s.crownY - s.crownH + t * s.crownH * 2 * 0.98;
            const r = s.crownR * (1 - t * 0.94) * (0.9 + rng() * 0.2);
            const n = Math.max(3, Math.round(7 - t * 3.5));
            for (let i = 0; i < n; i++) {
                const a = (i + rng() * 0.5) / n * Math.PI * 2 + l * 0.7;
                const size = r * 1.25 + 0.7;
                card(Math.sin(a) * r * 0.5, y, Math.cos(a) * r * 0.5, size, -0.85 + rng() * 0.3, a, 0, center);
            }
        }
        for (let i = 0; i < 2; i++) card(0, s.crownY + s.crownH * 0.93, 0, 1.7, 0, i * 1.57, Math.PI, center);
    } else {
        const count = s.bush ? 24 : species === 'oak' ? 76 : 58;
        for (let i = 0; i < count; i++) {
            const cosT = 1 - 2 * (i + 0.5) / count, sinT = Math.sqrt(1 - cosT * cosT), a = i * 2.39996;
            const bump = 0.72 + 0.28 * Math.sin(a * 2 + cosT * 5) + (rng() - 0.5) * 0.24;
            const k = clamp(bump, 0.4, 0.95) * 0.86;
            const size = (s.bush ? 1.25 : species === 'oak' ? 2.9 : 2.1) * (0.8 + rng() * 0.45);
            card(Math.cos(a) * sinT * s.crownR * k, s.crownY + cosT * s.crownH * k, Math.sin(a) * sinT * s.crownR * k,
                size, (rng() - 0.5) * 1.5, rng() * Math.PI * 2, rng() * Math.PI * 2, center);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(index);
    return g;
}

/** Touffe de brins : chaque brin est un triangle. */
function makeTuft(blades, spread, lean) {
    const rng = makeRng(blades);
    const position = [], normal = [], color = [];
    for (let i = 0; i < blades; i++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * spread;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const face = rng() * Math.PI * 2, w = 0.028 + rng() * 0.022, h = 0.6 + rng() * 0.4;
        const dx = Math.cos(face) * w, dz = Math.sin(face) * w;
        const tx = x + (rng() - 0.5) * lean + x * 0.7, tz = z + (rng() - 0.5) * lean + z * 0.7;
        position.push(x - dx, 0, z - dz, x + dx, 0, z + dz, tx, h, tz);
        for (let k = 0; k < 3; k++) normal.push(0, 1, 0);
        color.push(0.42, 0.42, 0.42, 0.42, 0.42, 0.42, 1.12, 1.12, 1.12);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    return g;
}

/** Valeurs partagées par toutes les plantes : temps, vent et ombres au sol. */
const whiteAO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
whiteAO.needsUpdate = true;
const wind = {
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector3(1, 0, 0) },
    uShade: { value: null },
    uShadeRect: { value: new THREE.Vector4() },
    uAO: { value: whiteAO },
    uAORect: { value: new THREE.Vector4(0, 0, 1, 1) },
    uAOStrength: { value: 0.6 },
    uSunDirection: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color('#fff2dc') }
};

/** Matériau végétal : oscille au vent, et s'éclaire pareil des deux côtés. */
function plantMaterial({ map = null, sway, height, key, shaded = false, translucency = 0.22 }) {
    const material = new THREE.MeshLambertMaterial({
        map, vertexColors: true, side: THREE.DoubleSide, alphaTest: map ? 0.42 : 0
    });
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, wind);
        shader.uniforms.uTranslucency = { value: translucency };
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
                uniform float uTime; uniform vec3 uWind;
                uniform sampler2D uShade, uAO; uniform vec4 uShadeRect, uAORect;
                varying vec3 vPlantWorld; varying vec3 vPlantNormal;
                varying float vSun; varying float vAmbient;`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vec3 root = instanceMatrix[3].xyz;
                float bend = pow(clamp(position.y / ${height.toFixed(1)}, 0.0, 1.0), 1.6) * ${sway.toFixed(3)} * uWind.z;
                float gust = sin(uTime * 1.7 + root.x * 0.11 + root.z * 0.09) * 0.6 + sin(uTime * 3.9 + root.x + position.x) * 0.25 + 0.5;
                transformed.xz += (vec2(uWind.x, uWind.y) * gust) * bend;
                vec4 plantWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
                vPlantWorld = plantWorld.xyz;
                vPlantNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
                vec2 aoUv = (root.xz - uAORect.xy) / uAORect.zw;
                vAmbient = texture2D(uAO, aoUv).r;
                vSun = 1.0;
                ${shaded ? `vec2 shadeUv = (root.xz - uShadeRect.xy) / uShadeRect.zw;
                vSun = 1.0 - textureLod(uShade, vec2(shadeUv.x, 1.0 - shadeUv.y), 0.0).a;` : ''}`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
                uniform vec3 uSunDirection, uSunColor;
                uniform float uAOStrength, uTranslucency;
                varying vec3 vPlantWorld; varying vec3 vPlantNormal;
                varying float vSun; varying float vAmbient;`)
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                reflectedLight.directDiffuse *= vSun;
                reflectedLight.indirectDiffuse *= mix(1.0, vAmbient, uAOStrength);
                vec3 plantView = normalize(cameraPosition - vPlantWorld);
                vec3 plantSun = normalize(uSunDirection);
                float transmission = pow(max(-dot(plantView, plantSun), 0.0), 3.0);
                float leaf = 0.35 + 0.65 * abs(dot(normalize(vPlantNormal), plantSun));
                reflectedLight.indirectDiffuse += uSunColor * transmission * leaf * uTranslucency;`)
            .replace('#include <normal_fragment_begin>',
                'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    material.customProgramCacheKey = () => `plant-${key}`;
    return material;
}

let models = null;
function getModels() {
    models ??= {
        trees: Object.fromEntries(NAMES.map((name) => [name, {
            trunk: makeTrunk(name),
            crown: makeCrown(name),
            trunkMaterial: new THREE.MeshLambertMaterial({ map: bark(name) }),
            crownMaterial: plantMaterial({ map: foliage(name), sway: 0.28, height: 16, key: `tree-${name}` })
        }])),
        grass: makeTuft(8, 0.16, 0.25),
        grassMaterial: plantMaterial({ sway: 0.35, height: 1, key: 'grass', shaded: true }),
        fescue: makeTuft(22, 0.3, 0.5),
        fescueMaterial: plantMaterial({ sway: 0.5, height: 1, key: 'fescue', shaded: true }),
        impostor: null
    };
    return models;
}

/** Photographie chaque essence une fois : ces images servent aux arbres d'horizon. */
function getImpostor(renderer, sky, quality) {
    const { trees } = getModels();
    const target = new THREE.WebGLRenderTarget(quality.impostorWidth * NAMES.length, quality.impostorHeight, {
        generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: quality.impostorSamples, colorSpace: THREE.NoColorSpace,
        type: THREE.HalfFloatType
    });
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#bcd6f2', '#4a5a2c', 1.5));
    const sun = new THREE.DirectionalLight(sky.sunColor, sky.sunPower);
    sun.position.copy(sky.sunDir);
    scene.add(sun);
    const at = new THREE.Matrix4();
    NAMES.forEach((name, i) => {
        const model = trees[name];
        for (const [geometry, material] of [[model.trunk, model.trunkMaterial], [model.crown, model.crownMaterial]]) {
            const mesh = new THREE.InstancedMesh(geometry, material, 1);
            mesh.setMatrixAt(0, at.makeTranslation((i - (NAMES.length - 1) / 2) * 12, 0, 0));
            mesh.frustumCulled = false;
            scene.add(mesh);
        }
    });
    const camera = new THREE.OrthographicCamera(-6 * NAMES.length, 6 * NAMES.length, 18, 0, 0.1, 100);
    camera.position.set(0, 0, 40);
    const saved = { target: renderer.getRenderTarget(), tone: renderer.toneMapping, color: new THREE.Color(), alpha: renderer.getClearAlpha() };
    renderer.getClearColor(saved.color);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor('#1c2a12', 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(saved.target);
    renderer.setClearColor(saved.color, saved.alpha);
    renderer.toneMapping = saved.tone;
    scene.traverse((object) => { if (object.isInstancedMesh) object.dispose(); });
    return target;
}

function billboardMaterial(map) {
    const material = new THREE.ShaderMaterial({
        fog: true,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null } }]),
        vertexShader: /* glsl */`
            attribute vec4 offset; attribute float kind; varying vec2 vUv; varying float vShade;
            #include <common>
            #include <fog_pars_vertex>
            void main(){
                vUv = vec2((uv.x + kind) / ${NAMES.length.toFixed(1)}, uv.y);
                vShade = 0.86 + 0.3 * fract(offset.x * 0.37 + offset.z * 0.71);
                vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
                vec3 world = offset.xyz + (right * position.x + vec3(0.0, position.y, 0.0)) * offset.w;
                vec4 mvPosition = viewMatrix * vec4(world, 1.0);
                gl_Position = projectionMatrix * mvPosition;
                #include <fog_vertex>
            }`,
        fragmentShader: /* glsl */`
            uniform sampler2D uMap; varying vec2 vUv; varying float vShade;
            #include <common>
            #include <fog_pars_fragment>
            void main(){
                vec4 c = texture2D(uMap, vUv);
                if (c.a < 0.4) discard;
                gl_FragColor = vec4(c.rgb / max(c.a, 0.4) * vShade, 1.0);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
                #include <fog_fragment>
            }`
    });
    material.uniforms.uMap.value = map;
    return material;
}

const dummy = new THREE.Object3D();
const tint = new THREE.Color();

export class Vegetation {
    constructor(field, trees, renderer, sky, windState, shade, quality = QUALITY.balanced) {
        this.field = field;
        this.trees = trees;
        this.quality = quality;
        this.nearTrees = quality.nearTrees;
        this.shade = shade;
        this.sky = sky;
        this.group = new THREE.Group();
        this.owned = [];
        wind.uWind.value.set(Math.sin(windState.heading), -Math.cos(windState.heading), clamp(windState.speed / 16, 0.15, 1.6));
        wind.uShade.value = shade.uniforms.uShade.value;
        wind.uShadeRect.value = shade.uniforms.uShadeRect.value;
        wind.uAO.value = shade.uniforms.uAO.value;
        wind.uAORect.value = shade.uniforms.uAORect.value;
        wind.uAOStrength.value = shade.uniforms.uAOStrength.value;
        wind.uSunDirection.value.copy(sky.sunDir);
        wind.uSunColor.value.copy(sky.sunColor);
        this.impostor = getImpostor(renderer, sky, quality);

        this.#addTrees(trees);
        this.#addHorizonTrees(field);
        this.#addFescue(field);
        this.#addGrass();
    }

    #addTrees(trees) {
        const { trees: treeModels } = getModels();
        this.casters = new THREE.Group();
        this.near = {};
        this.sortedAt = new THREE.Vector3(Infinity);
        for (const name of NAMES) {
            const count = Math.max(1, trees.filter((t) => t.species === name).length);
            const model = treeModels[name];
            const trunk = new THREE.InstancedMesh(model.trunk, model.trunkMaterial, count);
            const crown = new THREE.InstancedMesh(model.crown, model.crownMaterial, count);
            for (const mesh of [trunk, crown]) {
                mesh.castShadow = true;
                mesh.frustumCulled = false;
                mesh.count = 0;
                this.casters.add(mesh);
                this.owned.push(mesh);
            }
            this.near[name] = { trunk, crown };
        }
        this.group.add(this.casters);
        this.far = this.#makeBillboards(trees.length);
        this.#fillTrees(null);
    }

    /** Arbres complets près de `eye`, simples images au-delà. Sans `eye`, tous complets. */
    #fillTrees(eye) {
        const { near, far } = this;
        const offset = far.geometry.attributes.offset, kind = far.geometry.attributes.kind;
        let n = 0;
        for (const name of NAMES) near[name].trunk.count = near[name].crown.count = 0;
        for (const t of this.trees) {
            const dx = eye ? t.x - eye.x : 0, dz = eye ? t.z - eye.z : 0;
            if (eye && dx * dx + dz * dz > this.nearTrees * this.nearTrees) {
                offset.setXYZW(n, t.x, t.y, t.z, t.scale);
                kind.setX(n++, NAMES.indexOf(t.species));
                continue;
            }
            const { trunk, crown } = near[t.species];
            const i = trunk.count++;
            crown.count = trunk.count;
            dummy.position.set(t.x, t.y, t.z);
            dummy.rotation.set(0, t.turn, 0);
            dummy.scale.setScalar(t.scale);
            dummy.updateMatrix();
            trunk.setMatrixAt(i, dummy.matrix);
            crown.setMatrixAt(i, dummy.matrix);
            crown.setColorAt(i, tint.setRGB(0.9 + t.tint * 0.42, 0.94 + t.tint * 0.24, 0.82 + t.tint * 0.1));
        }
        far.geometry.instanceCount = n;
        offset.needsUpdate = kind.needsUpdate = true;
        for (const name of NAMES) {
            near[name].trunk.instanceMatrix.needsUpdate = true;
            near[name].crown.instanceMatrix.needsUpdate = true;
            if (near[name].crown.instanceColor) near[name].crown.instanceColor.needsUpdate = true;
        }
    }

    /** À appeler à chaque image : ne retrie que si la caméra a vraiment bougé. */
    sortTrees(eye, force = false) {
        if (!force && Math.hypot(eye.x - this.sortedAt.x, eye.z - this.sortedAt.z) < 14) return;
        this.sortedAt.copy(eye);
        this.#fillTrees(eye);
    }

    /** Lot d'arbres-images toujours face à la caméra. */
    #makeBillboards(capacity) {
        const plane = new THREE.PlaneGeometry(12, 18).translate(0, 9, 0);
        const geometry = new THREE.InstancedBufferGeometry();
        geometry.index = plane.index;
        geometry.setAttribute('position', plane.attributes.position);
        geometry.setAttribute('uv', plane.attributes.uv);
        geometry.setAttribute('offset', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, capacity) * 4), 4));
        geometry.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, capacity)), 1));
        geometry.instanceCount = 0;
        const material = billboardMaterial(this.impostor.texture);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.frustumCulled = false;
        this.group.add(mesh);
        this.owned.push({ dispose() { geometry.dispose(); material.dispose(); } });
        return mesh;
    }

    #addHorizonTrees(field) {
        const rng = makeRng(field.seed * 401);
        const noise = makeNoise(field.seed * 503);
        const list = [];
        const inside = (x, z) => x > field.x0 - 2 && x < field.x0 + field.nx + 2 && z > field.z0 - 2 && z < field.z0 + field.nz + 2;
        const step = this.quality.horizonStep;
        for (let z = field.z0 - 420; z < field.z0 + field.nz + 160; z += step) {
            for (let x = field.x0 - 380; x < field.x0 + field.nx + 380; x += step) {
                const px = x + (rng() - 0.5) * 11, pz = z + (rng() - 0.5) * 11, k = rng(), s = rng(), v = rng();
                if (inside(px, pz)) continue;
                const wood = noise.fbm(px / 95, pz / 95, 3) + (field.sawgrass ? -0.28 : field.links ? -0.12 : 0.22);
                if (wood < k * 0.55) continue;
                const spot = {};
                const y = field.farHeight(px, pz, spot);
                // Au bord de la mer, les bois n'existent que loin dans les terres
                if (field.links && k > smoothstep(120, 420, spot.sea)) continue;
                list.push([px, y - 0.6, pz, s < 0.6 ? TALL.indexOf('pine') : Math.floor((s - 0.6) * 5), 0.8 + v * 0.55]);
            }
        }
        const mesh = this.#makeBillboards(list.length);
        const { offset, kind } = mesh.geometry.attributes;
        list.forEach(([x, y, z, i, s], n) => {
            offset.setXYZW(n, x, y, z, s);
            kind.setX(n, i);
        });
        mesh.geometry.instanceCount = list.length;
    }

    #addFescue(field) {
        const { fescue, fescueMaterial } = getModels();
        const rng = makeRng(field.seed * 211);
        const noise = makeNoise(field.seed * 307);
        const { links, sawgrass } = field;
        const dry = links || sawgrass;
        const max = Math.round((dry ? 11000 : 2600) * this.quality.fescueScale);
        const near = dry ? 4.5 : 8;
        const mesh = new THREE.InstancedMesh(fescue, fescueMaterial, max);
        let n = 0;
        for (let tries = 0; tries < 60000 && n < max; tries++) {
            const x = field.x0 + rng() * field.nx, z = field.z0 + rng() * field.nz;
            const fairway = field.fairwayDistance(x, z);
            if (fairway < near || fairway > 70 || field.greenDistance(x, z) < 11 || field.waterDistance(x, z) < 1.5) continue;
            if (field.bunkerDistance(x, z) < 1.5 || field.teeDistance(x, z) < 7) continue;
            if (noise(x / 19, z / 19) < (dry ? -0.35 : 0.12) + rng() * 0.2) continue;
            const h = 0.4 + rng() * (dry ? 0.6 : 0.45);
            dummy.position.set(x, field.heightAt(x, z) - 0.03, z);
            dummy.rotation.set(0, rng() * 6.28, 0);
            dummy.scale.set(1.3, h, 1.3);
            dummy.updateMatrix();
            mesh.setMatrixAt(n, dummy.matrix);
            const g = rng();
            mesh.setColorAt(n, tint.setRGB(0.30 + g * 0.15, 0.235 + g * 0.10, 0.085 + g * 0.04));
            n++;
        }
        mesh.count = n;
        mesh.computeBoundingSphere();
        this.group.add(mesh);
        this.owned.push(mesh);
    }

    #addGrass() {
        const { grass, grassMaterial } = getModels();
        this.grass = new THREE.InstancedMesh(grass, grassMaterial, this.quality.grass);
        this.grass.frustumCulled = false;
        this.grass.count = 0;
        this.group.add(this.grass);
        this.owned.push(this.grass);
    }

    /** Sème de vrais brins de rough autour de la balle, là où la caméra les voit de près. */
    setFocus(x0, z0) {
        const { field, grass } = this;
        const rng = makeRng((x0 * 73 + z0 * 179) | 0);
        const HEIGHT = { rough: 0.1, deep: 0.17 };
        let n = 0;
        for (let i = 0; i < 15000 && n < this.quality.grass; i++) {
            const a = rng() * Math.PI * 2, r = 17 * Math.pow(rng(), 0.62);
            const x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
            const h = HEIGHT[field.surfaceAt(x, z)];
            const s = rng(), t = rng(), g = rng();
            if (!h || r < 0.12) continue;
            const fade = 1 - Math.max(0, (r - 11) / 6);
            dummy.position.set(x, field.heightAt(x, z) - 0.008, z);
            dummy.rotation.set(0, t * 6.28, 0);
            dummy.scale.set(0.8, h * (0.7 + s * 0.6) * fade, 0.8);
            dummy.updateMatrix();
            grass.setMatrixAt(n, dummy.matrix);
            grass.setColorAt(n, tint.setRGB(0.085 + g * 0.07, 0.175 + g * 0.06, 0.035 + g * 0.012));
            n++;
        }
        grass.count = n;
        grass.instanceMatrix.needsUpdate = true;
        if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
    }

    restoreContext(renderer, sky) {
        this.impostor.dispose();
        this.impostor = getImpostor(renderer, sky, this.quality);
        this.group.traverse((object) => {
            const uniforms = object.material?.uniforms;
            if (uniforms?.uMap) uniforms.uMap.value = this.impostor.texture;
        });
    }

    update(time) {
        wind.uTime.value = time;
        wind.uAO.value = this.shade.uniforms.uAO.value;
        wind.uAORect.value = this.shade.uniforms.uAORect.value;
        wind.uAOStrength.value = this.shade.uniforms.uAOStrength.value;
        wind.uSunDirection.value.copy(this.sky.sunDir);
        wind.uSunColor.value.copy(this.sky.sunColor);
    }

    dispose() {
        this.owned.forEach((mesh) => mesh.dispose());
        this.impostor.dispose();
    }
}
