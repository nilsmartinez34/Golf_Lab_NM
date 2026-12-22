/**
 * Affichage du jeu : panneau de départ, vent, jauge, club, carte de score.
 */
import { HOLES } from './course.js';
import { formatDiff } from './round.js';
import { SURFACES } from './ballSim.js';
import { MAX_POWER, clubRange } from './shot.js';

const $ = (id) => document.getElementById(id);
const metres = (v) => (v < 10 ? v.toFixed(1).replace('.', ',') : `${Math.round(v)}`);

export class Hud {
    constructor() {
        this.messageTimer = 0;
        document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
    }

    setHole(hole) {
        $('hud-hole').textContent = hole.n;
        $('hud-name').textContent = hole.name;
        $('hud-par').textContent = `Par ${hole.par}, ${hole.length} m, handicap ${hole.si}`;
    }

    setScore(round) {
        const { diff, played } = round.totals();
        $('hud-stroke').textContent = `Coup ${round.strokes + 1}`;
        $('hud-total').textContent = played ? `Total ${formatDiff(diff)}` : 'Début de partie';
    }

    setSituation({ distance, climb, surface }) {
        $('hud-distance').textContent = `${metres(distance)} m`;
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
        $('hud-wind-text').textContent = `${wind.speed} km/h ${side}`;
    }

    setShot(shot) {
        document.querySelectorAll('[data-shot]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shot === shot.type)));
        $('club-row').hidden = shot.type === 'putt';
        $('hud-club').textContent = shot.club.label;
        $('hud-club-range').textContent = shot.type === 'putt' ? '' : `${Math.round(clubRange(shot.club, shot.type).carry)} m de portée`;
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
        const { power, needle, shape, phase } = input;
        $('gauge-fill').style.width = `${power / MAX_POWER * 100}%`;
        $('gauge-fill').classList.toggle('is-over', power > 1 && shot.type !== 'putt');
        $('gauge-label').textContent = shot.type === 'putt' ? `${metres(power * shot.scale)} m` : `${Math.round(power * 100)} %`;
        $('gauge-mark').hidden = mark === null || mark > MAX_POWER;
        if (mark !== null) $('gauge-mark').style.left = `${mark / MAX_POWER * 100}%`;
        $('gauge-needle').style.left = `${50 + needle * 50}%`;
        $('gauge-hint').textContent = phase === 'power' ? 'Appuyez pour fixer la puissance'
            : phase === 'accuracy' ? 'Appuyez quand l\'aiguille est au centre'
                : Math.abs(shape) > 0.05 && shot.type !== 'putt' ? `${shape > 0 ? 'Draw : départ à droite, retour à gauche' : 'Fade : départ à gauche, retour à droite'}`
                    : 'Relâchez quand l\'aiguille est au centre';
    }

    hideGauge() { $('gauge').classList.remove('is-on'); }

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
        $('hole-next').textContent = round.nextIndex() === null ? 'Voir la carte' : `Aller au trou ${HOLES[round.nextIndex()].n}`;
        const dialog = $('dlg-hole');
        $('hole-next').onclick = () => {
            dialog.close();
            onNext();
        };
        dialog.oncancel = (e) => e.preventDefault();
        dialog.showModal();
    }

    showCard(round, onPick) {
        const half = (from, to, label) => {
            const cells = (fn) => HOLES.slice(from, to).map(fn).join('');
            const t = round.totals(from, to);
            const par = HOLES.slice(from, to).reduce((s, h) => s + h.par, 0);
            const mark = (s, p) => (s === null ? '' : s < p ? 'under' : s > p ? 'over' : 'even');
            return `<table class="card"><thead><tr><th scope="row">Trou</th>${cells((h, i) => `<th scope="col"><button type="button" data-hole="${from + i}" ${from + i === round.index ? 'aria-current="true"' : ''} aria-label="Jouer le trou ${h.n}, ${h.name}">${h.n}</button></th>`)}<th scope="col">${label}</th></tr></thead>
                <tbody><tr><th scope="row">Mètres</th>${cells((h) => `<td>${h.length}</td>`)}<td>${HOLES.slice(from, to).reduce((s, h) => s + h.length, 0)}</td></tr>
                <tr><th scope="row">Par</th>${cells((h) => `<td>${h.par}</td>`)}<td>${par}</td></tr>
                <tr class="mine"><th scope="row">Score</th>${cells((h, i) => { const s = round.scores[from + i]; return `<td class="${mark(s, h.par)}"><span>${s ?? ''}</span></td>`; })}<td>${t.strokes || ''}</td></tr></tbody></table>`;
        };
        const all = round.totals();
        $('card-body').innerHTML = `${half(0, 9, 'Aller')}${half(9, 18, 'Retour')}
            <p class="card-total">${all.played ? `${all.strokes} coups en ${all.played} trou${all.played > 1 ? 's' : ''}, soit ${formatDiff(all.diff)}` : 'Aucun trou terminé pour le moment'}</p>`;
        const dialog = $('dlg-card');
        $('card-body').querySelectorAll('[data-hole]').forEach((b) => {
            b.onclick = () => {
                dialog.close();
                onPick(Number(b.dataset.hole));
            };
        });
        dialog.showModal();
    }

    showHelp() { $('dlg-help').showModal(); }

    loading(text) {
        $('loader').hidden = !text;
        $('loader-text').textContent = text || '';
    }
}
