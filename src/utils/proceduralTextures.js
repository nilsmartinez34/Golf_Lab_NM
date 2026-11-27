import * as THREE from 'three';

/**
 * Générateur de textures procédurales 100% Open Source (HTML5 Canvas / DataTexture)
 * Aucun asset externe requis — rendu PBR réaliste & fluide en mémoire GPU.
 */

const cache = {};

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function toTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Génère une normal map à partir d'une heightmap Float32Array (width x height)
 */
function heightmapToNormalTexture(heights, width, height, strength = 2.0) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const xm = (x - 1 + width) % width;
      const xp = (x + 1) % width;
      const ym = (y - 1 + height) % height;
      const yp = (y + 1) % height;

      const dx = (heights[y * width + xp] - heights[y * width + xm]) * strength;
      const dy = (heights[yp * width + x] - heights[ym * width + x]) * strength;

      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. FAIRWAY : Bandes de tonte alternées + grain d'herbe fine
 */
export function getFairwayTexture() {
  if (cache.fairway) return cache.fairway;
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Bandes de tonte (4 bandes par tuile)
  const stripeCount = 4;
  const stripeW = size / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3a8c2f' : '#2f7826';
    ctx.fillRect(i * stripeW, 0, stripeW, size);
  }

  // Micro-brins d'herbe pour casser l'uniformité
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const shade = Math.random() > 0.5 ? 'rgba(134, 239, 172, 0.12)' : 'rgba(20, 83, 45, 0.16)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 1.5, 3.5);
  }

  cache.fairway = toTexture(canvas, { srgb: true });
  return cache.fairway;
}

/**
 * 2. GREEN : Tonte ultra-fine de championnat + velouté
 */
export function getGreenTexture() {
  if (cache.green) return cache.green;
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const stripeCount = 8;
  const stripeW = size / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#54c43f' : '#48b335';
    ctx.fillRect(i * stripeW, 0, stripeW, size);
  }

  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(187, 247, 208, 0.10)' : 'rgba(22, 101, 52, 0.08)';
    ctx.fillRect(x, y, 1, 2);
  }

  cache.green = toTexture(canvas, { srgb: true });
  return cache.green;
}

/**
 * 3. ROUGH PROFOND : Herbe dense multi-tons + normal map organique
 */
export function getRoughTextures() {
  if (cache.rough) return cache.rough;
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e461c';
  ctx.fillRect(0, 0, size, size);

  const heights = new Float32Array(size * size);

  // Touffes d'herbe sauvage
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random();
    if (r < 0.35) ctx.fillStyle = '#163815';
    else if (r < 0.7) ctx.fillStyle = '#255422';
    else if (r < 0.92) ctx.fillStyle = '#2e6328';
    else ctx.fillStyle = '#3f6212'; // pointe légèrement dorée/links

    const w = 1.5 + Math.random() * 2.5;
    const h = 3 + Math.random() * 5;
    ctx.fillRect(x, y, w, h);

    const ix = Math.floor(x) % size;
    const iy = Math.floor(y) % size;
    heights[iy * size + ix] = r;
  }

  cache.rough = {
    map: toTexture(canvas, { srgb: true }),
    normalMap: heightmapToNormalTexture(heights, size, size, 1.8),
  };
  return cache.rough;
}

/**
 * 4. SABLE DE BUNKER : Sable doré ratissé + normal map de stries
 */
export function getSandTextures() {
  if (cache.sand) return cache.sand;
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e3d0a6';
  ctx.fillRect(0, 0, size, size);

  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Stries de râteau ondulées
      const ripple = Math.sin((y + Math.sin(x * 0.05) * 4) * 0.35) * 0.5 + 0.5;
      const grain = Math.random() * 0.35;
      heights[y * size + x] = ripple * 0.65 + grain;
    }
  }

  // Grains de sable
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 250, 235, 0.28)' : 'rgba(168, 139, 92, 0.22)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  cache.sand = {
    map: toTexture(canvas, { repeatX: 3, repeatY: 3, srgb: true }),
    normalMap: heightmapToNormalTexture(heights, size, size, 1.4),
  };
  cache.sand.normalMap.repeat.set(3, 3);
  return cache.sand;
}

/**
 * 5. BALLE DE GOLF : Normal map d'alvéoles (dimples)
 */
export function getBallDimpleNormalMap() {
  if (cache.ballDimple) return cache.ballDimple;
  const w = 256;
  const h = 128;
  const heights = new Float32Array(w * h);
  heights.fill(1.0);

  // Grille hexagonale d'alvéoles
  const cols = 20;
  const rows = 10;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = (c + (r % 2 === 0 ? 0.25 : 0.75)) * cellW;
      const cy = (r + 0.5) * cellH;
      const rad = Math.min(cellW, cellH) * 0.36;

      for (let y = Math.max(0, Math.floor(cy - rad)); y <= Math.min(h - 1, Math.ceil(cy + rad)); y++) {
        for (let x = 0; x < w; x++) {
          let dx = Math.abs(x - cx);
          if (dx > w * 0.5) dx = w - dx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy);
          if (d < rad) {
            const normD = d / rad;
            // Creux parabolique doux
            heights[y * w + x] = 0.25 + 0.75 * (normD * normD);
          }
        }
      }
    }
  }

  cache.ballDimple = heightmapToNormalTexture(heights, w, h, 3.2);
  return cache.ballDimple;
}

/**
 * 6. EAU : Normal map de vagues multi-octaves tuilable
 */
export function getWaterNormalMap() {
  if (cache.waterNormal) return cache.waterNormal;
  const size = 256;
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const wave1 = Math.sin(u * 3 + v * 2) * 0.4;
      const wave2 = Math.cos(u * 5 - v * 4) * 0.25;
      const wave3 = Math.sin(u * 9 + v * 7) * 0.12;
      heights[y * size + x] = (wave1 + wave2 + wave3) * 0.5 + 0.5;
    }
  }

  cache.waterNormal = heightmapToNormalTexture(heights, size, size, 2.2);
  cache.waterNormal.repeat.set(4, 4);
  return cache.waterNormal;
}

/**
 * 7. ÉCORCE D'ARBRE : Texture fibreuse réaliste
 */
export function getBarkTexture() {
  if (cache.bark) return cache.bark;
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#473022';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(30, 18, 12, 0.45)' : 'rgba(98, 68, 46, 0.35)';
    ctx.fillRect(x, y, 1.5 + Math.random() * 2, 10 + Math.random() * 22);
  }

  cache.bark = toTexture(canvas, { repeatX: 1, repeatY: 2, srgb: true });
  return cache.bark;
}

/**
 * 8. FEUILLAGE : Texture organique pour pins et feuillus
 */
export function getFoliageTexture() {
  if (cache.foliage) return cache.foliage;
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d6328';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 4;
    const pick = Math.random();
    ctx.fillStyle =
      pick < 0.33
        ? 'rgba(20, 58, 22, 0.55)'
        : pick < 0.66
          ? 'rgba(56, 120, 48, 0.5)'
          : 'rgba(101, 163, 13, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  cache.foliage = toTexture(canvas, { repeatX: 2, repeatY: 2, srgb: true });
  return cache.foliage;
}
