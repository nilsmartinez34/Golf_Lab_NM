/**
 * Rendu 2D du practice : décor mis en cache, trajectoire et animation.
 *
 * Chaque vue fournit : key (change quand le décor change), backdrop(ctx), project(point),
 * ball(ctx, point) et marks(ctx, result, done).
 */
import { appState } from './state.js';
import { swingView } from './view-swing.js';
import { chipView } from './view-chip.js';
import { puttView } from './view-putt.js';
import { INK, speedColor } from './draw.js';

const VIEWS = { swing: swingView, chip: chipView, putt: puttView };
const POINTS_PER_SECOND = 120; // la physique calcule 100 points par seconde

let canvas = null;
let context = null;
let frameRequest = 0;
let width = 0;
let height = 0;
const cache = { canvas: document.createElement('canvas'), key: '' };

export function initMainCanvas() {
    canvas = document.getElementById('golfCanvas');
    context = canvas.getContext('2d');
    new ResizeObserver(resizeCanvas).observe(canvas);
}

export function resizeCanvas() {
    if (!canvas.offsetWidth) return; // practice masqué
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.offsetWidth;
    height = canvas.offsetHeight;
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
        for (const target of [canvas, cache.canvas]) {
            target.width = w;
            target.height = h;
        }
        cache.key = '';
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!appState.isAnimating) draw();
}

function draw(frame = Infinity) {
    const view = VIEWS[appState.mode](width, height, appState);
    const key = `${appState.mode} ${view.key}`;
    if (key !== cache.key) {
        const ctx = cache.canvas.getContext('2d');
        ctx.setTransform(context.getTransform());
        ctx.clearRect(0, 0, width, height);
        view.backdrop(ctx);
        cache.key = key;
    }
    context.drawImage(cache.canvas, 0, 0, width, height);

    const result = appState.trajectoryResult;
    if (!result?.path.length) {
        view.ball(context, { x: 0, y: 0, z: 0 });
        return;
    }
    const last = result.path.length - 1;
    const done = frame >= last;
    drawPath(context, view, result, Math.min(frame, last));
    view.marks(context, result, done);
    if (!done) view.ball(context, result.path[Math.floor(frame)]);
}

/** Trace cernée de sombre pour rester lisible sur le ciel comme sur l'herbe. */
function drawPath(ctx, view, result, until) {
    const flightEnd = result.flightPathEndIndex ?? result.path.length;
    const maxSpeed = result.path.reduce((max, p) => Math.max(max, p.speed || 0), 0);
    const step = 3;
    const points = [];
    for (let i = 0; i < until; i += step) points.push(i);
    points.push(Math.floor(until));

    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (const i of points) {
        const p = view.project(result.path[i]);
        ctx.lineTo(p.x, p.y);
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.45;
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    for (let n = 1; n < points.length; n++) {
        const a = view.project(result.path[points[n - 1]]);
        const b = view.project(result.path[points[n]]);
        ctx.strokeStyle = points[n] > flightEnd ? '#ffffff' : speedColor((result.path[points[n]].speed || 0) / (maxSpeed || 1));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
    }
    ctx.restore();
}

export function stopAnimation() {
    cancelAnimationFrame(frameRequest);
    appState.isAnimating = false;
}

export function animate(result) {
    stopAnimation();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw();
        return;
    }
    appState.isAnimating = true;
    let start = null;
    const step = (now) => {
        start ??= now;
        const frame = (now - start) / 1000 * POINTS_PER_SECOND;
        if (frame >= result.path.length - 1) {
            appState.isAnimating = false;
            draw();
            return;
        }
        draw(frame);
        frameRequest = requestAnimationFrame(step);
    };
    frameRequest = requestAnimationFrame(step);
}
