/**
 * Maillage du terrain : le trou au mètre près, puis les collines alentour.
 * Les tontes, le sable et les berges sont peints au pixel depuis les distances du HoleField.
 */
import * as THREE from 'three';
import { clamp } from './noise.js';
import { groundDetail } from './textures.js';

const CHUNK = 48;
const SD_SCALE = 12; // 1/12 m par pas de couleur, soit ±10 m

/** Texture des distances : R fairway, G green, B bunker, A départ. */
function distanceTexture(field) {
    const count = field.nx * field.nz;
    const data = new Uint8Array(count * 4);
    const grids = [field.sdFairway, field.sdGreen, field.sdBunker, field.sdTee];
    for (let c = 0; c < 4; c++) {
        const grid = grids[c];
        for (let i = 0; i < count; i++) data[i * 4 + c] = clamp(128 + grid[i] * SD_SCALE, 0, 255);
    }
    const texture = new THREE.DataTexture(data, field.nx, field.nz);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
}

const COLOR_GLSL = /* glsl */`
    vec2 gp = vGround.xz;
    float gDist = length(cameraPosition - vGround);
    vec4 sd = (texture2D(uDistances, (gp - uOrigin + 0.5) / uSize) * 255.0 - 128.0) / ${SD_SCALE.toFixed(1)};
    // Hors de la grille, la texture n'a plus de sens : rough partout, et plage le long de la mer
    vec2 over = max(uOrigin - gp, gp - uOrigin - uSize + 1.0);
    sd = mix(sd, vec4(10.0, 10.0, mix(10.0, clamp(vWater - 13.0, -10.0, 10.0), uBeach), 10.0), smoothstep(0.0, 25.0, max(over.x, over.y)));
    vec4 fine = texture2D(uDetail, gp * 0.62);
    vec4 mid = texture2D(uDetail, gp.yx * 0.118 + 0.37);
    vec4 big = texture2D(uDetail, gp * 0.0135);
    float blade = mix(fine.r, 0.44, smoothstep(14.0, 60.0, gDist));
    float ragged = (mid.g - 0.5) * 0.55;

    // Rough, de plus en plus sec loin du fairway
    vec3 roughC = mix(vec3(0.066, 0.132, 0.026), vec3(0.112, 0.168, 0.040), big.a);
    roughC = mix(roughC, vec3(0.052, 0.104, 0.024), mid.g * 0.45);
    float dry = smoothstep(5.0, 10.0, sd.r + (big.a - 0.5) * 9.0) * smoothstep(0.35, 0.75, mid.a * 0.6 + big.g * 0.55);
    roughC = mix(roughC, vec3(0.235, 0.195, 0.085), dry * 0.34);
    // Links : herbe de dune blonde ; forêt : aiguilles de pin loin du jeu
    float wildness = smoothstep(4.0, 10.0, sd.r + (big.g - 0.5) * 6.0);
    vec3 duneC = mix(vec3(0.155, 0.165, 0.058), vec3(0.330, 0.270, 0.125), smoothstep(0.3, 0.7, big.a * 0.6 + mid.g * 0.5));
    vec3 strawC = mix(vec3(0.120, 0.105, 0.045), vec3(0.205, 0.125, 0.062), mid.a);
    roughC = mix(roughC, mix(strawC, duneC, uLinks), wildness * mix(0.72, 0.95, uLinks));
    roughC *= 0.45 + 1.15 * blade;

    // Bandes de tonte
    float w1 = fwidth(vLane) * 1.2;
    float lane = smoothstep(-w1 - 0.06, w1 + 0.06, cos(vLane * 0.72));
    vec3 fairC = mix(vec3(0.066, 0.158, 0.027), vec3(0.094, 0.205, 0.040), lane);
    fairC = mix(fairC, fairC * vec3(1.42, 1.08, 1.25), uLinks); // fétuque plus sèche
    fairC *= (0.60 + 0.95 * blade) * (0.86 + 0.22 * big.a + 0.12 * (mid.r - 0.4) + 0.10 * mid.g);
    vec3 semiC = vec3(0.060, 0.130, 0.025) * (0.60 + 0.85 * blade) * (0.88 + 0.26 * big.a);
    vec2 gq = vec2(gp.x + gp.y, gp.x - gp.y) * 0.7071;
    float cut = smoothstep(-0.16, 0.16, sin(gq.x * 2.4)) * 0.5 + smoothstep(-0.16, 0.16, sin(gq.y * 2.4)) * 0.5;
    vec3 greenC = mix(vec3(0.090, 0.212, 0.050), vec3(0.116, 0.250, 0.062), cut);
    greenC *= 0.93 + 0.14 * mix(fine.g, 0.5, smoothstep(10.0, 40.0, gDist));
    vec3 sandC = mix(vec3(0.74, 0.69, 0.59), vec3(0.62, 0.510, 0.345), uLinks) * (0.80 + 0.30 * mix(fine.b, 0.6, smoothstep(8.0, 38.0, gDist))) * (0.92 + 0.14 * mid.a);

    float aa = clamp(gDist * 0.0035, 0.03, 0.6);
    vec3 ground = roughC;
    ground = mix(semiC, ground, smoothstep(-aa, aa + 0.5, min(sd.r - 3.5, sd.g - 5.0) + ragged * 2.0));
    ground = mix(fairC, ground, smoothstep(-aa, aa, min(sd.r, sd.a) + ragged * 0.25));
    ground = mix(fairC * 1.03, ground, smoothstep(-aa, aa, sd.g - 1.6));
    ground = mix(greenC, ground, smoothstep(-aa, aa, sd.g));
    ground *= mix(0.55, 1.0, smoothstep(0.0, 0.55, abs(sd.b) + step(sd.b, 0.0)));
    ground = mix(sandC, ground, smoothstep(-aa, aa, sd.b + ragged * 0.12));

    // Falaises et talus trop raides : la roche affleure en strates
    float strata = 0.72 + 0.5 * texture2D(uDetail, vec2(gp.x + gp.y, vGround.y * 3.0) * 0.09).g;
    vec3 rockC = mix(vec3(0.330, 0.290, 0.235), vec3(0.560, 0.500, 0.410), mid.a) * strata * mix(0.5, 1.0, uLinks);
    float rock = smoothstep(0.80, 0.62, vSteep + (mid.g - 0.5) * 0.12) * step(0.4, sd.b);
    ground = mix(ground, rockC, rock);

    // Berges : terre humide puis fond sombre ; sable mouillé sur la plage
    float dryRock = rock * uLinks * smoothstep(0.4, 2.2, vGround.y + mid.g); // une falaise n'est mouillée qu'à son pied
    float bank = smoothstep(0.9, 0.1, vWater + ragged) * (1.0 - dryRock);
    ground = mix(ground, mix(vec3(0.075, 0.062, 0.036), vec3(0.44, 0.355, 0.235), uBeach) * (0.7 + 0.6 * fine.g), bank);
    ground *= mix(1.0, mix(0.35, 0.65, uBeach), smoothstep(0.0, -3.0, vWater) * (1.0 - dryRock));
    diffuseColor.rgb = ground;
`;

function groundMaterial(uniforms, outer) {
    const material = new THREE.MeshStandardMaterial({
        roughness: 0.93,
        metalness: 0,
        envMapIntensity: 0.35
    });
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>
                attribute float lane; attribute float water;
                varying vec3 vGround; varying float vLane; varying float vWater; varying float vSteep;`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
                vGround = position; vLane = lane; vWater = water; vSteep = normal.y;`);
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
                uniform sampler2D uDistances, uDetail, uShade, uAO;
                uniform vec2 uOrigin, uSize;
                uniform vec4 uShadeRect, uAORect;
                uniform float uLinks, uBeach, uAOStrength;
                varying vec3 vGround; varying float vLane; varying float vWater; varying float vSteep;`)
            .replace('#include <map_fragment>', (outer ? `
                vec2 inside = min(vGround.xz - uOrigin, uOrigin + uSize - 1.0 - vGround.xz);
                if (min(inside.x, inside.y) > 0.5) discard;` : '') + COLOR_GLSL)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                float groundRoughness = texture2D(uDetail, vGround.xz * 0.19).g;
                roughnessFactor = clamp(roughnessFactor + (groundRoughness - 0.5) * 0.18, 0.0, 1.0);`)
            .replace('#include <lights_fragment_end>', outer ? '#include <lights_fragment_end>' : `#include <lights_fragment_end>
                vec2 shadeUv = (vGround.xz - uShadeRect.xy) / uShadeRect.zw;
                reflectedLight.directDiffuse *= 1.0 - texture2D(uShade, vec2(shadeUv.x, 1.0 - shadeUv.y)).a;`)
            .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                vec2 aoUv = (vGround.xz - uAORect.xy) / uAORect.zw;
                float ambient = texture2D(uAO, aoUv).r;
                reflectedLight.indirectDiffuse *= mix(1.0, ambient, uAOStrength);
                reflectedLight.indirectSpecular *= mix(1.0, ambient, uAOStrength);`);
    };
    material.customProgramCacheKey = () => `ground-${outer}`;
    return material;
}

export class Terrain {
    constructor(field, shade) {
        this.group = new THREE.Group();
        this.distances = distanceTexture(field);
        const uniforms = {
            uDistances: { value: this.distances },
            uDetail: { value: groundDetail() },
            ...shade.uniforms,
            // Les links et le sawgrass partagent l'herbe sèche et les teintes de sable.
            uLinks: { value: field.links || field.sawgrass ? 1 : 0 },
            uBeach: { value: field.hole.beach ? 1 : 0 },
            uOrigin: { value: new THREE.Vector2(field.x0, field.z0) },
            uSize: { value: new THREE.Vector2(field.nx, field.nz) }
        };
        this.materials = [groundMaterial(uniforms, false), groundMaterial(uniforms, true)];
        this.geometries = [];
        this.#buildHole(field);
        this.#buildSurroundings(field);
    }

    #buildHole(field) {
        const { nx, nz, x0, z0, height } = field;
        const count = nx * nz;
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        for (let j = 0, i = 0; j < nz; j++) {
            const z = z0 + j;
            for (let k = 0; k < nx; k++, i++) {
                position[i * 3] = x0 + k;
                position[i * 3 + 1] = height[i];
                position[i * 3 + 2] = z;
                const gx = (height[k < nx - 1 ? i + 1 : i] - height[k > 0 ? i - 1 : i]) / 2;
                const gz = (height[j < nz - 1 ? i + nx : i] - height[j > 0 ? i - nx : i]) / 2;
                const len = Math.hypot(gx, 1, gz);
                normal[i * 3] = -gx / len;
                normal[i * 3 + 1] = 1 / len;
                normal[i * 3 + 2] = -gz / len;
            }
        }
        const attributes = {
            position: new THREE.BufferAttribute(position, 3),
            normal: new THREE.BufferAttribute(normal, 3),
            lane: new THREE.BufferAttribute(field.lateral, 1),
            water: new THREE.BufferAttribute(field.sdWater.map((v) => Math.min(v, 30)), 1)
        };

        // Dalles partageant les mêmes sommets : la carte graphique ne traite que ce qui est visible
        for (let j0 = 0; j0 < nz - 1; j0 += CHUNK) {
            for (let k0 = 0; k0 < nx - 1; k0 += CHUNK) {
                const j1 = Math.min(nz - 1, j0 + CHUNK), k1 = Math.min(nx - 1, k0 + CHUNK);
                const index = new Uint32Array((j1 - j0) * (k1 - k0) * 6);
                let q = 0, low = Infinity, high = -Infinity;
                for (let j = j0; j < j1; j++) {
                    for (let k = k0; k < k1; k++) {
                        const a = j * nx + k, b = a + 1, c = a + nx, d = c + 1;
                        index[q++] = a; index[q++] = c; index[q++] = b;
                        index[q++] = b; index[q++] = c; index[q++] = d;
                        low = Math.min(low, height[a]);
                        high = Math.max(high, height[a]);
                    }
                }
                const geometry = new THREE.BufferGeometry();
                for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute);
                geometry.setIndex(new THREE.BufferAttribute(index, 1));
                const center = new THREE.Vector3(x0 + (k0 + k1) / 2, (low + high) / 2, z0 + (j0 + j1) / 2);
                geometry.boundingSphere = new THREE.Sphere(center, Math.hypot(k1 - k0, j1 - j0, high - low) / 2 + 1);
                const mesh = new THREE.Mesh(geometry, this.materials[0]);
                mesh.matrixAutoUpdate = false;
                this.geometries.push(geometry);
                this.group.add(mesh);
            }
        }
    }

    #buildSurroundings(field) {
        const reach = 900;
        const minX = field.x0 - reach, maxX = field.x0 + field.nx + reach;
        const minZ = field.z0 - reach, maxZ = field.z0 + field.nz + reach * 0.5;
        // Pas serré près du trou, large au loin
        const axis = (from, to, a, b) => {
            const out = [];
            for (let v = a; v > from; v -= 6 + (a - v) * 0.11) out.unshift(v);
            for (let v = a + 6; v < b; v += 6) out.push(v);
            for (let v = b; v < to; v += 6 + (v - b) * 0.11) out.push(v);
            return out;
        };
        const xs = axis(minX, maxX, field.x0, field.x0 + field.nx - 1);
        const zs = axis(minZ, maxZ, field.z0, field.z0 + field.nz - 1);
        const position = [], lane = [], water = [], index = [];
        const spot = {};
        for (const z of zs) {
            for (const x of xs) {
                position.push(x, field.farHeight(x, z, spot) - 0.12, z);
                lane.push(0);
                water.push(Math.min(30, spot.water));
            }
        }
        const nx = xs.length;
        for (let j = 0; j < zs.length - 1; j++) {
            for (let k = 0; k < nx - 1; k++) {
                const inX = xs[k] > field.x0 + 8 && xs[k + 1] < field.x0 + field.nx - 8;
                const inZ = zs[j] > field.z0 + 8 && zs[j + 1] < field.z0 + field.nz - 8;
                if (inX && inZ) continue;
                const a = j * nx + k;
                index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
        geometry.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 1));
        geometry.setAttribute('water', new THREE.Float32BufferAttribute(water, 1));
        geometry.setIndex(index);
        geometry.computeVertexNormals();
        this.geometries.push(geometry);
        this.group.add(new THREE.Mesh(geometry, this.materials[1]));
    }

    dispose() {
        this.geometries.forEach((g) => g.dispose());
        this.materials.forEach((m) => m.dispose());
        this.distances.dispose();
    }
}
