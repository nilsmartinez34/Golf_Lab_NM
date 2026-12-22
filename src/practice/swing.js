/**
 * SWING : réglages d'impact, calcul du vol et métriques.
 */
import { PhysicsEngine, GOLF_BAG } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate } from './canvas.js';
import { addHistoryItem } from './panels.js';

const $ = (id) => document.getElementById(id);
const signed = (deg) => `${deg > 0 ? '+' : ''}${deg.toFixed(1)}°`;

export function calculateSwing() {
    const club = appState.currentClub;
    const input = {
        clubSpeedMph: appState.power * appState.speedFactor,
        powerFactor: 1.0,
        efficiency: club.efficiency,
        pathDeviationDeg: appState.path,
        clubFaceAngle: appState.face
    };
    const params = PhysicsEngine.calculateLaunchParams(input, club, appState.attack);
    const result = PhysicsEngine.simulateTrajectory(params, appState.weather);
    appState.trajectoryResult = result;
    animate(result);
    updateSwingMetrics(result);
    addHistoryItem('Swing', result, club.name);
}

function updateSwingMetrics(res) {
    $('val-m1').textContent = res.carryDistance.toFixed(1);
    $('val-m2').textContent = res.totalDistance.toFixed(1);
    $('val-m3').textContent = Math.abs(res.lateralDeviation).toFixed(1);
    $('unit-m3').textContent = res.lateralDeviation < 0 ? 'L' : 'R';
    $('val-spin-back').textContent = Math.round(res.spinRpm);
    $('val-spin-side').textContent = Math.round(res.sideSpinRpm);
    $('val-smash').textContent = res.smashFactor.toFixed(2);
    $('hud-club-speed').textContent = res.clubHeadSpeedMph.toFixed(1);
    $('hud-ball-speed').textContent = res.ballSpeedMph.toFixed(1);
    $('hud-path').textContent = signed(res.swingPath);
    $('hud-face').textContent = signed(res.faceToPath);
}

/** Relie une paire de boutons +/- à une valeur de l'état, par pas de 0,5°. */
function bindAngle(name, key, labelId, limit) {
    const render = () => { $(labelId).textContent = signed(appState[key]); };
    const nudge = (delta) => {
        appState[key] = Math.max(-limit, Math.min(limit, appState[key] + delta));
        render();
    };
    $(`btn-${name}-plus`).onclick = () => nudge(0.5);
    $(`btn-${name}-minus`).onclick = () => nudge(-0.5);
    render();
}

export function initSwingUI() {
    const powerInput = $('input-power');
    const renderPower = () => {
        $('speed-label').textContent = `${appState.power} MPH`;
        $('speed-fill-h').style.width = `${(appState.power / 150) * 100}%`;
    };
    powerInput.value = appState.power;
    powerInput.oninput = (e) => {
        appState.power = parseFloat(e.target.value);
        renderPower();
    };
    renderPower();

    bindAngle('path', 'path', 'path-label', 20);
    bindAngle('face', 'face', 'face-angle-label', 15);
    bindAngle('attack', 'attack', 'attack-label', 10);

    $('btnSwing').onclick = calculateSwing;
    initClubBelt();
}

function initClubBelt() {
    const belt = $('club-belt');
    belt.innerHTML = '';
    for (const club of Object.values(GOLF_BAG)) {
        const item = document.createElement('div');
        item.className = `club-item ${club === appState.currentClub ? 'active' : ''}`;
        item.textContent = club.name;
        item.onclick = () => {
            belt.querySelectorAll('.club-item').forEach((el) => el.classList.remove('active'));
            item.classList.add('active');
            appState.currentClub = club;
        };
        belt.appendChild(item);
    }
}
