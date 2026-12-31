/**
 * Position de la balle entre les pieds, pour le chip. Vu de dessus, cible en haut :
 * balle en haut (vers le pied gauche), elle s'élève et s'arrête ; en bas (pied droit), elle part basse et roule.
 */
import { clamp } from './noise.js';

const TRAVEL = 50, MIDDLE = 68; // course de la balle et milieu, dans les unités du dessin
const HEIGHT = 136;
const SNAP = 0.06;

export class StanceSlider {
    /** @param onChange appelé après chaque réglage ; @param canEdit indique si le coup est encore réglable */
    constructor(onChange, canEdit) {
        this.onChange = onChange;
        this.canEdit = canEdit;
        this.value = 0; // 1 = pied gauche, -1 = pied droit
        const slider = this.slider = document.getElementById('stance');
        this.ball = document.getElementById('stance-ball');
        slider.addEventListener('pointerdown', (e) => {
            e.preventDefault(); // garde le clavier sur la frappe
            if (e.button > 0) return;
            slider.setPointerCapture(e.pointerId);
            this.#point(e);
        });
        slider.addEventListener('pointermove', (e) => { if (slider.hasPointerCapture(e.pointerId)) this.#point(e); });
        slider.addEventListener('dblclick', () => this.#edit(0));
        slider.addEventListener('keydown', (e) => {
            const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
            if (!step) return;
            this.nudge(step);
            e.preventDefault();
            e.stopPropagation();
        });
        this.set(0);
    }

    #point(e) {
        const box = this.slider.getBoundingClientRect();
        if (!box.height) return;
        const y = (e.clientY - box.top) / box.height * HEIGHT;
        const value = (MIDDLE - y) / TRAVEL;
        this.#edit(Math.abs(value) < SNAP ? 0 : value);
    }

    nudge(step) { this.#edit(Math.round((this.value + step * 0.1) * 10) / 10); }

    #edit(value) {
        if (!this.canEdit()) return;
        this.set(value);
        this.onChange();
    }

    set(value) {
        this.value = clamp(value, -1, 1);
        this.ball.setAttribute('transform', `translate(56 ${(MIDDLE - this.value * TRAVEL).toFixed(1)})`);
        const { slider } = this;
        slider.setAttribute('aria-valuenow', Math.round(this.value * 10));
        slider.setAttribute('aria-valuetext', this.value === 0 ? 'au milieu' : this.value > 0 ? 'vers le pied gauche, balle plus haute' : 'vers le pied droit, balle plus basse qui roule');
    }
}
