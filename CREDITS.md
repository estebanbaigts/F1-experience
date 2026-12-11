# Crédits et licences

Tout asset intégré au projet a une ligne dans ce fichier : source, auteur, licence, modifications.

## Modèles 3D des monoplaces

| Asset | Fichier | Source | Auteur | Licence | Modifications |
|---|---|---|---|---|---|
| 2026 Mercedes W17 | `public/assets/cars/mercedes.glb` | [Sketchfab](https://sketchfab.com/3d-models/2026-mercedes-w17-b806f1e70aa343219e7158169549b97b) | Dave Love ([Tyler_Dave](https://sketchfab.com/Tyler_Dave)) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | Optimisé pour le web (`scripts/optimize-car.mjs`) |
| 2026 Redbull RB22 | `public/assets/cars/red-bull.glb` | [Sketchfab](https://sketchfab.com/3d-models/2026-redbull-rb22-0a3d24a58e0549d591a5a48c22eec383) | Dave Love ([Tyler_Dave](https://sketchfab.com/Tyler_Dave)) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem |
| 2026 Audi R26 | `public/assets/cars/audi.glb` | [Sketchfab](https://sketchfab.com/3d-models/2026-audi-r26-32bf228264b047669b100b0f1b8769ac) | Dave Love ([Tyler_Dave](https://sketchfab.com/Tyler_Dave)) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem |
| 2026 Ferrari SF-26 | `public/assets/cars/ferrari.glb` | [Sketchfab](https://sketchfab.com/3d-models/2026-ferrari-sf-26-e5ca6cecdc42449283f4bed27360f2a7) | Dave Love ([Tyler_Dave](https://sketchfab.com/Tyler_Dave)) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem |

Mentions requises par la licence :

- This work is based on "2026 Mercedes W17" (https://sketchfab.com/3d-models/2026-mercedes-w17-b806f1e70aa343219e7158169549b97b) by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "2026 Redbull RB22" (https://sketchfab.com/3d-models/2026-redbull-rb22-0a3d24a58e0549d591a5a48c22eec383) by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "2026 Audi R26" (https://sketchfab.com/3d-models/2026-audi-r26-32bf228264b047669b100b0f1b8769ac) by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "2026 Ferrari SF-26" (https://sketchfab.com/3d-models/2026-ferrari-sf-26-e5ca6cecdc42449283f4bed27360f2a7) by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

**Modifications apportées :** fusion et soudure des maillages, simplification (≈ −45 % de triangles, erreur max. 0,04 %), compression meshopt, textures redimensionnées à 2048 px max. et réencodées en WebP. La W17, filmée en gros plan à l'acte I, garde des textures 4096 px et une simplification plus légère (≈ −25 %).

**Marques :** les livrées de ces modèles reproduisent des logos d'écuries et de sponsors. La licence CC-BY couvre le travail de modélisation de l'auteur, **pas les marques**, qui restent la propriété de leurs titulaires. Le projet est non officiel et non commercial ; il n'est affilié à aucun d'entre eux. Ces logos sont conservés à la demande du porteur du projet (décision du 11 décembre 2026), contrairement aux panneaux du circuit.

## Circuit

| Asset | Fichier | Source | Auteur | Licence | Modifications |
|---|---|---|---|---|---|
| Circuit de Spa-Francorchamps 2022 layout | `public/assets/circuit/` (7 zones `.gltf` + `.bin`, textures partagées) | [Sketchfab](https://sketchfab.com/3d-models/circuit-de-spa-francorchamps-2022-layout-ac681fbf548144498c130c3aa0adeb54) | Dave Love ([Tyler_Dave](https://sketchfab.com/Tyler_Dave)) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | Zones découpées et optimisées (`scripts/extract-circuit.mjs`) |
| Données du tour (ligne médiane, bords, trajectoire) | `src/scenes/race/data/spa-track.json` | Même modèle | Dave Love | CC-BY 4.0 | Mesurées sur la géométrie du modèle (`scripts/extract-track.mjs`) |

Mention requise par la licence :

- This work is based on "Circuit de Spa-Francorchamps 2022 layout" (https://sketchfab.com/3d-models/circuit-de-spa-francorchamps-2022-layout-ac681fbf548144498c130c3aa0adeb54) by Dave Love SketchFab (https://sketchfab.com/Tyler_Dave) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

**Modifications apportées :** seules sept zones du tour sont conservées : la ligne droite des stands (≈ 430 m autour de la grille), La Source, Eau Rouge – Raidillon, Kemmel, Les Combes, Blanchimont et le Bus Stop. Le modèle est recentré sur la grille et tourné dans le sens de la course. Les décors lointains sont retirés (arbres d'horizon, eau, extérieurs). Les maillages sont fusionnés, soudés et simplifiés (≈ 1,19 M → 630 000 triangles pour les sept zones). Les textures sont réduites à 1024 px, réencodées en WebP et partagées entre les zones ; la compression est en meshopt. Dans la scène, la rugosité des métaux très brillants est relevée et le feuillage passe en transparence découpée. Le fichier source complet (155 Mo) n'est pas versionné.

**Données du tour :** la ligne médiane, la largeur jusqu'aux lignes blanches, les hauteurs (dévers compris) et la trajectoire de course sont mesurées sur ce même modèle, sans en reprendre la géométrie : la trajectoire suit le milieu de la gomme déposée sur la piste (décalque `groove1` de l'auteur).

**Marques :** les panneaux publicitaires du modèle portaient des marques de sponsors (carburant, boissons, pneus, transport, radios, jeu vidéo, équipementier, un autre circuit). Ils sont repeints en panneaux neutres de la même couleur (`scripts/neutralize-textures.mjs`, appliqué aussi à chaque extraction). Le nom et les panneaux du circuit lui-même restent : ils situent la scène. La licence CC-BY couvre le travail de modélisation de l'auteur, **pas ces marques**. Les feux de départ visibles à l'acte II et le drapeau à damier de l'acte VII sont des géométries du projet.

## Code et autres assets

| Asset | Source | Licence |
|---|---|---|
| APEX-26 (voiture procédurale de repli) | Projet | Propriété du projet |
| Archivo, JetBrains Mono | Fontsource | SIL OFL 1.1 |
| Son des moteurs : boucles `public/assets/audio/v6-monza-a.wav` et `v6-monza-b.wav` | [« Monza track side.wav »](https://freesound.org/people/wandererscapes/sounds/410894/), par wandererscapes (Freesound), Grand Prix d'Italie 2014 | CC0 1.0 (domaine public) ; découpé, filtré, niveau égalisé et bouclé par le projet |
| Son (box, turbo, moteur électrique, pneus, foule, feux de départ) | Synthèse Web Audio du projet (`src/audio/`) | Propriété du projet |
