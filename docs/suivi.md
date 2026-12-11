# Suivi : demandes en cours et défauts connus

> État au 11 décembre 2026. Les sept actes sont jouables, avec le son. Ce document liste ce qui reste à faire et ce qui demande une décision du porteur du projet.

## 1. Demandes du porteur du projet

### 1.1 Un vrai box F1 avec des ingénieurs en 3D

**Ce qui existe :** le box de l'acte I est construit par le code (`src/scenes/act1-garage/box/`). L'équipe est faite de silhouettes procédurales animées (`crew/`).

**Recherche du 11 décembre 2026 :** aucun modèle de box de F1 ni de mécanicien de F1 sous licence libre et téléchargeable n'a été trouvé. Les box F1 complets sont vendus sur CGTrader ou TurboSquid, sous des licences « royalty free » à lire au cas par cas ; aucun n'a été évalué. Les pistes libres :

| Besoin | Candidat | Licence annoncée | Remarques |
|---|---|---|---|
| Humains réalistes (ingénieurs, mécaniciens) | [MakeHuman](https://static.makehumancommunity.org/about/license.html) ou son extension Blender [MPFB 2](https://www.cgchannel.com/2025/03/check-out-open-source-blender-character-generation-plugin-mpfb-2) | Exports en **CC0**, usage commercial permis ([FAQ](https://static.makehumancommunity.org/oldsite/faq/can_i_sell_models_created_with_makehuman.html)) | Corps, visages et squelettes réalistes. Tenues d'équipe (polo, pantalon, casque radio) à modéliser ou à choisir dans les vêtements CC0 fournis. La meilleure piste pour des personnages crédibles |
| Animations (marcher, se pencher, porter, taper au clavier) | [Quaternius – Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) et [volume 2](https://quaternius.com/packs/universalanimationlibrary2.html) | **CC0**, glTF | 250 animations environ sur un squelette humanoïde standard, à recibler sur les personnages MakeHuman dans Blender |
| Personnages prêts à animer | [Quaternius – Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) | CC0, glTF | Style simplifié : utile pour des silhouettes au loin, pas pour des gros plans |
| Décor d'atelier (référence) | [« Garage » (IUPUI, scans 3D)](https://sketchfab.com/3d-models/garage-de7a8dd4309e461cbc99be85f928b480), [« Minimalistic workshop environment »](https://sketchfab.com/3d-models/minimalistic-workshop-environment-64d6f92fc5d44770843782de76e03e61) | CC-BY (à vérifier sur la page) | Garages génériques, pas des box F1 ; 920 000 triangles pour le premier. À réserver aux accessoires (établis, outils) |

**À ne pas utiliser :** les modèles de pilotes réels (par exemple un « George Russell rigged » vendu sur CGTrader), qui reproduisent une personne réelle, et Mixamo, dont la licence n'est pas une licence libre.

**Ce qu'il faut du porteur du projet :** télécharger les fichiers retenus et les déposer dans le dépôt, comme pour les voitures. Je ne télécharge pas moi-même depuis Sketchfab. Ensuite : vérification de la licence fichier par fichier, optimisation (gltf-transform), intégration à la place des silhouettes procédurales, mise à jour de `CREDITS.md`.

### 1.2 Le son

**Fait :** ambiance du box, moteurs, pneus, vibreurs, vent, foule et feux de départ, entièrement synthétisés (`src/audio/`, choix détaillés dans [01-research.md §12](./01-research.md)).

**Reste :**

- Validation **à l'écoute** : seuls les spectrogrammes et les niveaux ont été contrôlés.
- Mesure du coût processeur sur téléphone : quatre voitures audibles à la fois en qualité basse.
- Option : une ambiance de foule enregistrée, depuis Freesound et en CC0 seulement, si la foule synthétique sonne trop comme un souffle.

## 2. Défauts connus

| Priorité | Défaut | Piste |
|---|---|---|
| Haute | Le dernier plan de l'acte VII (à côté de la voiture gagnante, après la ligne) est presque noir dans les rendus de contrôle | Plus de lumière d'appoint sur la voiture, ou un plan de fin plus haut, face au ciel encore clair |
| Moyenne | Voitures sombres au crépuscule ; dominante violette du ciel dans les actes de course | Réglage de `RaceSky` (exposition, couleur de l'environnement) |
| Moyenne | Position réelle de la ligne d'arrivée à Spa non vérifiée : elle est placée au point de départ du tour du modèle | Vérifier sur une vue aérienne, puis ajuster `finish` dans `acts/act7.ts` |
| Moyenne | Performances jamais mesurées sur un vrai processeur graphique : tous les rendus de contrôle passent par SwiftShader | Mesurer FPS et mémoire sur un ordinateur portable et un téléphone |
| Moyenne | Actes III à VII non vérifiés sur téléphone en portrait ni avec `prefers-reduced-motion` | Passe dédiée (Playwright, appareils émulés) |
| Basse | La Ferrari SF-26 a un empattement hors règlement 2026 (3,52 m) | Gardée pour les plans éloignés (voir [asset-inventory.md](./asset-inventory.md)) |
| Décision | Les livrées des quatre voitures CC-BY portent des logos d'écuries et de sponsors. La licence couvre la modélisation, pas les marques | Au porteur du projet de décider : garder, ou neutraliser les logos comme pour les panneaux du circuit |
| Basse | Seuils de l'Overtake Mode et plafond d'énergie : les sources divergent | Les légendes n’en citent aucun ; à vérifier dans le règlement technique FIA (section C, unité de puissance) |
| Basse | Avertissement `THREE.Clock` déprécié dans la console | Vient d'une dépendance ; à suivre aux mises à jour de R3F et de postprocessing |

## 3. Fait récemment

- Circuit découpé en sept zones chargées acte par acte, panneaux de sponsors repeints en panneaux neutres.
- Actes III à VII : simulateur de course déterministe, caméras façon retransmission, légendes sourcées.
- Son synthétisé, coupé par défaut, bouton « Activer le son » et touche M.
