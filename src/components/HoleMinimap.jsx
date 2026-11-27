import React, { useMemo } from 'react';

/**
 * Minimap tactique du trou en cours (SVG vectoriel léger)
 */
export function HoleMinimap({ holeData, ballPosition, aimAngleDeg = 0 }) {
  if (!holeData?.waypoints3D) return null;

  const { waypoints3D, hazards = [], greenSpecs, distancesMeters, topography } = holeData;
  const holeLength = distancesMeters?.championship || 400;
  const tee = waypoints3D.teeChampionship || [0, 0, 0];
  const lz1 = waypoints3D.landingZone1 || [0, 0, -holeLength * 0.5];
  const pivot = waypoints3D.doglegPivot;
  const green = waypoints3D.greenCenter || [0, 0, -holeLength];
  const pin = waypoints3D.pinPosition || green;
  const fwWidth = topography?.fairwayWidthAvgMeters || 28;

  // Mapper les coordonnées monde (x, z) dans un viewBox SVG compact
  const { pointsStr, minX, maxX, minZ, maxZ, scale } = useMemo(() => {
    const pts = [tee, lz1, ...(pivot ? [pivot] : []), green];
    let xMin = -55;
    let xMax = 55;
    pts.forEach((p) => {
      xMin = Math.min(xMin, p[0] - 45);
      xMax = Math.max(xMax, p[0] + 45);
    });
    const zMin = -holeLength - 45;
    const zMax = 35;
    const w = xMax - xMin;
    const h = zMax - zMin;
    const s = Math.min(96 / w, 172 / h);
    const toSvg = (x, z) => `${((x - xMin) * s + (100 - w * s) * 0.5).toFixed(1)},${((z - zMin) * s + 4).toFixed(1)}`;
    return {
      pointsStr: pts.map((p) => toSvg(p[0], p[2])).join(' '),
      minX: xMin,
      maxX: xMax,
      minZ: zMin,
      maxZ: zMax,
      scale: s,
    };
  }, [tee, lz1, pivot, green, holeLength]);

  const mapX = (x) => (x - minX) * scale + (100 - (maxX - minX) * scale) * 0.5;
  const mapZ = (z) => (z - minZ) * scale + 4;

  const aimRad = (aimAngleDeg * Math.PI) / 180;
  const bx = mapX(ballPosition[0]);
  const bz = mapZ(ballPosition[2]);
  const ax = bx + Math.sin(aimRad) * 26;
  const az = bz - Math.cos(aimRad) * 26;

  return (
    <div className="hidden lg:block fixed right-5 top-24 z-20 pointer-events-none bg-slate-900/75 backdrop-blur-md rounded-2xl border border-white/10 p-2 shadow-2xl">
      <svg width="100" height="180" viewBox="0 0 100 180" className="overflow-visible">
        {/* Fairway */}
        <polyline
          points={pointsStr}
          fill="none"
          stroke="#15803d"
          strokeWidth={Math.max(8, fwWidth * scale)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.75"
        />

        {/* Obstacles */}
        {hazards.map((h, i) => {
          if (!h.center3D || !h.dimensionsMeters) return null;
          return (
            <ellipse
              key={i}
              cx={mapX(h.center3D[0])}
              cy={mapZ(h.center3D[2])}
              rx={Math.max(2.5, h.dimensionsMeters.width * 0.5 * scale)}
              ry={Math.max(2.5, h.dimensionsMeters.length * 0.5 * scale)}
              fill={h.type === 'water' ? '#0284c7' : '#fde68a'}
              opacity="0.85"
            />
          );
        })}

        {/* Green */}
        <ellipse
          cx={mapX(green[0])}
          cy={mapZ(green[2])}
          rx={Math.max(4, (greenSpecs?.widthMeters || 26) * 0.5 * scale)}
          ry={Math.max(4, (greenSpecs?.depthMeters || 30) * 0.5 * scale)}
          fill="#4ade80"
        />

        {/* Drapeau */}
        <circle cx={mapX(pin[0])} cy={mapZ(pin[2])} r="2.2" fill="#e11d48" />

        {/* Ligne de visée */}
        <line x1={bx} y1={bz} x2={ax} y2={az} stroke="#34d399" strokeWidth="1.2" strokeDasharray="3 2" />

        {/* Balle */}
        <circle cx={bx} cy={bz} r="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1" />
      </svg>
    </div>
  );
}
