/**
 * CHIP : petit jeu, vol court puis roulement selon la vitesse du green.
 */
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate } from './canvas.js';
import { addHistoryItem } from './panels.js';
import { $, choices, clubChoices, fr, paintSlider } from './widgets.js';

const GREEN_SPEEDS = [6, 8, 10, 12, 14];

export function initChipUI() {
    clubChoices($('chip-clubs'), appState.chipClub, (club) => { appState.chipClub = club; });
    choices($('green-speeds'), GREEN_SPEEDS.map((value) => ({ value, label: String(value) })), appState.chipGreenSpeed,
        (value) => { appState.chipGreenSpeed = value; });

    const renderPos = () => {
        const pos = appState.chipBallPos;
        $('val-ball-pos').textContent = `${pos > 0 ? '+' : ''}${fr(pos, 0)} cm`;
    };
    const movePos = (delta) => {
        appState.chipBallPos = Math.max(-20, Math.min(20, appState.chipBallPos + delta));
        renderPos();
    };
    $('btn-pos-minus').onclick = () => movePos(-1);
    $('btn-pos-plus').onclick = () => movePos(1);
    renderPos();

    const slider = $('chip-input-power');
    slider.oninput = () => {
        $('chip-speed-label').textContent = `${slider.value} mph`;
        paintSlider(slider);
    };
    slider.oninput();

    $('btnChip').onclick = calculateChip;
}

export function calculateChip() {
    const club = appState.chipClub;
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
    $('chip-val-carry').textContent = fr(res.carryDistance);
    $('chip-val-roll').textContent = fr(res.rollDistance);
    $('chip-val-total').textContent = fr(res.totalDistance);
    $('chip-val-apex').textContent = fr(res.maxHeight);
    $('chip-val-ratio').textContent = Math.round((res.rollDistance / res.totalDistance * 100) || 0);
    $('chip-val-loft').textContent = fr(params.launchAngleDeg);
    $('chip-val-spin').textContent = fr(params.backSpinRpm, 0);
}
