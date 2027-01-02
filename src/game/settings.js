/**
 * Réglages d'une nouvelle partie, gardés dans le navigateur, et tirage de ses conditions.
 * Sans affichage.
 */
import { WEATHER_TYPES } from './weather.js';

const KEY = 'golf_lab_nm_settings';
export const STIMPS = [8, 9, 10, 11, 12, 13, 14, 15, 16];

/** Plage de trous de chaque format. */
export const RANGES = { all: { start: 0, end: 18 }, front: { start: 0, end: 9 }, back: { start: 9, end: 18 } };

/** stimp null = la vitesse prévue par le parcours. */
export const DEFAULTS = Object.freeze({ length: 'all', weather: 'random', evolution: true, stimp: null, display: 'simple' });

/** Réglages valides à partir d'une donnée quelconque. */
export function cleanSettings(raw) {
    const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
    return {
        length: pick(raw?.length, Object.keys(RANGES), DEFAULTS.length),
        weather: pick(raw?.weather, ['random', ...Object.values(WEATHER_TYPES)], DEFAULTS.weather),
        evolution: raw?.evolution !== false,
        stimp: pick(raw?.stimp, STIMPS, null),
        display: pick(raw?.display, ['simple', 'guided'], DEFAULTS.display)
    };
}

export function loadSettings(storage = globalThis.localStorage) {
    try {
        return cleanSettings(JSON.parse(storage.getItem(KEY)));
    } catch {
        return cleanSettings(null); // stockage indisponible ou illisible
    }
}

export function saveSettings(settings, storage = globalThis.localStorage) {
    try {
        storage.setItem(KEY, JSON.stringify(settings));
    } catch {
        // stockage indisponible : les réglages valent pour cette visite
    }
}

/** Conditions d'une partie : ce qu'il faut garder pour la reprendre à l'identique. */
export function drawConditions(settings, rng = Math.random, seed = Date.now()) {
    const types = Object.values(WEATHER_TYPES);
    const type = settings.weather === 'random' ? types[Math.floor(rng() * types.length)] : settings.weather;
    return { type, evolution: settings.evolution, seed, stimp: settings.stimp };
}
