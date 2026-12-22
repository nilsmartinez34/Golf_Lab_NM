/**
 * Bruit et hasard déterministes : un trou donné est toujours identique.
 */
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}

/** Générateur pseudo-aléatoire à graine (mulberry32). */
export function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Bruit de gradient 2D dans [-1, 1] environ, avec version fractale. */
export function makeNoise(seed) {
    const rng = makeRng(seed);
    const perm = new Uint8Array(512);
    const gx = new Float32Array(256);
    const gy = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
        perm[i] = i;
        const a = rng() * Math.PI * 2;
        gx[i] = Math.cos(a);
        gy[i] = Math.sin(a);
    }
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

    const noise = (x, y) => {
        const xi = Math.floor(x), yi = Math.floor(y);
        const xf = x - xi, yf = y - yi;
        const X = xi & 255, Y = yi & 255;
        const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
        const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
        const g = (ix, iy, dx, dy) => {
            const h = perm[perm[ix & 255] + (iy & 255)];
            return gx[h] * dx + gy[h] * dy;
        };
        const a = g(X, Y, xf, yf), b = g(X + 1, Y, xf - 1, yf);
        const c = g(X, Y + 1, xf, yf - 1), d = g(X + 1, Y + 1, xf - 1, yf - 1);
        return 1.41 * lerp(lerp(a, b, u), lerp(c, d, u), v);
    };

    noise.fbm = (x, y, octaves = 4) => {
        let sum = 0, amp = 0.5;
        for (let i = 0; i < octaves; i++) {
            sum += amp * noise(x, y);
            x = x * 2.03 + 17.1;
            y = y * 2.03 - 9.7;
            amp *= 0.5;
        }
        return sum;
    };
    return noise;
}
