const fs = require('fs');
const path = require('path');

const holesData = [
  {
    holeNumber: 1,
    name: "L'Avertissement",
    par: 4,
    strokeIndex: 7,
    distancesMeters: { championship: 380, club: 345 },
    topography: {
      shape: "dogleg_left",
      doglegAngleDeg: 14,
      fairwayWidthAvgMeters: 28,
      elevationChangeMeters: -3.5
    },
    waypoints3D: {
      teeChampionship: [0, 3.5, 0],
      teeClub: [0, 3.2, -35],
      landingZone1: [-6, 1.2, -235],
      doglegPivot: [-8, 1.0, -250],
      greenCenter: [-18, 0, -380],
      pinPosition: [-16, 0.15, -383]
    },
    greenSpecs: {
      widthMeters: 26,
      depthMeters: 32,
      tierCount: 2,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.5
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "left",
        center3D: [-35, -0.8, -370],
        dimensionsMeters: { width: 30, length: 110, depth: 2.5 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [12, 1.5, -225],
        dimensionsMeters: { width: 11, length: 22, depth: 1.6 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "right",
        center3D: [-5, 0.2, -378],
        dimensionsMeters: { width: 9, length: 16, depth: 1.4 }
      }
    ],
    tacticalAdvice: "Départ intimidant avec l'eau à gauche. Jouez un bois 3 ou fer long vers la droite du fairway à 220m pour ouvrir l'angle vers le green sans risquer l'obstacle d'eau."
  },
  {
    holeNumber: 2,
    name: "Le Défi de l'Île",
    par: 3,
    strokeIndex: 17,
    distancesMeters: { championship: 175, club: 155 },
    topography: {
      shape: "straight",
      doglegAngleDeg: 0,
      fairwayWidthAvgMeters: 22,
      elevationChangeMeters: -4.0
    },
    waypoints3D: {
      teeChampionship: [0, 4.0, 0],
      teeClub: [0, 3.5, -20],
      landingZone1: [0, 0.5, -130],
      doglegPivot: null,
      greenCenter: [0, 0, -175],
      pinPosition: [3, 0.1, -178]
    },
    greenSpecs: {
      widthMeters: 28,
      depthMeters: 24,
      tierCount: 2,
      dominantSlopeDirection: "right-to-left",
      avgSlopePercent: 2.8
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "right",
        center3D: [18, -0.6, -170],
        dimensionsMeters: { width: 28, length: 75, depth: 2.2 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [-14, 0.3, -172],
        dimensionsMeters: { width: 8, length: 18, depth: 1.5 }
      }
    ],
    tacticalAdvice: "Par 3 en descente exposé au vent. Visez le centre-gauche du green pour éviter la rive droite qui plonge directement dans l'eau."
  },
  {
    holeNumber: 3,
    name: "Le Tranchant",
    par: 5,
    strokeIndex: 11,
    distancesMeters: { championship: 505, club: 460 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 18,
      fairwayWidthAvgMeters: 30,
      elevationChangeMeters: 1.5
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.2, -45],
      landingZone1: [15, 0.5, -245],
      doglegPivot: [22, 0.8, -270],
      greenCenter: [35, 1.5, -505],
      pinPosition: [32, 1.6, -510]
    },
    greenSpecs: {
      widthMeters: 22,
      depthMeters: 36,
      tierCount: 3,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.4
    },
    hazards: [
      {
        type: "water",
        zone: "fairway",
        side: "right",
        center3D: [35, -0.7, -240],
        dimensionsMeters: { width: 25, length: 180, depth: 2.0 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-5, 0.7, -235],
        dimensionsMeters: { width: 10, length: 24, depth: 1.7 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [28, 1.2, -490],
        dimensionsMeters: { width: 12, length: 14, depth: 1.8 }
      }
    ],
    tacticalAdvice: "Le drive doit longer la rive droite du lac pour raccourcir le trou. En deuxième coup, placez la balle à 90m du green pour négocier sereinement le green à trois plateaux."
  },
  {
    holeNumber: 4,
    name: "La Vallée des Chênes",
    par: 4,
    strokeIndex: 3,
    distancesMeters: { championship: 420, club: 380 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 15,
      fairwayWidthAvgMeters: 26,
      elevationChangeMeters: 6.0
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.5, -40],
      landingZone1: [12, 2.5, -240],
      doglegPivot: [16, 3.2, -260],
      greenCenter: [26, 6.0, -420],
      pinPosition: [28, 6.1, -425]
    },
    greenSpecs: {
      widthMeters: 25,
      depthMeters: 28,
      tierCount: 2,
      dominantSlopeDirection: "left-to-right",
      avgSlopePercent: 3.1
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [24, 2.3, -225],
        dimensionsMeters: { width: 12, length: 26, depth: 2.1 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-2, 2.8, -250],
        dimensionsMeters: { width: 10, length: 20, depth: 1.8 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [20, 5.2, -405],
        dimensionsMeters: { width: 14, length: 12, depth: 2.2 }
      }
    ],
    tacticalAdvice: "Par 4 redoutable en montée constante. Un drive puissant au centre-gauche est impératif. Comptez un club de plus pour la seconde frappe vers le green surélevé."
  },
  {
    holeNumber: 5,
    name: "La Cime",
    par: 4,
    strokeIndex: 9,
    distancesMeters: { championship: 365, club: 330 },
    topography: {
      shape: "dogleg_left",
      doglegAngleDeg: 16,
      fairwayWidthAvgMeters: 27,
      elevationChangeMeters: 3.5
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.4, -35],
      landingZone1: [-10, 1.8, -225],
      doglegPivot: [-14, 2.1, -240],
      greenCenter: [-22, 3.5, -365],
      pinPosition: [-24, 3.6, -370]
    },
    greenSpecs: {
      widthMeters: 24,
      depthMeters: 30,
      tierCount: 2,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.9
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-22, 1.5, -215],
        dimensionsMeters: { width: 9, length: 22, depth: 1.9 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "right",
        center3D: [-10, 3.1, -360],
        dimensionsMeters: { width: 8, length: 15, depth: 1.6 }
      },
      {
        type: "out_of_bounds",
        zone: "fairway",
        side: "left",
        center3D: [-45, 1.0, -250],
        dimensionsMeters: { width: 15, length: 280, depth: 0 }
      }
    ],
    tacticalAdvice: "Dogleg gauche franc défendu par une butte herbeuse et un bunker intérieur. Un drive en fade contrôlé garantit une approche confortable avec un fer moyen."
  },
  {
    holeNumber: 6,
    name: "Le Couloir",
    par: 4,
    strokeIndex: 13,
    distancesMeters: { championship: 350, club: 315 },
    topography: {
      shape: "straight",
      doglegAngleDeg: 0,
      fairwayWidthAvgMeters: 24,
      elevationChangeMeters: -1.0
    },
    waypoints3D: {
      teeChampionship: [0, 1.0, 0],
      teeClub: [0, 0.8, -35],
      landingZone1: [0, 0.3, -220],
      doglegPivot: null,
      greenCenter: [0, 0, -350],
      pinPosition: [2, 0.1, -354]
    },
    greenSpecs: {
      widthMeters: 22,
      depthMeters: 33,
      tierCount: 1,
      dominantSlopeDirection: "right-to-left",
      avgSlopePercent: 2.2
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [14, 0.4, -210],
        dimensionsMeters: { width: 8, length: 20, depth: 1.5 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-13, 0.3, -230],
        dimensionsMeters: { width: 7, length: 18, depth: 1.4 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [-3, 0.1, -338],
        dimensionsMeters: { width: 10, length: 10, depth: 1.7 }
      }
    ],
    tacticalAdvice: "Fairway étroit encadré par des fétuques denses. Privilégiez la précision au départ avec un fer 2 ou bois 3 pour aborder le green tout en longueur."
  },
  {
    holeNumber: 7,
    name: "L'Éperon",
    par: 4,
    strokeIndex: 1,
    distancesMeters: { championship: 410, club: 370 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 22,
      fairwayWidthAvgMeters: 25,
      elevationChangeMeters: -2.0
    },
    waypoints3D: {
      teeChampionship: [0, 2.0, 0],
      teeClub: [0, 1.7, -40],
      landingZone1: [14, 0.8, -235],
      doglegPivot: [20, 0.5, -255],
      greenCenter: [34, 0, -410],
      pinPosition: [36, 0.1, -415]
    },
    greenSpecs: {
      widthMeters: 25,
      depthMeters: 29,
      tierCount: 2,
      dominantSlopeDirection: "front-to-back",
      avgSlopePercent: 3.2
    },
    hazards: [
      {
        type: "water",
        zone: "fairway",
        side: "right",
        center3D: [38, -1.0, -260],
        dimensionsMeters: { width: 35, length: 140, depth: 2.4 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-2, 1.0, -225],
        dimensionsMeters: { width: 10, length: 25, depth: 1.9 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [21, 0.2, -405],
        dimensionsMeters: { width: 11, length: 16, depth: 2.0 }
      }
    ],
    tacticalAdvice: "Le trou le plus difficile de l'aller. L'eau sur la droite punit toute coupure de virage trop agressive. Jouez le plateau gauche du fairway pour préserver le Par."
  },
  {
    holeNumber: 8,
    name: "Le Promontoire",
    par: 3,
    strokeIndex: 15,
    distancesMeters: { championship: 180, club: 155 },
    topography: {
      shape: "straight",
      doglegAngleDeg: 0,
      fairwayWidthAvgMeters: 20,
      elevationChangeMeters: -5.5
    },
    waypoints3D: {
      teeChampionship: [0, 5.5, 0],
      teeClub: [0, 4.8, -25],
      landingZone1: [0, 1.0, -120],
      doglegPivot: null,
      greenCenter: [0, 0, -180],
      pinPosition: [-3, 0.1, -183]
    },
    greenSpecs: {
      widthMeters: 27,
      depthMeters: 26,
      tierCount: 2,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 3.0
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "right",
        center3D: [20, -1.2, -175],
        dimensionsMeters: { width: 25, length: 65, depth: 2.2 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [-6, 0.2, -168],
        dimensionsMeters: { width: 12, length: 14, depth: 1.9 }
      }
    ],
    tacticalAdvice: "Départ spectaculaire en surplomb. Le dénivelé réduit la distance perçue d'environ un demi-club. Attention aux rafales latérales qui poussent vers le lac."
  },
  {
    holeNumber: 9,
    name: "Le Retour au Fort",
    par: 5,
    strokeIndex: 5,
    distancesMeters: { championship: 520, club: 475 },
    topography: {
      shape: "double_dogleg",
      doglegAngleDeg: 12,
      fairwayWidthAvgMeters: 32,
      elevationChangeMeters: 7.0
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.5, -45],
      landingZone1: [10, 2.5, -250],
      doglegPivot: [-8, 4.8, -390],
      greenCenter: [0, 7.0, -520],
      pinPosition: [2, 7.2, -524]
    },
    greenSpecs: {
      widthMeters: 26,
      depthMeters: 34,
      tierCount: 3,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.6
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [24, 2.2, -230],
        dimensionsMeters: { width: 10, length: 28, depth: 2.0 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-18, 4.2, -375],
        dimensionsMeters: { width: 12, length: 22, depth: 1.8 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [-14, 6.4, -512],
        dimensionsMeters: { width: 10, length: 16, depth: 2.1 }
      }
    ],
    tacticalAdvice: "Grand Par 5 en montée vers le clubhouse. Trois coups bien ordonnés sont indispensables pour dompter le green étagé ceinturé de buttes de fétuque."
  },
  {
    holeNumber: 10,
    name: "L'Échappée",
    par: 4,
    strokeIndex: 14,
    distancesMeters: { championship: 340, club: 305 },
    topography: {
      shape: "dogleg_left",
      doglegAngleDeg: 15,
      fairwayWidthAvgMeters: 29,
      elevationChangeMeters: -2.5
    },
    waypoints3D: {
      teeChampionship: [0, 2.5, 0],
      teeClub: [0, 2.1, -35],
      landingZone1: [-10, 0.8, -215],
      doglegPivot: [-14, 0.5, -230],
      greenCenter: [-20, 0, -340],
      pinPosition: [-18, 0.1, -343]
    },
    greenSpecs: {
      widthMeters: 24,
      depthMeters: 28,
      tierCount: 2,
      dominantSlopeDirection: "left-to-right",
      avgSlopePercent: 2.3
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-20, 0.6, -200],
        dimensionsMeters: { width: 8, length: 20, depth: 1.6 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [-14, 0.1, -328],
        dimensionsMeters: { width: 10, length: 12, depth: 1.7 }
      }
    ],
    tacticalAdvice: "Par 4 court et opportunité de birdie au début du retour. Placez votre mise en jeu à droite du bunker de virage pour attaquer le drapeau avec un wedge."
  },
  {
    holeNumber: 11,
    name: "La Sentinelle",
    par: 3,
    strokeIndex: 16,
    distancesMeters: { championship: 160, club: 140 },
    topography: {
      shape: "straight",
      doglegAngleDeg: 0,
      fairwayWidthAvgMeters: 20,
      elevationChangeMeters: 0.5
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.1, -20],
      landingZone1: [0, 0.2, -100],
      doglegPivot: null,
      greenCenter: [0, 0.5, -160],
      pinPosition: [-2, 0.6, -164]
    },
    greenSpecs: {
      widthMeters: 23,
      depthMeters: 27,
      tierCount: 1,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.1
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "right",
        center3D: [16, -0.8, -155],
        dimensionsMeters: { width: 22, length: 60, depth: 2.0 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [-13, 0.4, -158],
        dimensionsMeters: { width: 7, length: 16, depth: 1.5 }
      }
    ],
    tacticalAdvice: "Par 3 précis où le vent dominant vient de face. Assurez le centre du green ; la pente ramène naturellement les balles vers le milieu."
  },
  {
    holeNumber: 12,
    name: "Le Guet-apens",
    par: 4,
    strokeIndex: 10,
    distancesMeters: { championship: 385, club: 345 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 14,
      fairwayWidthAvgMeters: 27,
      elevationChangeMeters: -1.5
    },
    waypoints3D: {
      teeChampionship: [0, 1.5, 0],
      teeClub: [0, 1.2, -40],
      landingZone1: [10, 0.4, -235],
      doglegPivot: [14, 0.2, -250],
      greenCenter: [22, 0, -385],
      pinPosition: [24, 0.1, -389]
    },
    greenSpecs: {
      widthMeters: 25,
      depthMeters: 31,
      tierCount: 2,
      dominantSlopeDirection: "right-to-left",
      avgSlopePercent: 2.7
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [22, 0.3, -225],
        dimensionsMeters: { width: 9, length: 24, depth: 1.8 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-4, 0.5, -240],
        dimensionsMeters: { width: 8, length: 18, depth: 1.6 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "right",
        center3D: [31, 0.2, -378],
        dimensionsMeters: { width: 9, length: 15, depth: 1.9 }
      }
    ],
    tacticalAdvice: "Drive en léger fade exigé pour trouver le fairway ondulé. Évitez le bunker de green à droite, très profond et difficile à sortir."
  },
  {
    holeNumber: 13,
    name: "L'Île aux Saules",
    par: 4,
    strokeIndex: 8,
    distancesMeters: { championship: 375, club: 340 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 18,
      fairwayWidthAvgMeters: 26,
      elevationChangeMeters: -3.0
    },
    waypoints3D: {
      teeChampionship: [0, 3.0, 0],
      teeClub: [0, 2.6, -35],
      landingZone1: [12, 1.0, -230],
      doglegPivot: [18, 0.6, -245],
      greenCenter: [28, 0, -375],
      pinPosition: [26, 0.1, -379]
    },
    greenSpecs: {
      widthMeters: 23,
      depthMeters: 33,
      tierCount: 2,
      dominantSlopeDirection: "left-to-right",
      avgSlopePercent: 3.0
    },
    hazards: [
      {
        type: "water",
        zone: "fairway",
        side: "right",
        center3D: [35, -1.2, -260],
        dimensionsMeters: { width: 32, length: 160, depth: 2.5 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-3, 1.2, -220],
        dimensionsMeters: { width: 8, length: 20, depth: 1.7 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [17, 0.2, -368],
        dimensionsMeters: { width: 10, length: 18, depth: 2.0 }
      }
    ],
    tacticalAdvice: "L'eau longe toute la partie droite jusqu'au green. Jouez la sécurité sur la gauche du fairway pour un coup de fer moyen franc vers le green."
  },
  {
    holeNumber: 14,
    name: "Le Plateau des Albatros",
    par: 5,
    strokeIndex: 12,
    distancesMeters: { championship: 500, club: 455 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 14,
      fairwayWidthAvgMeters: 31,
      elevationChangeMeters: 4.5
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.4, -45],
      landingZone1: [10, 1.5, -245],
      doglegPivot: [16, 2.2, -265],
      greenCenter: [26, 4.5, -500],
      pinPosition: [24, 4.6, -505]
    },
    greenSpecs: {
      widthMeters: 25,
      depthMeters: 35,
      tierCount: 3,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 2.8
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [24, 1.3, -235],
        dimensionsMeters: { width: 11, length: 26, depth: 2.0 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-8, 2.5, -360],
        dimensionsMeters: { width: 10, length: 22, depth: 1.8 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "front",
        center3D: [18, 3.8, -485],
        dimensionsMeters: { width: 12, length: 14, depth: 2.2 }
      }
    ],
    tacticalAdvice: "Par 5 de transition avant le finish aquatique. Bien négocier le second coup pour se poser avant les bunkers de lay-up à 80m du green."
  },
  {
    holeNumber: 15,
    name: "La Forteresse",
    par: 4,
    strokeIndex: 4,
    distancesMeters: { championship: 365, club: 330 },
    topography: {
      shape: "dogleg_right",
      doglegAngleDeg: 19,
      fairwayWidthAvgMeters: 26,
      elevationChangeMeters: -2.0
    },
    waypoints3D: {
      teeChampionship: [0, 2.0, 0],
      teeClub: [0, 1.7, -35],
      landingZone1: [8, 0.6, -225],
      doglegPivot: [15, 0.3, -245],
      greenCenter: [28, 0, -365],
      pinPosition: [29, 0.15, -368]
    },
    greenSpecs: {
      widthMeters: 27,
      depthMeters: 28,
      tierCount: 2,
      dominantSlopeDirection: "right-to-left",
      avgSlopePercent: 3.4
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "right",
        center3D: [35, -1.2, -355],
        dimensionsMeters: { width: 45, length: 130, depth: 2.8 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-6, 0.8, -215],
        dimensionsMeters: { width: 9, length: 20, depth: 1.7 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [15, 0.2, -360],
        dimensionsMeters: { width: 9, length: 14, depth: 1.9 }
      }
    ],
    tacticalAdvice: "Le célèbre trou à green en presqu'île. Le deuxième coup requiert un engagement total au-dessus de l'eau. Tout coup manqué à droite est irrémédiablement dans l'eau."
  },
  {
    holeNumber: 16,
    name: "Le Sanctuaire",
    par: 3,
    strokeIndex: 18,
    distancesMeters: { championship: 155, club: 135 },
    topography: {
      shape: "straight",
      doglegAngleDeg: 0,
      fairwayWidthAvgMeters: 20,
      elevationChangeMeters: -4.0
    },
    waypoints3D: {
      teeChampionship: [0, 4.0, 0],
      teeClub: [0, 3.4, -20],
      landingZone1: [0, 0.8, -100],
      doglegPivot: null,
      greenCenter: [0, 0, -155],
      pinPosition: [3, 0.1, -158]
    },
    greenSpecs: {
      widthMeters: 28,
      depthMeters: 25,
      tierCount: 2,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 3.2
    },
    hazards: [
      {
        type: "water",
        zone: "green_side",
        side: "front",
        center3D: [6, -1.0, -138],
        dimensionsMeters: { width: 36, length: 50, depth: 2.6 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "back",
        center3D: [-4, 0.3, -169],
        dimensionsMeters: { width: 14, length: 10, depth: 1.6 }
      }
    ],
    tacticalAdvice: "Amphithéâtre naturel bordé d'eau sur l'avant et la droite. Calculez précisément le vent tourbillonnant créé par les buttes de spectateurs."
  },
  {
    holeNumber: 17,
    name: "L'Épreuve d'Endurance",
    par: 4,
    strokeIndex: 2,
    distancesMeters: { championship: 430, club: 390 },
    topography: {
      shape: "dogleg_left",
      doglegAngleDeg: 12,
      fairwayWidthAvgMeters: 26,
      elevationChangeMeters: 5.0
    },
    waypoints3D: {
      teeChampionship: [0, 0, 0],
      teeClub: [0, 0.5, -40],
      landingZone1: [-8, 2.2, -245],
      doglegPivot: [-12, 2.8, -265],
      greenCenter: [-18, 5.0, -430],
      pinPosition: [-16, 5.15, -435]
    },
    greenSpecs: {
      widthMeters: 25,
      depthMeters: 32,
      tierCount: 2,
      dominantSlopeDirection: "front-to-back",
      avgSlopePercent: 3.5
    },
    hazards: [
      {
        type: "bunker",
        zone: "fairway",
        side: "left",
        center3D: [-20, 2.0, -230],
        dimensionsMeters: { width: 10, length: 28, depth: 2.2 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [12, 2.4, -250],
        dimensionsMeters: { width: 9, length: 22, depth: 1.9 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "left",
        center3D: [-26, 4.4, -420],
        dimensionsMeters: { width: 11, length: 18, depth: 2.3 }
      }
    ],
    tacticalAdvice: "Le par 4 le plus sévère du parcours. Montée constante, fairway ondulé et green en dôme. Le bogey n'y est jamais une catastrophe."
  },
  {
    holeNumber: 18,
    name: "L'Amphithéâtre",
    par: 5,
    strokeIndex: 6,
    distancesMeters: { championship: 485, club: 440 },
    topography: {
      shape: "dogleg_left",
      doglegAngleDeg: 16,
      fairwayWidthAvgMeters: 28,
      elevationChangeMeters: -3.0
    },
    waypoints3D: {
      teeChampionship: [0, 3.0, 0],
      teeClub: [0, 2.6, -45],
      landingZone1: [-10, 0.8, -240],
      doglegPivot: [-16, 0.4, -260],
      greenCenter: [-26, 0, -485],
      pinPosition: [-24, 0.15, -490]
    },
    greenSpecs: {
      widthMeters: 28,
      depthMeters: 36,
      tierCount: 3,
      dominantSlopeDirection: "back-to-front",
      avgSlopePercent: 3.0
    },
    hazards: [
      {
        type: "water",
        zone: "fairway",
        side: "left",
        center3D: [-35, -1.5, -280],
        dimensionsMeters: { width: 40, length: 260, depth: 2.8 }
      },
      {
        type: "water",
        zone: "green_side",
        side: "left",
        center3D: [-36, -1.5, -480],
        dimensionsMeters: { width: 35, length: 110, depth: 2.8 }
      },
      {
        type: "bunker",
        zone: "fairway",
        side: "right",
        center3D: [12, 1.0, -230],
        dimensionsMeters: { width: 11, length: 26, depth: 2.0 }
      },
      {
        type: "bunker",
        zone: "green_side",
        side: "right",
        center3D: [-12, 0.2, -475],
        dimensionsMeters: { width: 12, length: 18, depth: 2.1 }
      }
    ],
    tacticalAdvice: "Trou de légende sous les yeux du clubhouse. L'eau borde tout le côté gauche du départ jusqu'au green. Deux options : attaquer le green en deux par-dessus l'eau pour les audacieux, ou jouer en 3 coups assurés à droite."
  }
];

const courseData = {
  courseMetadata: {
    name: "L'Albatros - Le Golf National (Inspiré)",
    par: 72,
    style: "Championship Inland Links",
    totalDistanceMeters: {
      championship: holesData.reduce((acc, h) => acc + h.distancesMeters.championship, 0),
      club: holesData.reduce((acc, h) => acc + h.distancesMeters.club, 0)
    },
    defaultGreenStimpmeter: 11.5,
    surfacePhysicsPresets: {
      green: { rollingResistance: 0.04, bounceRestitution: 0.45 },
      fairway: { rollingResistance: 0.12, bounceRestitution: 0.55 },
      semiRough: { rollingResistance: 0.28, bounceRestitution: 0.35 },
      heavyRough: { rollingResistance: 0.55, bounceRestitution: 0.20 },
      bunker: { rollingResistance: 0.85, bounceRestitution: 0.08 }
    }
  },
  holes: holesData
};

const targetPath = path.resolve(__dirname, '../src/Parcours/Nils_Golf_Club.json');
fs.writeFileSync(targetPath, JSON.stringify(courseData, null, 2), 'utf-8');
console.log("Successfully wrote:", targetPath);
console.log("Total Holes:", courseData.holes.length);
console.log("Total Par:", courseData.holes.reduce((a, b) => a + b.par, 0));
console.log("Aller Par:", courseData.holes.slice(0, 9).reduce((a, b) => a + b.par, 0));
console.log("Retour Par:", courseData.holes.slice(9, 18).reduce((a, b) => a + b.par, 0));
console.log("Total Champ:", courseData.courseMetadata.totalDistanceMeters.championship);
console.log("Total Club:", courseData.courseMetadata.totalDistanceMeters.club);
console.log("Pars count:", {
  par3: courseData.holes.filter(h => h.par === 3).length,
  par4: courseData.holes.filter(h => h.par === 4).length,
  par5: courseData.holes.filter(h => h.par === 5).length,
});
const hcpSet = new Set(courseData.holes.map(h => h.strokeIndex));
console.log("Unique HCP count:", hcpSet.size);
