# Inventaire des assets — saison 2026

> Projet de portfolio indépendant, non officiel. Toutes les marques citées appartiennent à leurs titulaires.
> Pilotes : composition au début de saison 2026.
> Légende des colonnes :
> - **Modèle 3D** : existence d'un modèle fidèle à la voiture de l'écurie, sous une licence compatible.
> - **Fidélité visée** : avec l'option A (modèle maison conforme au règlement + étude de livrée).

| # | Écurie | Monoplace 2026 | Pilotes | Références visuelles officielles | Modèle 3D | Licence | Fidélité visée |
|---|---|---|---|---|---|---|---|
| 1 | McLaren | MCL40 | Lando Norris, Oscar Piastri | Page écurie formula1.com, présentation de l'écurie | ❌ | — | Proportions ✅ · couleurs ✅ · carrosserie ≈ · logos ❌ |
| 2 | Scuderia Ferrari | SF-26 | Charles Leclerc, Lewis Hamilton | idem | ❌ | — | idem |
| 3 | Oracle Red Bull Racing | RB22 | Max Verstappen, Isack Hadjar | idem | ❌ | — | idem |
| 4 | Mercedes-AMG PETRONAS | W17 | George Russell, Kimi Antonelli | idem | ❌ | — | idem |
| 5 | Aston Martin | AMR26 | Fernando Alonso, Lance Stroll | idem | ❌ | — | idem |
| 6 | TGR Haas | VF-26 | Esteban Ocon, Oliver Bearman | idem | ❌ | — | idem |
| 7 | Visa Cash App Racing Bulls | VCARB 03 | Liam Lawson, Arvid Lindblad | idem | ❌ | — | idem |
| 8 | Atlassian Williams | FW48 | Carlos Sainz, Alex Albon | idem | ❌ | — | idem |
| 9 | BWT Alpine | A526 | Pierre Gasly, Franco Colapinto | idem | ❌ | — | idem |
| 10 | Audi Revolut | R26 | Nico Hülkenberg, Gabriel Bortoleto | idem | ❌ | — | idem |
| 11 | Cadillac | MAC-26 (en hommage à Mario Andretti) | Sergio Pérez, Valtteri Bottas | Livrée noir/blanc séparée (présentée le 8 février 2026) | ❌ | — | idem |

Sources des noms de châssis et des pilotes : [The Race – entry list 2026](https://www.the-race.com/formula-1/f1-2026-entry-list-driver-numbers-chassis-engines/), [RacingNews365 – noms des voitures](https://racingnews365.com/every-car-name-for-the-2026-f1-season), [F1 – pilotes 2026](https://www.formula1.com/en/latest/article/2026-line-ups-confirmed-in-full-who-is-on-the-grid-for-next-season.3TyLfOUjOwpBKOp3KX1PiS), [Motorsport – Cadillac MAC-26](https://au.motorsport.com/f1/news/cadillac-names-first-f1-car-after-american-icon-mario-andretti/10800885/), [F1 – livrée Cadillac](https://www.formula1.com/en/latest/article/first-look-cadillac-reveal-their-debut-livery-for-2026-f1-season-during.5VOzXbVmuWE73B0e4Qvq1t).
Liste officielle des engagés : [FIA – entry list 2026](https://www.fia.com/events/fia-formula-one-world-championship/season-2026/2026-fia-formula-one-world-championship-entry).

## Modèles 3D intégrés (fournis par le porteur du projet, 9 décembre 2026)

Quatre modèles CC-BY 4.0 de Dave Love (Sketchfab). Conformité aux cotes 2026 **mesurée sur la géométrie** (largeur hors tout aux pneus, empattement entre les centres de roues) :

| Écurie | Largeur | Empattement | Verdict 2026 (max. 1,90 m / 3,40 m) | Usage prévu |
|---|---|---|---|---|
| Mercedes W17 | 1,904 m | 3,39 m | ✅ conforme | Voiture héros (acte I), pole position (acte II) |
| Red Bull RB22 | 1,90 m | 3,40 m | ✅ conforme | Gros plan sur la grille (acte II), bataille, dépassement |
| Audi R26 | 1,904 m | 3,36 m | ✅ conforme | Grille |
| Ferrari SF-26 | 1,911 m | **3,52 m** | ⚠️ empattement hors limite : base probablement antérieure à 2026 | Grille, plans éloignés uniquement |

Poids après optimisation : ≈ 5,3 Mo par voiture (contre 30 Mo), ≈ 148 000 triangles.
Les 7 autres écuries utilisent la voiture procédurale APEX-26 à leurs couleurs tant qu'aucun modèle n'est disponible.

## Équipe du box intégrée (téléchargée par l'API de Sketchfab, 11 décembre 2026)

Six scans riggés de Renderpeople, CC-BY 4.0 (détail et mentions dans `CREDITS.md`), préparés par `scripts/optimize-crew.mjs` :

| Personnage | Rôles dans le box | Triangles (source → site) | Fichier |
|---|---|---|---|
| Eric | ingénieur de course, ingénieur systèmes | 20 500 → 12 300 | 366 ko |
| Carla | cheffe mécanicienne | 20 000 → 12 000 | 434 ko |
| Claudia | ingénieure performance | 21 500 → 12 900 | 331 ko |
| Nathan | technicien pneus, membre d'une autre équipe dans la pit lane | 21 500 → 12 900 | 329 ko |
| Sophia | mécanicienne qui traverse le box | 16 500 → 9 900 | 254 ko |
| Manuel | mécanicien de la roue avant gauche | 23 400 → 14 000 | 355 ko |

Le squelette Renderpeople est animé par les gestes du site (`src/scenes/act1-garage/crew/scan.ts`), et les vêtements sont teints aux couleurs du box. Les fichiers sources ne sont pas versionnés.

## Roues de rechange du box (téléchargées par l'API de Sketchfab, 11 décembre 2026)

Une roue de F1 de 18 pouces (0,72 m), tirée de la scène « F1 Pit Garage – Free Scene » (xabokhlo), elle-même reprise du « F1 TYRES PACK 2022 » (zordew), CC-BY 4.0. `scripts/extract-wheel.mjs` en garde la jante, le pneu et le moyeu, efface le marquage du fabricant et l'allège : 9 400 triangles, 89 ko. Le site l'empile en deux piles (4 et 3 roues) avec un seul maillage instancié par pièce.

## Circuit intégré (fourni par le porteur du projet, 9 décembre 2026)

*Circuit de Spa-Francorchamps 2022 layout*, Dave Love, CC-BY 4.0 : 1,19 M de triangles et 79 textures (155 Mo) dans sa version complète. Le projet en garde dix zones qui couvrent tout le tour (`scripts/extract-circuit.mjs`). Les trois premières sont chargées avec la grille ; les autres arrivent en arrière-plan pendant le départ, et chaque zone n'est affichée que lorsque la caméra est à moins de 500 m derrière elle ou 800 m devant :

| Zone | Tronçon de la trajectoire | Triangles | Géométrie |
|---|---|---|---|
| `spa-start` | grille, portique, stands, tribune principale (≈ 430 m) | 127 000 | 3,0 Mo |
| `la-source` | 100 – 760 m | 150 000 | 3,4 Mo |
| `raidillon` | 760 – 1 500 m | 138 000 | 3,3 Mo |
| `kemmel` | 1 500 – 2 150 m | 54 000 | 1,4 Mo |
| `les-combes` | 2 150 – 2 800 m | 71 000 | 1,7 Mo |
| `rivage` | 2 800 – 3 500 m | 94 000 | 2,3 Mo |
| `pouhon` | 3 500 – 4 450 m | 115 000 | 2,8 Mo |
| `stavelot` | 4 450 – 5 700 m | 140 000 | 3,3 Mo |
| `blanchimont` | 5 700 – 6 300 m | 40 000 | 1,0 Mo |
| `bus-stop` | 6 300 – 7 000 m | 48 000 | 1,1 Mo |

Les 75 textures (3,2 Mo, WebP 1024 px) sont partagées par toutes les zones, ce qui donne ≈ 27 Mo pour l'ensemble. Chaque triangle est rattaché au point de la ligne médiane le plus proche ; une zone garde ce qui se trouve à moins de 170 m de son tronçon.

Emplacements de la grille **mesurés sur le marquage peint du modèle** (vues de dessus) : deux colonnes décalées, 16 m entre deux emplacements d'une même colonne, ≈ 8 m entre deux positions successives. La piste monte d'environ 2 % vers La Source.

### Données du tour (`src/scenes/race/data/spa-track.json`, 90 ko)

Extraites par `scripts/extract-track.mjs` du modèle complet : un point tous les 4 m de ligne médiane (1 746 points, 6 985 m pour 7 004 m officiels), avec les distances aux bords, la hauteur au centre et près de chaque bord (dévers) et la trajectoire de course.

- **Piste** : un pixel n'est piste que si l'asphalte y est la surface du dessus ; il continue sous les bacs à gravier, les vibreurs et le gazon synthétique, qui sont donc exclus.
- **Bords** : lignes blanches (intersections exactes avec leurs triangles) ou fin de l'asphalte, enchaînées autour du tour par programmation dynamique. Les sorties des stands, les marquages transversaux et les lignes peintes sur la piste ne font pas sauter le bord, qui ne peut pas passer à l'intérieur de la gomme.
- **Trajectoire** : le milieu de la bande de gomme `groove1` (≈ 5 m de large, présente sur tout le tour), lissé par moindres carrés, à 0,8 m au moins des bords. Extérieur–corde–extérieur à La Source (rayon ≈ 15 m), au Bus Stop et dans chaque virage.
- **Contrôle** : profil de vitesse d'une monoplace 2026 (`src/scenes/race/track.ts`) : 1:40.6 en rythme de qualification (pole 2025 : 1:40.5), 1:44.2 en rythme de course ; 62 km/h à La Source, 272 km/h dans le Raidillon, 75 km/h au Bus Stop, 331 km/h en bout de Kemmel.

## Modèles 3D tiers évalués

| Modèle | Auteur | Licence | Verdict |
|---|---|---|---|
| [2026 F1 CAR EVO-1](https://sketchfab.com/3d-models/2026-f1-car-evo-1-2208ef7bd3de4e25be25efa100f27501) | Abu Saif | CC-BY 4.0 | Générique, ~1,7 M de triangles. Peut servir de **référence de proportions** ; ne pas présenter comme la voiture d'une écurie |
| [F1 2026 concept](https://sketchfab.com/3d-models/f1-2026-concept-polygon-model-ea3bde709b1e4dc9b0ec8557d106ed42) | Qvist_designs | CC-BY 4.0 | Concept fondé sur le règlement : candidat pour une base low-poly, à inspecter |
| [FIA F1 2026 FOM Car](https://sketchfab.com/3d-models/fia-f1-2026-fom-car-b9c3c778478d45c189f82a4732ddce1b) | Matt3Dcrap | CC BY-NC-SA | Maquette FIA générique ; NC-SA impose le partage à l'identique, à éviter |

Aucun modèle tiers ne sera intégré avant une inspection de sa géométrie, de ses textures et de sa licence, consignée dans [`CREDITS.md`](../CREDITS.md).

## Autres assets prévus

| Asset | Source prévue | Licence |
|---|---|---|
| Monoplace « APEX-26 » | Modèle maison (procédural / modélisé), conforme aux cotes 2026 | Propriété du projet |
| Livrées | Schémas de couleurs dessinés à la main d'après les couleurs publiques des écuries, sans logos | Propriété du projet, marques non reproduites |
| HDRI de nuit | Poly Haven | CC0 |
| Textures (asphalte, carbone, gomme) | ambientCG / Poly Haven | CC0 |
| Moteur sonore | Synthèse Web Audio | Propriété du projet |
| Ambiance de foule | Freesound, fichiers CC0 uniquement | CC0, vérifié par fichier |
| Typographies | Google Fonts / Fontshare (licence OFL ou libre d'usage web) | OFL / libre |
| Circuit | Spa-Francorchamps, modèle CC-BY 4.0 de Dave Love fourni par le porteur du projet (voir ci-dessous) | CC-BY 4.0 |
