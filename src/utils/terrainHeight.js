/**
 * Moteur Topographique 3D Partagé (Élévation & Classification de Surface)
 *
 * Utilisé à la fois par :
 * - Terrain.jsx (maillage 3D continu & splatting de textures)
 * - Trees.jsx / BunkerMesh.jsx / WaterLake.jsx (ancrage au sol exact)
 * - GolfBall.jsx / App.jsx (positionnement exact de la balle, rebonds, détection de lie)
 */

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Distance 2D (XZ) d'un point (x, z) à un segment [A, B], avec paramètre t in [0, 1]
 */
export function distToSegmentXZ(x, z, a, b) {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    return { dist: Math.hypot(x - a[0], z - a[2]), t: 0, projY: a[1] };
  }
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / lenSq));
  const px = a[0] + t * dx;
  const pz = a[2] + t * dz;
  const projY = a[1] + t * (b[1] - a[1]);
  return {
    dist: Math.hypot(x - px, z - pz),
    t,
    projY,
  };
}

/**
 * Retourne les points clés de la ligne médiane du trou
 */
export function getHoleWaypoints(holeData) {
  if (!holeData?.waypoints3D) return [[0, 0, 0], [0, 0, -400]];
  const { waypoints3D, distancesMeters } = holeData;
  const holeLength = distancesMeters?.championship || 400;
  const tee = waypoints3D.teeChampionship || [0, 0, 0];
  const lz1 = waypoints3D.landingZone1 || [0, 0, -holeLength * 0.5];
  const pivot = waypoints3D.doglegPivot;
  const green = waypoints3D.greenCenter || [0, 0, -holeLength];

  const pts = [tee, lz1];
  if (pivot) pts.push(pivot);
  pts.push(green);
  return pts;
}

/**
 * Calcule la distance minimale au fairway et l'élévation de base le long du trou
 */
export function getFairwayInfo(x, z, holeData) {
  const pts = getHoleWaypoints(holeData);
  let minDist = Infinity;
  let bestY = pts[0][1];

  for (let i = 0; i < pts.length - 1; i++) {
    const res = distToSegmentXZ(x, z, pts[i], pts[i + 1]);
    if (res.dist < minDist) {
      minDist = res.dist;
      bestY = res.projY;
    }
  }
  return { distToCenterline: minDist, baseElevation: bestY };
}

/**
 * Calcule la hauteur exacte du terrain Y(x, z) en mètres
 */
export function getTerrainHeight(x, z, holeData) {
  if (!holeData) return 0;

  const { waypoints3D, greenSpecs, hazards = [], topography } = holeData;
  const tee = waypoints3D.teeChampionship || [0, 0, 0];
  const green = waypoints3D.greenCenter || [0, 0, -400];
  const fwWidth = topography?.fairwayWidthAvgMeters || 28;
  const fwHalf = fwWidth * 0.5;

  const { distToCenterline, baseElevation } = getFairwayInfo(x, z, holeData);

  // 1. Plateforme de départ (Tee Box) plate et légèrement surélevée
  const distToTee = Math.hypot(x - tee[0], z - (tee[2] - 2));
  const teeMask = 1 - smoothstep(6.5, 11.5, distToTee);

  // 2. Plateau du Green (doux, avec très léger relief)
  const gRx = (greenSpecs?.widthMeters || 26) * 0.52;
  const gRz = (greenSpecs?.depthMeters || 30) * 0.52;
  const greenNormDist = Math.hypot((x - green[0]) / gRx, (z - green[2]) / gRz);
  const greenMask = 1 - smoothstep(0.95, 1.35, greenNormDist);

  // 3. Ondulations naturelles du parcours (Links L'Albatros)
  const gentleRoll =
    Math.sin(x * 0.045) * Math.cos(z * 0.035) * 0.35 +
    Math.sin(x * 0.09 + z * 0.07) * 0.14;

  // Buttes de spectateurs (Stadium Mounds) en dehors du fairway
  const outsideFactor = smoothstep(fwHalf + 2, fwHalf + 28, distToCenterline);
  const stadiumMounds =
    outsideFactor *
    (3.8 * (0.5 + 0.5 * Math.sin(x * 0.055 + 1.1) * Math.cos(z * 0.042)) +
      1.6 * Math.sin(z * 0.08 - x * 0.04));

  // Amphithéâtre naturel derrière le green
  const backGreenDist = Math.hypot(x - green[0], z - (green[2] - 32));
  const backAmphitheater =
    smoothstep(38, 12, backGreenDist) * smoothstep(0.95, 1.45, greenNormDist) * 3.4;

  // Atténuation des ondulations sur le tee et le green
  const playableFlatten = 1 - Math.max(teeMask, greenMask * 0.85);
  let h = baseElevation + gentleRoll * playableFlatten + stadiumMounds + backAmphitheater;

  // 4. Creusement des bunkers (cuvette de sable + lèvre herbue)
  for (let i = 0; i < hazards.length; i++) {
    const hz = hazards[i];
    if (hz.type === 'bunker' && hz.center3D && hz.dimensionsMeters) {
      const rx = hz.dimensionsMeters.width * 0.5;
      const rz = hz.dimensionsMeters.length * 0.5;
      const nd = Math.hypot((x - hz.center3D[0]) / rx, (z - hz.center3D[2]) / rz);
      if (nd < 1.35) {
        // Cuvette intérieure
        const bowl = (1 - smoothstep(0.15, 0.98, nd)) * 0.72;
        // Lèvre périphérique légèrement relevée
        const lip = Math.exp(-Math.pow((nd - 1.05) / 0.14, 2)) * 0.22;
        h = h - bowl + lip;
      }
    } else if (hz.type === 'water' && hz.center3D && hz.dimensionsMeters) {
      const rx = hz.dimensionsMeters.width * 0.5;
      const rz = hz.dimensionsMeters.length * 0.5;
      const nd = Math.hypot((x - hz.center3D[0]) / rx, (z - hz.center3D[2]) / rz);
      if (nd < 1.2) {
        const basin = (1 - smoothstep(0.65, 1.15, nd)) * 1.45;
        h = Math.min(h, hz.center3D[1] + 0.3) - basin;
      }
    }
  }

  return h;
}

/**
 * Détermine la surface exacte sous le point (x, z)
 */
export function getSurfaceType(x, z, holeData) {
  if (!holeData) return 'fairway';
  const { waypoints3D, greenSpecs, hazards = [], topography } = holeData;
  const tee = waypoints3D.teeChampionship || [0, 0, 0];
  const green = waypoints3D.greenCenter || [0, 0, -400];
  const fwWidth = topography?.fairwayWidthAvgMeters || 28;

  // 1. Obstacles (Eau & Bunker prioritaires)
  for (let i = 0; i < hazards.length; i++) {
    const hz = hazards[i];
    if (!hz.center3D || !hz.dimensionsMeters) continue;
    const rx = hz.dimensionsMeters.width * 0.5;
    const rz = hz.dimensionsMeters.length * 0.5;
    const nd = Math.hypot((x - hz.center3D[0]) / rx, (z - hz.center3D[2]) / rz);
    if (nd <= 0.98) {
      return hz.type === 'water' ? 'water' : 'bunker';
    }
  }

  // 2. Green & Fringe
  const gRx = (greenSpecs?.widthMeters || 26) * 0.5;
  const gRz = (greenSpecs?.depthMeters || 30) * 0.5;
  const gNd = Math.hypot((x - green[0]) / gRx, (z - green[2]) / gRz);
  if (gNd <= 1.0) return 'green';
  if (gNd <= 1.14) return 'fringe';

  // 3. Tee Box
  const distToTee = Math.hypot(x - tee[0], z - (tee[2] - 2));
  if (distToTee <= 7.0) return 'tee';

  // 4. Fairway
  const { distToCenterline } = getFairwayInfo(x, z, holeData);
  if (distToCenterline <= fwWidth * 0.52) return 'fairway';

  return 'rough';
}
