/**
 * Entrée de l'application : passe de l'accueil au practice et au jeu 3D.
 */
import { openPractice, closePractice } from './practice/index.js';
import { COURSES } from './game/courses.js';
import { formatDiff } from './game/round.js';
import { cardDiff } from './game/cards.js';
import { Weather, WEATHER_TYPES, WEATHER_LABELS, defaultWeatherConfig } from './game/weather.js';

const $ = (id) => document.getElementById(id);
const show = (screen) => { document.body.dataset.screen = screen; };

let game = null;

/** Détecte si WebGL 2 est supporté par le navigateur */
function checkWebGL() {
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2');
        return gl !== null;
    } catch {
        return false;
    }
}

/** Le moteur 3D n'est chargé qu'une fois, et jamais pour qui ouvre seulement le practice. */
async function getGame() {
    if (!game) {
        if (!checkWebGL()) {
            throw new Error('WebGL 2 non supporté');
        }
        const { Game } = await import('./game/game.js');
        game ??= new Game($('game-canvas'));
        window.golf = game;
    }
    return game;
}

function reportFailure(error) {
    console.error(error);
    $('loader').hidden = false;
    const isWebGLError = error?.message?.includes('WebGL') || !checkWebGL();
    $('loader-text').textContent = isWebGLError
        ? 'La 3D nécessite WebGL 2. Activez l\'accélération matérielle dans les réglages de votre navigateur, ou essayez un autre navigateur (Chrome, Firefox, Edge). Le practice reste disponible.'
        : `Erreur : ${error?.message || 'inconnue'}. Vérifiez la console pour plus de détails.`;
    setTimeout(() => { $('loader').hidden = true; }, 10000);
    show('home');
    // Rendre le canvas visible même en cas d'erreur pour éviter l'écran noir
    document.body.classList.add('is-3d-ready');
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
        
        console.log('[GolfLab] goHome() : appel de g.attract()');
        await g.attract();
        console.log('[GolfLab] goHome() : g.attract() terminé');
        if (document.body.dataset.screen === 'home') {
            document.body.classList.add('is-3d-ready');
            console.log('[GolfLab] goHome() : is-3d-ready ajouté au body');
        }
        else if (document.body.dataset.screen === 'practice') g.stop();
    } catch (error) {
        console.error('[GolfLab] Erreur dans goHome():', error);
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

// --- Configuration de partie ---
let gameMode = 'normal'; // normal | front | back
let displayMode = 'simple'; // simple | guided
let weatherConfig = defaultWeatherConfig();
let selectedWeatherType = WEATHER_TYPES.SUNNY;

function initWeatherConfig() {
    const modal = $('weather-config-modal');
    if (!modal) return;
    
    // Boutons de mode de jeu
    modal.querySelectorAll('.game-mode-btn').forEach(btn => {
        btn.onclick = () => {
            gameMode = btn.dataset.mode;
            modal.querySelectorAll('.game-mode-btn').forEach(b => 
                b.classList.toggle('active', b === btn)
            );
            updateModeVisibility();
        };
    });
    
    // Boutons de mode d'affichage
    modal.querySelectorAll('.display-mode-btn').forEach(btn => {
        btn.onclick = () => {
            displayMode = btn.dataset.display;
            modal.querySelectorAll('.display-mode-btn').forEach(b => 
                b.classList.toggle('active', b === btn)
            );
        };
    });
    
    // Boutons de type météo
    modal.querySelectorAll('.weather-type-btn').forEach(btn => {
        btn.onclick = () => {
            selectedWeatherType = btn.dataset.type;
            modal.querySelectorAll('.weather-type-btn').forEach(b => 
                b.classList.toggle('active', b === btn)
            );
            updateWeatherOutputs();
        };
    });
    
    // Checkbox évolution
    const evolutionCheckbox = $('slider-weather-evolution');
    if (evolutionCheckbox) {
        evolutionCheckbox.onchange = updateWeatherOutputs;
    }
    
    // Slider stimp
    const stimpSlider = $('slider-green-stimp');
    if (stimpSlider) {
        stimpSlider.oninput = updateWeatherOutputs;
    }
    
    // Bouton démarrer
    const startBtn = $('btn-weather-start');
    if (startBtn) {
        startBtn.onclick = async () => {
            const config = buildGameConfig();
            modal.close();
            await startGameWithConfig(config);
        };
    }
    
    // Activer les valeurs par défaut
    modal.querySelector('[data-mode="normal"]')?.classList.add('active');
    modal.querySelector('[data-type="sunny"]')?.classList.add('active');
    updateModeVisibility();
}

function updateModeVisibility() {
    const customSettings = $('custom-settings');
    if (customSettings) {
        customSettings.style.display = gameMode === 'normal' ? 'none' : 'block';
    }
}

function updateWeatherOutputs() {
    const evolutionCheckbox = $('slider-weather-evolution');
    const stimpSlider = $('slider-green-stimp');
    
    const evolutionOutput = $('val-weather-evolution');
    if (evolutionOutput) {
        evolutionOutput.textContent = evolutionCheckbox?.checked ? 'Activée' : 'Désactivée';
    }
    
    const stimpOutput = $('val-green-stimp');
    if (stimpOutput && stimpSlider) {
        stimpOutput.textContent = stimpSlider.value;
    }
}

function buildGameConfig() {
    const baseConfig = {
        displayMode: displayMode
    };
    
    if (gameMode === 'normal') {
        // Mode normal : météo aléatoire, stimp par défaut
        return {
            ...baseConfig,
            mode: 'normal',
            weather: {
                type: null, // aléatoire
                evolution: true,
                seed: Date.now()
            },
            stimpBase: null // par défaut
        };
    }
    
    // Mode personnalisé (aller/retour avec config météo)
    const evolutionCheckbox = $('slider-weather-evolution');
    const stimpSlider = $('slider-green-stimp');
    
    return {
        ...baseConfig,
        mode: gameMode,
        weather: {
            type: selectedWeatherType,
            evolution: evolutionCheckbox?.checked ?? true,
            seed: Date.now()
        },
        stimpBase: parseInt(stimpSlider?.value || '10')
    };
}

async function startGameWithConfig(config) {
    const g = await getGame().catch(() => null);
    if (!g) return;
    if (g.round.finished) g.newRound();
    
    // Appliquer le mode de jeu
    if (config.mode === 'front') {
        g.round.setPlayRange(0, 9);
    } else if (config.mode === 'back') {
        g.round.setPlayRange(9, 18);
    } else {
        g.round.setPlayRange(0, 18);
    }
    
    // Appliquer le mode d'affichage
    g.setDisplayMode(config.displayMode || 'simple');
    
    // Appliquer la config météo
    if (config.weather.type) {
        g.setWeatherConfig(config.weather);
    } else {
        // Mode normal : météo totalement aléatoire
        g.setRandomWeather();
    }
    
    // Appliquer le stimp si spécifié
    if (config.stimpBase !== null && config.stimpBase !== undefined) {
        g.setStimpBase(config.stimpBase);
    }
    
    goPlay();
}

function showWeatherConfig() {
    const modal = $('weather-config-modal');
    if (modal) {
        modal.showModal();
    } else {
        // Fallback : démarrer en mode normal
        startGameWithConfig(buildGameConfig());
    }
}

$('home-play').onclick = async () => {
    showWeatherConfig();
};
$('home-new').onclick = async () => {
    const g = await getGame();
    g.newRound();
    showWeatherConfig();
};
$('home-cards').onclick = async () => {
    const g = await getGame().catch(() => null);
    g?.hud.showCards(g.round.cards, () => showHome(g));
};
document.querySelectorAll('[data-practice]').forEach((b) => { b.onclick = () => goPractice(b.dataset.practice); });
$('tab-game').onclick = goHome;
$('btn-quit').onclick = goHome;

buildCourseButtons();
initWeatherConfig();

// Laisse l'accueil s'afficher avant de préparer la 3D
setTimeout(() => {
    if (document.body.dataset.screen === 'home') goHome();
}, 60);
