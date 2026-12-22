/**
 * Textures procédurales : aucune image à télécharger.
 */
import * as THREE from 'three';
import { makeRng, makeNoise } from './noise.js';

const cache = new Map();
const once = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
};

function finish(texture, { repeat = true, srgb = false, anisotropy = 4 } = {}) {
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = anisotropy;
    texture.needsUpdate = true;
    return texture;
}

/** Bruit fractal tuilable, normalisé dans [0, 1]. */
function tileable(size, seed, base, octaves) {
    const out = new Float32Array(size * size);
    const rng = makeRng(seed);
    let amp = 1, total = 0;
    for (let o = 0, cells = base; o < octaves; o++, cells *= 2, amp *= 0.55) {
        const lattice = Float32Array.from({ length: cells * cells }, rng);
        total += amp;
        for (let y = 0, i = 0; y < size; y++) {
            const fy = y / size * cells, iy = Math.floor(fy), v = fy - iy, sv = v * v * (3 - 2 * v);
            const r0 = iy * cells, r1 = ((iy + 1) % cells) * cells;
            for (let x = 0; x < size; x++, i++) {
                const fx = x / size * cells, ix = Math.floor(fx), u = fx - ix, su = u * u * (3 - 2 * u);
                const nx = (ix + 1) % cells;
                const a = lattice[r0 + ix] * (1 - su) + lattice[r0 + nx] * su;
                const b = lattice[r1 + ix] * (1 - su) + lattice[r1 + nx] * su;
                out[i] += amp * (a * (1 - sv) + b * sv);
            }
        }
    }
    for (let i = 0; i < out.length; i++) out[i] /= total;
    return out;
}

/** Détail du sol. R : brins d'herbe, G : touffes, B : stries de râteau, A : grandes taches. */
export const groundDetail = () => once('ground', () => {
    const size = 512;
    const blades = new Float32Array(size * size).fill(0.42);
    const rng = makeRng(11);
    for (let i = 0; i < 26000; i++) {
        let x = rng() * size, y = rng() * size;
        const angle = -Math.PI / 2 + (rng() - 0.5) * 1.5;
        const len = 5 + rng() * 9, tone = rng();
        const dx = Math.cos(angle), dy = Math.sin(angle);
        for (let k = 0; k < len; k++) {
            const p = ((y | 0) & 511) * size + ((x | 0) & 511);
            blades[p] = blades[p] * 0.35 + (0.2 + tone * 0.7 * (0.6 + 0.4 * k / len)) * 0.65;
            x += dx;
            y += dy;
        }
    }
    const clumps = tileable(size, 21, 8, 5);
    const blots = tileable(size, 31, 4, 6);
    const warp = tileable(size, 41, 4, 3);
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
        const y = Math.floor(i / size);
        const ripple = 0.5 + 0.5 * Math.sin((y / size) * Math.PI * 2 * 22 + warp[i] * 16);
        data[i * 4] = blades[i] * 255;
        data[i * 4 + 1] = Math.min(1, Math.max(0, (clumps[i] - 0.5) * 1.9 + 0.5)) * 255;
        data[i * 4 + 2] = (ripple * 0.7 + rng() * 0.3) * 255;
        data[i * 4 + 3] = Math.min(1, Math.max(0, (blots[i] - 0.5) * 2.1 + 0.5)) * 255;
    }
    return finish(new THREE.DataTexture(data, size, size));
});

function normalsFromHeights(heights, w, h, strength) {
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const l = heights[y * w + (x + w - 1) % w], r = heights[y * w + (x + 1) % w];
            const u = heights[((y + h - 1) % h) * w + x], d = heights[((y + 1) % h) * w + x];
            const nx = (l - r) * strength, ny = (u - d) * strength;
            const len = Math.hypot(nx, ny, 1);
            const i = (y * w + x) * 4;
            data[i] = (nx / len * 0.5 + 0.5) * 255;
            data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
            data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
            data[i + 3] = 255;
        }
    }
    return finish(new THREE.DataTexture(data, w, h));
}

export const waterNormals = () => once('water', () => normalsFromHeights(tileable(256, 51, 8, 5), 256, 256, 7));

export const ballDimples = () => once('dimples', () => {
    const w = 512, h = 256;
    const heights = new Float32Array(w * h).fill(1);
    const rows = 13;
    for (let r = 0; r < rows; r++) {
        const lat = (r + 0.5) / rows * Math.PI;
        const ring = Math.max(3, Math.round(26 * Math.sin(lat)));
        for (let c = 0; c < ring; c++) {
            const cx = (c + (r % 2) * 0.5) / ring * w, cy = (r + 0.5) / rows * h;
            const ry = h / rows * 0.42, rx = ry / Math.max(0.2, Math.sin(lat));
            for (let y = Math.max(0, cy - ry | 0); y <= Math.min(h - 1, cy + ry); y++) {
                for (let x = cx - rx | 0; x <= cx + rx; x++) {
                    const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
                    if (d < 1) heights[y * w + (x + w) % w] = 0.3 + 0.7 * d * d;
                }
            }
        }
    }
    return normalsFromHeights(heights, w, h, 2.2);
});

/** Bouquet de feuilles ou d'aiguilles sur fond transparent. */
export const foliage = (kind) => once(`leaf-${kind}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const rng = makeRng(kind === 'pine' ? 61 : 71);
    const shade = (hue, sat, light) => `hsl(${hue + (rng() - 0.5) * 16} ${sat}% ${light + (rng() - 0.5) * 13}%)`;

    if (kind === 'pine') {
        // Rameau : tige centrale et aiguilles
        for (let b = 0; b < 17; b++) {
            const x0 = size / 2 + (rng() - 0.5) * 40, y0 = size * 0.12;
            const angle = Math.PI / 2 + (b / 16 - 0.5) * 2.3;
            const len = size * (0.62 + rng() * 0.22) * (1 - Math.abs(b / 16 - 0.5) * 0.5);
            for (let k = 0; k < len; k += 3.2) {
                const x = x0 + Math.cos(angle) * k, y = y0 + Math.sin(angle) * k + k * k * 0.0008;
                for (const side of [-1, 1]) {
                    const a = angle + side * (0.7 + rng() * 0.35);
                    ctx.strokeStyle = shade(108, 32, 31);
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15);
                    ctx.stroke();
                }
            }
        }
    } else {
        const hue = { birch: 84, gorse: 104, azalea: 100 }[kind] ?? 96;
        // Fleurs des buissons : roses et blanches pour l'azalée, jaunes pour l'ajonc
        const petals = { azalea: () => (rng() < 0.22 ? shade(330, 40, 88) : shade(332, 74, 60)), gorse: () => shade(50, 92, 54) }[kind];
        for (let i = 0; i < 210; i++) {
            const r = Math.sqrt(rng()) * size * 0.42, a = rng() * Math.PI * 2;
            const x = size / 2 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rng() * Math.PI * 2);
            const flower = petals && rng() < (kind === 'azalea' ? 0.62 : 0.42);
            ctx.fillStyle = flower ? petals() : shade(hue, 38, { birch: 40, gorse: 25 }[kind] ?? 34);
            ctx.beginPath();
            ctx.ellipse(0, 0, 12 + rng() * 5, (flower ? 9 : 6) + rng() * 3, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    return finish(new THREE.CanvasTexture(canvas), { repeat: false, srgb: true, anisotropy: 2 });
});

export const bark = (kind) => once(`bark-${kind}`, () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const rng = makeRng(81);
    const noise = makeNoise(82);
    const pale = kind === 'birch';
    const image = ctx.createImageData(size, size);
    for (let y = 0, i = 0; y < size; y++) {
        for (let x = 0; x < size; x++, i += 4) {
            const v = 0.5 + 0.5 * noise(x / 5, y / 26) + (rng() - 0.5) * 0.25;
            const base = pale ? [196, 192, 180] : [92, 74, 58];
            const k = pale ? 0.75 + v * 0.3 : 0.55 + v * 0.7;
            for (let c = 0; c < 3; c++) image.data[i + c] = Math.min(255, base[c] * k);
            image.data[i + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);
    if (pale) {
        ctx.fillStyle = 'rgba(40,36,32,.75)';
        for (let i = 0; i < 22; i++) ctx.fillRect(rng() * size, rng() * size, 8 + rng() * 26, 2 + rng() * 3);
    }
    return finish(new THREE.CanvasTexture(canvas), { srgb: true, anisotropy: 2 });
});
