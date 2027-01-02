# Golf Lab : plan pour atteindre 9/10

2 janvier 2027 · évaluation faite sur le commit `9a0cfea` du 31 décembre 2026.

## Objectif

Le plan vise **9/10 de moyenne** sur 14 catégories, sans aucune note sous 8. Les bugs passent d'abord, car ils font perdre des données ou ignorent les choix du joueur.

Les notes sont un jugement, pas une mesure.

| Catégorie | Aujourd'hui | Cible |
| --- | ---: | ---: |
| Météo et réglages | 3 | 9 |
| Modes aller et retour | 3 | 9 |
| Historique Git | 6 | 8,5 |
| Physique de balle | 7 | 9 |
| Greens variés | 7 | 9 |
| Affichage simple ou guidé | 7 | 9 |
| Tests | 7 | 9 |
| Lanceur Windows | 7 | 9 |
| Interface et ergonomie | 7,5 | 9 |
| Architecture et code | 7,5 | 9 |
| Documentation | 7,5 | 9 |
| Parcours | 8 | 9 |
| Rendu 3D | 8 | 9 |
| Practice | 8,5 | 9,5 |
| **Moyenne** | **6,7** | **9,0** |

## Lot 1 : corriger les bugs

Chaque correction vient avec un test qui échoue avant elle.

| Bug | Correction | Terminé quand |
| --- | --- | --- |
| La carte 9 trous est annoncée enregistrée mais reste invisible | Dans `cards.js`, accepter une carte partielle avec sa plage de trous. Séparer les records 9 et 18 trous. | Un aller terminé apparaît dans « Mes cartes », survit à une autre partie et à l'export puis l'import |
| Météo et stimp ignorés au 1er trou | Recharger le trou après le choix des réglages, sans faire avancer la météo avant le départ | Le trou 1 affiche le type, le vent et le stimp choisis |
| Après un retour, une partie normale commence au trou 10 | Fixer la plage de trous avant `newRound()` | « Retour puis normal » démarre au trou 1 |
| Vent affiché avec une quinzaine de décimales | Arrondir à l'entier | Le panneau affiche « 12 km/h » |
| 0 °C traité comme 20 °C | `temp ?? 20` au lieu de `temp \|\| 20` | La portée à 0 °C est inférieure à celle à 1 °C |
| Risque : un aller repris après rechargement repasse en 18 trous | « Reprendre » relance la partie sans rouvrir la configuration | Recharger puis reprendre conserve la plage, la météo et le stimp |

## Lot 2 : météo, modes de jeu, affichage

Chaque réglage proposé doit se voir et se sentir en jeu.

| Travail | Détail | Terminé quand |
| --- | --- | --- |
| Séparer longueur et conditions | 18, aller ou retour ; météo aléatoire ou choisie | On peut jouer 18 trous sous la pluie avec un stimp de 14 |
| Rendre la météo visible | Nuages, hauteur du soleil, brume, gouttes de pluie (allégées en mode `lite`) | Les 6 types se distinguent sur une capture |
| Rendre la météo jouable | Température dans le vol, effet de la pluie sur le rebond et le roulement | Un même coup donne une distance différente par temps chaud, froid et pluvieux |
| Afficher les conditions | Type de temps et stimp dans le panneau, message quand le temps change | Le joueur connaît les conditions avant de frapper |
| Stabiliser l'évolution | Météo d'un trou calculée à partir de la graine et de son numéro | Rejouer ou recharger un trou donne les mêmes conditions |
| Finir les modes aller et retour | « Trou 3 sur 9 », carte de fin sur 9 trous, record propre à chaque format | Une partie de 9 trous se joue et s'enregistre de bout en bout |
| Finir les modes d'affichage | Mémoriser le choix, permettre d'en changer dans « Options » | Le choix survit au rechargement |

## Lot 3 : tests, code, historique

| Travail | Détail | Terminé quand |
| --- | --- | --- |
| Tests à chaque envoi | GitHub Actions lance `tests/index.html` dans un Chrome sans écran | Une fusion en échec est bloquée |
| Tester les parcours du joueur | Accueil, configuration, départ, fin de trou, reprise, « Mes cartes » | Les six problèmes du lot 1 ont chacun un test |
| Sortir la configuration de `main.js` | Module testable pour les réglages et le démarrage | `main.js` ne fait plus que passer d'un écran à l'autre |
| Nettoyer | Retirer le code jamais appelé et les messages de débogage | Chaque fonction exportée a un appel ou un test |
| Historique propre | Une branche et une demande de fusion par sujet, pas de débogage sur `main`, pas de réécriture du passé | Les 10 prochaines fusions respectent la règle |

## Lot 4 : qualité de jeu

| Catégorie | Travail | Terminé quand |
| --- | --- | --- |
| Physique | Comparer portée et spin à des moyennes publiées de radar, sources citées. Réduire le spin des wedges. | Écart de portée sous 5 % aux vitesses de référence, vérifié par un test |
| Greens | Convertir les 36 greens de Sawgrass et d'Augusta, en gardant leurs vitesses | Les 72 greens ont forme et relief propres, le robot finit tous les trous |
| Rendu 3D | Mesurer la fluidité sur un ordinateur et un téléphone réels, soigner repères de départ et arbres | 60 images par seconde sur ordinateur, 30 sur mobile |
| Parcours | Jouer les 72 trous à la main et retoucher les trous injustes ou répétitifs | Chaque parcours a été joué en entier |
| Practice | Dispersion des coups à partir de l'historique, vérifier l'écran de chip | Le joueur voit, par club, sa portée moyenne et son écart |
| Interface | « Commencer » visible sur mobile, `aria-pressed` sur les choix, reprise en un geste | Tout se fait au clavier et sur 390 px de large |

## Lot 5 : lanceur et documentation

| Travail | Détail | Terminé quand |
| --- | --- | --- |
| Essayer le lanceur | Double lancement, port occupé, autre lettre de lecteur | Les trois cas réussissent sur Windows |
| Accepter les disques locaux | Tester le type de lecteur au lieu de refuser les lettres J à Z | Le jeu démarre depuis un second disque ou une clé USB |
| Rendre `GolfLab.exe` vérifiable | Le reconstruire automatiquement sur Windows et publier son empreinte | Le fichier livré correspond à la source |
| Mettre le README à jour | Ajouter météo, modes et affichage | Chaque fonction du jeu y figure et a été essayée |
| Ranger `documentation/` | Remplacer `evolutions_2024.md` par un journal des versions | Aucun document n'annonce une fonction absente |
| Ajouter une licence | Choisir la licence du code, à côté de celle de Three.js | Un fichier `LICENSE` est à la racine |

## Ordre d'exécution

| Étape | Contenu | Condition de passage |
| --- | --- | --- |
| 1. Fiabiliser (moyenne) | Lot 1 et tests automatiques | Les six problèmes ont un test qui réussit |
| 2. Finir les fonctions (grande) | Lot 2 | Une partie de 9 trous et une de 18 sous la pluie, de bout en bout |
| 3. Élever la qualité (grande) | Lot 4 et reste du lot 3 | Mesures de physique et de fluidité conformes |
| 4. Livrer (petite) | Lot 5 | Nouvelle notation, moyenne de 9, aucune note sous 8 |

## Décisions à prendre

- [ ] Choisir la source de référence pour la physique.
- [ ] Désigner l'ordinateur, le téléphone et le PC Windows des essais.
- [ ] Choisir la licence du code.
- [ ] Garder ou changer les noms « Sawgrass » et « Augusta National » sur un dépôt public, après avis juridique si besoin.
