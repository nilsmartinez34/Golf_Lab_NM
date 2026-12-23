/**
 * Partie en cours sur un parcours : trou, coups, pénalités, score. Sauvegardée dans le navigateur.
 * Au dernier trou, la carte rejoint celles de cards.js.
 */
import { Cards } from './cards.js';

const NAMES = { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' };

export function scoreName(strokes, par) {
    if (strokes === 1) return 'Trou en un';
    const diff = strokes - par;
    return NAMES[diff] ?? (diff < 0 ? `${diff}` : `+${diff}`);
}

export const formatDiff = (diff) => (diff === 0 ? 'Par' : diff > 0 ? `+${diff}` : `−${-diff}`);

export class Round {
    /** @param course un des COURSES de `courses.js` */
    constructor(course, storage = globalThis.localStorage) {
        this.course = course;
        this.storage = storage;
        this.cards = new Cards(storage);
        this.reset();
        try {
            const saved = JSON.parse(storage.getItem(course.storage));
            if (Array.isArray(saved?.scores) && saved.scores.length === course.holes.length && course.holes[saved.index]) {
                this.index = saved.index;
                this.scores = saved.scores.map((s) => (Number.isInteger(s) && s > 0 ? s : null));
                this.archived = saved.archived === true;
            }
        } catch {
            // sauvegarde absente ou illisible : nouvelle partie
        }
        // Partie finie avant l'existence des cartes : on la garde, sa date est inconnue
        if (this.finished) this.#archive(null);
    }

    /** Range la carte finie, une seule fois. */
    #archive(date) {
        if (this.archived) return;
        this.archived = this.cards.add(this.course, this.scores, date);
        this.save();
    }

    reset() {
        this.index = 0;
        this.scores = this.course.holes.map(() => null);
        this.archived = false;
        this.strokes = 0;
    }

    save() {
        try {
            this.storage.setItem(this.course.storage, JSON.stringify({ index: this.index, scores: this.scores, archived: this.archived }));
        } catch {
            // stockage indisponible : la partie continue en mémoire
        }
    }

    get hole() { return this.course.holes[this.index]; }
    get started() { return this.scores.some((s) => s !== null); }
    get finished() { return this.scores.every((s) => s !== null); }

    goTo(index) {
        this.index = index;
        this.strokes = 0;
        this.save();
    }

    addStroke() { this.strokes++; }
    addPenalty() { this.strokes++; }

    completeHole() {
        this.scores[this.index] = this.strokes;
        this.save();
        if (this.finished) this.#archive(new Date());
        return scoreName(this.strokes, this.hole.par);
    }

    /** Trou suivant encore à jouer, ou null si la carte est pleine. */
    nextIndex() {
        for (let k = 1; k <= this.scores.length; k++) {
            const i = (this.index + k) % this.scores.length;
            if (this.scores[i] === null) return i;
        }
        return null;
    }

    totals(from = 0, to = this.scores.length) {
        let strokes = 0, par = 0, played = 0;
        for (let i = from; i < to; i++) {
            if (this.scores[i] === null) continue;
            strokes += this.scores[i];
            par += this.course.holes[i].par;
            played++;
        }
        return { strokes, par, played, diff: strokes - par };
    }
}
