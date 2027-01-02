/**
 * Partie en cours sur un parcours : trou, coups, pénalités, score. Sauvegardée dans le navigateur.
 * Au dernier trou, la carte rejoint celles de cards.js.
 *
 * Supporte les modes de jeu : 18 trous, aller (1-9), retour (10-18). Les conditions de jeu
 * (météo, graine, stimp) sont gardées avec la partie, pour la reprendre à l'identique.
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
        this.playRange = { start: 0, end: course.holes.length }; // plage de trous joués
        this.conditions = null;
        this.reset();
        try {
            const saved = JSON.parse(storage.getItem(course.storage));
            if (Array.isArray(saved?.scores) && saved.scores.length === course.holes.length && Number.isInteger(saved.index) && course.holes[saved.index]) {
                this.index = saved.index;
                this.scores = saved.scores.map((s) => (Number.isInteger(s) && s > 0 ? s : null));
                this.archived = saved.archived === true;
                this.conditions = saved.conditions?.type ? saved.conditions : null;
                const { start, end } = saved.playRange ?? {};
                if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= course.holes.length && start < end) {
                    this.playRange = { start, end };
                    if (this.index < start || this.index >= end) this.index = start;
                }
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
        this.archived = this.cards.add(this.course, this.scores, date, this.playRange);
        this.save();
    }

    reset() {
        this.index = this.playRange.start;
        this.scores = this.course.holes.map(() => null);
        this.archived = false;
        this.strokes = 0;
    }

    save() {
        try {
            this.storage.setItem(this.course.storage, JSON.stringify({ 
                index: this.index, 
                scores: this.scores, 
                archived: this.archived,
                playRange: this.playRange,
                conditions: this.conditions
            }));
        } catch {
            // stockage indisponible : la partie continue en mémoire
        }
    }

    get hole() { return this.course.holes[this.index]; }
    get started() { return this.scores.some((s, i) => s !== null && i >= this.playRange.start && i < this.playRange.end); }
    get finished() { 
        // Seuls les trous dans la plage de jeu comptent
        for (let i = this.playRange.start; i < this.playRange.end; i++) {
            if (this.scores[i] === null) return false;
        }
        return true;
    }

    /** Nouvelle partie : la plage est fixée avant la remise à zéro. */
    start(range, conditions = null) {
        this.playRange = { start: 0, end: this.course.holes.length };
        this.setPlayRange(range.start, range.end);
        this.reset();
        this.conditions = conditions;
        this.save();
    }

    /** Définit la plage de trous à jouer (0-18 pour normal, 0-9 pour aller, 9-18 pour retour) */
    setPlayRange(start, end) {
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > this.course.holes.length || start >= end) return;
        this.playRange = { start, end };
        if (this.index < start || this.index >= end) {
            this.index = start;
        }
        this.save();
    }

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

    /** Trou suivant encore à jouer dans la plage, ou null si la carte est pleine. */
    nextIndex() {
        const { start, end } = this.playRange;
        const rangeLength = end - start;
        if (rangeLength <= 0) return null;
        for (let k = 1; k <= rangeLength; k++) {
            const i = start + ((this.index - start + k) % rangeLength);
            if (this.scores[i] === null) return i;
        }
        return null;
    }

    totals(from = this.playRange.start, to = this.playRange.end) {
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
