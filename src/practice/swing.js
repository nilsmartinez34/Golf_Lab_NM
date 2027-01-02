/**
 * SWING : réglages d'impact, calcul du vol et métriques.
 */
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate } from './canvas.js';
import { addHistoryItem } from './panels.js';
import { $, clubChoices, fr, paintSlider, sideLabel, signed } from './widgets.js';

export function calculateSwing() {
    const club = appState.currentClub;
    const input = {
        clubSpeedMph: appState.power * appState.speedFactor,
        powerFactor: 1.0,
        efficiency: club.efficiency,
        pathDeviationDeg: appState.path,
        clubFaceAngle: appState.face,
        fullSwing: true
    };
    const params = PhysicsEngine.calculateLaunchParams(input, club, appState.attack);
    const result = PhysicsEngine.simulateTrajectory(params, appState.weather);
    appState.trajectoryResult = result;
    animate(result);
    updateSwingMetrics(result);
    addHistoryItem('Swing', result, club.name);
}

function updateSwingMetrics(res) {
    $('val-m1').textContent = fr(res.carryDistance);
    $('val-m2').textContent = fr(res.totalDistance);
    $('val-m3').textContent = fr(Math.abs(res.lateralDeviation));
    $('unit-m3').textContent = sideLabel(res.lateralDeviation);
    $('val-spin-back').textContent = fr(res.spinRpm, 0);
    $('val-spin-side').textContent = fr(res.sideSpinRpm, 0);
    $('val-smash').textContent = fr(res.smashFactor, 2);
    $('hud-club-speed').textContent = fr(res.clubHeadSpeedMph);
    $('hud-ball-speed').textContent = fr(res.ballSpeedMph);
    $('hud-path').textContent = `${signed(res.swingPath)}°`;
    $('hud-face').textContent = `${signed(res.faceToPath)}°`;
}

/**
 * Relie une paire de boutons à un angle, par pas de 0,5°, et incline son schéma.
 * Les schémas doublent l'angle pour rester lisibles.
 */
function bindAngle(name, labelId, limit, center, sense = 1) {
    const render = () => {
        $(labelId).textContent = `${signed(appState[name])}°`;
        $(`icon-${name}`).setAttribute('transform', `rotate(${appState[name] * 2 * sense} ${center})`);
    };
    const nudge = (delta) => {
        appState[name] = Math.max(-limit, Math.min(limit, appState[name] + delta));
        render();
    };
    $(`btn-${name}-plus`).onclick = () => nudge(0.5);
    $(`btn-${name}-minus`).onclick = () => nudge(-0.5);
    render();
}

export function initSwingUI() {
    const slider = $('input-power');
    const renderPower = () => {
        $('speed-label').textContent = `${appState.power} mph`;
        paintSlider(slider);
    };
    slider.value = appState.power;
    slider.oninput = () => {
        appState.power = parseFloat(slider.value);
        renderPower();
    };
    renderPower();

    bindAngle('path', 'path-label', 20, '24 24');
    bindAngle('face', 'face-angle-label', 15, '24 25');
    bindAngle('attack', 'attack-label', 10, '24 26', -1);

    clubChoices($('club-belt'), appState.currentClub, (club) => { appState.currentClub = club; });
    $('btnSwing').onclick = calculateSwing;
}
