/**
 * Système météorologique pour Golf Lab.
 * Gère les conditions météo qui évoluent pendant une partie :
 * - Beau temps, vent, pluie, soleil levant/couchant
 * - Vent avec vitesse et direction variables
 * - Stimp des greens affecté par la météo
 * - Conditions visuelles (ciel, lumière)
 */
import { makeRng } from './noise.js';

/** Types de conditions météo */
export const WEATHER_TYPES = {
    SUNNY: 'sunny',
    CLOUDY: 'cloudy',
    WINDY: 'windy',
    RAINY: 'rainy',
    SUNRISE: 'sunrise',
    SUNSET: 'sunset'
};

/** Labels affichés */
export const WEATHER_LABELS = {
    [WEATHER_TYPES.SUNNY]: 'Beau temps',
    [WEATHER_TYPES.CLOUDY]: 'Nuageux',
    [WEATHER_TYPES.WINDY]: 'Venté',
    [WEATHER_TYPES.RAINY]: 'Pluie',
    [WEATHER_TYPES.SUNRISE]: 'Soleil levant',
    [WEATHER_TYPES.SUNSET]: 'Soleil couchant'
};

/** Configurations de base pour chaque type de météo */
const WEATHER_PRESETS = {
    [WEATHER_TYPES.SUNNY]: {
        windSpeed: [5, 15],      // km/h
        windVariation: 0.3,
        clouds: 0.2,
        sunElevation: 50,
        stimpModifier: 0,
        rain: 0,
        visibility: 1
    },
    [WEATHER_TYPES.CLOUDY]: {
        windSpeed: [8, 20],
        windVariation: 0.4,
        clouds: 0.7,
        sunElevation: 40,
        stimpModifier: -0.5,
        rain: 0,
        visibility: 0.9
    },
    [WEATHER_TYPES.WINDY]: {
        windSpeed: [20, 35],
        windVariation: 0.6,
        clouds: 0.4,
        sunElevation: 45,
        stimpModifier: -1,
        rain: 0,
        visibility: 0.95
    },
    [WEATHER_TYPES.RAINY]: {
        windSpeed: [10, 25],
        windVariation: 0.5,
        clouds: 0.9,
        sunElevation: 30,
        stimpModifier: -2,
        rain: 0.8,
        visibility: 0.6
    },
    [WEATHER_TYPES.SUNRISE]: {
        windSpeed: [3, 10],
        windVariation: 0.2,
        clouds: 0.3,
        sunElevation: 15,
        stimpModifier: 0.5,
        rain: 0,
        visibility: 0.85
    },
    [WEATHER_TYPES.SUNSET]: {
        windSpeed: [5, 12],
        windVariation: 0.3,
        clouds: 0.4,
        sunElevation: 10,
        stimpModifier: 0,
        rain: 0,
        visibility: 0.8
    }
};

/** Directions du vent (en radians, 0 = nord/-z) */
export const WIND_DIRECTIONS = {
    N: 0,
    NE: Math.PI / 4,
    E: Math.PI / 2,
    SE: 3 * Math.PI / 4,
    S: Math.PI,
    SW: 5 * Math.PI / 4,
    W: 3 * Math.PI / 2,
    NW: 7 * Math.PI / 4
};

export class Weather {
    constructor(config = {}) {
        this.config = {
            ...config,
            type: config.type || WEATHER_TYPES.SUNNY,
            evolution: config.evolution !== false, // évolue pendant la partie
            seed: config.seed || Date.now()
        };
        this.rng = makeRng(this.config.seed);
        this.current = this.#createInitial();
        this.holeCount = 0;
    }

    #createInitial() {
        const preset = WEATHER_PRESETS[this.config.type] || WEATHER_PRESETS[WEATHER_TYPES.SUNNY];
        const [minWind, maxWind] = preset.windSpeed;
        const windSpeed = minWind + this.rng() * (maxWind - minWind);
        const windHeading = this.rng() * Math.PI * 2;
        
        return {
            type: this.config.type,
            wind: {
                speed: windSpeed,
                heading: windHeading,
                gust: 0
            },
            clouds: preset.clouds,
            sunElevation: preset.sunElevation,
            stimpModifier: preset.stimpModifier,
            rain: preset.rain,
            visibility: preset.visibility,
            temperature: 20 + this.rng() * 10 - 5 // 15-30°C
        };
    }

    /** Avance la météo d'un trou (évolution progressive) */
    nextHole() {
        this.holeCount++;
        if (!this.config.evolution) return this.current;
        
        const preset = WEATHER_PRESETS[this.current.type];
        const evolutionRate = 0.15; // 15% de changement par trou
        
        // Variation du vent
        const windDrift = (this.rng() - 0.5) * evolutionRate * 2;
        this.current.wind.speed = Math.max(0, 
            this.current.wind.speed + windDrift * preset.windSpeed[1] * 0.3
        );
        this.current.wind.heading += (this.rng() - 0.5) * evolutionRate * Math.PI;
        
        // Variation des nuages
        this.current.clouds = Math.max(0, Math.min(1, 
            this.current.clouds + (this.rng() - 0.5) * evolutionRate
        ));
        
        // Parfois, changement de type de météo
        if (this.rng() < 0.1) { // 10% de chance par trou
            this.current.type = this.#evolveType();
            const newPreset = WEATHER_PRESETS[this.current.type];
            this.current.stimpModifier = newPreset.stimpModifier;
            this.current.rain = newPreset.rain;
        }
        
        return this.current;
    }

    #evolveType() {
        const types = Object.values(WEATHER_TYPES);
        const current = this.current.type;
        // Probabilités de transition
        const transitions = {
            [WEATHER_TYPES.SUNNY]: [WEATHER_TYPES.CLOUDY, WEATHER_TYPES.WINDY, WEATHER_TYPES.SUNSET],
            [WEATHER_TYPES.CLOUDY]: [WEATHER_TYPES.SUNNY, WEATHER_TYPES.RAINY, WEATHER_TYPES.WINDY],
            [WEATHER_TYPES.WINDY]: [WEATHER_TYPES.CLOUDY, WEATHER_TYPES.SUNNY, WEATHER_TYPES.RAINY],
            [WEATHER_TYPES.RAINY]: [WEATHER_TYPES.CLOUDY, WEATHER_TYPES.WINDY],
            [WEATHER_TYPES.SUNRISE]: [WEATHER_TYPES.SUNNY, WEATHER_TYPES.CLOUDY],
            [WEATHER_TYPES.SUNSET]: [WEATHER_TYPES.CLOUDY, WEATHER_TYPES.SUNNY]
        };
        const options = transitions[current] || types;
        return options[Math.floor(this.rng() * options.length)];
    }

    /** Vent actuel au format attendu par BallSim */
    getWind() {
        return {
            speed: this.current.wind.speed,
            heading: this.current.wind.heading
        };
    }

    /** Stimp effectif du green (de base + modificateur météo) */
    getStimp(baseStimp = null) {
        const base = baseStimp ?? this.config.stimpBase ?? 10;
        return Math.max(6, Math.min(16, base + this.current.stimpModifier));
    }

    /** Paramètres météo pour le moteur physique */
    getPhysicsParams() {
        return {
            windSpeed: this.current.wind.speed,
            windDir: this.current.wind.heading,
            temperature: this.current.temperature,
            rain: this.current.rain,
            visibility: this.current.visibility
        };
    }

    /** Paramètres pour l'affichage du ciel */
    getSkyParams() {
        const preset = WEATHER_PRESETS[this.current.type];
        return {
            type: this.current.type,
            clouds: this.current.clouds,
            sunElevation: this.current.sunElevation,
            visibility: this.current.visibility,
            rain: this.current.rain
        };
    }

    /** Label lisible de la météo actuelle */
    get label() {
        return WEATHER_LABELS[this.current.type] || this.current.type;
    }

    /** Résumé textuel */
    get summary() {
        const windDir = this.#windDirectionLabel(this.current.wind.heading);
        return `${this.label} — Vent ${Math.round(this.current.wind.speed)} km/h ${windDir}, Stimp ${this.getStimp()}`;
    }

    #windDirectionLabel(heading) {
        const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
        const index = Math.round(heading / (Math.PI / 4)) % 8;
        return dirs[index];
    }

    /** Réinitialise avec une nouvelle graine */
    reset(seed) {
        this.config.seed = seed || Date.now();
        this.rng = makeRng(this.config.seed);
        this.current = this.#createInitial();
        this.holeCount = 0;
    }
}

/** Crée une configuration météo par défaut */
export function defaultWeatherConfig() {
    return {
        type: WEATHER_TYPES.SUNNY,
        evolution: true,
        seed: Date.now()
    };
}

/** Présets de configuration rapide */
export const WEATHER_PRESETS_QUICK = {
    calm: { type: WEATHER_TYPES.SUNNY, evolution: false },
    breezy: { type: WEATHER_TYPES.WINDY, evolution: true },
    rainy: { type: WEATHER_TYPES.RAINY, evolution: true },
    sunrise: { type: WEATHER_TYPES.SUNRISE, evolution: false },
    sunset: { type: WEATHER_TYPES.SUNSET, evolution: false },
    dynamic: { type: WEATHER_TYPES.SUNNY, evolution: true }
};
