/**
 * Mode practice : onglets SWING / CHIP / PUTT.
 * Chaque onglet a son <template> dans index.html (métriques, contenu, pied de page).
 */
import { appState } from './state.js';
import { initMainCanvas, resizeCanvas, stopAnimation } from './canvas.js';
import { initUI } from './panels.js';
import { initSwingUI } from './swing.js';
import { initChipUI } from './chip.js';
import { initPuttUI } from './putt.js';

const INIT = {
    swing: initSwingUI,
    chip: initChipUI,
    putt: () => initPuttUI({ onBack: () => switchMode('swing') })
};
const MODES = Object.keys(INIT);

let ready = false;

export function openPractice(mode = appState.mode) {
    if (!ready) {
        initUI();
        initMainCanvas();
        for (const m of MODES) {
            document.getElementById(`tab-${m}`).onclick = () => switchMode(m);
        }
        ready = true;
    }
    switchMode(mode);
}

export function closePractice() {
    stopAnimation();
}

export function switchMode(mode) {
    stopAnimation();
    appState.mode = mode;
    appState.trajectoryResult = null;

    for (const m of MODES) {
        document.getElementById(`tab-${m}`).classList.toggle('active', m === mode);
    }

    const fragment = document.getElementById(`tpl-${mode}`).content.cloneNode(true);
    document.getElementById('main-metrics').replaceChildren(fragment.querySelector('.metric-container'));
    document.getElementById('mode-content').replaceChildren(fragment.querySelector('[id$="-content"]'));
    document.getElementById('main-footer').replaceChildren(fragment.querySelector('.footer-segment'));

    INIT[mode]();
    resizeCanvas();
}
