import { clamp } from './noise.js';

const DIRECTIONS = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
];
const DISTANCES = [2, 5, 11];

export function ambientOcclusion(field, step = 1) {
    const { nx, nz, height } = field;
    step = Math.max(1, Math.floor(step || 1));
    const width = Math.ceil(nx / step);
    const heightInPixels = Math.ceil(nz / step);
    const data = new Uint8Array(width * heightInPixels * 4);
    const at = (x, z) => x >= 0 && x < nx && z >= 0 && z < nz ? height[z * nx + x] : null;
    for (let oz = 0; oz < heightInPixels; oz++) {
        const z = Math.min(nz - 1, oz * step);
        for (let ox = 0; ox < width; ox++) {
            const x = Math.min(nx - 1, ox * step);
            const center = at(x, z);
            let horizon = 0;
            for (const [dx, dz] of DIRECTIONS) {
                let slope = 0;
                const length = Math.hypot(dx, dz);
                for (const distance of DISTANCES) {
                    const sample = at(x + Math.round(dx * distance), z + Math.round(dz * distance));
                    if (sample === null) continue;
                    slope = Math.max(slope, (sample - center) / (distance * length));
                }
                horizon += clamp(slope, 0, 1.4);
            }
            horizon /= DIRECTIONS.length;
            let neighborhood = 0;
            let neighbors = 0;
            for (const [dx, dz] of DIRECTIONS.slice(0, 4)) {
                const sample = at(x + dx, z + dz);
                if (sample === null) continue;
                neighborhood += sample;
                neighbors++;
            }
            const valley = neighbors ? Math.max(0, neighborhood / neighbors - center) : 0;
            const value = Math.round(clamp(1 - horizon * 0.42 - valley * 0.055, 0.48, 1) * 255);
            const i = (oz * width + ox) * 4;
            data[i] = data[i + 1] = data[i + 2] = value;
            data[i + 3] = 255;
        }
    }
    return { data, width, height: heightInPixels, step };
}
