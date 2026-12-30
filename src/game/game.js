/**
 * Déroulement d'une partie : relie la scène, la balle, le geste, les règles et l'affichage.
 */
import * as THREE from 'three';
import { World } from './world.js';
import { CameraRig } from './cameraRig.js';
import { BallSim, STEP, greenStimp } from './ballSim.js';
import { SwingInput } from './swingInput.js';
import { Minimap } from './minimap.js';
import { Round } from './round.js';
import { courseById } from './courses.js';
import { Hud } from './hud.js';
import { StrikeBall } from './strikeBall.js';
import { StanceSlider } from './stance.js';
import { Sound } from './audio.js';
import { CLUBS, defaultAim, needleToError, powerToPin, previewShot, puttScale, readPutt, spinLoss, strike, suggest } from './shot.js';
import { Weather, WEATHER_TYPES, defaultWeatherConfig } from './weather.js';

const GIMME = 3; // mètres
const COURSE_KEY = 'golf_lab_nm_course'; // dernier parcours choisi
const VIEWS = ['address', 'overview', 'green'];
const $ = (id) => document.getElementById(id);
/** Laisse l'écran se redessiner ; le délai couvre un onglet masqué. */
const nextPaint = () => new Promise((done) => {
    requestAnimationFrame(() => setTimeout(done, 0));
    setTimeout(done, 250);
});

export class Game {
    constructor(canvas, weatherConfig = null) {
        this.world = new World(canvas);
        this.rig = new CameraRig(this.world.camera);
        this.round = new Round(courseById(this.#lastCourse()));
        this.weather = new Weather(weatherConfig || this.#loadWeatherConfig());
        this.hud = new Hud();
        this.sound = new Sound();
        this.minimap = new Minimap($('minimap'));
        this.phase = 'attract'; // attract | intro | ready | moving | done
        this.shot = { type: 'full', club: CLUBS[0], aim: 0, power: 1, scale: 10, surface: 'tee' };
        this.input = new SwingInput(canvas, {
            canStart: () => this.phase === 'ready' && this.rig.mode === 'address',
            ballOnScreen: () => this.#ballOnScreen(),
            onAim: (delta) => this.#turn(delta),
            onCharge: (input) => this.#charge(input),
            onStrike: (stroke) => this.#strike(stroke),
            onCancel: () => this.#cancelStroke(),
            onTap: () => this.#tap()
        });
        const canEdit = () => this.phase === 'ready' && !this.input.active;
        this.strikeBall = new StrikeBall(() => this.#strikeChanged(), canEdit);
        this.stance = new StanceSlider(() => this.#strikeChanged(), canEdit);
        this.#bindButtons();
        window.addEventListener('resize', () => this.world.resize());
        this.frame = this.frame.bind(this);
    }

    // --- Cycle de vie ---

    #lastCourse() {
        try {
            return localStorage.getItem(COURSE_KEY);
        } catch {
            return null; // stockage indisponible : premier parcours
        }
    }

    #loadWeatherConfig() {
        try {
            const saved = localStorage.getItem('golf_lab_weather');
            if (saved) return JSON.parse(saved);
        } catch {
            // stockage indisponible
        }
        return defaultWeatherConfig();
    }

    setWeatherConfig(config) {
        this.weather = new Weather(config);
        try {
            localStorage.setItem('golf_lab_weather', JSON.stringify(config));
        } catch {
            // stockage indisponible
        }
    }

    /** Mode normal : météo totalement aléatoire à chaque partie */
    setRandomWeather() {
        const types = Object.values(WEATHER_TYPES);
        const randomType = types[Math.floor(Math.random() * types.length)];
        this.weather = new Weather({
            type: randomType,
            evolution: true,
            seed: Date.now()
        });
    }

    /** Définit le stimp de base des greens */
    setStimpBase(stimp) {
        this.stimpBase = stimp;
        // Applique le stimp de base à la météo
        if (this.weather) {
            this.weather.config.stimpBase = stimp;
        }
    }

    /** Définit le mode d'affichage : 'simple' ou 'guided' */
    setDisplayMode(mode) {
        this.displayMode = mode;
        if (this.hud) {
            this.hud.setDisplayMode(mode);
        }
    }

    /** Change de parcours ; la partie en cours sur l'autre reste enregistrée. */
    setCourse(id) {
        if (id === this.round.course.id) return;
        this.round = new Round(courseById(id));
        try {
            localStorage.setItem(COURSE_KEY, id);
        } catch {
            // stockage indisponible : le choix vaut pour cette visite
        }
    }

    /** Décor vivant derrière l'accueil. */
    async attract() {
        console.log('[GolfLab] attract() appelé');
        this.intent = 'attract';
        await this.#ensureHole();
        console.log('[GolfLab] attract() : #ensureHole terminé, intent =', this.intent);
        if (this.intent !== 'attract') return; // parti jouer entre-temps
        this.phase = 'attract';
        this.rig.orbit();
        this.#setAimAids(false);
        console.log('[GolfLab] attract() : appel de start()');
        this.start();
    }

    async play() {
        console.log('[GolfLab] play() appelé');
        this.intent = 'play';
        await this.#ensureHole();
        console.log('[GolfLab] play() : #ensureHole terminé, intent =', this.intent);
        if (this.intent !== 'play') return;
        this.#teeOff();
        this.start();
    }

    start() {
        console.log('[GolfLab] start() appelé, running =', this.running);
        if (this.running) return;
        this.running = true;
        this.last = performance.now();
        this.world.resize();
        requestAnimationFrame(this.frame);
        console.log('[GolfLab] start() : boucle de rendu lancée');
    }

    stop() {
        this.running = false;
        this.input.cancel();
    }

    newRound() {
        this.round.reset();
        this.round.save();
    }

    /** Une seule préparation à la fois, même si l'on clique pendant celle de l'accueil. */
    async #ensureHole() {
        while (this.loaded !== this.round.hole) {
            if (this.loading) {
                await this.loading;
            } else {
                this.loading = this.#loadHole()
                    .then(() => { this.loading = null; })
                    .catch((error) => {
                        this.loading = null;
                        console.error('[GolfLab] Erreur dans #ensureHole:', error);
                        throw error; // Propage l'erreur pour arrêter la boucle
                    });
                await this.loading;
            }
        }
    }

    async #loadHole() {
        const { hole } = this.round;
        if (this.intent === 'play') this.hud.loading(`Trou ${hole.n}, ${hole.name}`);
        await nextPaint();
        
        try {
            // Avance la météo d'un trou et récupère le vent
            this.weather.nextHole();
            const wind = this.weather.getWind();
            
            console.log('[GolfLab] Chargement du trou:', hole.n, hole.name);
            this.field = this.world.loadHole(hole, wind);
            console.log('[GolfLab] HoleField créé avec succès');
            this.wind = wind;
            const stimpModifier = this.weather.current.stimpModifier;
            const stimpBase = this.weather.config.stimpBase ?? this.stimpBase ?? null;
            this.sim = new BallSim(this.field, this.world.trees, Math.random, stimpModifier, stimpBase);
            this.sim.place(0, 0);
            this.rig.setField(this.field);
            this.minimap.setField(this.field, this.world.trees);
            this.loaded = hole;
            this.world.vegetation.setFocus(0, 0);
            this.hud.loading(null);
            
            // Met à jour l'affichage météo
            if (this.hud.setWeather) this.hud.setWeather(this.weather);
        } catch (error) {
            console.error('[GolfLab] Erreur dans #loadHole:', error);
            throw error;
        }
    }

    #teeOff() {
        this.round.strokes = 0;
        this.sim.place(0, 0);
        this.world.trail.clear();
        this.hud.setHole(this.round.hole);
        this.minimap.draw(this.sim.pos, null);
        this.#prepare(true);
        this.phase = 'intro';
        this.#setAimAids(false);
        this.hud.setPlaying(false, false);
        this.rig.startFlyover();
        this.hud.say(this.round.hole.advice, 6);
    }

    async #goTo(index) {
        this.phase = 'intro';
        this.round.goTo(index);
        await this.play();
    }

    // --- Préparation d'un coup ---

    #prepare(snap = false) {
        const { pos } = this.sim;
        const surface = this.field.surfaceAt(pos.x, pos.z);
        Object.assign(this.shot, suggest(this.field, pos, surface), { surface });
        this.shot.scale = puttScale(this.#pinDistance(), greenStimp(this.field));
        this.shot.aim = defaultAim(this.field, pos, this.shot);
        this.strikeBall.set(0, 0);
        this.stance.set(0);
        this.world.vegetation.setFocus(pos.x, pos.z);
        this.hud.setSituation({ distance: this.#pinDistance(), climb: this.field.pin.y - pos.y, surface });
        this.hud.setScore(this.round);
        this.hud.setWind(this.wind, this.shot.aim);
        this.#shotChanged();
        if (snap) return;
        this.#readyToPlay();
    }

    #readyToPlay() {
        this.phase = 'ready';
        this.#setView('address');
        this.#setAimAids(true);
        this.hud.setPlaying(true, this.#canGimme());
    }

    #pinDistance() {
        const { pin } = this.field, { pos } = this.sim;
        return Math.hypot(pin.x - pos.x, pin.z - pos.z);
    }

    #canGimme() { return this.#pinDistance() <= GIMME && this.shot.surface !== 'bunker'; }

    get putting() { return this.shot.type === 'putt'; }

    #turn(delta) {
        this.shot.aim += delta * (this.putting ? 0.5 : 1);
        this.dirty = true;
    }

    #changeClub(step) {
        if (this.phase !== 'ready' || this.input.active || this.putting) return;
        const i = CLUBS.indexOf(this.shot.club) + step;
        if (!CLUBS[i]) return;
        this.shot.club = CLUBS[i];
        this.#shotChanged();
    }

    #changeType(type) {
        if (this.phase !== 'ready' || this.input.active) return;
        const { surface } = this.shot;
        if (type === 'putt' && !['green', 'fringe', 'semi', 'fairway'].includes(surface)) {
            this.hud.say('Le putter ne passe pas dans cette herbe. Choisissez Chip ou Plein coup.');
            return;
        }
        this.shot.type = type;
        if (type !== 'putt' && !this.shot.club) this.shot.club = CLUBS.at(-2);
        this.#shotChanged();
    }

    #shotChanged() {
        this.hud.setShot(this.shot);
        this.hud.setPutt(this.putting ? readPutt(this.field, this.sim.pos) : null);
        this.#strikeChanged();
    }

    #strikeChanged() {
        const { shape, attack } = this.strikeBall;
        Object.assign(this.shot, { shape, attack, stance: this.stance.value });
        this.stale = this.dirty = true;
    }

    /** Recalcule la trajectoire prévue ; au plus une fois par image. */
    #refreshPreview() {
        this.dirty = false;
        const { field, sim, shot, world } = this;
        if (this.stale) {
            this.stale = false;
            this.mark = powerToPin(field, sim.pos, shot);
            shot.power = this.mark ?? 1; // la prévision montre le fanion jaune
        }
        this.hud.setWind(this.wind, shot.aim);
        if (this.putting) {
            const reach = shot.power * shot.scale;
            const points = [];
            for (let i = 0; i <= 60; i++) {
                const d = reach * i / 60;
                const x = sim.pos.x + Math.sin(shot.aim) * d, z = sim.pos.z - Math.cos(shot.aim) * d;
                points.push({ x, y: field.heightAt(x, z) + 0.025, z });
            }
            world.preview.setPoints(points);
            world.ring.mesh.visible = false;
            this.landing = points.at(-1);
        } else {
            const { points, landing } = previewShot(field, sim.pos, shot);
            this.hud.setStrike(shot);
            world.preview.setPoints(points);
            world.ring.place(field, landing.x, landing.z, world.camera);
            this.landing = landing;
        }
        this.minimap.draw(sim.pos, this.landing);
    }

    #setAimAids(on) {
        this.aids = on;
        const { preview, ring, slopes } = this.world;
        preview.mesh.visible = on;
        if (!on) ring.mesh.visible = false;
        slopes.mesh.visible = on && this.#pinDistance() < 40;
        if (on) this.dirty = true;
    }

    // --- Frappe ---

    #charge(input) {
        this.hud.showGauge(input, this.shot, this.mark);
        this.hud.setHitLabel(input.phase);
        if (input.phase === 'accuracy') return;
        this.shot.power = Math.max(0.03, input.power);
        if (!this.putting) this.shot.shape = this.strikeBall.bend(input.shape);
        this.dirty = true;
    }

    #cancelStroke() {
        this.hud.hideGauge();
        this.hud.setHitLabel('idle');
        this.#strikeChanged();
        this.strikeBall.bend(0);
    }

    #strike({ power, needle, shape }) {
        const { shot, sim } = this;
        this.hud.hideGauge();
        this.hud.setHitLabel('idle');
        Object.assign(shot, { power, shape: this.strikeBall.bend(shape), error: needleToError(needle) });
        this.from = { x: sim.pos.x, z: sim.pos.z };
        this.round.addStroke();
        this.world.trail.clear();
        strike(sim, shot, this.wind);
        this.sound.strike(shot.type, power);
        const loss = Math.round(spinLoss(shot.error) * 100);
        if (!loss) this.hud.say('Contact parfait', 1.4);
        else if (!this.putting) this.hud.say(`Contact décentré : ${loss} % de spin et d'effet en moins`, 1.8);
        shot.error = 0;
        this.phase = 'moving';
        this.speed = 1;
        this.accumulator = 0;
        this.#setAimAids(false);
        this.hud.setPlaying(false, false);
        if (!this.putting) this.rig.follow(shot.aim);
    }

    #advance(dt) {
        const { sim, world } = this;
        this.accumulator = Math.min(0.5, this.accumulator + dt * this.speed);
        while (this.accumulator >= STEP && sim.moving) {
            sim.step();
            this.accumulator -= STEP;
            if (sim.state === 'flight' && (this.tick = (this.tick || 0) + 1) % 2 === 0) world.trail.push(sim.pos.x, sim.pos.y + 0.02, sim.pos.z);
        }
        for (const event of sim.events) {
            this.sound.event(event);
            if (event.type === 'pin') this.hud.say('Sur le mât');
            if (event.type === 'lip') this.hud.say('Elle fait le tour du trou');
            if (event.type === 'trunk') this.hud.say('Dans un arbre');
        }
        sim.events.length = 0;
        if (!sim.moving) this.#ballStopped();
    }

    #ballStopped() {
        const { sim, round } = this;
        const s = sim.summary();
        this.phase = 'done';
        if (s.state === 'holed') return this.#holeDone(1.2);
        let text;
        if (s.state === 'water') {
            round.addPenalty();
            const drop = sim.dropPoint();
            const same = Math.hypot(drop.x - this.from.x, drop.z - this.from.z) < 1;
            text = `Dans l'eau : un coup de pénalité, vous rejouez ${same ? 'du même endroit' : 'de la berge'}`;
            this.next = () => sim.place(drop.x, drop.z);
        } else if (s.state === 'out') {
            round.addPenalty();
            text = 'Hors limites : un coup de pénalité, vous rejouez du même endroit';
            this.next = () => sim.place(this.from.x, this.from.z);
        } else {
            const where = { green: 'sur le green', fairway: 'sur le fairway', bunker: 'dans un bunker', fringe: 'en bord de green', semi: 'dans le semi-rough', rough: 'dans le rough', deep: 'dans le rough épais', tee: 'au départ' }[s.surface];
            text = this.putting ? `Reste ${this.#pinDistance().toFixed(1).replace('.', ',')} m` : `${Math.round(s.total)} m, ${where}`;
            this.next = null;
        }
        this.hud.say(text, s.state === 'rest' ? 2.4 : 4);
        this.wait = s.state === 'rest' ? (this.putting ? 0.9 : 1.5) : 2.4;
    }

    #holeDone(delay) {
        const { round } = this;
        const name = round.completeHole();
        this.sound.applause(round.strokes <= round.hole.par ? 1 : 0.45);
        this.phase = 'done';
        this.wait = Infinity;
        this.#setAimAids(false);
        this.hud.setPlaying(false, false);
        setTimeout(() => {
            if (!this.running || document.body.dataset.screen !== 'game') return;
            this.hud.showHoleResult(round, name, () => {
                const next = round.nextIndex();
                if (next === null) this.hud.showCard(round, (i) => this.#goTo(i));
                else this.#goTo(next);
            });
        }, delay * 1000);
    }

    #gimme() {
        if (this.phase !== 'ready' || !this.#canGimme() || this.input.active) return;
        this.round.addStroke();
        this.hud.say('Putt donné', 1.2);
        this.#holeDone(0.6);
    }

    #tap() {
        if (this.phase === 'intro') this.#endIntro();
        else if (this.phase === 'moving') this.speed = this.speed === 1 ? 4 : 1;
        else if (this.phase === 'done' && this.wait < 10) this.wait = 0;
        else if (this.rig.mode !== 'address') this.#setView('address');
    }

    #endIntro() { this.#readyToPlay(); }

    #setView(view) {
        if (this.phase !== 'ready' || this.input.active) return;
        if (view === 'overview') this.rig.toOverview();
        else if (view === 'green') this.rig.toGreen();
        else this.rig.toAddress();
        document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    }

    #nextView() { this.#setView(VIEWS[(VIEWS.indexOf(this.rig.mode) + 1) % VIEWS.length]); }

    // --- Commandes ---

    #ballOnScreen() {
        const { pos } = this.sim;
        const p = new THREE.Vector3(pos.x, pos.y, pos.z).project(this.world.camera);
        const { clientWidth: w, clientHeight: h } = this.world.canvas;
        return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h };
    }

    #hit() {
        if (this.phase === 'intro') return this.#endIntro();
        if (this.phase === 'ready' && this.rig.mode !== 'address') this.#setView('address');
        this.input.press();
    }

    #bindButtons() {
        document.querySelectorAll('[data-shot]').forEach((b) => { b.onclick = () => this.#changeType(b.dataset.shot); });
        $('club-prev').onclick = () => this.#changeClub(-1);
        $('club-next').onclick = () => this.#changeClub(1);
        $('btn-hit').onclick = () => this.#hit();
        $('btn-gimme').onclick = () => this.#gimme();
        document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => this.#setView(b.dataset.view); });
        $('btn-help').onclick = () => this.hud.showHelp();
        $('btn-card').onclick = () => { if (!this.input.active) this.hud.showCard(this.round, (i) => this.#goTo(i)); };
        const sound = $('btn-sound');
        const showSound = () => {
            sound.textContent = this.sound.enabled ? 'Son activé' : 'Son coupé';
        };
        sound.onclick = () => {
            this.sound.toggle();
            showSound();
        };
        showSound();
        $('minimap').onclick = (e) => {
            if (this.phase !== 'ready' || this.input.active) return;
            const box = e.currentTarget.getBoundingClientRect();
            const p = this.minimap.toWorld((e.clientX - box.left) * e.currentTarget.width / box.width, (e.clientY - box.top) * e.currentTarget.height / box.height);
            this.shot.aim = Math.atan2(p.x - this.sim.pos.x, -(p.z - this.sim.pos.z));
            this.dirty = true;
        };

        this.keys = new Set();
        window.addEventListener('keydown', (e) => this.#key(e));
        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.key);
            if (e.key === ' ' && this.#ownsSpace()) e.preventDefault();
        });
        window.addEventListener('blur', () => this.keys.clear());
    }

    /** Espace frappe, sauf si un autre bouton a le focus clavier. */
    #ownsSpace() {
        if (document.body.dataset.screen !== 'game' || document.querySelector('dialog[open]')) return false;
        const focus = document.activeElement;
        return !focus || focus === document.body || focus.id === 'btn-hit' || focus.tagName === 'CANVAS';
    }

    #key(e) {
        if (document.body.dataset.screen !== 'game' || document.querySelector('dialog[open]')) return;
        if (e.key === ' ') {
            if (!this.#ownsSpace()) return;
            e.preventDefault();
            if (e.repeat) return;
            if (this.phase === 'ready') this.#hit();
            else this.#tap();
        } else if (e.key === 'Escape') this.input.cancel();
        else if (e.shiftKey && e.key.startsWith('Arrow')) {
            if (!this.putting) this.strikeBall.nudge(e.key);
        } else if (e.key === 'PageUp' || e.key === 'PageDown') {
            if (this.shot.type === 'chip') this.stance.nudge(e.key === 'PageUp' ? 1 : -1);
        } else if (e.key === 'ArrowUp') this.#changeClub(-1);
        else if (e.key === 'ArrowDown') this.#changeClub(1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.keys.add(e.key);
        else if (e.key === 'c' && !e.ctrlKey && !e.metaKey) this.#nextView();
        else return;
        e.preventDefault();
    }

    // --- Boucle ---

    frame(now) {
        if (!this.running) return;
        requestAnimationFrame(this.frame);
        const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
        this.last = now;
        if (!this._frameLogged) {
            console.log('[GolfLab] Premier frame appelé, dt =', dt);
            this._frameLogged = true;
        }
        this.update(dt);
    }

    update(dt) {
        const { world, sim, rig } = this;
        if (!this._updateLogged) {
            console.log('[GolfLab] Premier update() appelé, phase =', this.phase);
            this._updateLogged = true;
        }
        if (this.phase === 'ready' && !this.input.active) {
            const turn = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
            if (turn) this.#turn(turn * dt * 0.35);
        }
        this.input.update(dt);
        if (this.phase === 'moving') this.#advance(dt);
        else if (this.phase === 'intro' && !rig.flying) this.#endIntro();
        else if (this.phase === 'done') {
            this.wait -= dt;
            if (this.wait <= 0) {
                this.next?.();
                this.next = null;
                this.#prepare();
            }
        }
        if (this.aids && this.dirty) this.#refreshPreview();
        rig.update(dt, { sim, aim: this.shot.aim, putting: this.putting });
        world.ball.update(sim, this.field, world.camera, dt * (this.speed || 1));
        world.flag.setPulled(this.phase !== 'attract' && this.putting && this.#pinDistance() < 2.5);
        world.render(dt);
    }
}
