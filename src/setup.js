/** Fenêtre « Nouvelle partie » : les choix sont de simples boutons radio d'un formulaire. */
import { cleanSettings, STIMPS } from './game/settings.js';

const $ = (id) => document.getElementById(id);

/** @param onStart reçoit les réglages si le joueur valide ; rien ne change s'il annule. */
export function openSetup(settings, onStart) {
    const dialog = $('dlg-setup'), form = $('setup-form');
    const { elements } = form;
    if (elements.stimp.options.length === 1) elements.stimp.append(...STIMPS.map((v) => new Option(`Stimp ${v}`, v)));
    // « holes » et non « length » : elements.length est le nombre de champs
    elements.holes.value = settings.length;
    for (const name of ['weather', 'display']) elements[name].value = settings[name];
    elements.evolution.checked = settings.evolution;
    elements.stimp.value = settings.stimp ?? '';
    dialog.returnValue = '';
    dialog.onclose = () => {
        if (dialog.returnValue !== 'start') return;
        onStart(cleanSettings({
            length: elements.holes.value,
            weather: elements.weather.value,
            display: elements.display.value,
            evolution: elements.evolution.checked,
            stimp: elements.stimp.value ? Number(elements.stimp.value) : null
        }));
    };
    dialog.showModal();
}
