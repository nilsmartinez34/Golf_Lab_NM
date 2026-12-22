/**
 * Panneaux du practice : réglages, météo, historique et mémo.
 */
import { appState, saveHistory } from './state.js';

export function initUI() {
    // Settings Modal
    const settingsModal = document.getElementById('settings-modal');
    const weatherHud = document.getElementById('weather-hud');
    if (weatherHud) weatherHud.onclick = () => settingsModal.style.display = 'flex';

    const btnCloseSettings = document.getElementById('btnCloseSettings');
    if (btnCloseSettings) btnCloseSettings.onclick = () => settingsModal.style.display = 'none';

    // History Modal
    const historyModal = document.getElementById('history-modal');
    const btnHistoryTrigger = document.getElementById('btn-history-trigger');
    if (btnHistoryTrigger) {
        btnHistoryTrigger.onclick = () => {
            renderHistory();
            historyModal.style.display = 'flex';
        };
    }
    const btnCloseHistory = document.getElementById('btnCloseHistory');
    if (btnCloseHistory) btnCloseHistory.onclick = () => historyModal.style.display = 'none';

    const btnCloseMemo = document.getElementById('btnCloseMemo');
    if (btnCloseMemo) btnCloseMemo.onclick = () => {
        document.getElementById('memo-modal').style.display = 'none';
    };

    const memoModal = document.getElementById('memo-modal');
    const btnMemoTrigger = document.getElementById('btn-memo-trigger');
    if (btnMemoTrigger) btnMemoTrigger.onclick = () => { memoModal.style.display = 'flex'; };

    // Fermeture au clic sur le fond
    for (const modal of [settingsModal, historyModal, memoModal]) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) modal.style.display = 'none';
        });
    }

    // Weather HUD sync
    updateWeatherHUD();

    // Settings Sliders
    const boostSlider = document.getElementById('slider-speed-boost');
    if (boostSlider) {
        boostSlider.oninput = (e) => {
            appState.speedFactor = parseFloat(e.target.value);
            document.getElementById('val-speed-boost').textContent = `x${appState.speedFactor.toFixed(1)}`;
        };
    }

    // Weather Inputs
    const altSlider = document.getElementById('slider-altitude');
    const tempSlider = document.getElementById('slider-temp');
    const windSSlider = document.getElementById('slider-wind-speed');
    const windDSlider = document.getElementById('slider-wind-dir');

    if (altSlider) altSlider.oninput = (e) => {
        appState.weather.altitude = parseInt(e.target.value);
        document.getElementById('val-altitude').textContent = `${appState.weather.altitude}m`;
        updateWeatherHUD();
    };
    if (tempSlider) tempSlider.oninput = (e) => {
        appState.weather.temp = parseInt(e.target.value);
        document.getElementById('val-temp').textContent = `${appState.weather.temp}°C`;
        updateWeatherHUD();
    };
    if (windSSlider) windSSlider.oninput = (e) => {
        appState.weather.windSpeed = parseInt(e.target.value);
        document.getElementById('val-wind-speed').textContent = `${appState.weather.windSpeed} km/h`;
        updateWeatherHUD();
    };
    if (windDSlider) windDSlider.oninput = (e) => {
        appState.weather.windDir = parseInt(e.target.value);
        let dirLabel = "";
        const d = appState.weather.windDir;
        if (d >= 315 || d < 45) dirLabel = "dos";
        else if (d >= 45 && d < 135) dirLabel = "Cross-L";
        else if (d >= 135 && d < 225) dirLabel = "face";
        else dirLabel = "Cross-R";
        document.getElementById('val-wind-dir').textContent = `${d}° (${dirLabel})`;
        updateWeatherHUD();
    };
}

function updateWeatherHUD() {
    const w = appState.weather;
    const arrow = document.getElementById('wind-arrow');
    const speed = document.getElementById('wind-speed-hud');
    if (arrow) arrow.style.transform = `rotate(${w.windDir}deg)`;
    if (speed) speed.textContent = w.windSpeed > 0 ? `${w.windSpeed} km/h` : "NUL";

    const extra = document.getElementById('alt-temp-hud');
    if (extra) extra.textContent = `${w.altitude}m · ${w.temp}°C`;
}

const HISTORY_FORMAT = {
    Swing: (r) => [`${r.carryDistance.toFixed(1)} M`, `${Math.round(r.spinRpm)} RPM`],
    Chip: (r) => [`${r.totalDistance.toFixed(1)} M`, `${r.rollDistance.toFixed(1)}m de roule`],
    Putt: (r) => [`${r.totalDistance.toFixed(1)} M`, `${Math.abs(r.finalX).toFixed(2)}m d'écart`]
};

export function addHistoryItem(type, result, clubName) {
    const [mainVal, subVal] = HISTORY_FORMAT[type](result);
    const item = {
        type,
        club: clubName,
        mainVal,
        subVal,
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    appState.history.unshift(item);
    saveHistory();
    renderHistory();
}

export function openHistory() {
    renderHistory();
    document.getElementById('history-modal').style.display = 'flex';
}

function renderHistory() {
    const list = document.getElementById('history-list');
    if (!list) return;
    list.innerHTML = '';
    if (appState.history.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding:20px; color:rgba(255,255,255,0.2)">Aucune donnée</div>';
        return;
    }
    appState.history.forEach(h => {
        const div = document.createElement('div');
        div.className = 'history-item';
        div.innerHTML = `
            <div class="his-left">
                <span class="his-club">${(h.type === 'Swing' || h.type === 'Chip') ? h.club : 'PUTTER'}</span>
                <span class="his-date">${h.date}</span>
            </div>
            <div class="his-metrics">
                <div class="his-main">${h.mainVal}</div>
                <div class="his-sub">${h.subVal}</div>
            </div>
        `;
        list.appendChild(div);
    });
}

