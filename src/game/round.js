/**
 * Partie en cours : trou, coups, pénalités, carte de score. Sauvegardée dans le navigateur.
 */
import { HOLES } from './course.js';

const KEY = 'golf_lab_nm_scores_2';
const NAMES = { '-3': 'Albatros', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' };

export function scoreName(strokes, par) {
    if (strokes === 1) return 'Trou en un';
    const diff = strokes - par;
    return NAMES[diff] ?? (diff < 0 ? `${diff}` : `+${diff}`);
}

export const formatDiff = (diff) => (diff === 0 ? 'Par' : diff > 0 ? `+${diff}` : `−${-diff}`);

export class Round {
    constructor(storage = globalThis.localStorage) {
        this.storage = storage;
        this.reset();
        try {
            const saved = JSON.parse(storage.getItem(KEY));
            if (Array.isArray(saved?.scores) && saved.scores.length === HOLES.length && HOLES[saved.index]) {
                this.index = saved.index;
                this.scores = saved.scores.map((s) => (Number.isInteger(s) && s > 0 ? s : null));
            }
        } catch {
            // sauvegarde absente ou illisible : nouvelle partie
        }
    }

    reset() {
        this.index = 0;
        this.scores = HOLES.map(() => null);
        this.strokes = 0;
    }

    save() {
        try {
            this.storage.setItem(KEY, JSON.stringify({ index: this.index, scores: this.scores }));
        } catch {
            // stockage indisponible : la partie continue en mémoire
        }
    }

    get hole() { return HOLES[this.index]; }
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
        return scoreName(this.strokes, this.hole.par);
    }

    /** Trou suivant encore à jouer, ou null si la carte est pleine. */
    nextIndex() {
        for (let k = 1; k <= HOLES.length; k++) {
            const i = (this.index + k) % HOLES.length;
            if (this.scores[i] === null) return i;
        }
        return null;
    }

    totals(from = 0, to = HOLES.length) {
        let strokes = 0, par = 0, played = 0;
        for (let i = from; i < to; i++) {
            if (this.scores[i] === null) continue;
            strokes += this.scores[i];
            par += HOLES[i].par;
            played++;
        }
        return { strokes, par, played, diff: strokes - par };
    }
}
