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

**Modifications apportées :** le tour est découpé en dix zones : la ligne droite des stands (≈ 430 m autour de la grille), La Source, Eau Rouge – Raidillon, Kemmel, Les Combes, Rivage, Pouhon, Stavelot, Blanchimont et le Bus Stop. Le modèle est recentré sur la grille et tourné dans le sens de la course. Les décors lointains sont retirés (arbres d'horizon, eau, extérieurs). Les maillages sont fusionnés, soudés et simplifiés (≈ 1,19 M → 980 000 triangles pour les dix zones). Les textures sont réduites à 1024 px, réencodées en WebP et partagées entre les zones ; la compression est en meshopt. Dans la scène, la rugosité des métaux très brillants est relevée et le feuillage passe en transparence découpée. Le fichier source complet (155 Mo) n'est pas versionné.

**Données du tour :** la ligne médiane, la largeur jusqu'aux lignes blanches, les hauteurs (dévers compris) et la trajectoire de course sont mesurées sur ce même modèle, sans en reprendre la géométrie : la trajectoire suit le milieu de la gomme déposée sur la piste (décalque `groove1` de l'auteur).

**Marques :** les panneaux publicitaires du modèle portaient des marques de sponsors (carburant, boissons, pneus, transport, radios, jeu vidéo, équipementier, un autre circuit). Ils sont repeints en panneaux neutres de la même couleur (`scripts/neutralize-textures.mjs`, appliqué aussi à chaque extraction). Le nom et les panneaux du circuit lui-même restent : ils situent la scène. La licence CC-BY couvre le travail de modélisation de l'auteur, **pas ces marques**. Les feux de départ de la grille et le drapeau à damier de l'arrivée sont des géométries du projet.

## Équipe du box (acte I)

| Asset | Fichier | Source | Auteur | Licence | Modifications |
|---|---|---|---|---|---|
| Eric Rigged 001 - Rigged 3D Business Man | `public/assets/crew/eric.glb` | [Sketchfab](https://sketchfab.com/3d-models/eric-rigged-001-rigged-3d-business-man-a46bc9f67aaa415bb4f3241eef900e7f) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | Allégé et habillé en tenue d'équipe (`scripts/optimize-crew.mjs`) |
| Carla Rigged 001 - Rigged 3D Business Women | `public/assets/crew/carla.glb` | [Sketchfab](https://sketchfab.com/3d-models/carla-rigged-001-rigged-3d-business-women-acf520f450d14dd799f98a6fede3edf5) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem |
| Claudia Rigged 002 - 3D Rigged Business Women | `public/assets/crew/claudia.glb` | [Sketchfab](https://sketchfab.com/3d-models/claudia-rigged-002-3d-rigged-business-women-c659bd0accab47c6bbe390cf822a2b92) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem |
| Nathan Animated 003 - Walking 3D Man | `public/assets/crew/nathan.glb` | [Sketchfab](https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem, animation retirée |
| Sophia Animated 003 - Animated 3D Woman | `public/assets/crew/sophia.glb` | [Sketchfab](https://sketchfab.com/3d-models/sophia-animated-003-animated-3d-woman-dc448c3be0e74f96a55fb475a13433cf) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem, animation retirée |
| Manuel Animated 001 - 3D Dancing Man | `public/assets/crew/manuel.glb` | [Sketchfab](https://sketchfab.com/3d-models/manuel-animated-001-3d-dancing-man-e65e0fef4e0743868c8d5bff36d61116) | [Renderpeople](https://sketchfab.com/renderpeople) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | idem, animation retirée |

Mentions requises par la licence :

- This work is based on "Eric Rigged 001 - Rigged 3D Business Man" (https://sketchfab.com/3d-models/eric-rigged-001-rigged-3d-business-man-a46bc9f67aaa415bb4f3241eef900e7f) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Carla Rigged 001 - Rigged 3D Business Women" (https://sketchfab.com/3d-models/carla-rigged-001-rigged-3d-business-women-acf520f450d14dd799f98a6fede3edf5) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Claudia Rigged 002 - 3D Rigged Business Women" (https://sketchfab.com/3d-models/claudia-rigged-002-3d-rigged-business-women-c659bd0accab47c6bbe390cf822a2b92) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Nathan Animated 003 - Walking 3D Man" (https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Sophia Animated 003 - Animated 3D Woman" (https://sketchfab.com/3d-models/sophia-animated-003-animated-3d-woman-dc448c3be0e74f96a55fb475a13433cf) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Manuel Animated 001 - 3D Dancing Man" (https://sketchfab.com/3d-models/manuel-animated-001-3d-dancing-man-e65e0fef4e0743868c8d5bff36d61116) by Renderpeople (https://sketchfab.com/renderpeople) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

**Modifications apportées :** les animations d'exemple sont retirées ; le squelette est remis dans sa pose de liaison et animé par le site (assis au bureau, à genoux devant une roue, accroupi aux pneus, debout, en marche). Les vêtements sont **recolorés** : le haut, le pantalon et les chaussures deviennent un dégradé gris (leurs plis) que le site teinte aux couleurs de l'équipe fictive du box ; la peau, les cheveux, le visage et les mains restent tels que scannés. Maillages simplifiés (≈ −40 % de triangles, 10 000 à 14 000 par personnage), textures réduites à 1024 px (couleur) et 512 px (relief) et réencodées en WebP, compression meshopt : ≈ 2 Mo pour les six. Les fichiers sources ne sont pas versionnés. Une même personne peut jouer deux rôles (Eric et Nathan).

**Personnes :** ce sont des scans de modèles photographiés par Renderpeople, publiés par le studio lui-même sous CC-BY 4.0. Dans le film, ils jouent une équipe fictive ; ils ne représentent ni ne désignent aucun membre réel d'une écurie de Formule 1.

## Accessoires du box (acte I)

| Asset | Fichier | Source | Auteur | Licence | Modifications |
|---|---|---|---|---|---|
| Roue de rechange (jante, pneu, moyeu) | `public/assets/box/wheel.glb` | [F1 TYRES PACK 2022 - HARD - MEDIUM - SOFT](https://sketchfab.com/3d-models/f1-tyres-pack-2022-hard-medium-soft-307a0557dde44cf1a7f6f2d1958c383d), repris dans [F1 Pit Garage - Free Scene](https://sketchfab.com/3d-models/f1-pit-garage-free-scene-4fc3fcbab7bc45f688c69914e2ff2fdf) | [zordew](https://sketchfab.com/zordewgfx) (roue), [xabokhlo](https://sketchfab.com/xabokhlo) (scène) | [CC-BY 4.0](http://creativecommons.org/licenses/by/4.0/) | Extraite et allégée (`scripts/extract-wheel.mjs`), marquage du fabricant effacé |

Mentions requises par la licence :

- This work is based on "F1 TYRES PACK 2022 - HARD - MEDIUM - SOFT" (https://sketchfab.com/3d-models/f1-tyres-pack-2022-hard-medium-soft-307a0557dde44cf1a7f6f2d1958c383d) by zordew (https://sketchfab.com/zordewgfx) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "F1 Pit Garage - Free Scene" (https://sketchfab.com/3d-models/f1-pit-garage-free-scene-4fc3fcbab7bc45f688c69914e2ff2fdf) by xabokhlo (https://sketchfab.com/xabokhlo) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

**Modifications apportées :** une seule roue est gardée sur les neuf de la scène, sans son frein ni son écrou ; le reste de la scène n'est pas utilisé. Maillage simplifié par pièce (≈ 40 500 → 9 400 triangles), textures réduites à 512 px et réencodées en WebP, compression meshopt (89 ko). Les cartes de relief et de rugosité du pneu, uniformes, sont remplacées par des valeurs fixes. Le site empile cette roue en deux piles (4 et 3) au fond du box. Le fichier source (77 Mo) n'est pas versionné.

**Marques :** le flanc du pneu portait le marquage « PIRELLI » et « P ZERO », dans sa texture de couleur et dans sa texture de brillance. Il est effacé : chaque flanc garde une bande jaune continue, la couleur du mélange medium, sans aucun nom.

## Code et autres assets

| Asset | Source | Licence |
|---|---|---|
| APEX-26 (voiture procédurale de repli) | Projet | Propriété du projet |
| Archivo, JetBrains Mono | Fontsource | SIL OFL 1.1 |
| Son des moteurs : boucles `public/assets/audio/v6-monza-a.wav` et `v6-monza-b.wav` | [« Monza track side.wav »](https://freesound.org/people/wandererscapes/sounds/410894/), par wandererscapes (Freesound), Grand Prix d'Italie 2014 | CC0 1.0 (domaine public) ; découpé, filtré, niveau égalisé et bouclé par le projet |
| Son (box, turbo, moteur électrique, pneus, foule, feux de départ) | Synthèse Web Audio du projet (`src/audio/`) | Propriété du projet |
