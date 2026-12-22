/**
 * PUTT : solveur d'Aim Point et animation du roulement.
 */
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate, resizeCanvas } from './canvas.js';
import { addHistoryItem, openHistory } from './panels.js';

const $ = (id) => document.getElementById(id);
const fr = (value) => value.toFixed(2).replace('.', ',');

export function initPuttUI({ onBack }) {
    const bind = (id, key, delta, min, max) => {
        $(id).onclick = () => {
            appState[key] = Math.max(min, Math.min(max, appState[key] + delta));
            updatePuttUI();
        };
    };
    bind('btn-dist-plus', 'puttDist', 0.5, 1, 20);
    bind('btn-dist-minus', 'puttDist', -0.5, 1, 20);
    bind('btn-slope-x-plus', 'slopeX', 0.5, -5, 5);
    bind('btn-slope-x-minus', 'slopeX', -0.5, -5, 5);
    bind('btn-slope-y-plus', 'slopeY', 0.5, -10, 10);
    bind('btn-slope-y-minus', 'slopeY', -0.5, -10, 10);

    $('btnPuttBack').onclick = onBack;
    $('btnPutt').onclick = () => {
        animate(appState.trajectoryResult);
        addHistoryItem('Putt', appState.trajectoryResult, 'Put');
    };
    $('btnResetPutt').onclick = () => {
        Object.assign(appState, { slopeX: 0, slopeY: 0, puttDist: 5 });
        updatePuttUI();
    };

    document.querySelector('.putt-actions-top .menu-btn').onclick = openHistory;
    const historyLabel = document.querySelector('.putt-sub-overlay .top-right');
    historyLabel.style.cursor = 'pointer';
    historyLabel.onclick = openHistory;

    updatePuttUI();
}

function updatePuttUI() {
    $('val-slope-x').textContent = `${fr(appState.slopeX)}°`;
    $('val-slope-y').textContent = `${fr(appState.slopeY)}°`;
    $('label-putt-dist').textContent = `${fr(appState.puttDist)}m`;
    solvePerfectPutt();
    resizeCanvas();
}

/** Cherche par itérations la visée et la force qui rentrent le putt. */
export function solvePerfectPutt() {
    const { puttDist: targetY, slopeX: sx, slopeY: sy } = appState;
    let aim = 0.0;
    let power = targetY * (1.0 + (sy > 0 ? sy * 0.15 : sy * 0.1));

    for (let i = 0; i < 5; i++) {
        const res = PhysicsEngine.calculatePutting(power, sx, sy, aim);
        aim -= (Math.atan2(res.finalX, targetY) * 180 / Math.PI) * 0.8;
    }
    for (let i = 0; i < 3; i++) {
        const res = PhysicsEngine.calculatePutting(power, sx, sy, aim);
        power -= (res.finalY - targetY) * 0.7;
    }

    const result = PhysicsEngine.calculatePutting(power, sx, sy, aim);
    const apex = result.path.reduce((best, p) => (Math.abs(p.x) > Math.abs(best.x) ? p : best), { x: 0, y: 0 });

    appState.puttAim = aim;
    appState.puttPlayAs = power;
    appState.trajectoryResult = { ...result, isPutt: true, apexPoint: apex };

    const displacement = power * Math.sin(aim * Math.PI / 180);
    $('putt-val-aim').textContent = fr(Math.abs(displacement));
    $('putt-unit-aim').textContent = displacement < 0 ? 'm LEFT' : displacement > 0 ? 'm RIGHT' : 'm';
    $('putt-val-playas').textContent = fr(power);
    $('putt-val-apex').textContent = `${fr(apex.x)} / ${fr(apex.y)}`;
}
