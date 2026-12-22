/**
 * Practice : swing, chip et putt sur le même moteur physique.
 */
import { appState } from './state.js';
import { initMainCanvas, resizeCanvas, stopAnimation } from './canvas.js';
import { initPanels } from './panels.js';
import { initSwingUI } from './swing.js';
import { initChipUI } from './chip.js';
import { initPuttUI } from './putt.js';
import { $ } from './widgets.js';

const INIT = { swing: initSwingUI, chip: initChipUI, putt: initPuttUI };
const MODES = Object.keys(INIT);

let ready = false;

export function openPractice(mode = appState.mode) {
    if (!ready) {
        initPanels();
        initMainCanvas();
        for (const m of MODES) $(`tab-${m}`).onclick = () => switchMode(m);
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

    $('practice').dataset.mode = mode;
    for (const m of MODES) $(`tab-${m}`).setAttribute('aria-current', m === mode);

    const fragment = $(`tpl-${mode}`).content.cloneNode(true);
    $('main-metrics').replaceChildren(fragment.querySelector('[data-part="data"]'));
    $('main-footer').replaceChildren(fragment.querySelector('[data-part="console"]'));

    INIT[mode]();
    resizeCanvas();
}
