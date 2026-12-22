/**
 * Géométrie d'un trou, vue de dessus : ligne de jeu courbe, contours organiques, rives.
 *
 * Tout se place le long du trou : `s` = mètres depuis le départ en suivant la ligne de jeu,
 * `off` = écart en mètres, positif vers la droite. Un cap de 0 file vers les z négatifs.
 */
import { clamp, smoothstep } from './noise.js';

const NODE = 2; // mètres entre deux nœuds de la ligne
const COARSE = 5; // un nœud sur cinq pour la recherche grossière
const BLEND = 144; // m² : lissage de l'altitude autour de la ligne

/** Courbe lisse passant par des points [s, valeur] ; constante au-delà des extrémités. */
export function profile(points) {
    const n = points.length;
    if (n === 1) return () => points[0][1];
    const slope = (i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)];
        return (b[1] - a[1]) / (b[0] - a[0]);
    };
    return (s) => {
        let i = 0;
        while (i < n - 2 && s > points[i + 1][0]) i++;
        const a = points[i], b = points[i + 1], h = b[0] - a[0];
        const t = clamp((s - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * slope(i)
            + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * slope(i + 1);
    };
}

/** Ligne de jeu : `bends` = [s, degrés (positif = droite), demi-longueur du virage]. */
export class Path {
    constructor({ length, bends = [], rise }) {
        this.length = length;
        const altitude = profile(rise);
        const count = this.count = Math.ceil(length / NODE) + 1;
        const ds = this.ds = length / (count - 1);
        this.x = new Float64Array(count);
        this.z = new Float64Array(count);
        this.y = new Float64Array(count);
        this.heading = new Float64Array(count);
        const heading = (s) => bends.reduce((sum, [at, turn, half = 40]) =>
            sum + turn * Math.PI / 180 * smoothstep(at - half, at + half, s), 0);
        for (let i = 0; i < count; i++) {
            this.y[i] = altitude(i * ds);
            this.heading[i] = heading(i * ds);
            if (i === 0) continue;
            const h = heading((i - 0.5) * ds);
            this.x[i] = this.x[i - 1] + Math.sin(h) * ds;
            this.z[i] = this.z[i - 1] - Math.cos(h) * ds;
        }
    }

    /** Point à `s` mètres du départ, décalé de `off` ; prolongé tout droit aux deux bouts. */
    at(s, off = 0) {
        const i = clamp(Math.round(s / this.ds), 0, this.count - 1);
        const heading = this.heading[i], along = s - i * this.ds;
        const sin = Math.sin(heading), cos = Math.cos(heading);
        return {
            x: this.x[i] + sin * along + cos * off,
            z: this.z[i] - cos * along + sin * off,
            y: this.y[i], heading
        };
    }

    /**
     * Position d'un point par rapport au trou, écrite dans `out` :
     * along (peut dépasser les bouts), s (borné), lateral, off (distance à la ligne), y (altitude lissée).
     */
    project(x, z, out) {
        const { x: px, z: pz, y: py, count, ds } = this;
        let best = Infinity, near = 0, sum = 0, weights = 0;
        for (let i = 0; ; i += COARSE) {
            if (i > count - 1) i = count - 1;
            const dx = x - px[i], dz = z - pz[i], d2 = dx * dx + dz * dz;
            if (d2 < best) {
                best = d2;
                near = i;
            }
            const w = 1 / ((d2 + BLEND) * (d2 + BLEND));
            sum += w * py[i];
            weights += w;
            if (i === count - 1) break;
        }
        const to = Math.min(count - 1, near + COARSE);
        for (let i = Math.max(0, near - COARSE); i <= to; i++) {
            const dx = x - px[i], dz = z - pz[i], d2 = dx * dx + dz * dz;
            if (d2 < best) {
                best = d2;
                near = i;
            }
        }
        const dx = x - px[near], dz = z - pz[near];
        const sin = Math.sin(this.heading[near]), cos = Math.cos(this.heading[near]);
        out.along = near * ds + dx * sin - dz * cos;
        out.s = clamp(out.along, 0, this.length);
        out.lateral = dx * cos + dz * sin;
        out.off = Math.hypot(out.lateral, out.along - out.s);
        out.y = sum / weights;
        return out;
    }
}

/** Contour organique : ellipse orientée, déformée par quelques lobes. */
export function makeBlob({ x, z, heading = 0 }, w, d, rng, lobes) {
    const waves = Array.from({ length: 3 }, (_, i) => ({
        k: i + 2,
        amp: lobes * (0.5 + rng() * 0.6) / (i + 1),
        phase: rng() * Math.PI * 2
    }));
    const rx = w / 2, rz = d / 2, sin = Math.sin(heading), cos = Math.cos(heading);
    const radius = (angle) => {
        const c = Math.cos(angle) / rx, s = Math.sin(angle) / rz;
        let r = 1 / Math.sqrt(c * c + s * s);
        for (const { k, amp, phase } of waves) r *= 1 + amp * Math.sin(k * angle + phase);
        return r;
    };
    /** Vers le repère du contour : x = travers, z = vers le joueur. */
    const local = (px, pz) => {
        const dx = px - x, dz = pz - z;
        return { x: dx * cos + dz * sin, z: dz * cos - dx * sin };
    };
    return {
        x, z, radius, local,
        reach: Math.max(rx, rz) * (1 + lobes * 2),
        /** Du repère du contour vers le terrain. */
        world: (lx, lz) => ({ x: x + lx * cos - lz * sin, z: z + lx * sin + lz * cos, heading }),
        sd: (px, pz) => {
            const p = local(px, pz), dist = Math.hypot(p.x, p.z);
            return dist < 1e-6 ? -Math.min(rx, rz) : dist - radius(Math.atan2(p.z, p.x));
        }
    };
}

/** Courbe ouverte passant par des points {x, z} : ruisseau, second fairway ou côte. */
export class Curve {
    /** @param extend mètres ajoutés tout droit à chaque bout */
    constructor(points, extend = 0) {
        const out = [];
        for (let i = 0; i < points.length - 1; i++) {
            const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)];
            const steps = Math.max(1, Math.round(Math.hypot(c.x - b.x, c.z - b.z) / 5));
            const mix = (k, t) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
                + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
            for (let j = 0; j < steps; j++) out.push([mix('x', j / steps), mix('z', j / steps)]);
        }
        const last = points[points.length - 1];
        out.push([last.x, last.z]);
        if (extend) {
            const beyond = ([ax, az], [bx, bz]) => {
                const k = extend / Math.hypot(ax - bx, az - bz);
                return [ax + (ax - bx) * k, az + (az - bz) * k];
            };
            out.unshift(beyond(out[0], out[1]));
            out.push(beyond(out[out.length - 1], out[out.length - 2]));
        }
        this.points = out;
        const xs = out.map((p) => p[0]), zs = out.map((p) => p[1]);
        this.box = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
    }

    /** Vrai si le point est à plus de `reach` mètres du rectangle englobant. */
    isFar(x, z, reach) {
        const b = this.box;
        return x < b.x0 - reach || x > b.x1 + reach || z < b.z0 - reach || z > b.z1 + reach;
    }

    /** Distance à la courbe, négative du côté droit quand on la parcourt. */
    signed(x, z) {
        const { points } = this, last = points.length - 2;
        // Repérage grossier un point sur six, puis segments voisins ; les deux bouts peuvent être très longs
        let rough = Infinity, near = 0;
        for (let i = 0; i <= last; i += 6) {
            const dx = x - points[i][0], dz = z - points[i][1], d2 = dx * dx + dz * dz;
            if (d2 < rough) {
                rough = d2;
                near = i;
            }
        }
        let best = Infinity, side = 1;
        const from = Math.max(1, near - 7), to = Math.min(last - 1, near + 7);
        for (let k = from - 1; k <= to + 1; k++) {
            const i = k < from ? 0 : k > to ? last : k;
            const ax = points[i][0], az = points[i][1];
            const ex = points[i + 1][0] - ax, ez = points[i + 1][1] - az;
            const px = x - ax, pz = z - az;
            let t = (px * ex + pz * ez) / (ex * ex + ez * ez);
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            const dx = px - ex * t, dz = pz - ez * t, d2 = dx * dx + dz * dz;
            if (d2 < best) {
                best = d2;
                side = ex * pz - ez * px;
            }
        }
        return side > 0 ? -Math.sqrt(best) : Math.sqrt(best);
    }

    distance(x, z) { return Math.abs(this.signed(x, z)); }
}
