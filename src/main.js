/**
 * Entrée de l'application : passe de l'accueil au practice et au jeu 3D.
 */
import { openPractice, closePractice } from './practice/index.js';
import { COURSES } from './game/courses.js';
import { formatDiff } from './game/round.js';
import { cardDiff } from './game/cards.js';

const $ = (id) => document.getElementById(id);
const show = (screen) => { document.body.dataset.screen = screen; };

let game = null;

/** Le moteur 3D n'est chargé qu'une fois, et jamais pour qui ouvre seulement le practice. */
async function getGame() {
    if (!game) {
        const { Game } = await import('./game/game.js');
        game ??= new Game($('game-canvas'));
        window.golf = game;
    }
    return game;
}

function reportFailure(error) {
    console.error(error);
    $('loader').hidden = false;
    $('loader-text').textContent = 'La 3D ne démarre pas sur ce navigateur. Activez l\'accélération matérielle (WebGL 2) ou essayez un autre navigateur. Le practice reste disponible.';
    setTimeout(() => { $('loader').hidden = true; }, 7000);
    show('home');
}

/** Choix du parcours, bouton de reprise et record, d'après la partie en cours. */
function showHome({ round }) {
    const resume = round.started && !round.finished;
    $('home-play').textContent = resume ? `Reprendre au trou ${round.hole.n}` : 'Jouer ce parcours';
    $('home-new').hidden = !resume;
    document.querySelectorAll('[data-course]').forEach((b) => {
        const best = round.cards.best(b.dataset.course);
        b.setAttribute('aria-pressed', String(b.dataset.course === round.course.id));
        b.querySelector('em').textContent = best ? `Record ${formatDiff(cardDiff(best))}` : '';
    });
}

function buildCourseButtons() {
    $('home-courses').append(...COURSES.map(({ id, name, note, par, length }) => {
        const button = Object.assign(document.createElement('button'), { type: 'button' });
        button.dataset.course = id;
        button.append(...[['strong', name], ['span', note], ['span', `Par ${par}, ${length.toLocaleString('fr-FR')} m`], ['em', '']]
            .map(([tag, textContent]) => Object.assign(document.createElement(tag), { textContent })));
        button.onclick = async () => {
            const g = await getGame().catch(() => null);
            if (!g) return;
            g.setCourse(id);
            goHome(); // le décor suit le parcours choisi
        };
        return button;
    }));
}

async function goHome() {
    closePractice();
    show('home');
    try {
        const g = await getGame();
        if (document.body.dataset.screen !== 'home') return;
        showHome(g);

        await g.attract();
        if (document.body.dataset.screen === 'home') document.body.classList.add('is-3d-ready');
        else if (document.body.dataset.screen === 'practice') g.stop();
    } catch (error) {
        reportFailure(error);
    }
}

async function goPlay() {
    closePractice();
    show('game');
    $('loader').hidden = false;
    $('loader-text').textContent = 'Préparation du parcours';
    try {
        const g = await getGame();
        await g.play();
        document.body.classList.add('is-3d-ready');
        $('loader').hidden = true;
    } catch (error) {
        reportFailure(error);
    }
}

function goPractice(mode) {
    game?.stop();
    show('practice');
    openPractice(mode);
}

$('home-play').onclick = async () => {
    const g = await getGame().catch(() => null);
    if (g?.round.finished) g.newRound();
    goPlay();
};
$('home-new').onclick = async () => {
    (await getGame()).newRound();
    goPlay();
};
$('home-cards').onclick = async () => {
    const g = await getGame().catch(() => null);
    g?.hud.showCards(g.round.cards, () => showHome(g));
};
document.querySelectorAll('[data-practice]').forEach((b) => { b.onclick = () => goPractice(b.dataset.practice); });
$('tab-game').onclick = goHome;
$('btn-quit').onclick = goHome;

buildCourseButtons();

// Laisse l'accueil s'afficher avant de préparer la 3D
setTimeout(() => {
    if (document.body.dataset.screen === 'home') goHome();
}, 60);
