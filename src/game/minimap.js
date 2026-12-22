/**
 * Plan du trou : fond dessiné une fois, balle et visée par-dessus.
 */
const COLORS = {
    out: [30, 62, 40], deep: [40, 82, 46], rough: [49, 100, 52], semi: [66, 126, 60], fairway: [112, 176, 84],
    fringe: [128, 192, 98], green: [176, 226, 134], tee: [140, 200, 104], bunker: [240, 224, 176], water: [74, 146, 190]
};

export class Minimap {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
    }

    setField(field, trees) {
        this.field = field;
        const { width: w, height: h } = this.canvas;
        // Du départ (bas) au fond du green (haut), sans déformation
        const top = field.green.z - 38, bottom = 26;
        let left = Infinity, right = -Infinity;
        for (let z = bottom; z > top; z -= 10) {
            const x = field.line.x(Math.max(-field.length, Math.min(0, z)));
            left = Math.min(left, x);
            right = Math.max(right, x);
        }
        this.scale = Math.min(h / (bottom - top), w / (right - left + 96));
        this.cx = (left + right) / 2;
        this.cz = (top + bottom) / 2;

        this.base = document.createElement('canvas');
        this.base.width = w;
        this.base.height = h;
        const ctx = this.base.getContext('2d');
        const image = ctx.createImageData(w, h);
        for (let py = 0, i = 0; py < h; py++) {
            for (let px = 0; px < w; px++, i += 4) {
                const { x, z } = this.toWorld(px, py);
                const c = COLORS[field.surfaceAt(x, z)];
                const g = field.gradientAt(x, z, 1.5);
                const light = 1 - (g.x + g.z) * 0.9;
                image.data[i] = c[0] * light;
                image.data[i + 1] = c[1] * light;
                image.data[i + 2] = c[2] * light;
                image.data[i + 3] = 255;
            }
        }
        ctx.putImageData(image, 0, 0);
        ctx.fillStyle = 'rgba(20, 52, 30, .8)';
        for (const t of trees) {
            const p = this.toMap(t.x, t.z);
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(1.6, t.crownR * this.scale * 0.8), 0, 7);
            ctx.fill();
        }
    }

    toMap(x, z) {
        return { x: this.canvas.width / 2 + (x - this.cx) * this.scale, y: this.canvas.height / 2 + (z - this.cz) * this.scale };
    }

    toWorld(px, py) {
        return { x: this.cx + (px - this.canvas.width / 2) / this.scale, z: this.cz + (py - this.canvas.height / 2) / this.scale };
    }

    draw(ball, landing) {
        const { ctx, field } = this;
        ctx.drawImage(this.base, 0, 0);
        const b = this.toMap(ball.x, ball.z), p = this.toMap(field.pin.x, field.pin.z);
        if (landing) {
            const l = this.toMap(landing.x, landing.z);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(l.x, l.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(l.x, l.y, 6, 0, 7);
            ctx.stroke();
        }
        ctx.strokeStyle = '#14281c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - 18);
        ctx.stroke();
        ctx.fillStyle = '#e2432a';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 19);
        ctx.lineTo(p.x + 12, p.y - 14.5);
        ctx.lineTo(p.x, p.y - 10);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5, 0, 7);
        ctx.fill();
        ctx.stroke();
    }
}
