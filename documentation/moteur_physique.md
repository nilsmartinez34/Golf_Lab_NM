# Moteur Physique Balistique & Télémétrique

Le moteur physique de **Golf Lab NM** ([PhysicsEngine.js](file:///c:/Users/nm/Documents/Dev_NM/Golf_Lab_NM/src/physics/PhysicsEngine.js)) a été développé pour atteindre une précision conforme aux normes des radars télémétriques professionnels (Trackman / FlightScope).

---

## 1. Constantes Physiques Fondamentales

Toutes les unités sont exprimées dans le Système International (mètre, seconde, kilogramme, radian) :

| Constante | Symbole | Valeur | Description |
| :--- | :---: | :---: | :--- |
| **Gravité terrestre** | $g$ | $9.81\text{ m/s}^2$ | Accélération de la pesanteur |
| **Masse de la balle** | $m$ | $0.0459\text{ kg}$ | Masse réglementaire officielle (1.62 oz) |
| **Rayon de la balle** | $r$ | $0.02135\text{ m}$ | Rayon officiel (diamètre : 42.7 mm) |
| **Surface frontale** | $A$ | $\pi r^2 \approx 1.432 \times 10^{-3}\text{ m}^2$ | Aire de la section efficace |
| **Masse volumique de l'air** | $\rho_0$ | $1.225\text{ kg/m}^3$ | Densité de l'air au niveau de la mer (à 15°C) |

La densité de l'air est dynamiquement ajustée selon l'altitude $h$ (en mètres) et la température $T$ (en °C) :
$$\rho(h, T) = \rho_0 \times \left(1 - 2.25577 \times 10^{-5} \cdot h\right)^{5.25588} \times \left(\frac{288.15}{273.15 + T}\right)$$

---

## 2. Configuration du Sac de Golf (Golf Bag)

Chaque club possède des caractéristiques géométriques et inertielles spécifiques :

```javascript
const GOLF_BAG = {
  'Dr':  { loft: 10.5, smashFactor: 1.49, attackAngle: +3.0, efficiency: 1.00, standardSpeedMph: 105 },
  '3W':  { loft: 15.0, smashFactor: 1.47, attackAngle: -1.0, efficiency: 0.99, standardSpeedMph: 100 },
  '4i':  { loft: 21.0, smashFactor: 1.43, attackAngle: -2.5, efficiency: 0.97, standardSpeedMph: 92 },
  '5i':  { loft: 24.0, smashFactor: 1.39, attackAngle: -3.0, efficiency: 0.96, standardSpeedMph: 90 },
  '6i':  { loft: 27.0, smashFactor: 1.36, attackAngle: -3.5, efficiency: 0.95, standardSpeedMph: 88 },
  '7i':  { loft: 30.5, smashFactor: 1.33, attackAngle: -4.0, efficiency: 0.94, standardSpeedMph: 85 },
  '8i':  { loft: 35.0, smashFactor: 1.29, attackAngle: -4.5, efficiency: 0.93, standardSpeedMph: 82 },
  '9i':  { loft: 39.5, smashFactor: 1.25, attackAngle: -5.0, efficiency: 0.92, standardSpeedMph: 80 },
  'PW':  { loft: 44.0, smashFactor: 1.20, attackAngle: -5.5, efficiency: 0.91, standardSpeedMph: 78 },
  'SW':  { loft: 54.0, smashFactor: 1.08, attackAngle: -6.0, efficiency: 0.88, standardSpeedMph: 75 },
  'LW':  { loft: 58.0, smashFactor: 1.00, attackAngle: -6.0, efficiency: 0.85, standardSpeedMph: 72 },
  'Put': { loft: 3.5,  smashFactor: 1.00, attackAngle:  0.0, efficiency: 1.00, standardSpeedMph: 12 }
};
```

---

## 3. Paramètres de Sortie de Club (Launch Parameters)

À l'impact, les variables de sortie de balle sont calculées à partir de :
- La vitesse de la tête de club $V_{\text{club}}$ (convertie en m/s : $\text{mph} \times 0.44704$).
- L'angle de face du club $\theta_{\text{face}}$ (en degrés).
- Le chemin de swing $\theta_{\text{path}}$ (en degrés).
- L'angle d'attaque $\alpha_{\text{attack}}$ (en degrés).

### Formules Clés
1. **Vitesse initiale de la balle :**
   $$V_{\text{ball}} = V_{\text{club}} \times \text{SmashFactor} \times \text{Efficiency}$$
2. **Loft Dynamique :**
   $$\text{Loft}_{\text{dyn}} = \text{Loft}_{\text{statique}} \times 0.85 + 0.5 \cdot \alpha_{\text{attack}} + 0.3 \cdot \theta_{\text{face}}$$
3. **Spin Loft & Taux de Rotation Initial (Total Spin) :**
   $$\text{SpinLoft} = \text{Loft}_{\text{dyn}} - \alpha_{\text{attack}}$$
   $$\text{Spin}_{\text{total}}\text{ (RPM)} = V_{\text{club (m/s)}} \times \text{SpinLoft} \times 5.5 \times \text{PowerFactor}$$
4. **Inclinaison de l'Axe de Spin (Spin Axis Tilt) :**
   La relation *Face-to-Path* ($\theta_{\text{face}} - \theta_{\text{path}}$) détermine l'effet latéral (Draw ou Fade) :
   $$\text{TiltDeg} = (\theta_{\text{face}} - \theta_{\text{path}}) \times 2.5$$
   - $\text{TiltDeg} < 0$ : Face fermée par rapport au chemin $\rightarrow$ **Draw / Hook**.
   - $\text{TiltDeg} > 0$ : Face ouverte par rapport au chemin $\rightarrow$ **Fade / Slice**.
5. **Décomposition Backspin / Sidespin :**
   $$\text{Backspin} = \text{Spin}_{\text{total}} \times \cos(\text{TiltDeg})$$
   $$\text{Sidespin} = \text{Spin}_{\text{total}} \times \sin(\text{TiltDeg})$$

---

## 4. Intégration Numérique du Vol Balistique

Pendant le vol dans l'air, la balle est soumise à trois forces vectorielles principales :
$$\sum \vec{F} = \vec{F}_g + \vec{F}_d + \vec{F}_m$$

### 1. La Pesanteur
$$\vec{F}_g = \begin{pmatrix} 0 \\ 0 \\ -m \cdot g \end{pmatrix}$$

### 2. La Traînée Aérodynamique (Drag)
Elle s'oppose à la vitesse relative de la balle par rapport à l'air $\vec{v}_{\text{rel}} = \vec{v} - \vec{v}_{\text{vent}}$ :
$$\vec{F}_d = -\frac{1}{2} \rho A C_d \|\vec{v}_{\text{rel}}\|^2 \times \frac{\vec{v}_{\text{rel}}}{\|\vec{v}_{\text{rel}}\|}$$

### 3. La Portance de Magnus (Magnus Effect)
Elle résulte de la rotation de la balle autour de son axe de spin $\vec{\omega}$ :
$$\vec{F}_m = \frac{1}{2} \rho A C_l \|\vec{v}_{\text{rel}}\|^2 \times \frac{\vec{\omega} \times \vec{v}_{\text{rel}}}{\|\vec{\omega} \times \vec{v}_{\text{rel}}\|}$$

### 4. Décroissance Réaliste du Spin (Spin Decay V11)
La balle perd de sa vitesse de rotation à un rythme de **4% par seconde** en vol :
$$\omega(t + \Delta t) = \omega(t) \times (1 - 0.04 \cdot \Delta t)$$

---

## 5. Modèle d'Incertitude et Dispersion Stochastique (> 85%)

Pour reproduire la biomécanique réelle où sur-frapper dégrade le centrage de balle, le moteur applique une loi d'altération stochastique :
- **Entre 0% et 85% de puissance :** Contact idéal (*Sweet spot*), zéro altération ($0\%$).
- **Au-delà de 85% :** Croissance exponentielle du risque :
  $$\text{RiskFactor} = \left(\frac{\text{Puissance} - 85}{25}\right)^{1.35}$$
  - Erreur d'angle de face aléatoire : jusqu'à $\pm 6.5^\circ \times \text{RiskFactor}$
  - Erreur de chemin de swing aléatoire : jusqu'à $\pm 7.0^\circ \times \text{RiskFactor}$
  - Fluctuation de vitesse de balle : jusqu'à $\pm 8.0\% \times \text{RiskFactor}$

---

## 6. Moteur de Putting & Chipping

### A. Le Putting (Accessible & Linéaire)
Conformément aux spécifications, le putting est calibré sur une règle proportionnelle directe :
$$\text{Distance Totale (mètres)} = \left(\frac{\text{Puissance}}{100}\right) \times 20.0\text{ m}$$
- $10\% = 2.0\text{ m}$
- $25\% = 5.0\text{ m}$
- $50\% = 10.0\text{ m}$
- $100\% = 20.0\text{ m}$
- Trajectoire : La composante d'altitude reste strictement nulle ($Z = 0$), avec une décélération quadratique d'arrêt sur le velours du green :
  $$\text{Progress}(t) = 1 - (1 - t)^{2.2}$$

### B. Le Chipping
- Portée maximale ($100\%$) : $35.0\text{ mètres}$.
- Répartition dynamique : $55\%$ de carry aérien (hauteur d'apex maximale : $3.5\text{m}$) et $45\%$ de roulement progressif vers le drapeau.
