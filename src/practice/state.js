/**
 * État partagé du practice (swing, chip, putt).
 */
import { GOLF_BAG } from '../physics/PhysicsEngine.js';

const HISTORY_KEY = 'golf_history';

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        return [];
    }
}

export const appState = {
    mode: 'swing',
    currentClub: GOLF_BAG.Dr,
    speedFactor: 1.0,
    trajectoryResult: null,

    // Swing (School) Inputs
    power: 90,
    path: 0,
    face: 0,
    attack: 0,

    // Putting Inputs
    puttDist: 5,
    puttAim: 0,
    slopeX: 3.0,
    slopeY: 0.0,
    isAnimating: false,

    history: loadHistory(),

    chipClub: GOLF_BAG.SW,

    weather: {
        altitude: 0,
        temp: 20,
        windSpeed: 0,
        windDir: 0
    },

    chipBallPos: 0,
    chipGreenSpeed: 10,
    chipBounds: {
        maxDist: 40,
        maxHeight: 20
    }
};

export function saveHistory() {
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(appState.history));
    } catch {
        // stockage indisponible (navigation privée) : l'historique reste en mémoire
    }
}
