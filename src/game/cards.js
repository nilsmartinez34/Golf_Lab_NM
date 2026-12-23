/**
 * Cartes de score terminées, gardées dans le navigateur. Copie de secours par fichier.
 *
 * Une carte : { id, course, date (ISO, ou null si inconnue), scores, pars, lengths }.
 * Pars et longueurs sont recopiés : la carte reste juste même si le parcours change ensuite.
 */
import { COURSES } from './courses.js';

const KEY = 'golf_lab_nm_cards';
const FORMAT = 'golf-lab-nm-cartes';

const isList = (list, size, max) => Array.isArray(list) && list.length === size && list.every((v) => Number.isInteger(v) && v > 0 && v < max);

/** Carte propre à partir d'une donnée quelconque, ou null si elle ne tient pas debout. */
function readCard(raw) {
    const course = COURSES.find((c) => c.id === raw?.course);
    if (!course || typeof raw.id !== 'string') return null;
    const size = course.holes.length;
    if (!isList(raw.scores, size, 1000) || !isList(raw.pars, size, 10) || !isList(raw.lengths, size, 2000)) return null;
    if (raw.date !== null && Number.isNaN(Date.parse(raw.date))) return null;
    return { id: raw.id, course: course.id, date: raw.date, scores: raw.scores, pars: raw.pars, lengths: raw.lengths };
}

const sum = (list) => list.reduce((total, v) => total + v, 0);
export const cardDiff = (card) => sum(card.scores) - sum(card.pars);

export class Cards {
    constructor(storage = globalThis.localStorage) {
        this.storage = storage;
    }

    /** Toutes les cartes lisibles, la plus récente d'abord ; les cartes sans date à la fin. */
    all() {
        try {
            const saved = JSON.parse(this.storage.getItem(KEY));
            if (!Array.isArray(saved)) return [];
            return saved.map(readCard).filter(Boolean).sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
        } catch {
            return []; // rien d'enregistré, ou illisible
        }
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
    add(course, scores, date = new Date()) {
        const when = date ? date.toISOString() : null;
        const card = {
            id: `${course.id}-${when ?? 'sans-date'}`, course: course.id, date: when, scores: [...scores],
            pars: course.holes.map((h) => h.par), lengths: course.holes.map((h) => h.length)
        };
        return this.#write([card, ...this.all().filter((c) => c.id !== card.id)]);
    }

    remove(id) { return this.#write(this.all().filter((card) => card.id !== id)); }

    /** Meilleure carte d'un parcours, ou null. */
    best(courseId) {
        return this.all().filter((c) => c.course === courseId)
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
        const cards = this.all(), known = new Set(cards.map((c) => c.id));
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
