/**
 * Météo d'une partie. Tout se déduit du type choisi, de la graine et du rang du trou :
 * un trou rejoué ou rechargé retrouve donc les mêmes conditions. Sans affichage.
 */
import { makeRng } from './noise.js';

export const WEATHER_TYPES = {
    SUNNY: 'sunny',
    CLOUDY: 'cloudy',
    WINDY: 'windy',
    RAINY: 'rainy',
    SUNRISE: 'sunrise',
    SUNSET: 'sunset'
};

export const WEATHER_LABELS = {
    sunny: 'Beau temps',
    cloudy: 'Nuageux',
    windy: 'Venté',
    rainy: 'Pluie',
    sunrise: 'Soleil levant',
    sunset: 'Soleil couchant'
};

/** wind : km/h ; temp : °C ; stimp : effet sur la vitesse des greens ; wet : sol mouillé, de 0 à 1. */
const PRESETS = {
    sunny: { wind: [5, 15], temp: [20, 28], stimp: 0, wet: 0, next: ['cloudy', 'windy', 'sunset'] },
    cloudy: { wind: [8, 20], temp: [13, 20], stimp: -0.5, wet: 0, next: ['sunny', 'rainy', 'windy'] },
    windy: { wind: [20, 35], temp: [11, 19], stimp: -1, wet: 0, next: ['cloudy', 'sunny', 'rainy'] },
    rainy: { wind: [10, 25], temp: [6, 13], stimp: -2, wet: 1, next: ['cloudy', 'windy'] },
    sunrise: { wind: [3, 10], temp: [6, 12], stimp: 0.5, wet: 0, next: ['sunny', 'cloudy'] },
    sunset: { wind: [5, 12], temp: [15, 22], stimp: 0, wet: 0, next: ['cloudy', 'sunny'] }
};

const CHANGE = 0.1; // chance de changer de temps à chaque trou
const between = (rng, [low, high]) => low + rng() * (high - low);

function conditionsOf(type, rng) {
    const preset = PRESETS[type];
    return {
        type,
        windSpeed: between(rng, preset.wind),
        windHeading: rng() * Math.PI * 2,
        temp: between(rng, preset.temp),
        stimpModifier: preset.stimp,
        wet: preset.wet
    };
}

export class Weather {
    constructor({ type, evolution = true, seed = 1 } = {}) {
        this.type = Object.hasOwn(PRESETS, type) ? type : WEATHER_TYPES.SUNNY;
        this.evolution = evolution !== false;
        this.seed = seed;
    }

    /** Conditions du trou de rang `rank` (0 = premier trou joué). Vent et température arrondis. */
    at(rank) {
        const rng = makeRng(this.seed);
        let state = conditionsOf(this.type, rng);
        for (let i = 0; this.evolution && i < rank; i++) {
            if (rng() < CHANGE) {
                const { next } = PRESETS[state.type];
                state = conditionsOf(next[Math.floor(rng() * next.length)], rng);
                continue;
            }
            const [low, high] = PRESETS[state.type].wind;
            state.windSpeed = Math.min(high * 1.2, Math.max(low * 0.7, state.windSpeed + (rng() - 0.5) * high * 0.2));
            state.windHeading += (rng() - 0.5) * 0.5;
        }
        const { windSpeed, windHeading, temp, ...rest } = state;
        return { ...rest, temp: Math.round(temp), wind: { speed: Math.round(windSpeed), heading: windHeading } };
    }
}
