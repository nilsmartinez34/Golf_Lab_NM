/**
 * Geste de frappe : tirer la balle vers le bas (souris, doigt) ou trois appuis (bouton, espace).
 * Émet des intentions ; ne connaît ni la balle ni les règles.
 */
import { clamp } from './noise.js';
import { MAX_POWER, needleRate } from './shot.js';

const PULL = 0.3; // part de la hauteur d'écran pour 100 %
const CANCEL = 0.04;

export class SwingInput {
    /**
     * @param hooks {canStart(), ballOnScreen(), onAim(deltaRad), onCharge(state), onStrike({power, error, shape}), onCancel(), onTap()}
     */
    constructor(canvas, hooks) {
        this.canvas = canvas;
        this.hooks = hooks;
        this.phase = 'idle'; // idle | aim | pull | power | accuracy
        this.reset();
        canvas.addEventListener('pointerdown', (e) => this.#down(e));
        canvas.addEventListener('pointermove', (e) => this.#move(e));
        canvas.addEventListener('pointerup', (e) => this.#up(e));
        canvas.addEventListener('pointercancel', () => this.cancel());
    }

    reset() {
        this.phase = 'idle';
        this.power = 0;
        this.shape = 0;
        this.needle = 0;
        this.clock = 0;
        this.swing = 0;
    }

    get active() { return this.phase === 'pull' || this.phase === 'power' || this.phase === 'accuracy'; }

    cancel() {
        const wasActive = this.active;
        this.reset();
        if (wasActive) this.hooks.onCancel();
    }

    /** Un appui sur Frapper ou espace. */
    press() {
        if (this.phase === 'idle' && this.hooks.canStart()) {
            this.reset();
            this.phase = 'power';
        } else if (this.phase === 'power') {
            if (this.power < CANCEL) return;
            this.phase = 'accuracy';
            this.clock = 0;
        } else if (this.phase === 'accuracy') {
            this.#strike();
        }
    }

    update(dt) {
        if (!this.active) return;
        this.clock += dt;
        if (this.phase === 'power') {
            // Monte puis redescend, en boucle
            const t = (this.clock / 1.6) % 2;
            this.power = (t < 1 ? t : 2 - t) * MAX_POWER;
        } else {
            this.swing += dt * needleRate(this.power);
            this.needle = Math.sin(this.swing) * (0.45 + 0.55 * Math.min(1, this.power));
        }
        this.hooks.onCharge(this);
    }

    #strike() {
        const { power, needle, shape } = this;
        this.reset();
        this.hooks.onStrike({ power, needle, shape });
    }

    #down(e) {
        if (e.button > 0) return;
        if (this.phase === 'power' || this.phase === 'accuracy') return this.press();
        if (!this.hooks.canStart()) return this.hooks.onTap();
        this.canvas.setPointerCapture(e.pointerId);
        this.start = { x: e.clientX, y: e.clientY };
        this.last = this.start.x;
        const ball = this.hooks.ballOnScreen();
        const near = Math.hypot(e.clientX - ball.x, e.clientY - ball.y) < Math.max(70, window.innerHeight * 0.11);
        this.phase = near ? 'pull' : 'aim';
        this.clock = 0;
    }

    #move(e) {
        if (this.phase === 'aim') {
            this.hooks.onAim((e.clientX - this.last) * 0.0011);
            this.last = e.clientX;
        } else if (this.phase === 'pull') {
            const height = Math.max(1, window.innerHeight || 1);
            // Balle près du bas de l'écran : la course disponible est plus courte
            const course = Math.max(1, Math.min(height * PULL, (height - this.start.y) * 0.9 + 40));
            this.power = clamp((e.clientY - this.start.y) / course, 0, 1) * MAX_POWER;
            const side = (e.clientX - this.start.x) / (height * 0.22);
            this.shape = clamp(Math.sign(side) * Math.max(0, Math.abs(side) - 0.18), -1, 1) * -1;
        }
    }

    #up() {
        if (this.phase === 'aim') this.phase = 'idle';
        else if (this.phase === 'pull') {
            if (this.power < CANCEL) this.cancel();
            else this.#strike();
        }
    }
}
