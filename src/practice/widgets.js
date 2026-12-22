/**
 * Petits éléments d'interface communs aux trois modes.
 */
import { GOLF_BAG } from '../physics/PhysicsEngine.js';

export const $ = (id) => document.getElementById(id);

/** Nombre à la française : 1234.5 donne « 1 234,5 ». */
export const fr = (value, digits = 1) => value
    .toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .replace(/^-(?=[0,\s]+$)/, '')
    .replace('-', '−');

export const signed = (value, digits = 1) => `${value > 0 ? '+' : ''}${fr(value, digits)}`;

/** « 12,3 » et « m à gauche ». */
export const sideLabel = (value) => (Math.abs(value) < 0.005 ? 'm' : value < 0 ? 'm à gauche' : 'm à droite');

/** Groupe de boutons dont un seul est enfoncé. options : [{ value, label, note }] */
export function choices(container, options, selected, onPick) {
    const buttons = options.map(({ value, label, note }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.append(label);
        if (note) button.append(Object.assign(document.createElement('small'), { textContent: note }));
        button.setAttribute('aria-pressed', value === selected);
        button.onclick = () => {
            for (const other of buttons) other.setAttribute('aria-pressed', other === button);
            onPick(value);
        };
        return button;
    });
    container.replaceChildren(...buttons);
    // sur petit écran, la rangée défile : montrer d'abord le choix en cours
    const current = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (current) container.scrollLeft = current.offsetLeft - container.offsetLeft - container.clientWidth / 2;
}

export function clubChoices(container, selected, onPick) {
    const options = Object.values(GOLF_BAG).map((club) => ({ value: club, label: club.name, note: `${String(club.loft).replace('.', ',')}°` }));
    choices(container, options, selected, onPick);
}

/** Remplit la partie gauche d'un curseur. */
export function paintSlider(input) {
    const ratio = (input.value - input.min) / (input.max - input.min);
    input.style.setProperty('--fill', `${ratio * 100}%`);
}
