/**
 * Partie en cours sur chaque parcours et cartes enregistrées.
 */
import { COURSES, courseById } from '../src/game/courses.js';
import { Cards, cardDiff } from '../src/game/cards.js';
import { Round, scoreName } from '../src/game/round.js';
import { describe, test, expect } from './runner.js';

const [PINES, ISLANDS] = COURSES;
const memory = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const pars = (course, extra = 0) => course.holes.map((h, i) => h.par + (i ? 0 : extra));
/** Joue les dix-huit trous dans le par, `extra` coups en plus au premier. */
function finish(course, storage, extra = 0) {
    const round = new Round(course, storage);
    round.reset();
    pars(course, extra).forEach((strokes, i) => {
        round.goTo(i);
        round.strokes = strokes;
        round.completeHole();
    });
    return round;
}

describe('Partie', () => {
    test('noms des scores', () => {
        expect(scoreName(1, 3)).toBe('Trou en un');
        expect(scoreName(3, 4)).toBe('Birdie');
        expect(scoreName(4, 4)).toBe('Par');
        expect(scoreName(9, 4)).toBe('+5');
    });
    test('les pénalités comptent et la partie se recharge', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.addStroke();
        round.addPenalty();
        round.addStroke();
        round.completeHole();
        round.goTo(round.nextIndex());
        const again = new Round(PINES, storage);
        expect(again.index).toBe(1);
        expect(again.scores[0]).toBe(3);
        expect(again.totals().diff).toBe(-1);
    });
    test('une sauvegarde illisible donne une partie neuve', () => {
        const round = new Round(PINES, { getItem: () => '{oups', setItem() {} });
        expect(round.index).toBe(0);
        expect(round.started).toBe(false);
    });
    test('partie finie après dix-huit trous', () => {
        const round = finish(PINES, memory());
        expect(round.finished).toBe(true);
        expect(round.nextIndex()).toBe(null);
    });
    test('chaque parcours garde sa propre partie', () => {
        const storage = memory();
        for (const [course, strokes] of [[PINES, 4], [ISLANDS, 6]]) {
            const round = new Round(course, storage);
            round.strokes = strokes;
            round.completeHole();
        }
        expect(new Round(PINES, storage).scores[0]).toBe(4);
        expect(new Round(ISLANDS, storage).scores[0]).toBe(6);
        expect(courseById('inconnu')).toBe(PINES);
    });
});

describe('Cartes enregistrées', () => {
    test('une partie finie donne une carte, une seule', () => {
        const storage = memory();
        const round = finish(ISLANDS, storage, 2);
        expect(round.archived).toBe(true);
        round.goTo(3);
        round.strokes = 9;
        round.completeHole(); // rejouer un trou ne crée pas de seconde carte
        const all = new Round(ISLANDS, storage).cards.all();
        expect(all.length).toBe(1);
        expect(cardDiff(all[0])).toBe(2);
        expect(all[0].course).toBe('archipel');
    });
    test('une partie inachevée ne donne pas de carte', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.strokes = 4;
        round.completeHole();
        expect(new Cards(storage).all().length).toBe(0);
    });
    test('une partie finie avant l\'existence des cartes est récupérée, sans date', () => {
        const storage = memory();
        storage.setItem('golf_lab_nm_scores_2', JSON.stringify({ index: 17, scores: pars(PINES, -1) }));
        for (let i = 0; i < 2; i++) new Round(PINES, storage); // une seule fois, même après rechargement
        const all = new Cards(storage).all();
        expect(all.length).toBe(1);
        expect(all[0].date).toBe(null);
        expect(cardDiff(all[0])).toBe(-1);
    });
    test('le record est la meilleure carte du parcours', () => {
        const cards = new Cards(memory());
        cards.add(PINES, pars(PINES, 3), new Date(1e12));
        cards.add(PINES, pars(PINES, -1), new Date(1.1e12));
        cards.add(PINES, pars(PINES, 1), new Date(1.2e12));
        expect(cardDiff(cards.best('pins'))).toBe(-1);
        expect(cards.best('archipel')).toBe(null);
        expect(cardDiff(cards.all()[0])).toBe(1); // la plus récente d'abord
        cards.remove(cards.best('pins').id);
        expect(cardDiff(cards.best('pins'))).toBe(1);
    });
    test('le fichier de secours se relit sans doublon et refuse le reste', () => {
        const from = new Cards(memory()), to = new Cards(memory());
        from.add(PINES, pars(PINES), new Date(1e12));
        const file = from.toFile();
        expect(to.fromFile(file)).toBe(1);
        expect(to.fromFile(file)).toBe(0);
        expect(to.all().length).toBe(1);
        for (const bad of ['{oups', '[]', '{"format":"autre","cards":[]}']) expect(to.fromFile(bad)).toBe(null);
        const forged = JSON.parse(file);
        forged.cards[0].id = 'x';
        forged.cards[0].scores[0] = '<b>1</b>';
        expect(to.fromFile(JSON.stringify(forged))).toBe(0);
    });
    test('un stockage refusé ne casse pas la partie', () => {
        const round = finish(PINES, { getItem: () => null, setItem() { throw new Error('plein'); } });
        expect(round.finished).toBe(true);
        expect(round.archived).toBe(false);
    });
    test('une plage de trous invalide est ignorée', () => {
        const storage = memory();
        storage.setItem(PINES.storage, JSON.stringify({
            index: 17,
            scores: pars(PINES).map((score, i) => i ? null : score),
            playRange: { start: 99, end: 100 }
        }));
        const round = new Round(PINES, storage);
        expect(round.playRange.start).toBe(0);
        expect(round.playRange.end).toBe(18);
        expect(round.finished).toBe(false);
        round.setPlayRange(9, 18);
        expect(round.playRange.start).toBe(9);
        expect(round.playRange.end).toBe(18);
        round.setPlayRange(99, 100);
        expect(round.playRange.start).toBe(9);
        expect(round.playRange.end).toBe(18);
    });
});

/** Joue tous les trous de la plage dans le par. */
function playRange(round) {
    for (let i = round.playRange.start; i < round.playRange.end; i++) {
        round.goTo(i);
        round.strokes = round.course.holes[i].par;
        round.completeHole();
    }
}

describe('Parties de 9 trous', () => {
    const FRONT = { start: 0, end: 9 }, BACK = { start: 9, end: 18 };
    test('un aller terminé apparaît dans les cartes et y reste', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.start(FRONT);
        playRange(round);
        expect(new Cards(storage).all().length).toBe(1);
        expect(new Cards(storage).all()[0].scores.length).toBe(9);
        // une partie de 18 trous ensuite ne l'efface pas
        new Cards(storage).add(PINES, pars(PINES), new Date(1e12));
        expect(new Cards(storage).all().length).toBe(2);
    });
    test('un retour se copie dans un fichier et se relit', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.start(BACK);
        playRange(round);
        const to = new Cards(memory());
        expect(to.fromFile(new Cards(storage).toFile())).toBe(1);
        expect(to.all()[0].start).toBe(9);
    });
    test('chaque format a son record', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.start(FRONT);
        playRange(round);
        const cards = new Cards(storage);
        expect(cards.best('pins')).toBe(null);
        expect(cards.best('pins', 'back')).toBe(null);
        expect(cardDiff(cards.best('pins', 'front'))).toBe(0);
    });
    test('une carte de 9 trous enregistrée par l\'ancienne version est récupérée', () => {
        const storage = memory();
        const scores = PINES.holes.map((h, i) => (i < 9 ? h.par : null));
        storage.setItem('golf_lab_nm_cards', JSON.stringify([{
            id: 'pins-vieux', course: 'pins', date: '2026-12-31T10:00:00.000Z', scores,
            pars: PINES.holes.map((h) => h.par), lengths: PINES.holes.map((h) => h.length)
        }]));
        const all = new Cards(storage).all();
        expect(all.length).toBe(1);
        expect(all[0].scores.length).toBe(9);
    });
    test('une carte illisible n\'est pas effacée par la suivante', () => {
        const storage = memory();
        storage.setItem('golf_lab_nm_cards', JSON.stringify([{ id: 'x', course: 'parcours-futur' }]));
        new Cards(storage).add(PINES, pars(PINES), new Date(1e12));
        expect(JSON.parse(storage.getItem('golf_lab_nm_cards')).length).toBe(2);
    });
    test('après un retour, une partie de 18 trous commence au trou 1', () => {
        const round = new Round(PINES, memory());
        round.start(BACK);
        playRange(round);
        round.start({ start: 0, end: 18 });
        expect(round.index).toBe(0);
        expect(round.finished).toBe(false);
    });
    test('la plage et les conditions survivent au rechargement', () => {
        const storage = memory();
        const round = new Round(PINES, storage);
        round.start(FRONT, { type: 'rainy', evolution: false, seed: 42, stimp: 14 });
        round.strokes = 4;
        round.completeHole();
        const again = new Round(PINES, storage);
        expect(again.playRange.end).toBe(9);
        expect(again.started).toBe(true);
        expect(again.conditions.type).toBe('rainy');
        expect(again.conditions.stimp).toBe(14);
    });
});
