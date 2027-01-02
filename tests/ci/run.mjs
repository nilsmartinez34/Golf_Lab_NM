/**
 * Lance les tests dans un Chrome sans écran : `node tests/ci/run.mjs`.
 * Demande Playwright (installé par le workflow ; en local : `npm i --no-save playwright`).
 *   --seul=game,cards   quelques fichiers seulement
 *   --sans-parcours     sans les parcours joueur
 */
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const option = (name) => process.argv.find((a) => a.startsWith(`--${name}`))?.split('=')[1] ?? process.argv.includes(`--${name}`);

const server = await serve();
const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
let failures = 0;
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const only = option('seul');
    await page.goto(`${server.url}/tests/index.html${only ? `?seul=${only}` : ''}`);
    await page.waitForFunction(() => document.getElementById('total').textContent !== 'En cours', null, { timeout: 600000 });
    console.log(await page.textContent('#total'));
    const failed = await page.locator('#failures li').allTextContents();
    for (const line of [...failed, ...errors]) console.log(`  ÉCHEC ${line}`);
    failures += failed.length + errors.length;

    if (!option('sans-parcours')) {
        const { journeys } = await import('./journeys.mjs');
        failures += await journeys(browser, server.url);
    }
} finally {
    await browser.close();
    server.close();
}
process.exit(failures ? 1 : 0);
