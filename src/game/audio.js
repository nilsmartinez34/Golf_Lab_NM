/**
 * Sons synthétisés : aucun fichier audio.
 */
const KEY = 'golf_lab_nm_sound';

export class Sound {
    constructor() {
        this.enabled = true;
        try {
            this.enabled = localStorage.getItem(KEY) !== 'off';
        } catch {
            // réglage non mémorisé
        }
    }

    toggle() {
        this.enabled = !this.enabled;
        try {
            localStorage.setItem(KEY, this.enabled ? 'on' : 'off');
        } catch {
            // réglage non mémorisé
        }
        return this.enabled;
    }

    /** Les navigateurs n'autorisent le son qu'après un geste. */
    #ready() {
        if (!this.enabled) return null;
        try {
            if (this.ctx?.state === 'closed') this.ctx = null;
            if (!this.ctx) {
                const Context = window.AudioContext || window.webkitAudioContext;
                if (!Context) return null;
                this.ctx = new Context();
                const length = this.ctx.sampleRate;
                this.noise = this.ctx.createBuffer(1, length, length);
                const data = this.noise.getChannelData(0);
                for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
            }
            if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
            return this.ctx;
        } catch {
            return null;
        }
    }

    #burst({ type = 'bandpass', frequency, q = 1, gain, decay, attack = 0.001, delay = 0 }) {
        const ctx = this.#ready();
        if (!ctx) return;
        const t = ctx.currentTime + delay;
        const source = ctx.createBufferSource();
        source.buffer = this.noise;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        Object.assign(filter, { type });
        filter.frequency.value = frequency;
        filter.Q.value = q;
        const level = ctx.createGain();
        level.gain.setValueAtTime(0.0001, t);
        level.gain.exponentialRampToValueAtTime(gain, t + attack);
        level.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
        source.connect(filter).connect(level).connect(ctx.destination);
        source.start(t, Math.random() * 0.8);
        source.stop(t + attack + decay + 0.05);
    }

    #tone({ from, to = from, gain, decay, delay = 0, wave = 'sine' }) {
        const ctx = this.#ready();
        if (!ctx) return;
        const t = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        osc.type = wave;
        osc.frequency.setValueAtTime(from, t);
        osc.frequency.exponentialRampToValueAtTime(to, t + decay);
        const level = ctx.createGain();
        level.gain.setValueAtTime(gain, t);
        level.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(level).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + decay + 0.02);
    }

    strike(type, power) {
        if (type === 'putt') {
            this.#tone({ from: 1500, to: 900, gain: 0.12, decay: 0.05, wave: 'triangle' });
            return;
        }
        const g = 0.25 + 0.4 * Math.min(1, power);
        this.#burst({ type: 'highpass', frequency: 2600, gain: g, decay: 0.05 });
        this.#tone({ from: 1900, to: 620, gain: g * 0.5, decay: 0.07, wave: 'triangle' });
        this.#burst({ frequency: 700, q: 0.6, gain: g * 0.35, decay: 0.28, attack: 0.05 });
    }

    event({ type, surface, impact = 5 }) {
        const force = Math.min(1, impact / 22);
        if (type === 'land' || type === 'bounce') {
            if (force < 0.03) return;
            const sand = surface === 'bunker';
            this.#burst({ type: 'lowpass', frequency: sand ? 1400 : 420, gain: 0.05 + 0.4 * force, decay: sand ? 0.22 : 0.11 });
        } else if (type === 'splash') {
            this.#burst({ frequency: 900, q: 0.5, gain: 0.45, decay: 0.7, attack: 0.02 });
            this.#burst({ type: 'highpass', frequency: 3200, gain: 0.12, decay: 0.9, attack: 0.08, delay: 0.05 });
        } else if (type === 'leaves') {
            this.#burst({ type: 'highpass', frequency: 3600, gain: 0.16, decay: 0.4, attack: 0.03 });
        } else if (type === 'trunk') {
            this.#tone({ from: 320, to: 150, gain: 0.5, decay: 0.12, wave: 'triangle' });
        } else if (type === 'pin' || type === 'lip') {
            this.#tone({ from: 2300, to: 2200, gain: 0.14, decay: 0.3 });
        } else if (type === 'holed') {
            for (const [delay, gain] of [[0, 0.3], [0.09, 0.18], [0.16, 0.1]]) this.#tone({ from: 520, to: 260, gain, decay: 0.09, delay, wave: 'triangle' });
        }
    }

    applause(level = 1) {
        for (let i = 0; i < 46 * level; i++) {
            this.#burst({ frequency: 1100 + Math.random() * 1400, q: 1.4, gain: 0.035 + Math.random() * 0.05, decay: 0.05, delay: 0.3 + Math.random() * 1.9 });
        }
    }
}
