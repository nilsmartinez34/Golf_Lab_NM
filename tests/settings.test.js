/**
 * Réglages d'une partie, météo et conditions de jeu, sans affichage.
 */
import { DEFAULTS, RANGES, cleanSettings, drawConditions, loadSettings, saveSettings } from '../src/game/settings.js';
import { Weather, WEATHER_TYPES } from '../src/game/weather.js';
import { BallSim, runShot } from '../src/game/ballSim.js';
import { HoleField } from '../src/game/holeField.js';
import { HOLES } from '../src/game/course.js';
import { CLUBS, launchParams } from '../src/game/shot.js';
import { distanceText } from '../src/game/hud.js';
import { describe, test, expect } from './runner.js';

const TYPES = Object.values(WEATHER_TYPES);
const memory = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

describe('Réglages', () => {
    test('les réglages sont mémorisés', () => {
        const storage = memory();
        saveSettings({ ...DEFAULTS, display: 'guided', stimp: 14, length: 'back' }, storage);
        const again = loadSettings(storage);
        expect(again.display).toBe('guided');
        expect(again.stimp).toBe(14);
        expect(again.length).toBe('back');
    });
    test('une valeur inconnue revient à la valeur par défaut', () => {
        const clean = cleanSettings({ length: 'x', weather: 'neige', stimp: 99, display: 1 });
        expect(clean.length).toBe('all');
        expect(clean.weather).toBe('random');
        expect(clean.stimp).toBe(null);
        expect(clean.display).toBe('simple');
    });
    test('on peut choisir 18 trous sous la pluie avec un stimp de 14', () => {
        const conditions = drawConditions({ ...DEFAULTS, weather: 'rainy', stimp: 14 });
        expect(RANGES.all.end).toBe(18);
        expect(conditions.type).toBe('rainy');
        expect(conditions.stimp).toBe(14);
    });
});

describe('Météo', () => {
    test('le premier trou a le temps choisi', () => {
        for (const type of TYPES) for (let seed = 1; seed < 20; seed++) expect(new Weather({ type, seed }).at(0).type).toBe(type);
    });
    test('un trou retrouve toujours les mêmes conditions', () => {
        const a = new Weather({ type: 'windy', seed: 1234 }), b = new Weather({ type: 'windy', seed: 1234 });
        b.at(3);
        for (const rank of [0, 5, 17]) expect(JSON.stringify(b.at(rank))).toBe(JSON.stringify(a.at(rank)));
    });
    test('sans évolution, rien ne change', () => {
        const weather = new Weather({ type: 'sunset', evolution: false, seed: 7 });
        expect(JSON.stringify(weather.at(17))).toBe(JSON.stringify(weather.at(0)));
    });
    test('avec évolution, le temps finit par changer', () => {
        const changed = Array.from({ length: 20 }, (_, seed) => new Weather({ type: 'sunny', seed: seed + 1 }).at(17).type).filter((t) => t !== 'sunny');
        expect(changed.length).toBeGreaterThan(0);
    });
    test('vent et température sont des nombres entiers', () => {
        for (const type of TYPES) {
            const { wind, temp } = new Weather({ type, seed: 99 }).at(6);
            expect(Number.isInteger(wind.speed)).toBe(true);
            expect(Number.isInteger(temp)).toBe(true);
        }
    });
});

describe('Conditions de jeu', () => {
    const field = new HoleField(HOLES[0]);
    const drive = (conditions) => {
        const sim = new BallSim(field, [], () => 0.5, 0, null, conditions);
        sim.ignorePin = true;
        sim.place(0, 0);
        sim.launch(launchParams({ type: 'full', club: CLUBS[0], power: 1, surface: 'tee' }), 0, null);
        return runShot(sim);
    };
    test('le froid raccourcit le vol', () => {
        expect(drive({ temp: 5 }).carry).toBeLessThan(drive({ temp: 30 }).carry);
    });
    test('un sol mouillé réduit la roule', () => {
        const dry = drive({ temp: 15 }), wet = drive({ temp: 15, wet: 1 });
        expect(wet.total - wet.carry).toBeLessThan(dry.total - dry.carry - 2);
    });
});

describe('Affichage', () => {
    test('le mode guidé donne la distance exacte', () => {
        expect(distanceText(147.4, 'guided')).toBe('147 m');
        expect(distanceText(3.44, 'guided')).toBe('3,4 m');
    });
    test('le mode simple arrondit à la dizaine, sans jamais afficher 0 m près du trou', () => {
        expect(distanceText(147.4, 'simple')).toBe('150 m');
        expect(distanceText(3.4, 'simple')).toBe('3 m');
        expect(distanceText(0.4, 'simple')).toBe('1 m');
    });
});
