/**
 * Couleurs et formes partagées par les trois vues.
 */
export const INK = '#10271c';
export const WHITE = '#f7faf5';
export const TEE = '#f2c230';
export const FLAG = '#e2432a';
const SIGN = 'Bahnschrift, "DIN Alternate", "Avenir Next", Roboto, system-ui, sans-serif';

export const font = (size, weight = 600) => `${weight} ${size}px ${SIGN}`;

/** Balle lente : blanc. Rapide : jaune puis rouge. */
export function speedColor(ratio) {
    const stops = [[255, 255, 255], [242, 194, 48], [226, 67, 42]];
    const t = Math.max(0, Math.min(1, ratio)) * 2;
    const i = Math.min(1, Math.floor(t));
    const mix = stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (t - i)));
    return `rgb(${mix.join(',')})`;
}

/** Suite pseudo-aléatoire : le décor doit rester identique d'un dessin à l'autre. */
export function seeded(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}

export function sky(ctx, width, bottom) {
    const gradient = ctx.createLinearGradient(0, 0, 0, bottom);
    gradient.addColorStop(0, '#6f9dc2');
    gradient.addColorStop(1, '#dde8e8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, bottom);
}

/** Rideau d'arbres au loin. */
export function treeLine(ctx, width, base, size, color, seed) {
    const random = seeded(seed);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let x = -size; x < width + size; x += size * (0.35 + random() * 0.4)) {
        const h = size * (0.6 + random() * 0.8);
        if (random() < 0.35) {
            ctx.moveTo(x - h * 0.38, base);
            ctx.lineTo(x, base - h * 1.15);
            ctx.lineTo(x + h * 0.38, base);
        } else {
            ctx.moveTo(x + h * 0.5, base - h * 0.5);
            ctx.arc(x, base - h * 0.5, h * 0.5, 0, Math.PI * 2);
        }
    }
    ctx.rect(0, base - size * 0.45, width, size * 0.45 + 1);
    ctx.fill();
}

/** Étiquette émaillée blanche, centrée sur x et posée au-dessus de y. */
export function plate(ctx, text, x, y, size = 14, { align = 'center', fill = WHITE, color = INK } = {}) {
    ctx.save();
    ctx.font = font(size, 700);
    const w = ctx.measureText(text).width + size * 0.9;
    const h = size * 1.5;
    const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(left, y - h, w, h, 3);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, left + w / 2, y - h / 2 + size * 0.05);
    ctx.restore();
}

export function golfBall(ctx, x, y, radius) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(16, 39, 28, .55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

export function pinFlag(ctx, x, y, h) {
    ctx.save();
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = Math.max(1, h / 22);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - h);
    ctx.stroke();
    ctx.fillStyle = FLAG;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h * 0.42, y - h * 0.84);
    ctx.lineTo(x, y - h * 0.66);
    ctx.fill();
    ctx.restore();
}
