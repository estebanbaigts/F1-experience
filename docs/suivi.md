# Suivi : demandes en cours et défauts connus

> État au 11 décembre 2026. Les sept actes sont jouables, avec le son. Ce document liste ce qui reste à faire et ce qui demande une décision du porteur du projet.

## 1. Demandes du porteur du projet

### 1.1 Un vrai box F1 avec des ingénieurs en 3D

**Ce qui existe :** le box de l'acte I est construit par le code (`src/scenes/act1-garage/box/`). **L'équipe est jouée par six scans 3D de Renderpeople** (CC-BY 4.0, voir `CREDITS.md`), habillés aux couleurs de l'équipe fictive et animés par le site (`crew/`).

**Recherche du 11 décembre 2026 (deuxième passe) :** recherche par l'API publique de Sketchfab (modèles téléchargeables, licence lue sur la fiche de chaque modèle), dans le catalogue de Poly Haven et dans la bibliothèque Microsoft Rocketbox.

**Intégration (11 décembre 2026, accès Sketchfab par jeton d'API) :**

- **Équipe : fait.** Eric, Carla, Claudia, Nathan, Sophia et Manuel (Renderpeople) remplacent les silhouettes. `scripts/optimize-crew.mjs` retire l'animation d'exemple, remet le squelette en pose de liaison, allège le maillage et range dans la texture quel vêtement est où (haut, pantalon et chaussures, ou laissé tel que scanné) ; le site teinte les vêtements aux couleurs du box et anime le squelette avec ses propres gestes (`crew/scan.ts`). Environ 2 Mo pour les six.
- **Box : seules les roues sont reprises.** Le « F1 Pit Garage – Free Scene » a été téléchargé et examiné : c'est surtout un atelier générique (620 000 de ses 859 000 triangles sont des piles de roues), avec des marques sur les établis, le marquage Pirelli sur les pneus, un jerrycan rouillé et un extincteur étiqueté en coréen ; une de ses textures utilise un quatrième jeu de coordonnées que three.js ne lit pas. Le box construit par le code reste. **Fait :** une roue de rechange en est extraite (`scripts/extract-wheel.mjs`), marquage du fabricant effacé, allégée à 9 400 triangles et empilée en deux piles au fond du box, à côté des pneus sous couvertures (`box/WheelStacks.tsx`).

**Le box**

| Modèle | Auteur | Licence | Taille | Avis |
|---|---|---|---|---|
| [F1 Pit Garage – Free Scene](https://sketchfab.com/3d-models/f1-pit-garage-free-scene-4fc3fcbab7bc45f688c69914e2ff2fdf) | xabokhlo | CC-BY 4.0 | 8,5 × 10,2 × 4,3 m ; 859 000 triangles, 35 matériaux | **Le meilleur candidat.** Box à l'échelle réelle, centre vide pour la voiture : piles de pneus, rack, établis, servantes, chandelle, poutre treillis, tubes lumineux, portes sectionnelles. C'est un assemblage dont les sources sont créditées sur la fiche ; trois ont été vérifiées en CC-BY ([coque](https://sketchfab.com/3d-models/scifi-garage-low-poly-a23ecd253ec447de8290dee291e6e7ca), [établi](https://sketchfab.com/3d-models/drawer-mobile-workbench-4463458a5e6d4c5e884d4b9c3b456814), [treillis](https://sketchfab.com/3d-models/square-truss-straight-segment-21-f43719b6267645a587a9d3959b5f2d2b)). À alléger (cible : moins de 150 000 triangles) ; on garde nos éléments propres à la F1 (portique d'écrans, télémétrie). Les pneus portent le marquage Pirelli |
| [F1 Garage](https://sketchfab.com/3d-models/f1-garage-6b2a72503e4249d3a4cc25f86d206dac) | kevinnavarrolazcano | CC-BY 4.0 | 16 500 triangles | Trop sommaire pour des gros plans |
| [Red Bull F1 Garage](https://sketchfab.com/3d-models/red-bull-f1-garage-086dda7566f64c6c930354687e2ec274) | paman0744 | CC-BY 4.0 | 272 000 triangles | **Écarté** : reproduit le box d'une écurie réelle |

**Accessoires, au cas par cas** (tous en CC-BY 4.0) : [rack à pneus](https://sketchfab.com/3d-models/tire-rack-3e4fdc69fe5f428082242a32a343c28a), [servante avec coffre](https://sketchfab.com/3d-models/mechanics-tool-chest-with-top-box-03ec67298100408ea87689059a45d865) (4 100 triangles), [chariot à outils](https://sketchfab.com/3d-models/mechanic-tool-cart-b6845c7028ff4c73a0b62e78ef2b3500), [chandelle](https://sketchfab.com/3d-models/car-jack-stand-8269a1918e9c4a78bb95bd2f3dd50259), [cric rouleur](https://sketchfab.com/3d-models/trolley-jack-lo-poly-c4ea505c9a6942bd9bd192602d18ce81), [casque audio](https://sketchfab.com/3d-models/studio-headphones-2f04830fbf884632a89445db0d170ba8), [panneau de stand](https://sketchfab.com/3d-models/pit-board-42e680a0171246f8854918ac03e4c33c), [tabouret](https://sketchfab.com/3d-models/mechanic-stool-8bbe9eb987144c478e466a91f6eaea10). Poly Haven (CC0, téléchargement direct) n'a surtout que du matériel d'atelier usé ; seuls les câbles modulaires, les tubes fluorescents et quelques clés conviennent à un box propre. **Écartés :** les modèles en licence « NonCommercial » (cric, compresseur, flight cases) et ceux en « Free Standard » de Sketchfab, qui interdit de redistribuer le fichier tel quel.

**Les ingénieurs et mécaniciens**

| Modèles | Auteur | Licence | Avis |
|---|---|---|---|
| [Eric Rigged 001](https://sketchfab.com/3d-models/eric-rigged-001-rigged-3d-business-man-a46bc9f67aaa415bb4f3241eef900e7f), [Carla Rigged 001](https://sketchfab.com/3d-models/carla-rigged-001-rigged-3d-business-women-acf520f450d14dd799f98a6fede3edf5), [Claudia Rigged 002](https://sketchfab.com/3d-models/claudia-rigged-002-3d-rigged-business-women-c659bd0accab47c6bbe390cf822a2b92), Nathan Animated 003 (marche), Dennis Posed 004 | Renderpeople (compte officiel du studio) | CC-BY 4.0 | **Les plus crédibles avec une origine sûre** : scans 3D de vraies personnes, riggés, 20 000 triangles environ. Tenues de bureau : il faut repeindre chemises et gilets aux couleurs d'une équipe fictive. Animations à recibler depuis la [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) de Quaternius (CC0) |
| [Field Technician With Tablet](https://sketchfab.com/3d-models/field-technician-with-tablet-6ef4e0434f2144f1a96244a3c601ddfe), [Blue Overalls Technician](https://sketchfab.com/3d-models/blue-overalls-technician-5ff134cc3a8d4d99858964e1f2b4b0da), [Modern Service Technician](https://sketchfab.com/3d-models/modern-service-technician-18479da8b89d458893cc6f614cca01a6) | restore50 | CC-BY 4.0 | Les tenues les plus proches d'un box (polo et tablette, combinaison) et un rendu photoréaliste. Mais : poses figées, sans squelette, 120 000 à 190 000 sommets, compte créé en juin 2026 **sans aucune indication sur l'origine des modèles**. À n'utiliser qu'après avoir vérifié leur provenance |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Microsoft | MIT | 115 personnages riggés et 417 animations ; licence la plus simple, téléchargement direct. Modèles anciens et peu détaillés, aucune tenue d'écurie : pour l'arrière-plan seulement |

**À ne pas utiliser :** les modèles de pilotes réels, Mixamo (licence non libre), les personnages MetaHuman (licence Epic) et les personnages de dessins animés.

**Téléchargement :** par l'API de Sketchfab, avec un jeton enregistré dans les secrets de l'environnement de la session (jamais dans le dépôt ni dans la conversation). Licence vérifiée sur la fiche de chaque modèle avant téléchargement. Les fichiers sources ne sont pas versionnés : seules les versions allégées le sont.

### 1.2 Le son

**Fait :** moteurs tirés d'un vrai V6 turbo hybride (boucles de Monza 2014, CC0) ; ambiance du box, turbo, moteur électrique, pneus, vibreurs, vent, foule et feux de départ synthétisés (`src/audio/`, choix détaillés dans [01-research.md §12](./01-research.md)).

**Contrôle du 11 décembre 2026.** Chaque scène est rendue hors ligne par le moteur sonore du site lui-même (mêmes voitures, mêmes caméras), puis mesurée. Fichiers d'écoute envoyés au porteur du projet : box, grille et départ, actes III à VII, et l'acte IV en caméra embarquée et en poursuite.

| Mesure | Résultat |
|---|---|
| Saturation, clics, trous | Aucun ; crêtes entre −5,5 et −1,1 dBFS |
| Volume perçu (LUFS intégré) | Box −18,6 ; grille et départ −12,8 ; actes III à VII −14,0 à −16,7 ; embarquée −11,9 et poursuite −11,5 (acte IV, −14,9 en réalisation) |
| Répétition des boucles | Pas de motif régulier décelable dans l'enveloppe (corrélation ≤ 0,10) |
| Équilibre | 70 à 80 % de l'énergie des courses entre 250 et 1 000 Hz (la fréquence d'allumage d'un V6 à 10 000–12 000 tr/min est de 500 à 600 Hz) ; **presque rien au-dessus de 4 kHz** (0,7 à 2,5 %) et rien au-dessus de 12 kHz. Cela vient des boucles elles-mêmes, pas du site |

**Écoute du porteur du projet :** moteurs « trop étouffés, il faudrait que ce soit un peu plus aigu ». Deux causes, deux corrections :

- **Hauteur.** Les boucles étaient calées sur un régime choisi au jugé (11 800 tr/min pour une raie principale à 433 Hz) : à 11 800 tr/min, le moteur jouait 433 Hz au lieu de 590 Hz, soit 5,4 demi-tons trop bas, et chaque boucle était ralentie, ce qui assombrit aussi le timbre. Un V6 quatre temps allume trois fois par tour : la raie principale vaut régime × 3 ÷ 60. Chaque boucle est maintenant calée sur le régime que sa raie représente (`loopRpm` dans `src/audio/samples.ts`) : 600 Hz à 12 000 tr/min.
- **Timbre.** L'enregistrement a été fait au bord de la piste, à distance : l'air a pris les aigus. Un « exciter » (`EXCITER` dans `src/audio/voices/carVoice.ts`) sature la partie haute du son du moteur et en réinjecte les harmoniques au-dessus de 2 kHz, en proportion de l'accélérateur : elles suivent la note, et disparaissent quand le pilote lève le pied.

| Scène (rendu hors ligne) | 1–4 kHz avant → après | 4–12 kHz avant → après | Volume perçu avant → après | Crête après |
|---|---|---|---|---|
| Acte IV, réalisation | 14,3 → 34,8 % | 0,8 → 1,8 % | −14,9 → −13,6 LUFS | −1,7 dBTP |
| Acte IV, embarquée | 12,8 → 32,7 % | 2,4 → 4,6 % | −11,9 → −10,7 LUFS | −2,0 dBTP |
| Acte IV, poursuite | 13,1 → 32,6 % | 2,5 → 4,7 % | −11,5 → −10,4 LUFS | −1,8 dBTP |
| Passage devant une caméra fixe | 19,4 → 41,9 % | 2,0 → 4,2 % | −25,2 → −22,8 LUFS | −5,9 dBTP |
| Grille et départ | 14,8 → 42,7 % | 2,2 → 4,3 % | −12,8 → −11,7 LUFS | −1,4 dBTP |

Toujours ni saturation ni clic. Fichiers avant/après (avant, une seconde de silence, après) envoyés au porteur du projet.

**Reste :**

- Nouvelle écoute par le porteur du projet. Si c'est encore trop sourd : monter `EXCITER.level` (0,25) ; si c'est trop criard : le baisser, ou remonter `EXCITER.keep` (2 kHz).
- Questions encore ouvertes : le passage du box (calme) à la grille (+6 LU) est-il trop brusque ? Les caméras embarquée et poursuite, 3 LU plus fortes que la réalisation, doivent-elles être ramenées au même niveau ? La foule synthétique sonne-t-elle comme un souffle ?
- Mesure du coût processeur sur téléphone : quatre voitures audibles à la fois en qualité basse.
- Option : une ambiance de foule enregistrée, depuis Freesound et en CC0 seulement, si la foule synthétique sonne trop comme un souffle.

### 1.3 Retours du 11 décembre 2026

| Retour | État |
|---|---|
| Logos des sponsors sur les voitures | **Gardés** (décision du porteur du projet) |
| Prendre des F1 V6 turbo hybrides de 2014, pour aller avec le son de 2014 | **Non : on garde les modèles 2026** (décision du porteur du projet). Le film parle de la saison 2026, et le son vient du même type de moteur, un V6 1,6 L turbo hybride |
| Le son des moteurs ne ressemble pas à une F1 actuelle : trouver de vrais enregistrements de F1 2026 | **Fait** : boucles tirées d'un vrai V6 turbo hybride (Monza 2014, CC0). Aucun enregistrement libre de 2026 trouvé ; le moteur 2026 garde le même V6 1,6 L |
| Le défilement ralentit la course et empêche de regarder où l'on veut : visite libre du box à la souris, départ déclenché par le visiteur, course en temps réel, choix de la voiture suivie | **Fait** : plus de défilement ; box libre à la souris avec des points cliquables sur la voiture (la caméra vole vers la pièce, sans jamais traverser la carrosserie), feux allumés puis éteints par le visiteur, course en temps réel, pause, actes enchaînés seuls ; classement cliquable pour choisir la voiture suivie (touches 1 à 9) et cinq caméras : réalisation, poursuite, embarquée, bord de piste, libre (touche C) |
| Les feux arrière flottent à côté de l'aileron arrière | **Fait** : ce sont maintenant les feux du modèle lui-même (feu de pluie et bords des dérives) qui s'allument |
| Les roues ne tournent pas | **Fait** : chaque essieu tourne de la distance parcourue divisée par le rayon du pneu |
| Pas d'étincelles au Raidillon | **Fait** : quand la charge verticale dépasse environ 0,8 g (le fond d'Eau Rouge), le patin frotte et lance des gerbes d'étincelles par à-coups ; quelques bosses font aussi étinceler à pleine vitesse |

### 1.4 Retours après la première écoute (11 décembre 2026)

| Retour | État |
|---|---|
| Les moteurs sont trop étouffés, il faudrait un son plus aigu | **Fait** (voir 1.2) : boucles lues à leur vraie fréquence d'allumage et aigus reconstruits |
| Le film fait des pauses, s'arrête et repart : il faudrait un tour entier, généré au hasard, pas toujours la Red Bull devant ni la Mercedes en tête | **Fait** : un seul tour continu de Spa, du départ au drapeau, sans coupure entre les actes. À chaque visite, la grille (deux voitures par écurie), le rythme de chaque voiture, les temps de réaction et la réalisation sont tirés au hasard ; `?course=<nombre>` rejoue un tirage. Le simulateur fait la course lui-même après le départ : aspiration, dépassements en sortie de sillage, Overtake Mode dans ses zones. Sur 200 tirages : le poleman gagne un peu plus d'une fois sur deux, 1,5 changement de place en moyenne, chaque écurie gagne entre 43 et 58 fois, aucune voiture ne se touche |
| Pouvoir choisir la voiture du box : Red Bull, Ferrari, Audi ou Mercedes | **Fait** : quatre boutons au box ; la voiture choisie est aussi celle suivie en course. La voiture de départ du box est tirée au hasard |
| Beaucoup trop de texte à l'écran | **Fait** : légendes du box réduites à une ligne, grille ramenée de six à quatre légendes, plus de surtitre « Acte I », bandeau du haut réduit à la session et au départ (puis vitesse et écart), aide du box masquée après le premier geste, plus de phrase d'aide sur la grille |
| Plus de son après l'arrivée | **Fait** : la course s'éteint en fondu avec le carton de fin |
| « LIGHTS OUT » en rouge | **Fait** : titre et logo du bandeau en rouge signal |
| Évaluer le processeur graphique, le processeur, les FPS et l'adaptation au téléphone | **Fait** ([perf.md](./perf.md)) : les textures des voitures occupaient 1,2 Go de mémoire vidéo, ramenées à ≈ 240 Mo (plafond 1024 px) ; résolution sur téléphone relevée (plafond 1,5 au lieu de 1). Mise en page vérifiée sur iPhone émulé. FPS réels encore à relever sur un vrai appareil |
| Mettre le site en ligne via GitHub | **Fait** : https://estebanbaigts.github.io/F1-experience/, publié par GitHub Pages à chaque push sur `main` (`.github/workflows/deploy.yml`) |
| Qualité d'image moyenne et trop de texte et de boutons sur téléphone | **Fait** : les téléphones démarrent en qualité moyenne (anticrénelage, halo, jusqu'à 2 pixels par point) et redescendent seuls si les images ralentissent. Pendant la course, l'interface s'efface après 3 s sans toucher l'écran et revient au premier geste. Sur téléphone : légendes réduites au titre, bandeau des chapitres réduit à ses barres, boutons plus compacts |

## 2. Défauts connus

| Priorité | Défaut | Piste |
|---|---|---|
| Moyenne | Voitures sombres au crépuscule ; dominante violette du ciel pendant la course | Réglage de `RaceSky` (exposition, couleur de l'environnement) |
| Moyenne | Position réelle de la ligne d'arrivée à Spa non vérifiée : elle est placée au point de départ du tour du modèle | Vérifier sur une vue aérienne, puis ajuster `LAP` dans `src/scenes/race/lap.ts` |
| Moyenne | FPS jamais mesurés sur un vrai processeur graphique : tous les rendus de contrôle passent par SwiftShader (mémoire, triangles et appels de dessin, eux, sont mesurés : [perf.md](./perf.md)) | Relever les FPS sur un Mac et un téléphone |
| Moyenne | Course non vérifiée sur téléphone en portrait ni avec `prefers-reduced-motion` | Passe dédiée (Playwright, appareils émulés) |
| Basse | La Ferrari SF-26 a un empattement hors règlement 2026 (3,52 m) | Gardée pour les plans éloignés (voir [asset-inventory.md](./asset-inventory.md)) |
| Basse | Seuils de l'Overtake Mode et plafond d'énergie : les sources divergent | Les légendes n’en citent aucun ; à vérifier dans le règlement technique FIA (section C, unité de puissance) |
| Basse | Avertissement `THREE.Clock` déprécié dans la console | Vient d'une dépendance ; à suivre aux mises à jour de R3F et de postprocessing |

## 3. Fait récemment

- Site en anglais par défaut, avec un bouton EN / FR dans la barre du haut ; le choix est retenu d'une visite à l'autre (`src/i18n/lang.ts`).
- Départ sans coupure : la course prend le relais trois dixièmes de seconde après l'extinction des feux, et les voitures ne s'élancent qu'une fois.
- Un seul tour de course continu, tiré au hasard à chaque visite, à la place des cinq actes de course. Trois zones du circuit ajoutées (Rivage, Pouhon, Stavelot) : le tour entier est maintenant modélisé.
- Circuit découpé en sept zones chargées acte par acte, panneaux de sponsors repeints en panneaux neutres.
- Dernier plan de l'acte VII : il était presque noir, car La Source n'était pas chargée alors que les voitures y roulent après la ligne. Corrigé.
- Actes III à VII : simulateur de course déterministe, caméras façon retransmission, légendes sourcées.
- Son synthétisé, coupé par défaut, bouton « Activer le son » et touche M.
