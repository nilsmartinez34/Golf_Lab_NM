/** Parcours joueur de bout en bout : accueil, réglages, départ, reprise, cartes. */

const READY = { timeout: 300000 };

async function home(page, url) {
    await page.goto(`${url}/index.html?quality=lite`);
    await page.waitForSelector('body.is-3d-ready', READY);
}

/**
 * Attend le départ. La fenêtre rend son choix après le clic (évènement « close ») :
 * regarder seulement le chargement, encore caché à ce moment-là, serait trop tôt.
 */
const teedOff = (page) => page.waitForFunction(() => window.golf.phase !== 'attract'
    && document.body.dataset.screen === 'game' && document.getElementById('loader').hidden, null, READY);

/** Choisit des réglages et commence ; `choices` : { holes, weather, display, stimp }. */
async function start(page, choices, button = '#home-play') {
    await page.click(button);
    await page.waitForSelector('#dlg-setup[open]');
    for (const name of ['holes', 'weather', 'display']) {
        if (choices[name]) await page.check(`#setup-form input[name="${name}"][value="${choices[name]}"]`, { force: true });
    }
    await page.selectOption('#setup-form select[name="stimp"]', String(choices.stimp ?? ''));
    await page.click('#setup-form button[value="start"]');
    await teedOff(page);
}

const state = (page) => page.evaluate(() => ({
    hole: window.golf.round.hole.n,
    range: [window.golf.round.playRange.start, window.golf.round.playRange.end],
    type: window.golf.round.conditions.type,
    stimp: window.golf.sim.stimp,
    seed: window.golf.round.conditions.seed,
    hud: document.getElementById('hud-weather').textContent,
    wind: document.getElementById('hud-wind-text').textContent
}));

/** Termine dans le par tous les trous de la plage, sans les jouer à l'écran. */
const finishRound = (page) => page.evaluate(() => {
    const { round } = window.golf;
    for (let i = round.playRange.start; i < round.playRange.end; i++) {
        round.goTo(i);
        round.strokes = round.course.holes[i].par;
        round.completeHole();
    }
});

function check(condition, message) {
    if (!condition) throw new Error(message);
}

const JOURNEYS = {
    'les réglages choisis valent dès le premier trou': async (page, url) => {
        await home(page, url);
        await start(page, { holes: 'all', weather: 'rainy', stimp: 14 });
        const s = await state(page);
        check(s.type === 'rainy' && s.stimp === 12, `temps ${s.type}, stimp ${s.stimp}`);
        check(/^Pluie, \d+ °C, stimp 12$/.test(s.hud), s.hud);
        check(/^\d+ km\/h /.test(s.wind), s.wind);
        check(await page.evaluate(() => Boolean(window.golf.world.rain)), 'pas de pluie à l\'écran');
    },
    'annuler « Nouvelle partie » garde la partie en cours': async (page, url) => {
        await home(page, url);
        await start(page, { holes: 'front', weather: 'cloudy' });
        await page.evaluate(() => { window.golf.round.strokes = 5; window.golf.round.completeHole(); });
        await home(page, url);
        await page.click('#home-new');
        await page.waitForSelector('#dlg-setup[open]');
        await page.click('#setup-form button[value="cancel"]');
        check(await page.evaluate(() => window.golf.round.scores[0] === 5), 'partie effacée');
    },
    'reprendre après rechargement garde la plage et les conditions': async (page, url) => {
        await home(page, url);
        await start(page, { holes: 'front', weather: 'windy', stimp: 9 });
        await page.evaluate(() => { window.golf.round.strokes = 4; window.golf.round.completeHole(); window.golf.round.goTo(1); });
        const seed = await page.evaluate(() => window.golf.round.conditions.seed);
        await home(page, url);
        check((await page.textContent('#home-play')) === 'Reprendre au trou 2', 'pas de reprise proposée');
        await page.click('#home-play');
        await teedOff(page);
        const s = await state(page);
        check(!(await page.isVisible('#dlg-setup')), 'la fenêtre de réglages s\'ouvre à la reprise');
        check(s.hole === 2 && s.range[1] === 9 && s.seed === seed, JSON.stringify(s));
        check((await page.textContent('#hud-total')).startsWith('Trou 2 sur 9'), 'compteur 9 trous absent');
    },
    'un retour terminé est dans les cartes, puis 18 trous repartent du 1': async (page, url) => {
        await home(page, url);
        await start(page, { holes: 'back' });
        check((await state(page)).hole === 10, 'le retour doit commencer au 10');
        await finishRound(page);
        await home(page, url);
        await page.click('#home-cards');
        await page.waitForSelector('#dlg-cards[open]');
        check((await page.locator('#cards-list details').count()) === 1, 'carte absente');
        check((await page.textContent('#cards-list summary')).includes('retour'), 'format non indiqué');
        await page.click('#dlg-cards [data-close]');
        await start(page, { holes: 'all' });
        check((await state(page)).hole === 1, 'la partie de 18 trous doit commencer au 1');
    },
    'le mode d\'affichage se change en jeu et reste': async (page, url) => {
        await home(page, url);
        await start(page, { display: 'guided' });
        await page.click('#menu-options summary');
        await page.click('#btn-display');
        await home(page, url);
        await page.click('#home-play');
        await page.waitForSelector('#dlg-setup[open]');
        check(await page.isChecked('#setup-form input[value="simple"]'), 'choix oublié');
    },
    'sur téléphone, « Commencer » est visible sans défiler': async (page, url) => {
        await page.setViewportSize({ width: 390, height: 740 });
        await home(page, url);
        await page.click('#home-play');
        await page.waitForSelector('#dlg-setup[open]');
        const box = await page.locator('#setup-form button[value="start"]').boundingBox();
        check(box && box.y + box.height <= 740, `bouton hors écran : ${JSON.stringify(box)}`);
    }
};

export async function journeys(browser, url) {
    let failures = 0;
    for (const [name, run] of Object.entries(JOURNEYS)) {
        const context = await browser.newContext();
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        try {
            await run(page, url);
            check(!errors.length, errors.join(' ; '));
            console.log(`  OK    ${name}`);
        } catch (error) {
            failures++;
            console.log(`  ÉCHEC ${name} : ${error.message.split('\n')[0]}`);
        }
        await context.close();
    }
    return failures;
}
