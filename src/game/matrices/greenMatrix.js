/**
 * Matrice de définition d'un green.
 * Permet des formes complexes (kidney, pear, custom) et un relief détaillé
 * (bosses, creux, crêtes, plateaux multiples).
 *
 * Compatible avec l'ancien format : si `hole.green` a `w` et `d`, on crée
 * une ellipse équivalente.
 */
import { clamp, smoothstep } from '../noise.js';

/** Écart entre deux angles, ramené entre -π et π. */
const angleBetween = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/**
 * Formes prédéfinies de greens : retournent une fonction radius(angle).
 * Angle 0 = droite, π/2 = devant (côté joueur, +z), π = gauche, -π/2 = fond.
 */
export const GREEN_SHAPES = {
    /** Ellipse classique : w = largeur, d = profondeur */
    ellipse: (w, d) => {
        const safeW = Math.max(w || 30, 1);
        const safeD = Math.max(d || 27, 1);
        const rx = safeW / 2, rz = safeD / 2;
        return (angle) => {
            const c = Math.cos(angle) / rx, s = Math.sin(angle) / rz;
            return 1 / Math.sqrt(c * c + s * s);
        };
    },

    /** Green en haricot : encoche à gauche, tournée de `rotation` degrés (-90 : devant, 180 : à droite) */
    kidney: (w, d, indent = 0.3, rotation = 0) => {
        const base = GREEN_SHAPES.ellipse(w, d);
        const rot = rotation * Math.PI / 180;
        return (angle) => {
            const a = angle - rot;
            // Encoche gaussienne centrée à angle = π (gauche)
            const notch = 1 - indent * Math.exp(-Math.pow(angleBetween(a, Math.PI) / 0.6, 2));
            return base(a) * notch;
        };
    },

    /** Green en poire : affinage vers l'avant ou l'arrière */
    pear: (w, d, narrowEnd = 'front') => {
        const base = GREEN_SHAPES.ellipse(w, d);
        return (angle) => {
            const target = narrowEnd === 'front' ? Math.PI / 2 : -Math.PI / 2;
            const diff = Math.abs(angleBetween(angle, target));
            const taper = 1 - 0.35 * Math.exp(-Math.pow(diff / 0.8, 2));
            return base(angle) * taper;
        };
    },

    /** Contour personnalisé : interpolation entre points {angle, radius} */
    custom: (contour) => {
        // contour = [{ angle, radius }, ...] triés par angle croissant
        if (!contour || contour.length === 0) {
            // Fallback ellipse si contour vide
            return GREEN_SHAPES.ellipse(30, 27);
        }
        // Les contours s'écrivent en degrés
        const sorted = contour.map(({ angle, radius }) => ({ angle: angle * Math.PI / 180, radius })).sort((a, b) => a.angle - b.angle);
        return (angle) => {
            // Normaliser l'angle entre 0 et 2π
            let a = angle % (2 * Math.PI);
            if (a < 0) a += 2 * Math.PI;
            
            // Trouver les deux points encadrants
            let i = 0;
            while (i < sorted.length - 1 && sorted[i + 1].angle < a) i++;
            
            const p1 = sorted[i];
            const p2 = sorted[(i + 1) % sorted.length];
            let a2 = p2.angle;
            if (a2 < p1.angle) a2 += 2 * Math.PI;
            let aa = a;
            if (aa < p1.angle) aa += 2 * Math.PI;
            
            const denom = a2 - p1.angle;
            if (denom === 0) return p1.radius;
            const t = (aa - p1.angle) / denom;
            // Interpolation linéaire
            return p1.radius + (p2.radius - p1.radius) * t;
        };
    }
};

/** Applique une pente directionnelle */
function applySlope(x, z, slope) {
    const { amount, direction } = slope;
    const grade = amount / 100; // 2 % : 2 cm par mètre
    const dirs = {
        front: { x: 0, z: 1 },      // vers le joueur (+z local)
        back: { x: 0, z: -1 },       // opposé au joueur
        left: { x: -1, z: 0 },
        right: { x: 1, z: 0 },
        front_left: { x: -0.707, z: 0.707 },
        front_right: { x: 0.707, z: 0.707 },
        back_left: { x: -0.707, z: -0.707 },
        back_right: { x: 0.707, z: -0.707 }
    };
    const d = dirs[direction] || dirs.front;
    return (x * d.x + z * d.z) * grade;
}

/** Masque de zone pour les plateaux */
function zoneMask(x, z, zone, greenW, greenD) {
    const safeW = Math.max(greenW, 1);
    const safeD = Math.max(greenD, 1);
    const nx = x / (safeW / 2);
    const nz = z / (safeD / 2);
    switch (zone) {
        case 'front': return smoothstep(0.2, 0.8, nz);      // côté joueur
        case 'back': return smoothstep(-0.2, -0.8, nz);     // côté opposé
        case 'rear': return smoothstep(0.5, 0.2, nz);       // tout sauf le tiers avant
        case 'left': return smoothstep(0.2, 0.8, -nx);
        case 'right': return smoothstep(0.2, 0.8, nx);
        case 'middle': return 1 - Math.max(Math.abs(nx), Math.abs(nz));
        default: return 1;
    }
}

/** Applique une feature de relief */
function applyFeature(x, z, feature) {
    switch (feature.type) {
        case 'bump': {
            const radius = Math.max(feature.radius || 1, 0.1);
            const dx = x - feature.at.x, dz = z - feature.at.z;
            const d2 = (dx * dx + dz * dz) / (radius * radius);
            return feature.height * Math.exp(-d2 * 2);
        }
        case 'hollow': {
            const radius = Math.max(feature.radius || 1, 0.1);
            const dx = x - feature.at.x, dz = z - feature.at.z;
            const d2 = (dx * dx + dz * dz) / (radius * radius);
            return -feature.depth * Math.exp(-d2 * 2);
        }
        case 'ridge': {
            // Distance au segment from-to
            const { from, to } = feature;
            const width = Math.max(feature.width || 1, 0.1);
            const dx = to.x - from.x, dz = to.z - from.z;
            const len2 = dx * dx + dz * dz;
            let t = len2 > 0 ? ((x - from.x) * dx + (z - from.z) * dz) / len2 : 0;
            t = clamp(t, 0, 1);
            const px = from.x + t * dx, pz = from.z + t * dz;
            const dist = Math.hypot(x - px, z - pz);
            return feature.height * Math.exp(-Math.pow(dist / width, 2) * 2);
        }
        default:
            return 0;
    }
}

/**
 * Matrice complète d'un green.
 * Accepte soit l'ancien format ({ w, d, tiers, slope, dir }), soit le nouveau (greenMatrix).
 */
export class GreenMatrix {
    constructor(greenDef, center, heading, rng) {
        this.center = center;
        this.heading = heading;
        
        // Détection du format
        if (greenDef.shape || greenDef.elevation) {
            // Nouveau format
            this.matrix = greenDef;
        } else {
            // Ancien format : conversion
            this.matrix = this.#convertLegacy(greenDef);
        }
        
        // Construction de la fonction de rayon
        this.radiusFn = this.#buildRadiusFn(rng);
        
        // Calcul du reach (rayon max) pour les optimisations
        this.reach = this.#computeReach();
    }
    
    #convertLegacy(green) {
        const dirs = { front: 'front', back: 'back', left: 'left', right: 'right' };
        return {
            shape: {
                type: 'ellipse',
                params: { w: green.w, d: green.d }
            },
            elevation: {
                slope: {
                    amount: green.slope || 2.5,
                    direction: dirs[green.dir] || 'front'
                },
                tiers: this.#legacyTiers(green.tiers || 1, green.d),
                bowl: green.bowl ? { height: green.bowl } : null
            },
            playability: {
                stimp: green.stimp || 10
            },
            pin: { x: 0, z: 0 } // sera surchargé
        };
    }
    
    #legacyTiers(count, depth) {
        if (count <= 1) return [{ zone: 'middle', height: 0 }];
        const tiers = [];
        const step = depth / (count + 1);
        for (let i = 0; i < count; i++) {
            const zone = i === 0 ? 'front' : i === count - 1 ? 'back' : 'middle';
            tiers.push({ zone, height: i * 0.3 });
        }
        return tiers;
    }
    
    #buildRadiusFn(rng) {
        const shape = this.matrix.shape;
        switch (shape.type) {
            case 'ellipse':
                return GREEN_SHAPES.ellipse(shape.params.w, shape.params.d);
            case 'kidney':
                return GREEN_SHAPES.kidney(
                    shape.params.w, shape.params.d,
                    shape.params.indent, shape.params.rotation
                );
            case 'pear':
                return GREEN_SHAPES.pear(
                    shape.params.w, shape.params.d,
                    shape.params.narrowEnd
                );
            case 'custom':
                return GREEN_SHAPES.custom(shape.contour);
            default:
                // Fallback ellipse
                return GREEN_SHAPES.ellipse(30, 27);
        }
    }
    
    #computeReach() {
        let maxR = 0;
        for (let a = 0; a < 2 * Math.PI; a += 0.1) {
            maxR = Math.max(maxR, this.radiusFn(a));
        }
        return maxR * 1.2; // marge
    }
    
    /** Distance signée : négative à l'intérieur du green */
    sd(px, pz) {
        const dx = px - this.center.x, dz = pz - this.center.z;
        const cos = Math.cos(this.heading), sin = Math.sin(this.heading);
        // Transformation vers le repère local du green
        const lx = dx * cos + dz * sin;
        const lz = dz * cos - dx * sin;
        const dist = Math.hypot(lx, lz);
        if (dist < 1e-6) return -10; // au centre
        const angle = Math.atan2(lz, lx);
        return dist - this.radiusFn(angle);
    }
    
    /** Rayon du green à un angle donné (repère local) */
    radius(angle) {
        return this.radiusFn(angle);
    }
    
    /** Conversion repère local → monde */
    world(lx, lz) {
        const cos = Math.cos(this.heading), sin = Math.sin(this.heading);
        return {
            x: this.center.x + lx * cos - lz * sin,
            z: this.center.z + lx * sin + lz * cos,
            heading: this.heading
        };
    }
    
    /** Conversion monde → repère local */
    local(px, pz) {
        const dx = px - this.center.x, dz = pz - this.center.z;
        const cos = Math.cos(this.heading), sin = Math.sin(this.heading);
        return {
            x: dx * cos + dz * sin,
            z: dz * cos - dx * sin
        };
    }
    
    /** Hauteur du green en un point (coordonnées monde) */
    heightAt(px, pz, baseY) {
        const { x: lx, z: lz } = this.local(px, pz);
        let h = baseY;
        
        const elev = this.matrix.elevation;
        if (!elev) return h;
        
        // Pente générale
        if (elev.slope) {
            h -= applySlope(lx, lz, elev.slope);
        }
        
        // Plateaux
        if (elev.tiers) {
            const shape = this.matrix.shape;
            let w = 30, d = 27;
            if (shape.params) {
                w = shape.params.w || 30;
                d = shape.params.d || 27;
            } else if (shape.contour) {
                // Pour les contours custom, estime w et d depuis les rayons
                const radii = shape.contour.map(p => p.radius);
                w = Math.max(...radii) * 2;
                d = Math.max(...radii) * 2;
            }
            for (const tier of elev.tiers) {
                h += tier.height * zoneMask(lx, lz, tier.zone, w, d);
            }
        }
        
        // Features
        if (elev.features) {
            for (const feature of elev.features) {
                h += applyFeature(lx, lz, feature);
            }
        }
        
        return h;
    }
    
    /** Stimp du green */
    get stimp() {
        return this.matrix.playability?.stimp || 10;
    }
}
