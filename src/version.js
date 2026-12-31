export const GAME_BUILD = '2026-12-31+greens-v1';

export function logGameBuild() {
    console.info(`[GolfLab] build ${GAME_BUILD} — chargé le ${new Date().toISOString()}`);
}
