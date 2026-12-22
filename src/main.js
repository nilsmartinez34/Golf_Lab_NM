/**
 * Entrée de l'application : passe de l'accueil au practice et au jeu 3D.
 */
import { openPractice, closePractice } from './practice/index.js';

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

async function goHome() {
    closePractice();
    show('home');
    try {
        const g = await getGame();
        if (document.body.dataset.screen !== 'home') return;
        const { round } = g;
        const resume = round.started && !round.finished;
        $('home-play').textContent = resume ? `Reprendre au trou ${round.hole.n}` : 'Jouer le parcours';
        $('home-new').hidden = !round.started;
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
document.querySelectorAll('[data-practice]').forEach((b) => { b.onclick = () => goPractice(b.dataset.practice); });
$('tab-game').onclick = goHome;
$('btn-quit').onclick = goHome;

// Laisse l'accueil s'afficher avant de préparer la 3D
setTimeout(() => {
    if (document.body.dataset.screen === 'home') goHome();
}, 60);
