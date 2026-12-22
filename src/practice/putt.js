/**
 * PUTT : solveur d'Aim Point et animation du roulement.
 */
import { PhysicsEngine } from '../physics/PhysicsEngine.js';
import { appState } from './state.js';
import { animate, resizeCanvas, stopAnimation } from './canvas.js';
import { addHistoryItem } from './panels.js';
import { $, fr, sideLabel, signed } from './widgets.js';

export function initPuttUI() {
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

    $('btnPutt').onclick = () => {
        animate(appState.trajectoryResult);
        addHistoryItem('Putt', appState.trajectoryResult, 'Put');
    };
    $('btnResetPutt').onclick = () => {
        Object.assign(appState, { slopeX: 0, slopeY: 0, puttDist: 5 });
        updatePuttUI();
    };

    updatePuttUI();
}

function updatePuttUI() {
    const { slopeX, slopeY, puttDist } = appState;
    stopAnimation();
    $('val-slope-x').textContent = `${signed(slopeX)}°`;
    $('val-slope-y').textContent = `${signed(slopeY)}°`;
    $('hint-slope-x').textContent = slopeX === 0 ? '' : slopeX > 0 ? 'vers la droite' : 'vers la gauche';
    $('hint-slope-y').textContent = slopeY === 0 ? '' : slopeY > 0 ? 'en montée' : 'en descente';
    // schémas : angle doublé pour rester lisible
    $('icon-slope-x').setAttribute('transform', `rotate(${slopeX * 2} 24 28)`);
    $('icon-slope-y').setAttribute('transform', `rotate(${-slopeY * 2} 24 28)`);
    $('label-putt-dist').textContent = `${fr(puttDist)} m`;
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
    $('putt-val-aim').textContent = fr(Math.abs(displacement), 2);
    $('putt-unit-aim').textContent = sideLabel(displacement);
    $('putt-val-playas').textContent = fr(power, 2);
    $('putt-val-apex-x').textContent = fr(Math.abs(apex.x), 2);
    $('putt-val-apex-y').textContent = fr(apex.y, 2);
}
