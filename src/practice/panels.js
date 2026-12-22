/**
 * Fenêtres du practice : réglages, météo, historique et mémo.
 */
import { appState, saveHistory } from './state.js';
import { $, fr, paintSlider } from './widgets.js';

const windOrigin = (deg) => {
    if (deg >= 315 || deg < 45) return 'dans le dos';
    if (deg < 135) return 'vers la droite';
    return deg < 225 ? 'de face' : 'vers la gauche';
};

export function initPanels() {
    const dialogs = { settings: $('settings-modal'), history: $('history-modal'), memo: $('memo-modal') };
    for (const dialog of Object.values(dialogs)) {
        dialog.querySelector('[data-close]').onclick = () => dialog.close();
        // un clic sur le fond vise la fenêtre elle-même, hors de son cadre
        dialog.addEventListener('click', (e) => {
            const box = dialog.getBoundingClientRect();
            const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom;
            if (e.target === dialog && !inside) dialog.close();
        });
    }
    $('btn-settings-trigger').onclick = () => dialogs.settings.showModal();
    $('weather-hud').onclick = () => dialogs.settings.showModal();
    $('btn-memo-trigger').onclick = () => dialogs.memo.showModal();
    $('btn-history-trigger').onclick = () => {
        renderHistory();
        dialogs.history.showModal();
    };

    const { weather } = appState;
    bindSlider('slider-speed-boost', 'val-speed-boost', (v) => { appState.speedFactor = v; }, (v) => `× ${fr(v)}`);
    bindSlider('slider-altitude', 'val-altitude', (v) => { weather.altitude = v; }, (v) => `${fr(v, 0)} m`);
    bindSlider('slider-temp', 'val-temp', (v) => { weather.temp = v; }, (v) => `${fr(v, 0)} °C`);
    bindSlider('slider-wind-speed', 'val-wind-speed', (v) => { weather.windSpeed = v; }, (v) => `${v} km/h`);
    bindSlider('slider-wind-dir', 'val-wind-dir', (v) => { weather.windDir = v; }, (v) => `${v}°, ${windOrigin(v)}`);
}

function bindSlider(inputId, outputId, apply, format) {
    const input = $(inputId);
    input.oninput = () => {
        const value = parseFloat(input.value);
        apply(value);
        $(outputId).textContent = format(value);
        paintSlider(input);
        updateWeather();
    };
    input.oninput();
}

function updateWeather() {
    const { windSpeed, windDir, altitude, temp } = appState.weather;
    $('weather-hud').classList.toggle('is-calm', windSpeed === 0);
    $('wind-arrow').style.transform = `rotate(${windDir}deg)`;
    $('wind-speed-hud').textContent = windSpeed > 0 ? `${windSpeed} km/h` : 'Pas de vent';
    $('alt-temp-hud').textContent = `${fr(altitude, 0)} m, ${fr(temp, 0)} °C`;
}

const HISTORY_FORMAT = {
    Swing: (r) => [`${fr(r.carryDistance)} m`, `${fr(r.spinRpm, 0)} tr/min`],
    Chip: (r) => [`${fr(r.totalDistance)} m`, `dont ${fr(r.rollDistance)} m de roule`],
    Putt: (r) => [`${fr(r.totalDistance)} m`, `${fr(Math.abs(r.finalX), 2)} m d'écart`]
};

export function addHistoryItem(type, result, clubName) {
    const [mainVal, subVal] = HISTORY_FORMAT[type](result);
    appState.history.unshift({
        type,
        club: clubName,
        mainVal,
        subVal,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    saveHistory();
}

function renderHistory() {
    const cell = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
    const rows = appState.history.map((shot) => {
        const row = document.createElement('li');
        const club = shot.type === 'Putt' ? 'Putter' : `${shot.type}, ${shot.club}`;
        row.append(cell('time', shot.date), cell('span', club), cell('b', shot.mainVal), cell('span', shot.subVal));
        return row;
    });
    if (!rows.length) {
        const empty = cell('li', 'Aucun coup pour l\'instant. Frappez une balle, elle apparaîtra ici.');
        empty.className = 'empty';
        rows.push(empty);
    }
    $('history-list').replaceChildren(...rows);
}
