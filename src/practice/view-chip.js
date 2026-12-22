/**
 * Vue CHIP : le coup de profil, au-dessus d'un mètre ruban.
 * Même échelle en hauteur et en longueur : la courbe a sa vraie forme.
 */
import { INK, TEE, WHITE, font, golfBall, plate, sky, treeLine } from './draw.js';
import { fr } from './widgets.js';

const TAPE = 26;

export function chipView(width, height, { chipBounds: { maxDist, maxHeight }, trajectoryResult: result }) {
    const left = 44;
    const ground = height - Math.max(108, height * 0.26);
    const scale = Math.min((width - left - 26) / maxDist, (ground - 64) / Math.max(maxHeight * 0.6, (result?.maxHeight ?? 0) * 1.1));
    const at = (p) => ({ x: left + p.x * scale, y: ground - p.z * scale });

    return {
        key: [width, height, maxDist, scale.toFixed(3)].join(' '),
        project: at,

        backdrop(ctx) {
            sky(ctx, width, ground);
            treeLine(ctx, width, ground, height * 0.13, 'rgba(120, 153, 140, .55)', 19);
            treeLine(ctx, width, ground, height * 0.08, 'rgba(76, 116, 88, .7)', 5);

            // Hauteurs
            ctx.font = font(13);
            ctx.textAlign = 'left';
            const rise = [1, 2, 5, 10].find((h) => h * scale > 38) ?? 20;
            for (let h = rise; ground - h * scale > 60; h += rise) {
                const y = ground - h * scale;
                ctx.fillStyle = 'rgba(255, 255, 255, .5)';
                ctx.fillRect(left, y, width - left, 1);
                ctx.fillStyle = INK;
                ctx.fillText(`${h} m`, 8, y + 4);
            }

            // Gazon, puis terre
            const turf = ctx.createLinearGradient(0, ground - 3, 0, ground + 16);
            turf.addColorStop(0, '#86b85c');
            turf.addColorStop(1, '#3f7a38');
            ctx.fillStyle = turf;
            ctx.fillRect(0, ground - 2, width, 18);
            ctx.fillStyle = '#17392b';
            ctx.fillRect(0, ground + 16, width, height - ground - 16);

            drawTape(ctx, ground + 22);
        },

        ball(ctx, p) {
            const b = at(p);
            ctx.fillStyle = 'rgba(8, 30, 18, .35)';
            ctx.beginPath();
            ctx.ellipse(b.x, ground, 8, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            golfBall(ctx, b.x, b.y - 5, 5.5);
        },

        marks(ctx, shot, done) {
            if (!done) return;
            const carry = left + shot.carryDistance * scale;
            const total = left + shot.totalDistance * scale;
            const apex = shot.path.reduce((best, p) => (p.z > best.z ? p : best), shot.path[0]);
            const top = at(apex);
            if (apex.z > 0.05) {
                ctx.save();
                ctx.strokeStyle = INK;
                ctx.setLineDash([3, 4]);
                ctx.beginPath();
                ctx.moveTo(top.x, top.y);
                ctx.lineTo(top.x, ground);
                ctx.stroke();
                ctx.restore();
                plate(ctx, `${fr(shot.maxHeight)} m de haut`, Math.max(top.x, 72), top.y - 12);
            }
            golfBall(ctx, total, ground - 5, 5.5);
            const y = ground + 22 + TAPE + 10;
            span(ctx, left, carry, y, '#ffffff', `Carry ${fr(shot.carryDistance)} m`, width);
            span(ctx, carry, total, y, TEE, `Roule ${fr(shot.rollDistance)} m`, width);
        }
    };

    function drawTape(ctx, y) {
        ctx.fillStyle = TEE;
        ctx.fillRect(left, y, width - left, TAPE);
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.font = font(14, 700);
        const minor = scale > 26 ? 0.5 : scale > 9 ? 1 : 5;
        const labels = scale > 34 ? 1 : scale > 14 ? 2 : scale > 7 ? 5 : 10;
        for (let i = 0; left + i * minor * scale < width; i++) {
            const d = i * minor;
            const x = left + d * scale;
            const major = d % labels === 0;
            ctx.fillRect(x - 0.5, y, major ? 1.5 : 1, major ? 9 : 5);
            if (major && x < width - 14) ctx.fillText(String(d), x + (d === 0 ? 7 : 0), y + 22);
        }
    }
}

/** Cote entre deux abscisses, avec son texte dessous. */
function span(ctx, x0, x1, y, color, text, width) {
    if (x1 - x0 < 3) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(x0 + 1, y, x1 - x0 - 2, 5);
    ctx.font = font(14, 700);
    const half = ctx.measureText(text).width / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = color === TEE ? TEE : WHITE;
    ctx.fillText(text, Math.min(width - half - 6, Math.max(half + 6, (x0 + x1) / 2)), y + 22);
    ctx.restore();
}
