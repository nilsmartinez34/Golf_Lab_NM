/**
 * Caméra : adresse derrière la balle, suivi du vol, vue du trou et survol d'ouverture.
 */
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from './noise.js';
import { SEA_LEVEL } from './holeField.js';

const FLYOVER = 6.5; // secondes

export class CameraRig {
    constructor(camera) {
        this.camera = camera;
        this.eye = new THREE.Vector3();
        this.look = new THREE.Vector3();
        this.wantEye = new THREE.Vector3();
        this.wantLook = new THREE.Vector3();
        this.flyEye = new THREE.Vector3();
        this.flyLook = new THREE.Vector3();
        this.addressEye = new THREE.Vector3();
        this.addressLook = new THREE.Vector3();
        this.mode = 'address';
        this.heading = 0;
    }

    setField(field) {
        this.field = field;
    }

    startFlyover() {
        this.mode = 'flyover';
        this.clock = 0;
        this.snap = true;
    }

    get flying() { return this.mode === 'flyover'; }

    follow(aim) {
        this.mode = 'follow';
        this.heading = aim;
        this.clock = 0;
    }

    toAddress(snap = false) {
        this.mode = 'address';
        this.snap = snap;
    }

    toOverview() { this.mode = 'overview'; }
    toGreen() { this.mode = 'green'; }

    orbit() {
        this.mode = 'orbit';
        this.clock = 0;
        this.snap = true;
    }

    update(dt, { sim, aim, putting }) {
        const { wantEye, wantLook, field } = this;
        let stiffness = 5;
        if (this.mode === 'address') this.#address(sim.pos, aim, putting);
        else if (this.mode === 'follow') stiffness = this.#follow(dt, sim);
        else if (this.mode === 'overview') this.#overview();
        else if (this.mode === 'green') this.#green(sim.pos);
        else if (this.mode === 'orbit') this.#orbit(dt);
        else if (this.#flyover(dt, sim, aim)) stiffness = 40;

        // Jamais sous le sol ni sous l'eau
        const floor = field.heightAt(wantEye.x, wantEye.z);
        wantEye.y = Math.max(wantEye.y, floor + (putting ? 0.5 : 0.9));

        const k = this.snap ? 1 : 1 - Math.exp(-dt * stiffness);
        this.snap = false;
        this.eye.lerp(wantEye, k);
        this.look.lerp(wantLook, k);
        this.eye.y = Math.max(this.eye.y, field.heightAt(this.eye.x, this.eye.z) + 0.4);
        this.camera.position.copy(this.eye);
        this.camera.lookAt(this.look);
    }

    #address(ball, aim, putting) {
        const sin = Math.sin(aim), cos = Math.cos(aim);
        // Téléphone debout : plus de recul et regard plus bas, pour garder la balle au-dessus du panneau
        const tall = this.camera.aspect < 0.7;
        const back = putting ? 2.9 : tall ? 6.2 : 4.4, up = putting ? 1.35 : 1.95, ahead = putting ? 5 : 26;
        this.wantEye.set(ball.x - sin * back, ball.y + up, ball.z + cos * back);
        const x = ball.x + sin * ahead, z = ball.z - cos * ahead;
        const dip = tall ? (back + ahead) * 0.13 : 0;
        this.wantLook.set(x, (putting ? this.field.heightAt(x, z) + 0.1 : ball.y + 0.5) - dip, z);
    }

    #follow(dt, sim) {
        this.clock += dt;
        const { pos, vel, state } = sim;
        const speed = Math.hypot(vel.x, vel.z);
        if (speed > 1.5) {
            const heading = Math.atan2(vel.x, -vel.z);
            const turn = Math.atan2(Math.sin(heading - this.heading), Math.cos(heading - this.heading));
            this.heading += turn * (1 - Math.exp(-dt * 1.2));
        }
        const ground = this.field.heightAt(pos.x, pos.z);
        const height = pos.y - ground;
        const rolling = state !== 'flight';
        const back = rolling ? 5.5 : clamp(6 + height * 0.35, 6, 17);
        const sin = Math.sin(this.heading), cos = Math.cos(this.heading);
        this.wantEye.set(pos.x - sin * back, pos.y + (rolling ? 2 : 1.6 + back * 0.12), pos.z + cos * back);
        this.wantLook.set(pos.x + sin * 4, pos.y - (rolling ? 0 : height * 0.08), pos.z - cos * 4);
        // La caméra part en douceur : on voit d'abord la balle s'envoler
        return lerp(0.5, 4.2, smoothstep(0.1, 1.6, this.clock));
    }

    #overview() {
        const { field } = this;
        const mid = field.path.at(field.length * 0.5);
        const midX = (mid.x + field.pin.x / 2) / 2, midZ = (mid.z + field.pin.z / 2) / 2;
        const ground = Math.max(field.teeY, field.greenY);
        const span = field.length / this.camera.aspect;
        this.wantEye.set(0, ground + Math.max(70, Math.min(170, span * 0.5 + field.length * 0.24)), field.length * 0.12 + 16);
        this.wantLook.set(midX * 1.2, 0, midZ * 1.3);
    }

    /** Devant le green, dans l'axe du coup : pour choisir où faire tomber la balle. */
    #green(ball) {
        const { pin } = this.field;
        const dx = ball.x - pin.x, dz = ball.z - pin.z;
        const distance = Math.hypot(dx, dz) || 1;
        const back = clamp(distance * 0.7, 5, 26);
        this.wantEye.set(pin.x + dx / distance * back, pin.y + 1.5 + back * 0.38, pin.z + dz / distance * back);
        this.wantLook.set(pin.x, pin.y, pin.z);
    }

    #orbit(dt) {
        this.clock += dt;
        const green = this.field.green.center ?? this.field.green;
        const angle = 0.5 + this.clock * 0.022;
        this.wantEye.set(green.x + Math.sin(angle) * 64, this.field.greenY + 13, green.z + Math.cos(angle) * 64);
        this.wantLook.set(green.x - Math.sin(angle) * 6, this.field.greenY + 5, green.z - Math.cos(angle) * 6);
    }

    /** Du green vers le départ, puis raccord avec l'adresse. */
    #flyover(dt, sim, aim) {
        this.clock += dt;
        const { field, wantEye, wantLook } = this;
        const t = clamp(this.clock / FLYOVER, 0, 1);
        const travel = t * t * (3 - 2 * t);
        const { x, z } = field.path.at(lerp(field.length - 48, -4.4, travel));
        const up = lerp(9, 1.95, smoothstep(0.86, 1, t)) + 15 * Math.sin(Math.min(1, travel * 1.05) * Math.PI) ** 2;
        wantEye.set(x, Math.max(SEA_LEVEL, field.heightAt(x, z)) + up, z);
        wantLook.set(field.pin.x, field.pin.y + 1, field.pin.z);
        if (t > 0.86) {
            const k = smoothstep(0.86, 1, t);
            this.flyEye.copy(wantEye);
            this.flyLook.copy(wantLook);
            this.#address(sim.pos, aim, false);
            this.addressEye.copy(wantEye);
            this.addressLook.copy(wantLook);
            wantEye.lerpVectors(this.flyEye, this.addressEye, k);
            wantLook.lerpVectors(this.flyLook, this.addressLook, k);
        }
        if (t >= 1) this.toAddress();
        return true;
    }
}
