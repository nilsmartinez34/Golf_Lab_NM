export const QUALITY = Object.freeze({
    balanced: Object.freeze({
        name: 'balanced',
        antialias: true,
        skyWidth: 2048,
        skyHeight: 1024,
        shadeWidth: 1024,
        shadeHeight: 2048,
        shadowMap: 2048,
        impostorWidth: 256,
        impostorHeight: 512,
        impostorSamples: 4,
        fescueScale: 0.7,
        grass: 6000,
        horizonStep: 14,
        nearTrees: 85,
        waterStep: 2,
        domeWidth: 40,
        domeHeight: 20,
        particles: 160
    }),
    lite: Object.freeze({
        name: 'lite',
        antialias: false,
        skyWidth: 1024,
        skyHeight: 512,
        shadeWidth: 512,
        shadeHeight: 1024,
        shadowMap: 1024,
        impostorWidth: 128,
        impostorHeight: 256,
        impostorSamples: 0,
        fescueScale: 0.35,
        grass: 2800,
        horizonStep: 20,
        nearTrees: 60,
        waterStep: 3,
        domeWidth: 24,
        domeHeight: 12,
        particles: 80
    })
});

export function qualityByName(name) {
    return Object.hasOwn(QUALITY, name) ? QUALITY[name] : QUALITY.balanced;
}

export function detectQuality() {
    if (typeof location !== 'undefined') {
        const requested = new URLSearchParams(location.search || '').get('quality');
        if (Object.hasOwn(QUALITY, requested)) return QUALITY[requested];
    }
    const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const small = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700;
    const lowMemory = typeof navigator !== 'undefined' && navigator.deviceMemory > 0 && navigator.deviceMemory <= 4;
    const lowCore = typeof navigator !== 'undefined' && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
    return coarse || small || lowMemory || lowCore ? QUALITY.lite : QUALITY.balanced;
}
