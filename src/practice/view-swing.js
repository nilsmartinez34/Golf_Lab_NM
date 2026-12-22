/**
 * Vue SWING : le champ de practice vu derrière la balle, avec ses panneaux de distance.
 */
import { INK, golfBall, pinFlag, plate, seeded, sky, treeLine } from './draw.js';
import { fr } from './widgets.js';

const HALF_FAIRWAY = 32; // m
const TREES_AT = 58; // m de l'axe
const TARGETS = [[60, -9], [110, 13], [155, -15], [205, 11], [255, -8]]; // distance, décalage

export function swingView(width, height, { trajectoryResult: result }) {
    const horizon = height * 0.34;
    const range = height * 0.55;
    const total = result?.totalDistance ?? 0;
    const far = Math.max(320, Math.ceil((total + 40) / 50) * 50);
    const k = 1.66 / far;
    const depth = (d) => Math.exp(-k * d);
    const groundY = (d) => horizon + range * depth(d);

    // Échelles latérale et verticale : réduites seulement si le coup sort du cadre
    let side = Math.min(20, Math.max(8, width / 45));
    let lift = Math.min(20, (horizon + range * 0.55 - 14) / 22);
    for (const p of result?.path ?? []) {
        const s = depth(p.x);
        if (p.y) side = Math.min(side, (width / 2 - 24) / (Math.abs(p.y) * s));
        if (p.z > 1) lift = Math.min(lift, (groundY(p.x) - 14) / (p.z * s));
    }
    const at = (d, y = 0, z = 0) => {
        const s = depth(d);
        return { x: width / 2 + y * s * side, y: groundY(d) - z * s * lift, s };
    };

    return {
        key: [width, height, far, side.toFixed(2), lift.toFixed(2)].join(' '),
        project: (p) => at(p.x, p.y, p.z),

        backdrop(ctx) {
            const base = groundY(far);
            sky(ctx, width, base);
            const size = height * 0.055;
            treeLine(ctx, width, base, size * 1.7, '#a3b9b2', 11);
            treeLine(ctx, width, base, size * 1.15, '#6f917d', 23);
            treeLine(ctx, width, base, size * 0.75, '#3f6b4b', 37);

            const rough = ctx.createLinearGradient(0, base, 0, height);
            rough.addColorStop(0, '#6d9660');
            rough.addColorStop(1, '#2f5d2f');
            ctx.fillStyle = rough;
            ctx.fillRect(0, base, width, height - base);

            // Fairway tondu en bandes de 10 m
            for (let d = -20; d < far; d += 10) {
                const a = at(d, HALF_FAIRWAY), b = at(Math.min(far, d + 10), HALF_FAIRWAY);
                ctx.fillStyle = (d / 10) % 2 ? 'rgba(134, 184, 92, .5)' : 'rgba(104, 160, 76, .5)';
                ctx.beginPath();
                ctx.moveTo(width - a.x, a.y);
                ctx.lineTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.lineTo(width - b.x, b.y);
                ctx.fill();
            }

            for (const [d, y] of TARGETS) drawTarget(ctx, at(d, y), side, lift);
            drawTrees(ctx, at, far, side, lift);

            // Axe de visée et lignes tous les 50 m
            ctx.strokeStyle = 'rgba(255, 255, 255, .55)';
            ctx.setLineDash([6, 8]);
            line(ctx, at(0), at(far));
            ctx.setLineDash([]);
            let lastPlate = Infinity;
            for (let d = 50; d < far; d += 50) {
                const right = at(d, HALF_FAIRWAY);
                ctx.strokeStyle = 'rgba(255, 255, 255, .75)';
                ctx.lineWidth = 0.8 + right.s;
                line(ctx, { x: width - right.x, y: right.y }, right);
                const size = Math.max(12, 19 * right.s);
                const x = Math.max(size * 1.7, width - right.x);
                if (lastPlate - right.y < size * 1.25) continue; // trop serré sur petit écran
                lastPlate = right.y;
                ctx.fillStyle = INK;
                ctx.fillRect(x - 1, right.y - size * 0.6, 2, size * 0.6);
                plate(ctx, String(d), x, right.y - size * 0.5, size);
            }

            // Marques de départ
            for (const y of [-3.4, 3.4]) {
                const m = at(1, y);
                ctx.fillStyle = '#f2c230';
                ctx.beginPath();
                ctx.arc(m.x, m.y - 5, 6, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        ball(ctx, p) {
            const ground = at(p.x, p.y);
            const ball = at(p.x, p.y, p.z);
            const r = Math.max(3, 6.5 * ball.s);
            ctx.fillStyle = `rgba(8, 30, 18, ${Math.max(0.12, 0.45 - p.z * 0.012)})`;
            ctx.beginPath();
            ctx.ellipse(ground.x, ground.y, r * 1.5, r * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
            golfBall(ctx, ball.x, ball.y - r * 0.6, r);
        },

        marks(ctx, shot, done) {
            if (!done) return;
            // Le moteur donne la longueur du roulement : on la prolonge dans l'axe du coup
            const land = shot.path[shot.path.length - 1];
            const stretch = shot.carryDistance > 0 ? shot.totalDistance / shot.carryDistance : 1;
            const a = at(land.x, land.y), b = at(land.x * stretch, land.y * stretch);
            ctx.save();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.setLineDash([2, 5]);
            line(ctx, a, b);
            ctx.setLineDash([]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(a.x, a.y, 9, 4, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            golfBall(ctx, b.x, b.y - 2, 4.5);

            const right = a.x < width * 0.75;
            const x = right ? a.x + 18 : a.x - 18;
            plate(ctx, `Carry ${fr(shot.carryDistance)} m`, x, a.y + 26, 14, { align: right ? 'left' : 'right' });
        }
    };
}

function line(ctx, a, b) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
}

function drawTarget(ctx, p, side, lift) {
    const rx = 7 * p.s * side;
    ctx.fillStyle = '#a5cf7d';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    pinFlag(ctx, p.x, p.y, Math.max(12, 3.2 * p.s * lift));
}

function drawTrees(ctx, at, far, side, lift) {
    const random = seeded(71);
    for (let d = far; d > 40; d -= 7) {
        for (const edge of [-1, 1]) {
            const p = at(d, edge * (TREES_AT + random() * 26));
            const h = (9 + random() * 7) * p.s * lift;
            const w = (4 + random() * 2) * p.s * side * 0.55;
            const pine = random() < 0.4;
            const haze = Math.round(18 * (1 - p.s));
            ctx.fillStyle = 'rgba(12, 40, 22, .3)';
            ctx.beginPath();
            ctx.ellipse(p.x + w * 0.5, p.y, w * 1.4, h * 0.05, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4b3a2a';
            ctx.fillRect(p.x - w * 0.09, p.y - h * 0.35, w * 0.18, h * 0.35);
            for (const [shade, shift] of [[0, 0], [9, -0.18]]) {
                ctx.fillStyle = `hsl(${pine ? 145 : 112}, 32%, ${20 + haze + shade}%)`;
                ctx.beginPath();
                if (pine) {
                    for (let i = 0; i < 3; i++) {
                        const y = p.y - h * (0.15 + i * 0.25), half = w * (0.75 - i * 0.18) * (shade ? 0.6 : 1);
                        ctx.moveTo(p.x + w * shift - half, y);
                        ctx.lineTo(p.x, y - h * 0.4);
                        ctx.lineTo(p.x + w * shift + half, y);
                    }
                } else {
                    for (const [cx, cy, r] of [[-0.4, 0.5, 0.5], [0.4, 0.52, 0.5], [0, 0.74, 0.6]]) {
                        const radius = w * r * (shade ? 0.62 : 1);
                        const x = p.x + w * (cx + shift), y = p.y - h * (cy + (shade ? 0.05 : 0));
                        ctx.moveTo(x + radius, y);
                        ctx.ellipse(x, y, radius, h * 0.26 * (shade ? 0.62 : 1), 0, 0, Math.PI * 2);
                    }
                }
                ctx.fill();
            }
        }
    }
}
