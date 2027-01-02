/**
 * Champ d'un trou : relief et nature du sol sur une grille d'un mètre.
 *
 * Le rendu et la physique lisent les mêmes grilles : la balle roule exactement sur
 * le terrain affiché. Aucune dépendance à Three.js, donc testable seul.
 *
 * Les contours sont des distances signées en mètres (négatif = à l'intérieur).
 */
import { clamp, lerp, makeNoise, makeRng, smoothstep } from './noise.js';
import { Curve, Path, makeBlob, profile } from './path.js';
import { GreenMatrix } from './matrices/greenMatrix.js';

export const CELL = 1;
export const SEA_LEVEL = 0;
const MARGIN_SIDE = 88;
const MARGIN_BACK = 45;
const MARGIN_END = 80;
const OUT_OF_BOUNDS = 14; // bande hors limites au bord de la grille
const FAR = 999;
const BEACH = 13; // largeur de sable
const SHORE = 6; // trous en îles : mètres de rough entre le fairway et l'eau
const PIN_SLOPE_LIMIT = 0.08;
const PIN_FLAT_RADIUS = 1.5;
const PIN_BLEND_RADIUS = 3;

const LOW_SIDE = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] };

/** Caractère du terrain : ondulation du fairway, relief alentour, petites bosses, dunes, collines au loin. */
const LANDS = {
    forest: { roll: 2.3, wild: 9, fine: 0.32, rise: 5, dunes: 0, horizon: [16, 46] },
    links: { roll: 1.5, wild: 3.2, fine: 0.5, rise: 0, dunes: 8.5, horizon: [4, 20] },
    lagoon: { roll: 0.9, wild: 4.5, fine: 0.3, rise: 3, dunes: 0, horizon: [8, 26], trees: 0.6 }, // trees : densité des bois
    sawgrass: { roll: 0.65, wild: 2.8, fine: 0.22, rise: 1.2, dunes: 0, horizon: [3, 12], trees: 0.12 }
};

export class HoleField {
    constructor(hole) {
        this.hole = hole;
        this.links = hole.land === 'links';
        this.sawgrass = hole.land === 'sawgrass';
        this.land = LANDS[hole.land];
        this.seed = hole.seed ?? hole.n; // tirages du relief, des arbres et du ciel
        this.shore = hole.islands ? hole.shore ?? SHORE : null;
        const rng = makeRng(this.seed * 7919);
        this.noise = makeNoise(this.seed * 104729);

        const { length } = hole;
        const path = this.path = new Path(hole);
        this.length = length;
        this.halfAt = profile(hole.width ?? [[0, hole.par === 3 ? 9 : 15]]);
        this.tiltAt = profile(hole.tilt ?? [[0, 0]]);

        const end = path.at(length);
        this.tee = { x: 0, z: 0 };
        
        // Green : utilise la matrice si disponible, sinon format legacy
        const legacyGreen = hole.green || {};
        const greenHeading = end.heading + (hole.greenMatrix?.turn ?? legacyGreen.turn ?? 0) * Math.PI / 180;
        if (hole.greenMatrix) {
            this.greenMatrix = new GreenMatrix(hole.greenMatrix, end, greenHeading, rng);
            this.green = this.greenMatrix; // compatibilité
        } else {
            // Format legacy : conversion automatique
            // Si hole.green est undefined, on passe un objet vide avec des valeurs par défaut
            const greenDef = hole.green || { w: 30, d: 27, tiers: 1, slope: 2.5, dir: 'front' };
            this.greenMatrix = new GreenMatrix(greenDef, end, greenHeading, rng);
            this.green = this.greenMatrix;
        }
        const pin = this.green.world(...(hole.pin || [0, 0]));
        this.pin = { x: pin.x, z: pin.z };

        this.#layWater(hole, rng);
        this.#digBunkers(hole, rng);
        this.knolls = (hole.knolls ?? []).map(([s, off, w, d, h]) => ({ ...path.at(s, off), w, d, h }));

        // --- Fairways : la ligne de jeu, et des routes secondaires ---
        // Estimation de la profondeur du green pour le calcul des fairways
        const greenDepth = this.greenMatrix?.matrix?.shape?.params?.d 
            || this.greenMatrix?.matrix?.shape?.contour?.reduce((max, p) => Math.max(max, p.radius), 0) * 2
            || legacyGreen.d || 27;
        this.fairwayStart = hole.from ?? (hole.par === 3 ? length - greenDepth / 2 - 22 : 105);
        this.fairwayEnd = length - greenDepth * 0.3;
        this.firstTarget = Math.min(this.fairwayStart, length - greenDepth / 2 - 8); // là où commence la première île
        this.routes = (hole.routes ?? []).map(({ line, half }) => ({ curve: this.#curve(line), half }));

        // --- Grilles ---
        const xs = [...path.x], zs = [...path.z];
        this.x0 = Math.floor(Math.min(...xs) - MARGIN_SIDE);
        this.z0 = Math.floor(Math.min(...zs) - MARGIN_END);
        this.nx = Math.ceil(Math.max(...xs) + MARGIN_SIDE) - this.x0 + 1;
        this.nz = Math.ceil(Math.max(...zs) + MARGIN_BACK) - this.z0 + 1;

        this.near = {}; // dernière projection sur la ligne de jeu
        this.greenY = path.project(end.x, end.z, this.near).y + 0.7;
        this.teeY = path.project(0, 0, this.near).y + 0.9;
        this.#fillGrids();

        this.pin.y = this.heightAt(this.pin.x, this.pin.z);
        this.#levelPin();
        this.tee.y = this.heightAt(0, 0);
    }

    #curve(points, extend) {
        return new Curve(points.map(([s, off]) => this.path.at(s, off)), extend);
    }

    /** Lacs, ruisseaux et mer. Chaque plan d'eau a son niveau et la largeur de ses berges. */
    #layWater(hole, rng) {
        const { path, length } = this;
        this.lakes = (hole.water ?? []).map(([s, off, w, d]) => {
            const lake = makeBlob(path.at(s, off), w, d, rng, 0.08);
            let low = Infinity;
            for (let k = -d / 2; k <= d / 2; k += 10) low = Math.min(low, path.at(clamp(s + k, 0, length)).y);
            const r = lake.reach + 5;
            return Object.assign(lake, { level: hole.waterLevel ?? low - 1.1, bank: hole.islands ? 9 : 24, box: { x0: lake.x - r, x1: lake.x + r, z0: lake.z - r, z1: lake.z + r } });
        });
        for (const { line, width } of hole.creeks ?? []) {
            const bed = this.#curve(line);
            const low = Math.min(...line.map(([s]) => path.at(clamp(s, 0, length)).y));
            this.lakes.push({
                box: bed.box, level: hole.waterLevel ?? low - 1.3, bank: 11,
                sd: (x, z) => (bed.isFar(x, z, 40) ? FAR : bed.distance(x, z) - width / 2)
            });
        }
        this.coast = hole.coast ? this.#curve(hole.coast, 4000) : null;
    }

    #digBunkers(hole, rng) {
        this.bunkers = hole.bunkers.map(([s, off, w, d]) => {
            let place = this.path.at(s, off);
            // Un bunker de green est repoussé juste au bord de la surface de putt
            const local = this.green.local(place.x, place.z);
            const greenside = Math.hypot(local.x, local.z) < 36;
            if (greenside) {
                const angle = Math.atan2(local.z, local.x);
                const own = 1 / Math.hypot(Math.cos(angle) / (w / 2), Math.sin(angle) / (d / 2));
                const away = this.green.radius(angle) + own + (this.links ? 1.6 : 2.2);
                place = this.green.world(Math.cos(angle) * away, Math.sin(angle) * away);
            }
            const pot = w < 8.5; // petit et profond, à la façon des links
            return Object.assign(makeBlob(place, w, d, rng, pot ? 0.05 : 0.17), {
                depth: pot ? 1.45 : greenside ? 1.3 : 1.1, wall: pot ? 1.8 : 2.6
            });
        });
    }

    #fillGrids() {
        const count = this.nx * this.nz;
        for (const name of ['height', 'lateral', 'sdFairway', 'sdGreen', 'sdBunker', 'sdTee', 'sdWater']) this[name] = new Float32Array(count);
        const s = {};
        for (let j = 0, i = 0; j < this.nz; j++) {
            for (let k = 0; k < this.nx; k++, i++) {
                this.height[i] = this.farHeight(this.x0 + k, this.z0 + j, s);
                this.lateral[i] = this.near.lateral;
                this.sdFairway[i] = s.fairway;
                this.sdGreen[i] = s.green;
                this.sdBunker[i] = Math.min(s.bunker, s.beach);
                this.sdTee[i] = s.tee;
                this.sdWater[i] = s.water;
            }
        }
    }

    /** Distance à la mer, négative au large. */
    #seaDistance(x, z, s) {
        if (!this.coast) return FAR;
        const sd = this.coast.signed(x, z) + this.noise(x / 13, z / 13) * 2.4 + this.noise(x / 41, z / 41) * 4;
        return Math.max(sd, 4.5 - s.green, 7 - s.tee, this.#landReach(x, z, s));
    }

    /** Trous en îles : le fairway et les bunkers gardent une bande de terre, l'eau prend le reste. */
    #landReach(x, z, s) {
        if (this.shore === null) return -FAR;
        let reach = this.shore + this.noise(x / 13, z / 13) * 1.2 - s.fairway;
        for (const bunker of this.bunkers) reach = Math.max(reach, 4 - bunker.sd(x, z));
        return reach;
    }

    /** Distances du point (x, z) à chaque contour, rangées dans `s`. */
    #contours(x, z, s) {
        const { noise, near } = this;
        const { along, lateral } = this.path.project(x, z, near);
        s.green = this.green.sd(x, z);
        s.tee = Math.max(Math.abs(lateral) - 4.5, Math.abs(along - 1) - 7);

        // Fairway aux bouts arrondis, éventuellement interrompu
        const half = this.halfAt(near.s) * (1 + 0.18 * noise(along / 48, 3.7)) + noise(x / 9, z / 9) * 0.5;
        const before = this.fairwayStart - along, after = along - this.fairwayEnd;
        const side = Math.abs(lateral) - half;
        const cap = Math.max(before, after) + half * 0.8;
        s.fairway = cap > 0 && side > -half * 0.8
            ? Math.hypot(Math.max(cap, 0), Math.max(side + half * 0.8, 0)) - half * 0.8
            : Math.max(side, cap - half * 0.8);
        for (const [a, b] of this.hole.gaps ?? []) {
            s.fairway = Math.max(s.fairway, Math.min(along - a, b - along) + noise(x / 12, z / 12) * 2);
        }
        for (const route of this.routes) {
            if (route.curve.isFar(x, z, 60)) continue;
            s.fairway = Math.min(s.fairway, route.curve.distance(x, z) - route.half * (1 + 0.25 * noise(x / 30, z / 30)));
        }

        // Eau : jamais sur le green ni le départ ; elle coupe le fairway
        s.sea = this.#seaDistance(x, z, s);
        s.lake = null;
        s.lakeDistance = FAR;
        const land = this.lakes.length ? this.#landReach(x, z, s) : -FAR;
        for (const lake of this.lakes) {
            const wobble = lake.bank > 15 ? noise(x / 16, z / 16) * 2.2 : noise(x / 10, z / 10) * 0.7;
            const sd = Math.max(lake.sd(x, z) + wobble, 4.5 - s.green, 9 - s.tee, land);
            if (sd < s.lakeDistance) {
                s.lakeDistance = sd;
                s.lake = lake;
            }
        }
        s.water = Math.min(s.sea, s.lakeDistance);
        s.fairway = Math.max(s.fairway, 3 - s.lakeDistance, 5 - s.sea);

        s.beach = FAR;
        if (this.hole.beach) {
            s.beach = Math.max(s.sea - BEACH - noise(x / 17, z / 17) * 5, 3 - s.green);
            s.fairway = Math.max(s.fairway, 3 - s.beach);
        }

        s.bunker = FAR;
        s.pit = null;
        for (const bunker of this.bunkers) {
            if (Math.abs(x - bunker.x) > bunker.reach + 8 || Math.abs(z - bunker.z) > bunker.reach + 8) continue;
            const sd = Math.max(bunker.sd(x, z), 1.2 - s.green, 3 - s.water);
            if (sd < s.bunker) {
                s.bunker = sd;
                s.pit = bunker;
            }
        }
    }

    /** Relief analytique, valable aussi très loin du trou (décor d'horizon). Remplit `s` avec les contours. */
    farHeight(x, z, s = {}) {
        const { noise, near, land, hole } = this;
        this.#contours(x, z, s);
        // Distance au jeu : une route secondaire est aussi calme que la ligne principale
        const off = Math.min(near.off, Math.max(0, s.fairway + 14));

        const wild = smoothstep(14, 60, off);
        let h = near.y;
        h += noise.fbm(x / 70, z / 70, 3) * lerp(land.roll, land.wild, wild);
        h += noise(x / 24, z / 24) * lerp(land.fine, 1, wild);
        h += land.rise * smoothstep(24, 95, off);
        h -= this.tiltAt(near.s) / 100 * clamp(near.lateral, -34, 34) * (1 - smoothstep(30, 56, near.off));
        const mound = Math.max(0, noise(x / 30 + 40, z / 38));
        h += mound * mound * 6 * smoothstep(16, 32, off) * (1 - smoothstep(75, 140, off));
        if (land.dunes) {
            const crest = 1 - Math.abs(noise(x / 44 + 7, z / 52));
            h += land.dunes * crest ** 4 * (0.55 + 0.45 * noise(x / 90, z / 90))
                * smoothstep(3, 24, s.fairway) * smoothstep(6, 26, s.green) * smoothstep(5, 24, s.tee)
                * smoothstep(8, 32, near.off) * smoothstep(8, 70, s.sea); // vue ouverte dans l'axe du trou et vers la mer
        }
        for (const k of this.knolls) {
            const dx = x - k.x, dz = z - k.z, sin = Math.sin(k.heading), cos = Math.cos(k.heading);
            const across = (dx * cos + dz * sin) / k.w, deep = (dx * sin - dz * cos) / k.d;
            h += k.h * Math.exp(-2.8 * (across * across + deep * deep));
        }
        // Cuvette autour du green (depuis la matrice si disponible)
        const bowlHeight = this.greenMatrix?.matrix?.elevation?.bowl?.height || hole.green?.bowl;
        if (bowlHeight) h += bowlHeight * smoothstep(3, 17, s.green) * (1 - smoothstep(20, 46, s.green));

        // Au loin, les collines d'horizon ; elles s'effacent vers la mer
        const horizon = smoothstep(120, 620, near.off) * (this.coast ? smoothstep(60, 420, s.sea) : 1);
        if (horizon > 0) h += horizon * (land.horizon[0] + land.horizon[1] * (0.5 + noise.fbm(x / 420, z / 420, 3)));

        // Départ : plateau tondu
        h = lerp(this.teeY, h, smoothstep(0.5, 11, s.tee));

        if (hole.beach && s.sea < 46) h = lerp(SEA_LEVEL + 0.5, h, smoothstep(4, 46, s.sea));

        // Lac ou ruisseau : berges douces puis cuvette
        if (s.lake && s.lakeDistance < s.lake.bank) {
            const { level, bank } = s.lake, sd = s.lakeDistance;
            h = sd > 0
                ? lerp(level, h, smoothstep(0, bank, sd) * 0.75 + 0.25 * sd / bank)
                : level - Math.min(2.2, -sd * 0.34);
        }

        // Green : pente générale, plateaux et légers mouvements
        if (s.green < 14) h = lerp(this.#greenHeight(x, z), h, smoothstep(1.5, 13, s.green));

        // Îles : la rive tombe à pic, même au ras du green
        if (this.shore !== null && s.lakeDistance < 0) h = Math.min(h, s.lake.level - Math.min(2.2, 0.3 - s.lakeDistance * 0.8));

        // Bunker : lèvre relevée et fond creusé
        if (s.bunker < 3) {
            const { depth, wall } = s.pit;
            h += 0.22 * smoothstep(3, 0.6, s.bunker) * (s.green < 2.5 ? 0.4 : 1);
            h -= (depth + 0.22) * smoothstep(0.1, -wall, s.bunker);
        }

        // Côte : falaise franche, ou plage qui glisse sous l'eau
        if (s.sea < 0.2) {
            h = hole.beach
                ? SEA_LEVEL + 0.5 + Math.max(-7, s.sea * 0.14)
                : lerp(SEA_LEVEL - 1.2 - Math.min(7, Math.max(0, -s.sea) * 0.16), h, smoothstep(-3.8, 0.2, s.sea));
        }
        return h;
    }

    #levelPin() {
        const gradient = this.gradientAt(this.pin.x, this.pin.z);
        if (Math.hypot(gradient.x, gradient.z) < PIN_SLOPE_LIMIT) return;
        const y = this.pin.y;
        for (let j = 0; j < this.nz; j++) {
            const z = this.z0 + j;
            for (let i = 0; i < this.nx; i++) {
                const index = j * this.nx + i;
                const distance = Math.hypot(this.x0 + i - this.pin.x, z - this.pin.z);
                if (distance >= PIN_BLEND_RADIUS || this.sdWater[index] < 0 || this.sdBunker[index] < 0 || this.sdGreen[index] > 2) continue;
                this.height[index] = lerp(y, this.height[index], smoothstep(PIN_FLAT_RADIUS, PIN_BLEND_RADIUS, distance));
            }
        }
        this.pin.y = this.heightAt(this.pin.x, this.pin.z);
    }

    #greenHeight(x, z) {
        // Utilise la matrice green pour le relief détaillé
        if (this.greenMatrix) {
            return this.greenMatrix.heightAt(x, z, this.greenY);
        }
        // Fallback de sécurité : green plat
        return this.greenY;
    }

    // --- Lectures ---
    #sample(grid, x, z) {
        const fx = clamp(x - this.x0, 0, this.nx - 1.001), fz = clamp(z - this.z0, 0, this.nz - 1.001);
        const k = fx | 0, j = fz | 0;
        const u = fx - k, v = fz - j;
        const i = j * this.nx + k;
        return (grid[i] * (1 - u) + grid[i + 1] * u) * (1 - v)
            + (grid[i + this.nx] * (1 - u) + grid[i + this.nx + 1] * u) * v;
    }

    heightAt(x, z) { return this.#sample(this.height, x, z); }

    /** Pente du sol : dérivées de la hauteur selon x et z. */
    gradientAt(x, z, d = 0.6) {
        return {
            x: (this.heightAt(x + d, z) - this.heightAt(x - d, z)) / (2 * d),
            z: (this.heightAt(x, z + d) - this.heightAt(x, z - d)) / (2 * d)
        };
    }

    greenDistance(x, z) { return this.#sample(this.sdGreen, x, z); }
    fairwayDistance(x, z) { return this.#sample(this.sdFairway, x, z); }
    bunkerDistance(x, z) { return this.#sample(this.sdBunker, x, z); }
    waterDistance(x, z) { return this.#sample(this.sdWater, x, z); }
    teeDistance(x, z) { return this.#sample(this.sdTee, x, z); }

    /** Position le long du trou : { s, lateral, off, y }. */
    progress(x, z) { return this.path.project(x, z, {}); }

    waterLevelAt(x, z) {
        let level = SEA_LEVEL, best = this.coast ? this.coast.signed(x, z) : Infinity;
        for (const lake of this.lakes) {
            const sd = lake.sd(x, z);
            if (sd < best) {
                best = sd;
                level = lake.level;
            }
        }
        return level;
    }

    isOut(x, z) {
        const m = OUT_OF_BOUNDS;
        return x < this.x0 + m || z < this.z0 + m || x > this.x0 + this.nx - m || z > this.z0 + this.nz - m;
    }

    /** Nature du sol sous un point. */
    surfaceAt(x, z) {
        if (this.waterDistance(x, z) < 0) return 'water'; // la mer continue au-delà de la grille
        if (this.isOut(x, z)) return 'out';
        if (this.bunkerDistance(x, z) < 0) return 'bunker';
        const green = this.greenDistance(x, z);
        if (green < 0) return 'green';
        if (green < 1.6) return 'fringe';
        if (this.teeDistance(x, z) < 0) return 'tee';
        const fairway = this.fairwayDistance(x, z);
        if (fairway < 0) return 'fairway';
        if (fairway < 3.5 || green < 5) return 'semi';
        return fairway < 22 ? 'rough' : 'deep';
    }
}
