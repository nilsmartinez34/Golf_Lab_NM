/**
 * Cartes de score terminées, gardées dans le navigateur. Copie de secours par fichier.
 *
 * Une carte : { id, course, date (ISO, ou null si inconnue), scores, pars, lengths }.
 * Sur 9 trous, les listes ont 9 cases et `start` dit d'où l'on part : 0 (aller) ou 9 (retour).
 * Pars et longueurs sont recopiés : la carte reste juste même si le parcours change ensuite.
 */
import { COURSES } from './courses.js';

const KEY = 'golf_lab_nm_cards';
const FORMAT = 'golf-lab-nm-cartes';

const isList = (list, size, max) => Array.isArray(list) && list.length === size && list.every((v) => Number.isInteger(v) && v > 0 && v < max);

/** Les premières versions du jeu enregistraient 9 trous dans une liste de 18, à moitié vide. */
function trimNine(raw, size) {
    if (raw.scores?.length !== size) return raw;
    const start = [0, 9].find((from) => raw.scores.every((v, i) => (i >= from && i < from + 9 ? v !== null : v === null)));
    if (start === undefined) return raw;
    const cut = (list) => (Array.isArray(list) ? list.slice(start, start + 9) : list);
    return { ...raw, start, scores: cut(raw.scores), pars: cut(raw.pars), lengths: cut(raw.lengths) };
}

/** Carte propre à partir d'une donnée quelconque, ou null si elle ne tient pas debout. */
function readCard(raw) {
    const course = COURSES.find((c) => c.id === raw?.course);
    if (!course || typeof raw.id !== 'string') return null;
    const card = trimNine(raw, course.holes.length);
    const size = card.scores?.length;
    const nine = size === 9;
    if (!nine && size !== course.holes.length) return null;
    if (!isList(card.scores, size, 1000) || !isList(card.pars, size, 10) || !isList(card.lengths, size, 2000)) return null;
    if (card.date !== null && Number.isNaN(Date.parse(card.date))) return null;
    return {
        id: card.id, course: course.id, date: card.date, scores: card.scores, pars: card.pars, lengths: card.lengths,
        ...(nine && { start: card.start === 9 ? 9 : 0 })
    };
}

/** Format d'une carte : 'all' (18 trous), 'front' (aller) ou 'back' (retour). */
export const cardRange = (card) => (card.scores.length !== 9 ? 'all' : card.start === 9 ? 'back' : 'front');

const sum = (list) => list.reduce((total, v) => total + v, 0);
export const cardDiff = (card) => sum(card.scores) - sum(card.pars);

export class Cards {
    constructor(storage = globalThis.localStorage) {
        this.storage = storage;
    }

    /** Ce qui est enregistré, tel quel : on n'efface jamais une carte que l'on ne sait pas lire. */
    #stored() {
        try {
            const saved = JSON.parse(this.storage.getItem(KEY));
            return Array.isArray(saved) ? saved : [];
        } catch {
            return []; // rien d'enregistré, ou illisible
        }
    }

    /** Toutes les cartes lisibles, la plus récente d'abord ; les cartes sans date à la fin. */
    all() {
        return this.#stored().map(readCard).filter(Boolean).sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
    }

    #write(cards) {
        try {
            this.storage.setItem(KEY, JSON.stringify(cards));
            return true;
        } catch {
            return false; // stockage plein ou interdit
        }
    }

    /** Enregistre une partie finie. @returns false si le navigateur refuse. */
    add(course, scores, date = new Date(), range = { start: 0, end: course.holes.length }) {
        const when = date ? date.toISOString() : null;
        const holes = course.holes.slice(range.start, range.end);
        const card = {
            id: `${course.id}-${when ?? 'sans-date'}`, course: course.id, date: when, scores: scores.slice(range.start, range.end),
            pars: holes.map((h) => h.par), lengths: holes.map((h) => h.length),
            ...(holes.length === 9 && { start: range.start })
        };
        return this.#write([card, ...this.#stored().filter((c) => c?.id !== card.id)]);
    }

    remove(id) { return this.#write(this.#stored().filter((card) => card?.id !== id)); }

    /** Meilleure carte d'un parcours dans un format, ou null. */
    best(courseId, range = 'all') {
        return this.all().filter((c) => c.course === courseId && cardRange(c) === range)
            .reduce((best, card) => (!best || cardDiff(card) < cardDiff(best) ? card : best), null);
    }

    toFile() { return JSON.stringify({ format: FORMAT, cards: this.all() }, null, 2); }

    /** Ajoute les cartes d'un fichier à celles déjà là, sans doublon. @returns nombre de cartes ajoutées, null si fichier refusé. */
    fromFile(text) {
        let data;
        try {
            data = JSON.parse(text);
        } catch {
            return null;
        }
        if (data?.format !== FORMAT || !Array.isArray(data.cards)) return null;
        const cards = this.#stored(), known = new Set(cards.map((c) => c?.id));
        const added = [];
        for (const card of data.cards.map(readCard)) {
            if (!card || known.has(card.id)) continue;
            known.add(card.id);
            added.push(card);
        }
        if (added.length && !this.#write([...cards, ...added])) return null;
        return added.length;
    }
}
