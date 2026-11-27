# 📋 Todo List - Golf Lab NM

Ce document recense les améliorations et optimisations à apporter au projet, classées par ordre de priorité et par domaine technique.

## ⛳ 1. Gameplay & Moteur Physique
- [ ] **Relief 3D partagé :** Implémenter une fonction d'élévation continue $h(x, z)$ ou une *heightmap* partagée entre `PhysicsEngine.js` et `Terrain.jsx` pour générer des pentes réalistes sur les fairways.
- [ ] **Putting 3D avec pentes :** Supprimer la contrainte stricte de plan plat ($Z = 0$) sur les greens du parcours 3D pour exploiter la lecture de pente (comme c'est déjà le cas dans le module Practice 2D).
- [ ] **Détection "Balle rentrée" (Putt) :** Améliorer la validation du trou. Au lieu de valider à l'arrêt complet (distance < 0.45m), tester à chaque pas de calcul du roulement : 
  - Distance au centre du trou < 0.08m
  - Vitesse de franchissement < 1.5 m/s.

## 🎮 2. Contrôles & UI (Slingshot)
- [ ] **Zone morte (Deadzone) directionnelle :** Ajouter une tolérance angulaire (ex: $\pm 3.5^\circ$ ramenés à $0^\circ$) sur l'axe vertical lors du tirage (Slingshot) pour éviter de déclencher des effets latéraux (Draw/Fade) involontaires, particulièrement sur mobile.

## 🌳 3. Rendu 3D & Optimisations WebGL
- [ ] **Instancing de la végétation :** Refactoriser `Trees.jsx` pour utiliser `InstancedMesh`. Cela permettra d'afficher des dizaines d'arbres en un seul *draw call* et de soulager le CPU/GPU des smartphones.
- [ ] **Optimisation des ombres (Shadow Map) :** Ajuster le *frustum* de la caméra d'ombre (`shadow.camera`) de la lumière directionnelle pour qu'elle encadre uniquement la zone active autour de la balle, plutôt que de calculer les ombres sur l'intégralité des 500 mètres du trou.

## 🏗️ 4. Architecture & Nettoyage
- [ ] **Unification du moteur physique :** Remplacer l'utilisation de l'ancien fichier `js/physics_ultimate.js` dans le mode Practice par le nouveau module ES `src/physics/PhysicsEngine.js`. Cela garantira que les données des clubs et les lois balistiques sont identiques partout.
- [ ] **Correction des liens de la documentation :** Dans tous les fichiers `.md` du dossier `documentation/`, remplacer les chemins locaux absolus (ex: `file:///c:/Users/nm/...`) par des chemins relatifs (ex: `../src/components/GolfBall.jsx`) pour garantir leur portabilité sur GitHub ou d'autres machines.