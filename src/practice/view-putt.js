/**
 * Vue PUTT : le green vu de dessus. L'échelle s'adapte pour que balle, trou et visée tiennent.
 */
import { INK, TEE, WHITE, font, golfBall, plate } from './draw.js';
import { fr } from './widgets.js';

export function puttView(width, height, state) {
    const { puttDist, puttAim, puttPlayAs = puttDist, slopeX, slopeY, trajectoryResult: result } = state;
    const cx = width / 2, cy = height - 48;
    const rad = puttAim * Math.PI / 180;
    const aim = { x: puttPlayAs * Math.sin(rad), y: puttPlayAs * Math.cos(rad) };
    const reach = [aim, ...(result?.path ?? [])];
    const long = reach.reduce((max, p) => Math.max(max, p.y), puttDist);
    const wide = reach.reduce((max, p) => Math.max(max, Math.abs(p.x)), 0.5);
    const scale = Math.min(110, (cy - 78) / long, (width / 2 - 50) / wide);
    const at = (p) => ({ x: cx + p.x * scale, y: cy - p.y * scale });

    return {
        key: [width, height, scale.toFixed(3), puttDist, slopeX, slopeY].join(' '),
        project: at,

        backdrop(ctx) {
            ctx.fillStyle = '#5d9a4c';
            ctx.fillRect(0, 0, width, height);
            // Tonte croisée, comme sur le parcours
            const band = Math.max(46, scale);
            ctx.fillStyle = 'rgba(255, 255, 255, .055)';
            for (let i = -Math.ceil(cx / band); cx + i * band < width; i += 2) ctx.fillRect(cx + i * band, 0, band, height);
            for (let i = 0; cy - i * band > -band; i += 2) ctx.fillRect(0, cy - i * band, width, band);

            // Quadrillage gradué
            const step = [0.5, 1, 2].find((d) => d * scale > 22) ?? 5;
            const label = [1, 2, 4].find((d) => d * scale > 44) ?? 10;
            ctx.font = font(13);
            const grid = (d, vertical) => {
                const whole = d % label === 0;
                ctx.fillStyle = `rgba(255, 255, 255, ${whole ? 0.28 : 0.13})`;
                if (vertical) ctx.fillRect(cx + d * scale, 0, 1, height);
                else ctx.fillRect(0, cy - d * scale, width, 1);
                return whole && d !== 0;
            };
            ctx.textAlign = 'center';
            for (let d = -Math.floor(cx / scale / step) * step; cx + d * scale < width; d += step) {
                const text = grid(d, true);
                ctx.fillStyle = WHITE;
                if (text && Math.abs(d * scale) < cx - 24) ctx.fillText(`${Math.abs(d)} m`, cx + d * scale, height - 10);
            }
            ctx.textAlign = 'left';
            for (let d = 0; cy - d * scale > 0; d += step) {
                const text = grid(d, false);
                ctx.fillStyle = WHITE;
                if (text && cy - d * scale > 58) ctx.fillText(`${d} m`, 12, cy - d * scale - 5);
            }
            drawSlope(ctx);

            const hole = at({ x: 0, y: puttDist });
            const r = Math.max(6, 0.054 * scale);
            ctx.fillStyle = '#0a1c13';
            ctx.strokeStyle = WHITE;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(hole.x, hole.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        },

        ball(ctx, p) {
            const b = at(p);
            ctx.fillStyle = 'rgba(8, 30, 18, .35)';
            ctx.beginPath();
            ctx.ellipse(b.x + 2, b.y + 3, 7, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            golfBall(ctx, b.x, b.y, 6.5);
        },

        marks(ctx, putt, done) {
            const target = at(aim), hole = at({ x: 0, y: puttDist });
            const outward = aim.x < 0 ? -1 : 1;
            ctx.save();
            ctx.strokeStyle = TEE;
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 7]);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(target.x - 11, target.y);
            ctx.lineTo(target.x + 11, target.y);
            ctx.moveTo(target.x, target.y - 11);
            ctx.lineTo(target.x, target.y + 11);
            ctx.stroke();
            ctx.restore();

            plate(ctx, 'Viser ici', target.x + outward * 18, target.y + 11, 14, { align: outward < 0 ? 'right' : 'left', fill: TEE });
            plate(ctx, `Trou à ${fr(puttDist)} m`, hole.x - outward * 18, hole.y + 11, 14, { align: outward < 0 ? 'left' : 'right' });

            if (done) this.ball(ctx, { x: 0, y: 0 });
        }
    };

    /** Flèches dans le sens où la balle est poussée, plus longues quand la pente est forte. */
    function drawSlope(ctx) {
        const steep = Math.hypot(slopeX, slopeY);
        if (steep === 0) return;
        const gap = 84;
        const length = Math.min(40, 10 + steep * 5);
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.globalAlpha = Math.min(0.5, 0.2 + steep * 0.05);
        ctx.lineWidth = 2;
        ctx.lineCap = ctx.lineJoin = 'round';
        for (let y = gap / 2; y < height; y += gap) {
            for (let x = (cx % gap) + gap / 2 - gap; x < width + gap; x += gap) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(Math.atan2(slopeY, slopeX));
                ctx.beginPath();
                ctx.moveTo(-length / 2, 0);
                ctx.lineTo(length / 2, 0);
                ctx.moveTo(length / 2 - 6, -5);
                ctx.lineTo(length / 2, 0);
                ctx.lineTo(length / 2 - 6, 5);
                ctx.stroke();
                ctx.restore();
            }
        }
        ctx.restore();
    }
}
