# Moteur physique

Deux fichiers se partagent le travail :

- [`src/physics/PhysicsEngine.js`](../src/physics/PhysicsEngine.js) : impact, vol, chip et putt sur terrain plat ou en pente régulière. Utilisé par le practice et par le jeu.
- [`src/game/ballSim.js`](../src/game/ballSim.js) : reprend le vol du moteur, puis calcule rebonds et roulement sur le relief du parcours.

Les coefficients sont des réglages du projet. Ils n'ont pas été comparés ici à des mesures de radar.

## Impact

Vitesses en m/s, angles en degrés.

- Vitesse de balle = vitesse de club × smash factor × efficacité du club
- Loft dynamique = loft × 0,85 + angle d'attaque × 0,5 + face × 0,3
- Direction de départ = face × 0,85 + chemin × 0,15
- Spin total (tr/min) = vitesse de club × (loft dynamique − angle d'attaque) × 5,5
- Inclinaison de l'axe de spin = (face − chemin) × 2,5

Une face fermée par rapport au chemin courbe la balle vers la gauche, une face ouverte vers la droite.

## Vol

`createFlight` avance par pas de 0,01 s avec trois forces : pesanteur, traînée et portance de Magnus. La densité de l'air dépend de l'altitude et de la température. `simulateTrajectory` déroule ce vol jusqu'au sol pour le practice ; le jeu l'avance pas à pas.

`windDir` est la direction vers laquelle souffle le vent, par rapport à la ligne de jeu : 0 dans le dos, 180 de face.

## Putting

La résistance au roulement vaut 0,131, soit un green de stimp 10. La vitesse initiale est celle qui parcourt la distance voulue à plat : v = √(2 × 0,131 × g × distance).

## Sur le parcours

`ballSim.js` ajoute :

- **les natures de sol** : tableau `SURFACES`, avec roulement, rebond, frottement et effet du lie sur le coup suivant ;
- **les pentes**, lues dans le relief du trou ;
- **le spin au rebond** : le sol freine le point de contact (avance + rotation) jusqu'à ce que la balle roule, soit au plus 2/7 du glissement pour une sphère pleine. La rotation perdue suit la même loi. Avec assez de backspin et une chute raide, la vitesse change de sens ;
- **le labour** : à chaque impact, 18 à 30 % de l'avance se perd dans le gazon (`plough`). La valeur du green et du fairway est calée pour retrouver les roulements d'avant ce modèle ;
- **la glissade** : au sol, une balle qui tourne encore à l'envers est freinée puis tirée en arrière (`SKID`), sauf dans l'herbe haute et le sable ;
- **le trou** : la balle tombe si elle passe assez lentement au-dessus ;
- **les obstacles** : troncs, feuillages, mât, eau et hors limites.

`shot.js` traduit le point de frappe : tout en bas, 7° d'attaque descendante et 30 % de spin en plus ; sur les côtés, face et chemin s'écartent jusqu'à 6° et 13°. Les 30 %, le labour et la glissade sont des réglages de jeu, pas des mesures : un wedge à fond dépasse 12 500 tr/min, sans doute au-dessus de la réalité.

Un contact décentré multiplie le spin et l'effet par un ratio (`spinLoss`) : 1 dans la zone parfaite, puis une baisse linéaire jusqu'à 0,5 au bord de l'arc.

Pour régler la difficulté : `SURFACES` dans `ballSim.js`, `DEAD_ZONE` et `launchParams` dans `shot.js`.

## Garde-fou

`tests/reference.test.js` contient les valeurs relevées avant le refactoring. Si vous changez volontairement la physique, ces tests échoueront : mettez alors leurs valeurs à jour.
