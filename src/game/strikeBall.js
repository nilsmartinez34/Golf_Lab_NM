/**
 * Balle de frappe : on la fait tourner, et sa marque rouge montre où le club la prend.
 * Marque en bas, attaque descendante et backspin ; en haut, balle haute qui roule ; sur les côtés, effet.
 */
import { clamp } from './noise.js';

const TURN = Math.PI / 3; // rotation maximale, réglage à fond
const SNAP = 0.07; // relâchée tout près du centre, la balle se remet droite
const STEPS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [1, 0], ArrowRight: [-1, 0] };
const DIMPLES = 300, DIMPLE = 0.088; // nombre et rayon, pour une balle de rayon 1

/** Alvéoles réparties régulièrement sur la sphère (spirale de Fibonacci). */
const dimples = Array.from({ length: DIMPLES }, (_, i) => {
    const z = 1 - (2 * i + 1) / DIMPLES, r = Math.sqrt(1 - z * z), a = i * 2.399963;
    return [Math.cos(a) * r, Math.sin(a) * r, z];
});
/** Trait d'alignement imprimé de part et d'autre de la marque. */
const stripes = [-1, 1].map((side) => Array.from({ length: 14 }, (_, i) => {
    const a = side * (0.27 + i * 0.045);
    return [Math.sin(a), 0, Math.cos(a)];
}));

export class StrikeBall {
    /** @param onChange appelé après chaque réglage ; @param canEdit indique si le coup est encore réglable */
    constructor(onChange, canEdit) {
        this.onChange = onChange;
        this.canEdit = canEdit;
        this.shape = 0; // 1 = draw, vers la gauche
        this.attack = 0; // -1 = tout en bas
        const ball = this.ball = document.getElementById('strike-ball');
        this.canvas = ball.querySelector('canvas');
        ball.addEventListener('pointerdown', (e) => {
            e.preventDefault(); // garde le clavier sur la frappe
            if (e.button > 0) return;
            ball.setPointerCapture(e.pointerId);
            this.grip = { x: e.clientX, y: e.clientY };
        });
        ball.addEventListener('pointermove', (e) => { if (ball.hasPointerCapture(e.pointerId)) this.#turn(e); });
        ball.addEventListener('pointerup', () => { if (Math.hypot(this.shape, this.attack) < SNAP) this.#edit(0, 0); });
        ball.addEventListener('dblclick', () => this.#edit(0, 0));
        ball.addEventListener('keydown', (e) => {
            if (!STEPS[e.key]) return;
            this.nudge(e.key);
            e.preventDefault();
            e.stopPropagation();
        });
        new ResizeObserver(() => this.#draw(this.shape)).observe(ball);
    }

    /** La surface suit le doigt. */
    #turn(e) {
        const reach = this.ball.clientWidth / 2 * Math.sin(TURN);
        if (!reach) return;
        const dx = e.clientX - this.grip.x, dy = e.clientY - this.grip.y;
        this.grip = { x: e.clientX, y: e.clientY };
        this.#edit(this.shape - dx / reach, this.attack - dy / reach);
    }

    /** Un cran avec une flèche du clavier. */
    nudge(key) {
        const [shape, attack] = STEPS[key];
        const round = (v) => Math.round(v * 10) / 10;
        this.#edit(round(this.shape + shape * 0.1), round(this.attack + attack * 0.1));
    }

    #edit(shape, attack) {
        if (!this.canEdit()) return;
        this.set(shape, attack);
        this.onChange();
    }

    /** Règle la balle, sans dépasser la rotation maximale. */
    set(shape, attack) {
        const far = Math.max(1, Math.hypot(shape, attack));
        this.shape = shape / far;
        this.attack = attack / far;
        this.#draw(this.shape);
    }

    /** Effet ajouté en tirant la balle de travers ; renvoie l'effet total et le montre. */
    bend(extra) {
        const room = Math.sqrt(Math.max(0, 1 - this.attack ** 2));
        const shape = clamp(this.shape + extra, -room, room);
        this.#draw(shape);
        return shape;
    }

    #draw(shape) {
        const size = this.ball.clientWidth;
        if (!size) return;
        const { canvas } = this;
        const pixels = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
        if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
        const ctx = canvas.getContext('2d');
        const R = pixels / 2 - 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pixels, pixels);
        ctx.setTransform(R, 0, 0, R, pixels / 2, pixels / 2); // balle de rayon 1

        // Rotation autour de l'axe perpendiculaire à la direction de la marque (y vers le bas)
        const far = Math.hypot(shape, this.attack);
        const ux = far ? -shape / far : 1, uy = far ? -this.attack / far : 0;
        const cos = Math.cos(far * TURN), sin = Math.sin(far * TURN);
        const turn = ([x, y, z]) => {
            const along = x * ux + y * uy;
            const moved = along * cos + z * sin - along;
            return [x + ux * moved, y + uy * moved, z * cos - along * sin];
        };
        /** Pastille posée sur la sphère : elle s'aplatit vers le bord. */
        const patch = ([x, y, z], radius) => {
            ctx.beginPath();
            ctx.ellipse(x, y, radius * Math.max(0.04, z), radius, Math.atan2(y, x), 0, Math.PI * 2);
        };

        const body = ctx.createRadialGradient(-0.35, -0.42, 0.05, -0.1, -0.12, 1.15);
        body.addColorStop(0, '#ffffff');
        body.addColorStop(0.55, '#eef3ee');
        body.addColorStop(0.85, '#bccbc1');
        body.addColorStop(1, '#7f968a');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.clip();

        for (const dimple of dimples) {
            const p = turn(dimple);
            if (p[2] < 0.05) continue;
            // Creux : ombre du côté de la lumière, reflet sur le bord opposé
            const [x, y, z] = p;
            const shade = ctx.createLinearGradient(x - DIMPLE * 0.7, y - DIMPLE * 0.7, x + DIMPLE * 0.7, y + DIMPLE * 0.7);
            shade.addColorStop(0, `rgba(52, 78, 64, ${0.2 + 0.3 * z})`);
            shade.addColorStop(0.6, 'rgba(90, 116, 102, .12)');
            shade.addColorStop(1, 'rgba(255, 255, 255, .85)');
            ctx.fillStyle = shade;
            patch(p, DIMPLE);
            ctx.fill();
        }

        ctx.lineCap = 'round';
        ctx.lineWidth = 0.05;
        ctx.strokeStyle = '#0f3d2e';
        for (const stripe of stripes) {
            ctx.beginPath();
            for (const point of stripe) {
                const [x, y, z] = turn(point);
                if (z > 0) ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        const mark = turn([0, 0, 1]);
        ctx.fillStyle = '#e2432a';
        patch(mark, 0.15);
        ctx.fill();
        ctx.lineWidth = 0.035;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
    }
}
