/**
 * Rendu Canvas 2D du practice : décors, trajectoires et animation.
 */
import { appState } from './state.js';

const PIXELS_PER_METER = 50;

/**
 * INTERPOLATE COLOR BASED ON SPEED
 * Returns a color between Green (slow) and Red (fast).
 * @param {number} speed Current speed
 * @param {number} maxSpeed Max speed for normalization
 */
function getSpeedColor(speed, maxSpeed) {
    if (!maxSpeed || maxSpeed <= 0) {
        return 'rgba(255,255,255,1)'; // Fallback: white
    }
    const ratio = Math.max(0, Math.min(1, speed / maxSpeed));
    // Green (0, 255, 0) to Red (255, 0, 0)
    const r = Math.round(255 * ratio);
    const g = Math.round(255 * (1 - ratio));
    const b = 0;
    return `rgba(${r},${g},${b},1)`;
}

let context = null;
let frameRequest = 0;

export function initMainCanvas() {
    context = document.getElementById('golfCanvas').getContext('2d');
    window.addEventListener('resize', resizeCanvas);
}

export function resizeCanvas() {
    const { canvas } = context;
    if (!canvas.offsetWidth) return; // practice masqué
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    drawBackground(context, canvas);
}

function drawBackground(ctx, canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);


    if (appState.mode === 'swing') {
        drawSwingGrid(ctx, canvas);
        if (appState.trajectoryResult && !appState.trajectoryResult.isPutt && !appState.isAnimating) {
            drawPersistentSwingTrajectory(ctx, canvas, appState.trajectoryResult);
        }
    } else if (appState.mode === 'chip') {
        drawChipProfile(ctx, canvas);
        if (appState.trajectoryResult && !appState.trajectoryResult.isPutt && !appState.isAnimating) {
            drawPersistentChipProfile(ctx, canvas, appState.trajectoryResult);
        }
    } else {
        drawPuttGrid(ctx, canvas);
        if (appState.trajectoryResult && appState.trajectoryResult.isPutt && !appState.isAnimating) {
            drawPersistentTrajectory(ctx, canvas, appState.trajectoryResult);
        }
    }
}

function drawSwingGrid(ctx, canvas) {
    const horizonY = canvas.height * 0.38;
    const skyGradient = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGradient.addColorStop(0, '#1E40AF');
    skyGradient.addColorStop(1, '#60A5FA');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, horizonY);

    const groundGradient = ctx.createLinearGradient(0, horizonY, 0, canvas.height);
    groundGradient.addColorStop(0, '#064E3B');
    groundGradient.addColorStop(1, '#10B981');
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, horizonY, canvas.width, canvas.height - horizonY);

    const groundStartY = canvas.height * 0.88;
    const groundRange = groundStartY - horizonY;
    const k = 0.0052;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1;
    const lateralLines = 10;
    for (let i = -lateralLines; i <= lateralLines; i++) {
        ctx.beginPath();
        for (let d = 0; d <= 400; d += 10) {
            const scale = Math.exp(-k * d);
            const x = (canvas.width * 0.5) + (i * 20 * scale);
            const y = horizonY + (groundRange * scale);
            if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    for (let d = 0; d <= 300; d += 50) {
        const scale = Math.exp(-k * d);
        const y = horizonY + (groundRange * scale);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText(`${d}m`, 10, y - 5);
    }
}

function drawChipProfile(ctx, canvas) {
    const { maxDist, maxHeight, minHeight } = appState.chipBounds;

    // Ground line at Y=0, positioned lower for more flight space (85% from top)
    const groundY = canvas.height * 0.85;

    // Sky gradient (above ground)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, '#1E3A8A');
    skyGrad.addColorStop(1, '#3B82F6');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, groundY);

    // Ground (below Y=0)
    ctx.fillStyle = '#15803D';
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.font = '10px Inter';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.textAlign = 'center';

    const pxPerM = canvas.width / maxDist;
    const verticalPxPerM = groundY / maxHeight;

    // Vertical grid lines (distance markers)
    for (let d = 0; d <= maxDist; d += 5) {
        const x = d * pxPerM;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
        if (d % 10 === 0) {
            ctx.fillText(`${d}m`, x, groundY + 15);
        }
    }

    // Horizontal grid lines (height markers)
    for (let h = minHeight; h <= maxHeight; h += 5) {
        const y = groundY - (h * verticalPxPerM);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();

        // Label significant heights
        if (h % 10 === 0 || h === 0) {
            ctx.textAlign = 'left';
            ctx.fillText(`${h}m`, 5, y - 3);
            ctx.textAlign = 'center';
        }
    }
}

function drawPuttGrid(ctx, canvas) {
    // 1. Bird's Eye Green Background
    const greenGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 50, canvas.width / 2, canvas.height / 2, canvas.width);
    greenGrad.addColorStop(0, '#065F46'); // Darker center
    greenGrad.addColorStop(1, '#064E3B'); // Very dark edges
    ctx.fillStyle = greenGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2;
    const cy = canvas.height - 100;
    const gridStep = 0.5 * PIXELS_PER_METER;

    ctx.strokeStyle = 'rgba(74, 222, 128, 0.15)';
    ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '10px Inter';

    // Vertical Lines & Lateral Labels
    ctx.textAlign = 'center';
    for (let x = cx, d = 0; x < canvas.width; x += gridStep, d += 0.5) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        if (d > 0 && Number.isInteger(d)) ctx.fillText(`${d}m R`, x, cy + 20);
    }
    for (let x = cx - gridStep, d = 0.5; x > 0; x -= gridStep, d += 0.5) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        if (Number.isInteger(d)) ctx.fillText(`${d}m L`, x, cy + 20);
    }

    // Horizontal Lines & Depth Labels
    ctx.textAlign = 'left';
    for (let y = cy, d = 0; y < canvas.height; y += gridStep, d += 0.5) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
        if (d > 0 && Number.isInteger(d)) ctx.fillText(`+${d}m`, cx + 10, y - 2);
    }
    for (let y = cy - gridStep, d = 0.5; y > 0; y -= gridStep, d += 0.5) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
        if (Number.isInteger(d)) {
            const label = d === appState.puttDist ? `HOLE (${d}m)` : `${d}m`;
            ctx.fillStyle = d === appState.puttDist ? '#4ADE80' : 'rgba(255, 255, 255, 0.4)';
            ctx.fillText(label, cx + 10, y - 2);
        }
    }

    // 2. Start Position (Ball)
    ctx.fillStyle = 'white';
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.stroke();

    // 3. Aim Target (Crosshair)
    const aimAngleRad = appState.puttAim * Math.PI / 180;
    const aimDisplacement = appState.puttPlayAs * Math.sin(aimAngleRad);
    const aimDepth = appState.puttPlayAs * Math.cos(aimAngleRad);
    const aimX = cx + aimDisplacement * PIXELS_PER_METER;
    const aimY = cy - aimDepth * PIXELS_PER_METER;

    ctx.strokeStyle = '#FACC15'; // Yellow Aim
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(aimX - 10, aimY); ctx.lineTo(aimX + 10, aimY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(aimX, aimY - 10); ctx.lineTo(aimX, aimY + 10); ctx.stroke();

    // 4. Hole (The Goal)
    const holeY = cy - appState.puttDist * PIXELS_PER_METER;
    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(cx, holeY, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 2; ctx.stroke();

    // Flagstick shadow/base representation
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(cx, holeY, 2, 0, Math.PI * 2); ctx.fill();
}

function drawPersistentSwingTrajectory(ctx, canvas, result) {
    if (!result.path || result.isPutt) return;
    const hY = canvas.height * 0.38, gY = canvas.height * 0.88, gR = gY - hY, k = 0.0052, VIEW_SCALE = 20.0;
    const flightEnd = result.flightPathEndIndex || result.path.length;

    let maxSpeed = 0;
    result.path.forEach(p => { if (p.speed > maxSpeed) maxSpeed = p.speed; });

    ctx.lineWidth = 2;
    for (let i = 1; i < result.path.length; i++) {
        const p0 = result.path[i - 1];
        const p1 = result.path[i];
        const sc0 = Math.exp(-k * p0.x), sc1 = Math.exp(-k * p1.x);
        const sx0 = (canvas.width * 0.5) + (p0.y * sc0 * VIEW_SCALE);
        const sy0 = (hY + (gR * sc0)) - (p0.z * sc0 * VIEW_SCALE);
        const sx1 = (canvas.width * 0.5) + (p1.y * sc1 * VIEW_SCALE);
        const sy1 = (hY + (gR * sc1)) - (p1.z * sc1 * VIEW_SCALE);

        if (i <= flightEnd) {
            ctx.strokeStyle = getSpeedColor(p1.speed || 0, maxSpeed);
        } else {
            ctx.strokeStyle = '#FACC15'; // Roll
        }

        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx1, sy1);
        ctx.stroke();
    }
}

function drawPersistentTrajectory(ctx, canvas, result) {
    if (!result.isPutt) return;
    const cx = canvas.width / 2, cy = canvas.height - 100;

    let maxSpeed = 0;
    result.path.forEach(p => { if (p.speed > maxSpeed) maxSpeed = p.speed; });

    ctx.lineWidth = 2;
    for (let i = 1; i < result.path.length; i++) {
        const p0 = result.path[i - 1];
        const p1 = result.path[i];
        const px0 = cx + p0.x * PIXELS_PER_METER, py0 = cy - p0.y * PIXELS_PER_METER;
        const px1 = cx + p1.x * PIXELS_PER_METER, py1 = cy - p1.y * PIXELS_PER_METER;

        ctx.strokeStyle = getSpeedColor(p1.speed || 0, maxSpeed);
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px1, py1);
        ctx.stroke();
    }

    if (result.apexPoint) {
        const ax = cx + result.apexPoint.x * PIXELS_PER_METER, ay = cy - result.apexPoint.y * PIXELS_PER_METER;
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(ax, ay, 4, 0, Math.PI * 2); ctx.fill();
    }
}

function drawPersistentChipProfile(ctx, canvas, result) {
    const { maxDist, maxHeight, minHeight } = appState.chipBounds;

    const groundY = canvas.height * 0.85;
    const pxPerM = canvas.width / maxDist;
    const verticalPxPerM = groundY / maxHeight;

    const flightEnd = result.flightPathEndIndex || result.path.length;

    // Determine max speed during flight for color normalization
    let maxSpeed = 0;
    for (let i = 0; i < flightEnd; i++) {
        const p = result.path[i];
        if (p && typeof p.speed === 'number' && p.speed > maxSpeed) {
            maxSpeed = p.speed;
        }
    }

    // Draw flight phase with speed-based color
    ctx.lineWidth = 2;
    for (let i = 1; i < flightEnd; i++) {
        const p0 = result.path[i - 1];
        const p1 = result.path[i];
        if (!p0 || !p1) continue;
        const speed = typeof p1.speed === 'number' ? p1.speed : 0;
        ctx.strokeStyle = getSpeedColor(speed, maxSpeed);
        ctx.beginPath();
        const x0 = p0.x * pxPerM;
        const y0 = groundY - (p0.z * verticalPxPerM);
        const x1 = p1.x * pxPerM;
        const y1 = groundY - (p1.z * verticalPxPerM);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
    }

    // Draw roll phase (yellow)
    ctx.beginPath();
    ctx.strokeStyle = '#FACC15';
    for (let i = flightEnd - 1; i < result.path.length; i++) {
        if (i < 0) continue;
        const p = result.path[i];
        const cx = p.x * pxPerM;
        const cy = groundY - (p.z * verticalPxPerM);
        if (i === flightEnd - 1) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
}

export function stopAnimation() {
    cancelAnimationFrame(frameRequest);
    appState.isAnimating = false;
}

export function animate(result) {
    stopAnimation();
    const canvas = document.getElementById('golfCanvas');
    const ctx = canvas.getContext('2d');
    let frame = 0;
    appState.isAnimating = true;
    const isPutt = result.isPutt;
    const cx = canvas.width / 2, cy = canvas.height - 100;

    function step() {
        if (frame >= result.path.length) {
            appState.isAnimating = false;
            drawBackground(ctx, canvas);
            return;
        }
        drawBackground(ctx, canvas);
        ctx.beginPath();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;

        if (isPutt) {
            let maxSpeed = 0;
            result.path.forEach(p => { if (p.speed > maxSpeed) maxSpeed = p.speed; });

            for (let i = 1; i <= frame && i < result.path.length; i++) {
                const p0 = result.path[i - 1];
                const p1 = result.path[i];
                ctx.strokeStyle = getSpeedColor(p1.speed || 0, maxSpeed);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cx + p0.x * PIXELS_PER_METER, cy - p0.y * PIXELS_PER_METER);
                ctx.lineTo(cx + p1.x * PIXELS_PER_METER, cy - p1.y * PIXELS_PER_METER);
                ctx.stroke();
            }
            const currentP = result.path[frame];
            if (currentP) {
                ctx.fillStyle = 'white';
                ctx.beginPath(); ctx.arc(cx + currentP.x * PIXELS_PER_METER, cy - currentP.y * PIXELS_PER_METER, 5, 0, Math.PI * 2); ctx.fill();
            }
        } else if (appState.mode === 'chip') {
            const { maxDist, maxHeight: maxH } = appState.chipBounds;
            const groundY = canvas.height * 0.85;
            const pxPerM = canvas.width / maxDist;
            const verticalPxPerM = groundY / maxH;
            const flightEnd = result.flightPathEndIndex || result.path.length;

            let maxSpeed = 0;
            result.path.forEach(p => { if (p.speed > maxSpeed) maxSpeed = p.speed; });

            for (let i = 1; i <= frame && i < result.path.length; i++) {
                const p0 = result.path[i - 1];
                const p1 = result.path[i];
                if (!p0 || !p1) continue;

                if (i <= flightEnd) {
                    ctx.strokeStyle = getSpeedColor(p1.speed || 0, maxSpeed);
                } else {
                    ctx.strokeStyle = '#FACC15';
                }

                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(p0.x * pxPerM, groundY - (p0.z * verticalPxPerM));
                ctx.lineTo(p1.x * pxPerM, groundY - (p1.z * verticalPxPerM));
                ctx.stroke();
            }
            const currentP = result.path[frame];
            if (currentP) {
                ctx.fillStyle = 'white'; ctx.beginPath(); ctx.arc(currentP.x * pxPerM, groundY - (currentP.z * verticalPxPerM), 4, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            const hY = canvas.height * 0.38, gY = canvas.height * 0.88, gR = gY - hY, k = 0.0052, VS = 20.0, flightEnd = result.flightPathEndIndex || result.path.length;

            let maxSpeed = 0;
            result.path.forEach(p => { if (p.speed > maxSpeed) maxSpeed = p.speed; });

            for (let i = 1; i <= frame && i < result.path.length; i++) {
                const p0 = result.path[i - 1];
                const p1 = result.path[i];
                if (!p0 || !p1) continue;

                const sc0 = Math.exp(-k * p0.x), sc1 = Math.exp(-k * p1.x);
                const x0 = (canvas.width * 0.5) + (p0.y * sc0 * VS), y0 = (hY + (gR * sc0)) - (p0.z * sc0 * VS);
                const x1 = (canvas.width * 0.5) + (p1.y * sc1 * VS), y1 = (hY + (gR * sc1)) - (p1.z * sc1 * VS);

                if (i <= flightEnd) {
                    ctx.strokeStyle = getSpeedColor(p1.speed || 0, maxSpeed);
                } else {
                    ctx.strokeStyle = '#FACC15';
                }

                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
                ctx.stroke();
            }

            const currentP = result.path[frame];
            if (currentP) {
                const sc = Math.exp(-k * currentP.x);
                const ballScreenX = (canvas.width * 0.5) + (currentP.y * sc * VS);
                const ballScreenY = (hY + (gR * sc)) - (currentP.z * sc * VS);
                const groundYAtBall = hY + (gR * sc);

                // Ombre réaliste projetée au sol
                const shadowRadius = Math.max(1.5, 7 * sc);
                const shadowOpacity = Math.max(0.08, 0.40 - (currentP.z * 0.012));
                ctx.fillStyle = `rgba(0, 0, 0, ${shadowOpacity})`;
                ctx.beginPath();
                ctx.ellipse(ballScreenX, groundYAtBall, shadowRadius * 1.5, shadowRadius * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();

                // Balle
                ctx.fillStyle = 'white';
                ctx.beginPath();
                ctx.arc(ballScreenX, ballScreenY, Math.max(2, 6 * sc), 0, Math.PI * 2);
                ctx.fill();
            }
        }
        frame += 2;
        frameRequest = requestAnimationFrame(step);
    }
    step();
}

