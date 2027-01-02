/**
 * Affichage du jeu : panneau de départ, vent, jauge, club, carte de score.
 */
import { COURSES, courseById } from './courses.js';
import { cardDiff, cardRange } from './cards.js';
import { formatDiff } from './round.js';
import { WEATHER_LABELS } from './weather.js';
import { SURFACES } from './ballSim.js';
import { DEAD_ZONE, MAX_POWER, attackAngle, clubRange, launchParams, needleToError, spinLoss } from './shot.js';

const $ = (id) => document.getElementById(id);
const dayOf = (card) => (card.date ? new Date(card.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Date inconnue');

const RANGE_NAMES = { all: '18 trous', front: 'aller', back: 'retour' };

/**
 * Une carte en un tableau (9 trous) ou deux (aller et retour). Une case vide = trou à jouer.
 * @param pick si donné, { index, names } : les numéros deviennent des boutons
 */
function cardTables({ scores, pars, lengths, start = 0 }, pick = null) {
    const half = (from, to, label) => {
        const cells = (list, fn) => list.slice(from, to).map((v, i) => fn(v, from + i)).join('');
        const sum = (list) => list.slice(from, to).reduce((s, v) => s + v, 0);
        const mark = (s, p) => (s === null ? '' : s < p ? 'under' : s > p ? 'over' : 'even');
        const number = (i) => {
            const hole = start + i;
            return pick ? `<button type="button" data-hole="${hole}" ${hole === pick.index ? 'aria-current="true"' : ''} aria-label="Jouer le trou ${hole + 1}, ${pick.names[i]}">${hole + 1}</button>` : hole + 1;
        };
        return `<table class="card"><thead><tr><th scope="row">Trou</th>${cells(pars, (_, i) => `<th scope="col">${number(i)}</th>`)}<th scope="col">${label}</th></tr></thead>
            <tbody><tr><th scope="row">Mètres</th>${cells(lengths, (v) => `<td>${v}</td>`)}<td>${sum(lengths)}</td></tr>
            <tr><th scope="row">Par</th>${cells(pars, (v) => `<td>${v}</td>`)}<td>${sum(pars)}</td></tr>
            <tr class="mine"><th scope="row">Score</th>${cells(scores, (s, i) => `<td class="${mark(s, pars[i])}"><span>${s ?? ''}</span></td>`)}<td>${sum(scores) || ''}</td></tr></tbody></table>`;
    };
    if (scores.length === 9) return half(0, 9, start ? 'Retour' : 'Aller');
    return half(0, 9, 'Aller') + half(9, 18, 'Retour');
}
const metres = (v) => (v < 10 ? v.toFixed(1).replace('.', ',') : `${Math.round(v)}`);

// Arc du swing, dans les unités du dessin : bas de l'arc au centre, extrémités relevées
const ARC = { x: 300, y: 72, half: 280, radius: 1100 };
/** Distance au drapeau : exacte en mode guidé ; en mode simple, à la dizaine au-delà de 30 m. */
export function distanceText(distance, mode) {
    if (mode === 'guided') return `${metres(distance)} m`;
    return `${distance >= 30 ? Math.round(distance / 10) * 10 : Math.max(1, Math.round(distance))} m`;
}

/** Point de l'arc pour une aiguille de -1 à 1, décalé vers l'extérieur de `out`. */
function onArc(needle, out = 0) {
    const angle = Math.asin(needle * ARC.half / ARC.radius);
    const r = ARC.radius + out;
    return { x: ARC.x + Math.sin(angle) * r, y: ARC.y - ARC.radius + Math.cos(angle) * r, tilt: -angle * 180 / Math.PI };
}
const arcPath = (from, to) => {
    const a = onArc(from), b = onArc(to);
    return `M${a.x} ${a.y} A${ARC.radius} ${ARC.radius} 0 0 0 ${b.x} ${b.y}`;
};

export class Hud {
    constructor() {
        this.messageTimer = 0;
        this.displayMode = 'simple'; // simple | guided
        document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
        this.#drawArc();
        this.#bindMenus();
    }

    #drawArc() {
        const edge = 2 / ARC.half; // liseré
        $('arc-rim').setAttribute('d', arcPath(-1 - edge, 1 + edge));
        $('arc-track').setAttribute('d', arcPath(-1, 1));
        $('arc-sweet').setAttribute('d', arcPath(-DEAD_ZONE, DEAD_ZONE));
        $('arc-ticks').setAttribute('d', [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75].map((n) => {
            const a = onArc(n, -13), b = onArc(n, -4);
            return `M${a.x} ${a.y}L${b.x} ${b.y}`;
        }).join(''));
        const ball = onArc(0, -27);
        $('arc-ball').setAttribute('cx', ball.x);
        $('arc-ball').setAttribute('cy', ball.y);
    }

    /** Menus Caméra et Options : un seul ouvert, refermé dès qu'on choisit ou qu'on touche ailleurs. */
    #bindMenus() {
        const menus = [...document.querySelectorAll('.menu')];
        const closeAll = (except) => menus.forEach((m) => { if (m !== except) m.open = false; });
        document.addEventListener('pointerdown', (e) => closeAll(e.target.closest?.('.menu')), true);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
        for (const menu of menus) {
            menu.addEventListener('toggle', () => {
                if (menu.open) closeAll(menu);
                else if (menu.contains(document.activeElement)) document.activeElement.blur(); // rend la barre d'espace à la frappe
            });
            menu.addEventListener('click', (e) => { if (e.target.closest('button')) menu.open = false; });
        }
    }

    setHole(hole) {
        $('hud-hole').textContent = hole.n;
        $('hud-name').textContent = hole.name;
        $('hud-par').textContent = `Par ${hole.par}, ${hole.length} m, handicap ${hole.si}`;
    }

    setScore(round) {
        const { diff, played } = round.totals();
        const { start, end } = round.playRange;
        $('hud-stroke').textContent = `Coup ${round.strokes + 1}`;
        const total = played ? `Total ${formatDiff(diff)}` : '';
        $('hud-total').textContent = end - start === 9 ? [`Trou ${round.index - start + 1} sur 9`, total].filter(Boolean).join(', ') : total || 'Début de partie';
    }

    /** Définit le mode d'affichage : 'simple' (arrondi) ou 'guided' (précis) */
    setDisplayMode(mode) {
        this.displayMode = mode;
    }

    setSituation({ distance, climb, surface }) {
        this.distance = distanceText(distance, this.displayMode);
        $('hud-distance').textContent = this.distance;
        const rounded = Math.round(climb);
        $('hud-drop').textContent = rounded === 0 ? 'à plat' : rounded > 0 ? `monte de ${rounded} m` : `descend de ${-rounded} m`;
        const lie = SURFACES[surface];
        $('hud-lie').textContent = lie.label;
        const loss = Math.round((1 - lie.speed) * 100);
        $('hud-lie-effect').textContent = loss ? `${loss} % de vitesse en moins` : '';
    }

    setWind(wind, aim) {
        const angle = (wind.heading - aim) * 180 / Math.PI;
        $('hud-wind-arrow').setAttribute('transform', `rotate(${angle.toFixed(0)} 20 20)`);
        const a = ((angle % 360) + 360) % 360;
        const side = a < 45 || a >= 315 ? 'dans le dos' : a < 135 ? 'vers la droite' : a < 225 ? 'de face' : 'vers la gauche';
        $('hud-wind-text').textContent = `${Math.round(wind.speed)} km/h ${side}`;
    }

    /** Les conditions du trou, sous la distance. */
    setWeather({ type, temp }, stimp) {
        $('hud-weather').textContent = `${WEATHER_LABELS[type]}, ${temp} °C, stimp ${String(stimp).replace('.', ',')}`;
    }

    /** Au putting, les deux pentes remplacent le dénivelé et le vent, sans effet sur la balle. */
    setPutt(read) {
        $('hud-slopes').hidden = !read;
        $('hud-drop').hidden = $('hud-wind').hidden = Boolean(read);
        $('hud-distance').textContent = read ? `${read.distance.toFixed(1).replace('.', ',')} m · stimp ${read.stimp}` : this.distance;
        if (!read) return;
        const slope = (value, up, down, flat, angles, id) => {
            const percent = Math.abs(value).toFixed(1).replace('.', ',');
            const none = percent === '0,0';
            $(`${id}-arrow`).setAttribute('transform', `rotate(${value > 0 ? angles[0] : angles[1]} 20 20)`);
            $(`${id}-arrow`).setAttribute('visibility', none ? 'hidden' : 'visible');
            $(id).textContent = `${percent} %`;
            $(`${id}-side`).textContent = none ? flat : value > 0 ? up : down;
        };
        slope(read.climb, 'en montée', 'en descente', 'à plat', [0, 180], 'hud-climb');
        slope(read.tilt, 'vers la droite', 'vers la gauche', 'sans dévers', [90, -90], 'hud-tilt');
    }

    setShot(shot) {
        document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shot === shot.type)));
        $('club-row').hidden = $('strike-row').hidden = shot.type === 'putt';
        $('stance').toggleAttribute('hidden', shot.type !== 'chip');
        $('hud-club').textContent = shot.club.label;
        $('hud-club-range').textContent = shot.type === 'putt' ? '' : `${Math.round(clubRange(shot.club, shot.type).carry)} m de portée`;
    }

    /** Décrit la balle de frappe pour les lecteurs d'écran ; à l'image, elle parle d'elle-même. */
    setStrike(shot) {
        const attack = Math.round(attackAngle(shot.club, shot.attack, shot.surface));
        const spin = Math.round(launchParams(shot).totalSpinRpm / 100) * 100;
        const shape = Math.abs(shot.shape) < 0.05 ? 'sans effet' : shot.shape > 0 ? 'draw à gauche' : 'fade à droite';
        $('strike-ball').setAttribute('aria-label', `Balle de frappe : attaque ${attack} degrés, spin ${spin} tours par minute, ${shape}. Flèches pour la tourner.`);
    }

    setPlaying(ready, canGimme) {
        $('game').classList.toggle('is-moving', !ready);
        $('btn-gimme').hidden = !(ready && canGimme);
    }

    setHitLabel(phase) {
        $('btn-hit').textContent = phase === 'power' ? 'Fixer la puissance' : phase === 'accuracy' ? 'Fixer la précision' : 'Frapper';
    }

    showGauge(input, shot, mark) {
        $('gauge').classList.add('is-on');
        const { power, needle, phase } = input;
        $('game').classList.toggle('is-pulling', phase === 'pull'); // le doigt suffit : on libère la vue
        const putt = shot.type === 'putt';
        $('gauge-fill').style.setProperty('--power', `${power / MAX_POWER * 100}%`);
        $('gauge-title').textContent = putt ? 'Longueur du putt à plat' : power > 1 ? 'Puissance, vous forcez' : 'Puissance';
        
        if (this.displayMode === 'guided') {
            // Mode guidé : échelle complète avec marqueur de puissance idéale
            const scale = [0.25, 0.5, 0.75, 1].map((v) => `<span style="left:${v / MAX_POWER * 100}%">${putt ? `${metres(v * shot.scale)} m` : `${v * 100} %`}</span>`).join('');
            if (scale !== this.scale) $('gauge-scale').innerHTML = this.scale = scale;
            $('gauge-mark').hidden = mark === null || mark > MAX_POWER;
            if (mark !== null) $('gauge-mark').style.left = `${mark / MAX_POWER * 100}%`;
        } else {
            // Mode simple : seulement 50% et 100%, pas de marqueur
            const scale = [0.5, 1].map((v) => `<span style="left:${v / MAX_POWER * 100}%">${putt ? `${metres(v * shot.scale)} m` : `${v * 100} %`}</span>`).join('');
            if (scale !== this.scale) $('gauge-scale').innerHTML = this.scale = scale;
            $('gauge-mark').hidden = true;
        }
        
        $('gauge-label').textContent = putt ? `${metres(power * shot.scale)} m` : `${Math.round(power * 100)} %`;
        const at = onArc(needle);
        const loss = spinLoss(needleToError(needle));
        $('gauge-needle').setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) rotate(${at.tilt.toFixed(2)})`);
        $('gauge-arc').classList.toggle('is-idle', phase === 'power');
        $('gauge-arc').classList.toggle('is-sweet', phase !== 'power' && loss === 0);
        $('gauge-ratio').textContent = phase === 'power' ? '' : loss === 0 ? 'Contact parfait' : putt ? '' : `Spin et effet ${Math.round((1 - loss) * 100)} %`;
        $('gauge-hint').textContent = phase === 'power' ? 'Appuyez pour fixer la puissance'
            : phase === 'accuracy' ? 'Appuyez en bas de l\'arc'
                : Math.abs(shot.shape) > 0.05 && shot.type !== 'putt' ? `${shot.shape > 0 ? 'Draw : départ à droite, retour à gauche' : 'Fade : départ à gauche, retour à droite'}`
                    : 'Relâchez en bas de l\'arc';
    }

    hideGauge() {
        $('gauge').classList.remove('is-on');
        $('game').classList.remove('is-pulling');
    }

    say(text, seconds = 2.6) {
        const box = $('hud-message');
        box.textContent = text;
        box.classList.add('is-on');
        clearTimeout(this.messageTimer);
        this.messageTimer = setTimeout(() => box.classList.remove('is-on'), seconds * 1000);
    }

    showHoleResult(round, name, onNext) {
        const { hole, strokes } = round;
        const { diff } = round.totals();
        $('hole-result').textContent = name;
        $('hole-detail').textContent = `${strokes} coup${strokes > 1 ? 's' : ''} sur ce par ${hole.par}. Total de la partie : ${formatDiff(diff)}.`;
        $('hole-next').textContent = round.nextIndex() === null ? 'Voir la carte' : `Aller au trou ${round.course.holes[round.nextIndex()].n}`;
        const dialog = $('dlg-hole');
        $('hole-next').onclick = () => {
            dialog.close();
            onNext();
        };
        dialog.oncancel = (e) => e.preventDefault();
        dialog.showModal();
    }

    showCard(round, onPick) {
        const { name } = round.course;
        const { start, end } = round.playRange;
        const holes = round.course.holes.slice(start, end);
        const all = round.totals();
        $('card-title').textContent = name;
        $('card-body').innerHTML = cardTables(
            { scores: round.scores.slice(start, end), pars: holes.map((h) => h.par), lengths: holes.map((h) => h.length), start },
            { index: round.index, names: holes.map((h) => h.name) }
        );
        $('card-total').textContent = all.played ? `${all.strokes} coups en ${all.played} trou${all.played > 1 ? 's' : ''}, soit ${formatDiff(all.diff)}` : 'Aucun trou terminé pour le moment';
        $('card-note').textContent = !round.finished ? 'Choisissez un numéro de trou pour aller le jouer directement.'
            : round.archived ? 'Partie terminée. La carte est enregistrée : retrouvez-la à l\'accueil, dans « Mes cartes ».'
                : 'Partie terminée, mais le navigateur a refusé d\'enregistrer la carte.';
        const dialog = $('dlg-card');
        $('card-body').querySelectorAll('[data-hole]').forEach((b) => {
            b.onclick = () => {
                dialog.close();
                onPick(Number(b.dataset.hole));
            };
        });
        dialog.showModal();
    }

    /** Cartes enregistrées : liste à déplier, copie dans un fichier et relecture. */
    showCards(cards, onChange = () => {}) {
        const dialog = $('dlg-cards');
        const render = (note = '') => {
            const list = cards.all();
            const best = COURSES.flatMap(({ id, name }) => Object.entries(RANGE_NAMES)
                .map(([range, label]) => ({ name, label, card: cards.best(id, range) })))
                .filter(({ card }) => card)
                .map(({ name, label, card }) => `${name}, ${label} : ${formatDiff(cardDiff(card))}`);
            $('cards-best').textContent = best.length ? `Record. ${best.join('. ')}.` : 'Aucune carte pour le moment. Elle s\'enregistre toute seule quand la partie est finie.';
            $('cards-note').textContent = note;
            $('cards-export').disabled = !list.length;
            $('cards-list').replaceChildren(...list.map((card) => {
                const item = document.createElement('details');
                const strokes = card.scores.reduce((s, v) => s + v, 0);
                item.innerHTML = `<summary><strong></strong><span></span><b></b></summary><div class="card-scroll">${cardTables(card)}</div><button type="button" class="btn-plain">Supprimer cette carte</button>`;
                item.querySelector('strong').textContent = courseById(card.course).name;
                item.querySelector('span').textContent = `${dayOf(card)}, ${RANGE_NAMES[cardRange(card)]}`;
                item.querySelector('b').textContent = `${strokes} (${formatDiff(strokes - card.pars.reduce((s, v) => s + v, 0))})`;
                const remove = item.querySelector('.btn-plain');
                remove.onclick = () => {
                    if (!remove.dataset.sure) { // un second clic confirme
                        remove.dataset.sure = 'oui';
                        remove.textContent = 'Supprimer définitivement ?';
                        return;
                    }
                    render(cards.remove(card.id) ? 'Carte supprimée.' : 'Le navigateur a refusé la suppression.');
                    onChange();
                };
                return item;
            }));
        };
        $('cards-export').onclick = () => {
            const url = URL.createObjectURL(new Blob([cards.toFile()], { type: 'application/json' }));
            Object.assign(document.createElement('a'), { href: url, download: `golf-lab-cartes-${new Date().toISOString().slice(0, 10)}.json` }).click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };
        $('cards-import').onclick = () => $('cards-file').click();
        $('cards-file').onchange = async (e) => {
            const [file] = e.target.files;
            e.target.value = '';
            if (!file) return;
            const added = cards.fromFile(await file.text());
            render(added === null ? 'Ce fichier ne contient pas de cartes Golf Lab, ou le navigateur a refusé de les enregistrer.'
                : added ? `${added} carte${added > 1 ? 's' : ''} ajoutée${added > 1 ? 's' : ''}.` : 'Toutes les cartes de ce fichier sont déjà là.');
            onChange();
        };
        render();
        dialog.showModal();
    }
    showHelp() { $('dlg-help').showModal(); }

    loading(text) {
        $('loader').hidden = !text;
        $('loader-text').textContent = text || '';
    }
}
