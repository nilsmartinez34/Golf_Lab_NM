/**
 * Affichage du jeu : panneau de départ, vent, jauge, club, carte de score.
 */
import { HOLES } from './course.js';
import { formatDiff } from './round.js';
import { SURFACES } from './ballSim.js';
import { DEAD_ZONE, MAX_POWER, attackAngle, clubRange, launchParams, needleToError, spinLoss } from './shot.js';

const $ = (id) => document.getElementById(id);
const metres = (v) => (v < 10 ? v.toFixed(1).replace('.', ',') : `${Math.round(v)}`);

// Arc du swing, dans les unités du dessin : bas de l'arc au centre, extrémités relevées
const ARC = { x: 300, y: 72, half: 280, radius: 1100 };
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
        $('hud-stroke').textContent = `Coup ${round.strokes + 1}`;
        $('hud-total').textContent = played ? `Total ${formatDiff(diff)}` : 'Début de partie';
    }

    setSituation({ distance, climb, surface }) {
        this.distance = `${metres(distance)} m`;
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
        $('hud-wind-text').textContent = `${wind.speed} km/h ${side}`;
    }

    /** Au putting, les deux pentes remplacent le dénivelé et le vent, sans effet sur la balle. */
    setPutt(read) {
        $('hud-slopes').hidden = !read;
        $('hud-drop').hidden = $('hud-wind').hidden = Boolean(read);
        $('hud-distance').textContent = read ? `${read.distance.toFixed(1).replace('.', ',')} m` : this.distance;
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
        const scale = [0.25, 0.5, 0.75, 1].map((v) => `<span style="left:${v / MAX_POWER * 100}%">${putt ? `${metres(v * shot.scale)} m` : `${v * 100} %`}</span>`).join('');
        if (scale !== this.scale) $('gauge-scale').innerHTML = this.scale = scale;
        $('gauge-label').textContent = putt ? `${metres(power * shot.scale)} m` : `${Math.round(power * 100)} %`;
        $('gauge-mark').hidden = mark === null || mark > MAX_POWER;
        if (mark !== null) $('gauge-mark').style.left = `${mark / MAX_POWER * 100}%`;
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
