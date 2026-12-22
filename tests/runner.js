/**
 * Mini lanceur de tests pour navigateur : describe / test / expect, sans rien installer.
 */
export const results = [];
const path = [];

export function describe(name, body) {
    path.push(name);
    body();
    path.pop();
}

export function test(name, body) {
    const id = [...path, name].join(' > ');
    try {
        body();
        results.push({ id, ok: true });
    } catch (error) {
        results.push({ id, ok: false, message: error.message });
    }
}

export function expect(actual) {
    const check = (ok, text) => { if (!ok) throw new Error(`${actual} devrait ${text}`); };
    return {
        toBe: (v) => check(Object.is(actual, v), `être ${v}`),
        toBeGreaterThan: (v) => check(actual > v, `être > ${v}`),
        toBeGreaterThanOrEqual: (v) => check(actual >= v, `être >= ${v}`),
        toBeLessThan: (v) => check(actual < v, `être < ${v}`),
        toBeLessThanOrEqual: (v) => check(actual <= v, `être <= ${v}`),
        toBeCloseTo: (v, digits = 2) => check(Math.abs(actual - v) < 0.5 * 10 ** -digits, `valoir ${v} à ${digits} décimales`)
    };
}
