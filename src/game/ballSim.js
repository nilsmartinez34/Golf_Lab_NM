/**
 * Balle sur le parcours : vol du moteur physique, puis rebonds et roulement sur le vrai relief.
 *
 * Le vol vient de PhysicsEngine.createFlight, inchangé. Ici on ajoute ce que le practice
 * plat n'a pas : pentes, natures de sol, arbres, eau, mât et trou.
 * Aucune dépendance à Three.js.
 */
import { PhysicsEngine, CONSTANTS } from '../physics/PhysicsEngine.js';
import { clamp } from './noise.js';

const G = CONSTANTS.GRAVITY;
export const BALL_R = CONSTANTS.BALL_RADIUS;
export const STEP = 0.01;
export const CUP_R = 0.054;
const PIN_HEIGHT = 2.2;
const PLOUGH_SPEED = 6; // m/s : en dessous, la balle marque de moins en moins le gazon
const SKID = 0.35; // frottement d'une balle qui glisse encore sur l'herbe rase

/**
 * roll   : résistance au roulement (0,131 sur green = stimp 10 du moteur de putting)
 * bounce : facteur de restitution, grip : frottement au rebond, soft : enfoncement du sol
 * plough : part de l'avance perdue à labourer le gazon, à chaque impact assez violent
 * speed/spin/spray : effet du lie sur le coup suivant
 */
export const SURFACES = {
    tee: { label: 'Départ', roll: 0.3, bounce: 0.95, grip: 0.4, soft: 0.45, plough: 0.25, speed: 1, spin: 1, spray: 0.9 },
    fairway: { label: 'Fairway', roll: 0.3, bounce: 0.95, grip: 0.4, soft: 0.45, plough: 0.25, speed: 1, spin: 1, spray: 1 },
    semi: { label: 'Semi-rough', roll: 0.42, bounce: 0.75, grip: 0.45, soft: 0.6, plough: 0.35, speed: 0.95, spin: 0.85, spray: 1.2 },
    rough: { label: 'Rough', roll: 0.75, bounce: 0.5, grip: 0.55, soft: 0.8, plough: 0.35, speed: 0.87, spin: 0.65, spray: 1.5 },
    deep: { label: 'Rough épais', roll: 1.1, bounce: 0.35, grip: 0.65, soft: 0.9, plough: 0.35, speed: 0.76, spin: 0.5, spray: 1.9 },
    bunker: { label: 'Bunker', roll: 1.9, bounce: 0.15, grip: 0.8, soft: 1, plough: 0.35, speed: 0.78, spin: 0.9, spray: 1.6 },
    fringe: { label: 'Avant-green', roll: 0.17, bounce: 0.85, grip: 0.42, soft: 0.7, plough: 0.25, speed: 1, spin: 1, spray: 1 },
    green: { label: 'Green', roll: 0.131, bounce: 0.8, grip: 0.45, soft: 0.85, plough: 0.25, speed: 1, spin: 1, spray: 1 },
    water: { label: 'Eau', roll: 3, bounce: 0, grip: 1, soft: 1, plough: 0.3, speed: 1, spin: 1, spray: 1 },
    out: { label: 'Hors limites', roll: 1.1, bounce: 0.35, grip: 0.65, soft: 0.9, plough: 0.35, speed: 1, spin: 1, spray: 1 }
};

/** Restitution d'une balle sur gazon selon la vitesse d'impact normale (modèle de Penner). */
function turfRestitution(vn) {
    return vn < 20 ? 0.51 - 0.0375 * vn + 0.000903 * vn * vn : 0.12;
}

/** Stimp du green d'un trou : 10 par défaut. Supporte l'ancien et le nouveau format. */
export const greenStimp = (field) => 
    field.greenMatrix?.stimp 
    ?? field.hole?.green?.stimp 
    ?? 10;

/**
 * @param field  HoleField du trou
 * @param trees  [{x, z, y, trunkR, trunkH, crownY, crownR, crownH}] ou []
 */
export class BallSim {
    constructor(field, trees = [], rng = Math.random, stimpModifier = 0, stimpBase = null, { temp = 20, wet = 0 } = {}) {
        this.field = field;
        this.trees = trees;
        this.rng = rng;
        this.stimpModifier = stimpModifier; // modificateur météo du stimp
        this.stimpBase = stimpBase; // stimp de base override (null = utilise celui du terrain)
        this.temp = temp; // °C, pour la densité de l'air
        this.wet = wet; // 0 = sec, 1 = détrempé
        this.pos = { x: 0, y: 0, z: 0 };
        this.vel = { x: 0, y: 0, z: 0 };
        this.state = 'rest'; // rest | flight | roll | holed | water | out
        this.events = [];
        this.ignorePin = false; // calculs de distance : ni mât ni trou
    }

    place(x, z) {
        this.pos = { x, y: this.field.heightAt(x, z), z };
        this.start = { ...this.pos };
        this.vel = { x: 0, y: 0, z: 0 };
        this.state = 'rest';
    }

    /** Coup levé. aim en radians, 0 = vers -z, positif = vers la droite. wind = {speed km/h, heading rad}. */
    launch(params, aim, wind, weather = {}) {
        const windDir = wind ? (wind.heading - aim) * 180 / Math.PI : 0;
        this.flight = PhysicsEngine.createFlight(params, { ...weather, temp: this.temp, windSpeed: wind ? wind.speed : 0, windDir });
        this.aim = aim;
        this.#begin('flight');
        this.#syncFromFlight();

        // Vitesse du dessous de la balle due à sa rotation. L'axe est perpendiculaire au départ :
        // incliné, il a une composante vers l'avant, qui fait sauter la balle du côté de son effet.
        const rad = Math.PI / 180;
        const speed = BALL_R * this.flight.spinRate, tilt = params.spinAxisTiltDeg * rad;
        const back = speed * Math.cos(tilt), side = -speed * Math.sin(tilt) * Math.sin(params.launchAngleDeg * rad);
        const heading = aim + params.launchDirectionDeg * rad;
        const s = Math.sin(heading), c = Math.cos(heading);
        this.spin = { x: s * back + c * side, z: -c * back + s * side };
    }

    /** Stimp du green du trou courant : base (terrain ou override) + modificateur météo. */
    #greenStimp() { 
        const base = this.stimpBase ?? greenStimp(this.field);
        return Math.max(6, Math.min(16, base + this.stimpModifier));
    }

    get stimp() { return this.#greenStimp(); }

    /** Les conditions de jeu, pour qu'une prévision se fasse dans les mêmes. */
    get conditions() { return { stimpModifier: this.stimpModifier, stimp: this.stimpBase, temp: this.temp, wet: this.wet }; }

    /** Sol mouillé : la balle rebondit moins, laboure plus et roule moins (le green suit son stimp). */
    #ground(surface) {
        const s = SURFACES[surface];
        if (!this.wet || surface === 'bunker' || surface === 'water') return s;
        return {
            ...s,
            bounce: s.bounce * (1 - 0.25 * this.wet),
            plough: s.plough + 0.12 * this.wet,
            roll: s.roll * (surface === 'green' ? 1 : 1 + 0.4 * this.wet)
        };
    }

    /** Résistance au roulement du green selon son stimp (mu ≈ 1.3 / stimp). */
    #greenRoll() { return SURFACES.green.roll * 10 / this.#greenStimp(); }

    /** Putt : vitesse initiale donnant `distance` mètres sur green plat. */
    putt(distance, aim) {
        const v = Math.sqrt(2 * this.#greenRoll() * G * Math.max(distance, 0.05));
        this.aim = aim;
        this.#begin('roll');
        this.vel = { x: Math.sin(aim) * v, y: 0, z: -Math.cos(aim) * v };
        this.#rollFreely();
    }

    /** Roulement sans glissement : le dessous de la balle est immobile sur l'herbe. */
    #rollFreely() { this.spin = { x: -this.vel.x, z: -this.vel.z }; }

    #scaleSpin(k) {
        this.spin.x *= k;
        this.spin.z *= k;
    }

    #begin(state) {
        this.state = state;
        this.start = { ...this.pos };
        this.origin = { ...this.pos };
        this.time = 0;
        this.apex = 0;
        this.carry = null;
        this.bounces = 0;
        this.hitTrees = new Set();
        this.hitPin = false;
        this.lastDry = { x: this.pos.x, z: this.pos.z };
        this.events.length = 0;
    }

    get moving() { return this.state === 'flight' || this.state === 'roll'; }

    #syncFromFlight() {
        const { pos: p, vel: v } = this.flight;
        const s = Math.sin(this.aim), c = Math.cos(this.aim);
        this.pos.x = this.origin.x + p.x * s + p.y * c;
        this.pos.z = this.origin.z - p.x * c + p.y * s;
        this.pos.y = this.origin.y + p.z;
        this.vel = { x: v.x * s + v.y * c, y: v.z, z: -v.x * c + v.y * s };
    }

    /** Relance un vol moteur depuis la position et la vitesse courantes (rebond, arbre). */
    #restartFlight() {
        const { x, y, z } = this.vel;
        const horizontal = Math.hypot(x, z);
        this.aim = horizontal > 1e-4 ? Math.atan2(x, -z) : this.aim;
        this.origin = { ...this.pos };
        const f = this.flight;
        f.pos.x = f.pos.y = f.pos.z = 0;
        // Le vent est figé dans l'ancien repère : négligeable à ces hauteurs de rebond
        f.vel = { x: horizontal, y: 0, z: y };
        // Seul le backspin restant porte la balle
        f.spinRate = Math.max(0, this.spin.x * Math.sin(this.aim) - this.spin.z * Math.cos(this.aim)) / BALL_R;
    }

    /** Avance d'un pas fixe. */
    step() {
        if (this.state === 'flight') this.#stepFlight();
        else if (this.state === 'roll') this.#stepRoll();
        this.time += STEP;
        if (this.time > 60 && this.moving) this.#settle();
    }

    #stepFlight() {
        const { field, pos } = this;
        this.flight.step(STEP);
        this.#scaleSpin(1 - 0.04 * STEP); // même perte que dans le moteur
        this.#syncFromFlight();
        const ground = field.heightAt(pos.x, pos.z);
        this.apex = Math.max(this.apex, pos.y - this.start.y);

        if (!field.isOut(pos.x, pos.z) && field.waterDistance(pos.x, pos.z) > 1) {
            this.lastDry.x = pos.x;
            this.lastDry.z = pos.z;
        }
        this.#checkTrees(ground);
        this.#checkPin(ground);

        const surface = field.surfaceAt(pos.x, pos.z);
        if (surface === 'water' && pos.y <= field.waterLevelAt(pos.x, pos.z)) {
            pos.y = field.waterLevelAt(pos.x, pos.z);
            if (this.carry === null) this.carry = this.#travelled();
            this.#emit('splash');
            this.state = 'water';
            return;
        }
        if (pos.y <= ground && surface !== 'water') this.#bounce(ground, surface);
    }

    #bounce(ground, surface) {
        const { field, pos, vel } = this;
        const s = this.#ground(surface);
        pos.y = ground;
        if (this.carry === null) this.carry = this.#travelled();

        // Direct dans le trou ?
        if (this.#pinDistance() < CUP_R) return this.#hole();

        const g = field.gradientAt(pos.x, pos.z);
        const len = Math.hypot(g.x, 1, g.z);
        let n = { x: -g.x / len, y: 1 / len, z: -g.z / len };
        const split = () => {
            const vn = vel.x * n.x + vel.y * n.y + vel.z * n.z; // négatif : entre dans le sol
            const t = { x: vel.x - vn * n.x, y: vel.y - vn * n.y, z: vel.z - vn * n.z };
            return { vn, t, vt: Math.hypot(t.x, t.y, t.z) };
        };
        let { vn, t, vt } = split();

        // Le gazon s'enfonce : la balle rebondit comme sur une face inclinée vers elle (Penner)
        if (vt > 1e-6) {
            const incidence = Math.atan2(vt, Math.max(0, -vn));
            const tilt = 0.269 * (Math.hypot(vt, vn) / 18.6) * (incidence / 0.775) * s.soft;
            const c = Math.cos(tilt), k = Math.sin(tilt) / vt;
            n = { x: n.x * c - t.x * k, y: n.y * c - t.y * k, z: n.z * c - t.z * k };
            ({ vn, t, vt } = split());
        }
        const impact = Math.max(0, -vn);

        // Frottement contre le glissement du point de contact (avance + rotation). Il s'arrête
        // quand la balle roule (2/7 du glissement, sphère pleine) ou quand le sol n'accroche plus.
        // Ce que la vitesse perd, la rotation le perd aussi : avec assez de backspin, la balle recule.
        const flat = Math.hypot(t.x, t.z);
        const fx = flat > 1e-6 ? t.x / flat : Math.sin(this.aim), fz = flat > 1e-6 ? t.z / flat : -Math.cos(this.aim);
        const back = this.spin.x * fx + this.spin.z * fz, side = this.spin.z * fx - this.spin.x * fz;
        const kept = vt * (1 - s.plough * Math.min(1, impact / PLOUGH_SPEED));
        const slide = Math.hypot(kept + back, side) || 1;
        const bite = Math.min(slide * 2 / 7, s.grip * 1.4 * impact);
        const lostF = bite * (kept + back) / slide, lostS = bite * side / slide;
        const along = vt > 1e-6 ? { x: t.x / vt, y: t.y / vt, z: t.z / vt } : { x: fx, y: 0, z: fz };
        const forward = kept - lostF;
        const spinF = back - 2.5 * lostF, spinS = side - 2.5 * lostS;
        this.spin = { x: fx * spinF - fz * spinS, z: fz * spinF + fx * spinS };

        const e = turfRestitution(impact) * s.bounce;
        const up = e * impact;
        vel.x = along.x * forward + fz * lostS + n.x * up;
        vel.y = along.y * forward + n.y * up;
        vel.z = along.z * forward - fx * lostS + n.z * up;
        this.#emit(this.bounces === 0 ? 'land' : 'bounce', { surface, impact });
        this.bounces++;

        if (up < 0.45 || surface === 'bunker') {
            this.state = 'roll';
            vel.y = 0;
        } else {
            this.#restartFlight();
            pos.y = ground + 1e-3;
            this.origin.y = pos.y;
        }
    }

    #stepRoll() {
        const { field, pos, vel } = this;
        const surface = field.surfaceAt(pos.x, pos.z);
        if (surface === 'water') {
            this.#emit('splash');
            this.state = 'water';
            return;
        }
        if (field.waterDistance(pos.x, pos.z) > 1 && surface !== 'out') {
            this.lastDry.x = pos.x;
            this.lastDry.z = pos.z;
        }

        const g = field.gradientAt(pos.x, pos.z);
        const speed = Math.hypot(vel.x, vel.z);
        let { roll } = this.#ground(surface);
        // Sur la surface green, la friction suit le stimp du trou (Sawgrass, Augusta)
        if (surface === 'green') roll = this.#greenRoll();
        // Sur la paroi d'un bunker, le sable s'éboule : la balle redescend au fond
        if (surface === 'bunker' && Math.hypot(g.x, g.z) > 0.32) roll = 0.25;
        const slope = Math.hypot(g.x, g.z);

        if (this.#cup(speed)) return;
        const skidding = roll < SKID && this.#skid(); // herbe haute et sable absorbent la rotation
        if (!skidding && speed < 0.04 && slope < roll * 1.05) return this.#settle();

        // Pendant le glissement, c'est le frottement de #skid qui agit
        const friction = skidding ? 0 : Math.min(roll * G, speed / STEP);
        const ux = speed > 1e-6 ? vel.x / speed : 0, uz = speed > 1e-6 ? vel.z / speed : 0;
        const cos2 = 1 / (1 + slope * slope);
        vel.x += (-ux * friction - g.x * G * cos2) * STEP;
        vel.z += (-uz * friction - g.z * G * cos2) * STEP;
        pos.x += vel.x * STEP;
        pos.z += vel.z * STEP;
        pos.y = field.heightAt(pos.x, pos.z);
        if (!skidding) this.#rollFreely();
    }

    /**
     * Balle au sol qui tourne encore à l'envers : l'herbe la freine, puis la tire en arrière.
     * @returns false quand elle roule sans glisser
     */
    #skid() {
        const { vel, spin } = this;
        const x = vel.x + spin.x, z = vel.z + spin.z;
        const slide = Math.hypot(x, z);
        if (slide < 1e-3) return false;
        const last = slide * 2 / 7 <= SKID * G * STEP;
        const grip = last ? 2 / 7 : SKID * G * STEP / slide;
        vel.x -= x * grip;
        vel.z -= z * grip;
        spin.x -= 2.5 * x * grip;
        spin.z -= 2.5 * z * grip;
        return !last;
    }

    #pinDistance() {
        if (this.ignorePin) return Infinity;
        const { pin } = this.field;
        return Math.hypot(this.pos.x - pin.x, this.pos.z - pin.z);
    }

    /** Capture par le trou : trop vite, la balle passe ou ressort par le bord. */
    #cup(speed) {
        const d = this.#pinDistance();
        const next = speed * STEP;
        if (d > CUP_R + next) return false;
        // Distance minimale au centre pendant ce pas
        const { pin } = this.field;
        const dx = pin.x - this.pos.x, dz = pin.z - this.pos.z;
        const ahead = speed > 1e-6 ? clamp((dx * this.vel.x + dz * this.vel.z) / speed, 0, next) : 0;
        const miss = Math.hypot(dx - this.vel.x / (speed || 1) * ahead, dz - this.vel.z / (speed || 1) * ahead);
        if (miss > CUP_R) return false;
        const captureSpeed = 2.1 * Math.sqrt(1 - (miss / CUP_R) ** 2) + 0.15;
        if (speed <= captureSpeed) {
            this.#hole();
            return true;
        }
        if (!this.lipped) {
            // Lèvre : la balle perd de la vitesse et dévie
            this.lipped = true;
            const cross = this.vel.x * dz - this.vel.z * dx;
            const turn = Math.sign(cross || 1) * 0.5 * (miss / CUP_R);
            const c = Math.cos(turn) * 0.72, s = Math.sin(turn) * 0.72;
            const { x, z } = this.vel;
            this.vel.x = x * c - z * s;
            this.vel.z = x * s + z * c;
            this.#emit('lip');
        }
        return false;
    }

    #checkPin(ground) {
        if (this.hitPin || this.pos.y > ground + PIN_HEIGHT) return;
        const speed = Math.hypot(this.vel.x, this.vel.z);
        if (this.#pinDistance() > 0.05 + speed * STEP * 0.5) return;
        this.hitPin = true;
        this.vel.x *= -0.18;
        this.vel.z *= -0.18;
        this.vel.y *= 0.4;
        this.#scaleSpin(0);
        this.#restartFlight();
        this.#emit('pin');
    }

    #checkTrees(ground) {
        const { pos } = this;
        if (pos.y - ground > 24) return;
        for (const tree of this.trees) {
            const dx = pos.x - tree.x, dz = pos.z - tree.z;
            const d2 = dx * dx + dz * dz;
            if (d2 > tree.crownR * tree.crownR) continue;
            const d = Math.sqrt(d2);
            const up = pos.y - tree.y;
            const speed = Math.hypot(this.vel.x, this.vel.y, this.vel.z);

            if (up < tree.trunkH && d < tree.trunkR + speed * STEP * 0.5) {
                const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0;
                const vn = this.vel.x * nx + this.vel.z * nz;
                if (vn < 0) {
                    this.vel.x = (this.vel.x - 1.4 * vn * nx) * 0.45;
                    this.vel.z = (this.vel.z - 1.4 * vn * nz) * 0.45;
                    this.#scaleSpin(0);
                    this.#restartFlight();
                    this.#emit('trunk');
                }
                return;
            }
            // Feuillage : chaque mètre traversé freine et dévie un peu
            const v = (up - tree.crownY) / tree.crownH;
            if (v * v + d2 / (tree.crownR * tree.crownR) < 0.85) {
                if (!this.hitTrees.has(tree)) {
                    this.hitTrees.add(tree);
                    this.#emit('leaves');
                }
                const density = 0.11 * speed * STEP;
                if (this.rng() < density * 2.2) {
                    const keep = 0.45 + this.rng() * 0.3;
                    const turn = (this.rng() - 0.5) * 1.1;
                    const c = Math.cos(turn) * keep, s = Math.sin(turn) * keep;
                    const { x, z } = this.vel;
                    this.vel.x = x * c - z * s;
                    this.vel.z = x * s + z * c;
                    this.vel.y *= keep;
                    this.#scaleSpin(0.3);
                    this.#restartFlight();
                }
                return;
            }
        }
    }

    #travelled() { return Math.hypot(this.pos.x - this.start.x, this.pos.z - this.start.z); }

    #hole() {
        const { pin } = this.field;
        Object.assign(this.pos, { x: pin.x, z: pin.z, y: pin.y - 0.09 });
        this.state = 'holed';
        this.#emit('holed');
    }

    #settle() {
        this.vel = { x: 0, y: 0, z: 0 };
        this.state = this.field.isOut(this.pos.x, this.pos.z) ? 'out' : 'rest';
        this.#emit('rest');
    }

    #emit(type, data = {}) { this.events.push({ type, ...data }); }

    /** Bilan du coup. */
    summary() {
        return {
            state: this.state,
            total: this.#travelled(),
            carry: this.carry ?? 0,
            apex: this.apex,
            surface: this.field.surfaceAt(this.pos.x, this.pos.z)
        };
    }

    /** Point de drop après l'eau : dernier passage au sec, écarté de la berge. */
    dropPoint() {
        const { field } = this;
        let { x, z } = this.lastDry;
        // Trou tout en porté : zone de drop de l'autre côté de l'eau
        const { drop } = field.hole;
        const { s: dry } = field.progress(x, z);
        if (drop && dry < drop[0]) return field.path.at(...drop);
        // Première île manquée : la berge n'est que ronces, on rejoue du départ
        if (field.shore !== null && dry < field.firstTarget && field.surfaceAt(this.start.x, this.start.z) === 'tee') return { x: this.start.x, z: this.start.z };
        const towards = Math.hypot(this.start.x - x, this.start.z - z) || 1;
        const ux = (this.start.x - x) / towards, uz = (this.start.z - z) / towards;
        for (let i = 0; i < towards; i++) {
            const s = field.surfaceAt(x, z);
            if (field.waterDistance(x, z) > 3 && s !== 'bunker' && s !== 'out') break;
            x += ux;
            z += uz;
        }
        return { x, z };
    }
}

/** Déroule un coup complet d'un trait (prévisualisation, conseils, tests). */
export function runShot(sim, onStep) {
    for (let i = 0; i < 7000 && sim.moving; i++) {
        sim.step();
        if (onStep) onStep(sim, i);
    }
    return sim.summary();
}
