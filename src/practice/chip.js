/**
 * CHIP : petit jeu, vol court puis roulement selon la vitesse du green.
 */
import { PhysicsEngine, GOLF_BAG } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate } from './canvas.js';
import { addHistoryItem } from './panels.js';

const $ = (id) => document.getElementById(id);
const GREEN_SPEEDS = [6, 8, 10, 12, 14];

export function initChipUI() {
    const clubSelect = $('chip-club-select');
    clubSelect.innerHTML = Object.keys(GOLF_BAG)
        .map((code) => `<option value="${code}" ${code === 'SW' ? 'selected' : ''}>${code}</option>`)
        .join('');

    const renderPos = () => {
        const pos = appState.chipBallPos;
        $('val-ball-pos').textContent = `${pos > 0 ? '+' : ''}${pos} cm`;
    };
    const movePos = (delta) => {
        appState.chipBallPos = Math.max(-20, Math.min(20, appState.chipBallPos + delta));
        renderPos();
    };
    $('btn-pos-minus').onclick = () => movePos(-1);
    $('btn-pos-plus').onclick = () => movePos(1);
    renderPos();

    $('chip-input-power').oninput = (e) => {
        $('chip-speed-label').textContent = `${e.target.value} MPH`;
    };

    const btnGreen = $('btn-green-speed');
    btnGreen.textContent = `GRN ${appState.chipGreenSpeed}`;
    btnGreen.onclick = () => {
        const next = (GREEN_SPEEDS.indexOf(appState.chipGreenSpeed) + 1) % GREEN_SPEEDS.length;
        appState.chipGreenSpeed = GREEN_SPEEDS[next];
        btnGreen.textContent = `GRN ${appState.chipGreenSpeed}`;
    };

    $('btnChip').onclick = calculateChip;
}

export function calculateChip() {
    const club = GOLF_BAG[$('chip-club-select').value];
    const pos = appState.chipBallPos;
    const input = {
        clubSpeedMph: parseFloat($('chip-input-power').value),
        powerFactor: 1.0,
        efficiency: 1.0,
        pathDeviationDeg: 0,
        clubFaceAngle: 0
    };

    const params = PhysicsEngine.calculateLaunchParams(input, club, club.attackAngle + (pos * 0.5));
    params.launchAngleDeg += (pos * 0.5);

    const result = PhysicsEngine.simulateChipping(params, appState.weather, appState.chipGreenSpeed);
    appState.trajectoryResult = result;

    // Échelle dynamique : arrondie aux 5 m supérieurs (min. 20 m de long, 10 m de haut)
    const next5 = (v) => Math.ceil(v / 5) * 5;
    appState.chipBounds.maxDist = Math.max(20, next5(result.totalDistance));
    appState.chipBounds.maxHeight = Math.max(10, next5(result.maxHeight));

    animate(result);
    updateChipMetrics(result, params);
    addHistoryItem('Chip', result, club.name);
}

function updateChipMetrics(res, params) {
    $('chip-val-carry').textContent = res.carryDistance.toFixed(1);
    $('chip-val-roll').textContent = res.rollDistance.toFixed(1);
    $('chip-val-total').textContent = res.totalDistance.toFixed(1);
    $('chip-val-apex').textContent = res.maxHeight.toFixed(1);
    $('chip-val-ratio').textContent = Math.round((res.rollDistance / res.totalDistance * 100) || 0);
    $('chip-val-loft').textContent = params.launchAngleDeg.toFixed(1);
    $('chip-val-spin').textContent = Math.round(params.backSpinRpm);
}
