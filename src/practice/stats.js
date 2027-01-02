/** Portée moyenne et dispersion par club, d'après les coups gardés dans l'historique. */

const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
/** Écart type : de combien un coup s'éloigne en général de la moyenne. Nul avec un seul coup. */
const spread = (values) => {
    const m = mean(values);
    return values.length < 2 ? null : Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
};

/**
 * @param history entrées { type, club, distance, side } ; les putts et les anciennes entrées
 * sans nombres sont ignorés
 * @returns une ligne par club et par type de coup, de la plus longue à la plus courte
 */
export function clubStats(history) {
    const groups = new Map();
    for (const { type, club, distance, side } of history) {
        if (type === 'Putt' || !Number.isFinite(distance) || !Number.isFinite(side)) continue;
        const id = `${type} ${club}`;
        if (!groups.has(id)) groups.set(id, { type, club, distances: [], sides: [] });
        groups.get(id).distances.push(distance);
        groups.get(id).sides.push(side);
    }
    return [...groups.values()]
        .map(({ type, club, distances, sides }) => ({
            type, club, count: distances.length,
            distance: mean(distances), distanceSpread: spread(distances), sideSpread: spread(sides)
        }))
        .sort((a, b) => b.distance - a.distance);
}
