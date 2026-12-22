/**
 * Champ d'un trou : relief et nature du sol sur une grille d'un mètre.
 *
 * Le rendu et la physique lisent les mêmes grilles : la balle roule exactement sur
 * le terrain affiché. Aucune dépendance à Three.js, donc testable seul.
 *
 * Les contours sont des distances signées en mètres (négatif = à l'intérieur).
 */
import { clamp, lerp, makeNoise, makeRng, smoothstep } from './noise.js';

export const CELL = 1;
const MARGIN_SIDE = 95;
const MARGIN_BACK = 45;
const MARGIN_END = 80;
const OUT_OF_BOUNDS = 14; // bande hors limites au bord de la grille
const FAR = 999;

/** Contour organique : ellipse déformée par quelques lobes. */
function makeBlob(x, z, w, d, rng, lobes) {
    const waves = Array.from({ length: 3 }, (_, i) => ({
        k: i + 2,
        amp: lobes * (0.5 + rng() * 0.6) / (i + 1),
        phase: rng() * Math.PI * 2
    }));
    const rx = w / 2, rz = d / 2;
    const radius = (angle) => {
        const c = Math.cos(angle) / rx, s = Math.sin(angle) / rz;
        let r = 1 / Math.sqrt(c * c + s * s);
        for (const { k, amp, phase } of waves) r *= 1 + amp * Math.sin(k * angle + phase);
        return r;
    };
    const reach = Math.max(rx, rz) * (1 + lobes * 2);
    return {
        x, z, radius, reach,
        sd: (px, pz) => {
            const dx = px - x, dz = pz - z;
            const dist = Math.hypot(dx, dz);
            return dist < 1e-6 ? -Math.min(rx, rz) : dist - radius(Math.atan2(dz, dx));
        }
    };
}

/** Courbe lisse passant par les points de la ligne de jeu (Hermite, x et altitude selon z). */
function makeCenterline(points) {
    const n = points.length;
    const slope = (i, k) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
        return (b[k] - a[k]) / (b[2] - a[2]);
    };
    const at = (z, k) => {
        let i = 0;
        while (i < n - 2 && z < points[i + 1][2]) i++;
        const a = points[i], b = points[i + 1];
        const h = b[2] - a[2];
        const t = clamp((z - a[2]) / h, 0, 1);
        const t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * slope(i, k)
            + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * h * slope(i + 1, k);
    };
    return { x: (z) => at(z, 0), y: (z) => at(z, 1) };
}

const LOW_SIDE = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] };

export class HoleField {
    constructor(hole) {
        this.hole = hole;
        const rng = makeRng(hole.n * 7919);
        this.noise = makeNoise(hole.n * 104729);

        // --- Tracé, avec dogleg accentué : tout le trou se décale ensemble ---
        const raw = makeCenterline(hole.line);
        const shift = (z) => (hole.bend - 1) * raw.x(z);
        this.line = makeCenterline(hole.line.map(([x, y, z]) => [x + shift(z), y, z]));
        this.length = hole.length;

        const end = hole.line[hole.line.length - 1];
        const gx = end[0] + shift(end[2]), gz = end[2];
        this.tee = { x: 0, z: 0 };
        this.green = makeBlob(gx, gz, hole.green.w, hole.green.d, rng, 0.07);
        this.pin = { x: gx + hole.pin[0], z: gz + hole.pin[1] };

        this.lakes = hole.water.map(([x, z, w, d]) => {
            const lake = makeBlob(x + shift(z), z, w, d, rng, 0.08);
            let low = Infinity;
            for (let k = -d / 2; k <= d / 2; k += 10) low = Math.min(low, this.line.y(clamp(z + k, end[2], 0)));
            lake.level = low - 0.9;
            lake.half = [w * 0.62 + 6, d * 0.62 + 6];
            return lake;
        });

        this.bunkers = hole.bunkers.map(([x, z, w, d]) => {
            let bx = x + shift(z), bz = z;
            // Un bunker de green est repoussé juste au bord de la surface de putt
            const dx = bx - gx, dz = bz - gz, dist = Math.hypot(dx, dz) || 1;
            if (dist < 36) {
                const angle = Math.atan2(dz, dx);
                const own = 1 / Math.hypot(Math.cos(angle) / (w / 2), Math.sin(angle) / (d / 2));
                const away = this.green.radius(angle) + own + 2.2;
                bx = gx + Math.cos(angle) * away;
                bz = gz + Math.sin(angle) * away;
            }
            const bunker = makeBlob(bx, bz, w, d, rng, 0.13);
            bunker.depth = dist < 36 ? 1.25 : 0.95;
            return bunker;
        });

        // --- Fairway ---
        this.fairwayStart = hole.par === 3 ? hole.length - hole.green.d / 2 - 26 : 105;
        this.fairwayEnd = hole.length - hole.green.d * 0.3;
        this.fairwayHalf = hole.par === 3 ? 9 : hole.fairway * 0.56;

        // --- Grilles ---
        let minX = Infinity, maxX = -Infinity;
        for (let z = 0; z >= gz; z -= 10) {
            const x = this.line.x(z);
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
        }
        this.x0 = Math.floor(minX - MARGIN_SIDE);
        this.z0 = Math.floor(gz - MARGIN_END);
        this.nx = Math.ceil(maxX + MARGIN_SIDE) - this.x0 + 1;
        this.nz = MARGIN_BACK - this.z0 + 1;

        this.greenY = this.line.y(gz) + 0.7;
        this.teeY = this.line.y(0) + 0.9;
        this.#fillGrids();

        this.pin.y = this.heightAt(this.pin.x, this.pin.z);
        this.tee.y = this.heightAt(0, 0);
    }

    #fillGrids() {
        const count = this.nx * this.nz;
        this.height = new Float32Array(count);
        this.sdFairway = new Float32Array(count);
        this.sdGreen = new Float32Array(count);
        this.sdBunker = new Float32Array(count);
        this.sdTee = new Float32Array(count);
        this.sdWater = new Float32Array(count);
        const s = {};
        for (let j = 0, i = 0; j < this.nz; j++) {
            for (let k = 0; k < this.nx; k++, i++) {
                this.height[i] = this.#compute(this.x0 + k, this.z0 + j, s);
                this.sdFairway[i] = s.fairway;
                this.sdGreen[i] = s.green;
                this.sdBunker[i] = s.bunker;
                this.sdTee[i] = s.tee;
                this.sdWater[i] = s.water;
            }
        }
    }

    /** Relief analytique, valable aussi très loin du trou (décor d'horizon). */
    farHeight(x, z) {
        return this.#compute(x, z, {});
    }

    #compute(x, z, s) {
        const { noise } = this;
        const zc = clamp(z, -this.length, 0);
        const lateral = x - this.line.x(zc);
        const past = Math.abs(z - zc);
        const along = -z;
        const off = Math.hypot(lateral, past);

        // --- Contours ---
        const half = this.fairwayHalf * (1 + 0.3 * noise(along / 48, 3.7)) + noise(x / 9, z / 9) * 0.5;
        const before = this.fairwayStart - along, after = along - this.fairwayEnd;
        const side = Math.abs(lateral) - half;
        const cap = Math.max(before, after) + half * 0.8;
        s.fairway = cap > 0 && side > -half * 0.8
            ? Math.hypot(Math.max(cap, 0), Math.max(side + half * 0.8, 0)) - half * 0.8
            : Math.max(side, cap - half * 0.8);
        s.green = this.green.sd(x, z);
        s.tee = Math.max(Math.abs(lateral) - 4.5, Math.abs(z + 1) - 7);

        s.water = FAR;
        let level = 0;
        for (const lake of this.lakes) {
            const reach = lake.reach + 40;
            if (Math.abs(x - lake.x) > reach || Math.abs(z - lake.z) > reach) continue;
            let sd = lake.sd(x, z) + noise(x / 16, z / 16) * 2.2;
            sd = Math.max(sd, 5 - s.green, 9 - s.tee);
            if (!this.hole.carry) sd = Math.max(sd, 4.5 - s.fairway);
            if (sd < s.water) {
                s.water = sd;
                level = lake.level;
            }
        }
        if (this.hole.carry) s.fairway = Math.max(s.fairway, 4.5 - s.water);

        s.bunker = FAR;
        let depth = 0;
        for (const bunker of this.bunkers) {
            if (Math.abs(x - bunker.x) > bunker.reach + 8 || Math.abs(z - bunker.z) > bunker.reach + 8) continue;
            const sd = Math.max(bunker.sd(x, z), 1.3 - s.green, 3 - s.water);
            if (sd < s.bunker) {
                s.bunker = sd;
                depth = bunker.depth;
            }
        }

        // --- Relief ---
        const wild = smoothstep(14, 60, off);
        let h = this.line.y(zc);
        h += noise.fbm(x / 70, z / 70, 3) * lerp(1.6, 7, wild);
        h += noise(x / 24, z / 24) * lerp(0.28, 0.9, wild);
        const mound = Math.max(0, noise(x / 30 + 40, z / 38));
        h += mound * mound * 6 * smoothstep(16, 32, off) * (1 - smoothstep(75, 140, off));
        // Au loin, les collines d'horizon
        const horizon = smoothstep(120, 620, off);
        if (horizon > 0) h += horizon * (16 + 46 * (0.5 + noise.fbm(x / 420, z / 420, 3)));

        // Départ : plateau tondu
        h = lerp(this.teeY, h, smoothstep(0.5, 11, s.tee));

        // Lac : berges douces puis cuvette
        if (s.water < 26) {
            h = s.water > 0
                ? lerp(level, h, smoothstep(0, 26, s.water) * 0.75 + 0.25 * clamp(s.water / 26, 0, 1))
                : level - Math.min(2.2, -s.water * 0.32);
        }

        // Green : pente générale, plateaux et légers mouvements
        if (s.green < 14) h = lerp(this.#greenHeight(x, z), h, smoothstep(1.5, 13, s.green));

        // Bunker : lèvre relevée et fond creusé
        if (s.bunker < 3) {
            h += 0.22 * smoothstep(3, 0.6, s.bunker) * (s.green < 2.5 ? 0.4 : 1);
            h -= (depth + 0.22) * smoothstep(0.1, -2.6, s.bunker);
        }
        return h;
    }

    #greenHeight(x, z) {
        const { green } = this.hole;
        const [lx, lz] = LOW_SIDE[green.dir];
        const dx = x - this.green.x, dz = z - this.green.z;
        const down = dx * lx + dz * lz; // mètres vers le côté bas
        let h = this.greenY - down * (green.slope / 100) * 0.75;
        // Plateaux : marches douces dans la profondeur
        const depth = -dz / green.d;
        const bend = this.noise(x / 14, 8.1) * 0.12;
        if (green.tiers >= 2) h += 0.32 * (smoothstep(-0.1, 0.12, depth + bend) - 0.5);
        if (green.tiers >= 3) h += 0.26 * (smoothstep(0.2, 0.38, depth - bend) - 0.5);
        return h + this.noise(x / 11, z / 11) * 0.11;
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

    waterLevelAt(x, z) {
        let best = this.lakes[0], bestSd = Infinity;
        for (const lake of this.lakes) {
            const sd = lake.sd(x, z);
            if (sd < bestSd) { bestSd = sd; best = lake; }
        }
        return best.level;
    }

    isOut(x, z) {
        const m = OUT_OF_BOUNDS;
        return x < this.x0 + m || z < this.z0 + m || x > this.x0 + this.nx - m || z > this.z0 + this.nz - m;
    }

    /** Nature du sol sous un point. */
    surfaceAt(x, z) {
        if (this.isOut(x, z)) return 'out';
        if (this.waterDistance(x, z) < 0) return 'water';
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
