# Performances : processeur graphique, processeur, FPS et téléphone

Évaluation du 11 décembre 2026, sur le site construit (`vite build`), course `?course=4242`.

## Méthode et limites

- Le navigateur de contrôle (Chromium sans écran) n'a **pas de vraie carte graphique** : il dessine avec SwiftShader, un rendu logiciel. Les FPS mesurés ici (2 à 4 images par seconde) ne disent rien d'un vrai appareil et ne sont pas retenus.
- Ce qui ne dépend pas de la machine est mesuré exactement, en interceptant les appels WebGL de la page (sans toucher au code du site) : **appels de dessin par image, triangles par image, mémoire vidéo des textures** (largeur × hauteur × 4 octets, × 1,33 avec les mipmaps), et le **temps processeur de la boucle de rendu** (temps passé dans chaque `requestAnimationFrame`).
- Téléphone : iPhone 13 émulé par Playwright (écran 390 × 664 points, densité 3, écran tactile). Le site y choisit de lui-même la qualité basse.
- Les FPS réels restent à relever sur un Mac et un téléphone. Le site affiche déjà une baisse automatique de la résolution quand les images ralentissent (`PerformanceMonitor`).

## Ce qui a été trouvé et corrigé

**Mémoire vidéo des voitures.** Les quatre modèles gardaient des livrées en 2048 px, et la Mercedes en 4096 px (elle était filmée de près au box). Une fois décodées, leurs textures occupaient **≈ 1,2 Go** de mémoire vidéo : 516 Mo pour la Mercedes, 253 Mo pour l'Audi, 229 Mo pour la Ferrari, 196 Mo pour la Red Bull. Sur la grille, où les quatre modèles sont là, la page atteignait 1,3 Go de textures : de quoi faire recharger ou planter la page sur un iPhone. Les textures des voitures sont maintenant plafonnées à 1024 px (`scripts/cap-car-textures.mjs`). Contrôle visuel sur les plans les plus serrés du box (aileron avant de la Mercedes, cockpit de la Ferrari) : les logos et les détails restent nets.

**Textures du circuit en double.** Les dix zones du circuit partagent les mêmes fichiers d'images, mais chaque fichier glTF fabriquait ses propres textures : chaque zone renvoyait ses copies vers la mémoire vidéo. Les zones partagent maintenant une seule texture par image (`src/scenes/circuit/Circuit.tsx`).

| Mémoire vidéo des textures (téléphone) | Avant | Après |
|---|---|---|
| Box | 567 Mo | 130 Mo |
| Grille | 1 289 Mo | 393 Mo |
| Départ de la course, toutes les zones chargées | ≈ 1 600 Mo (estimé) | 415 Mo |
| Téléchargement des quatre voitures | 24,7 Mo | 16,3 Mo |

**Classement sur téléphone.** Il couvrait un tiers de l'écran : il ne garde plus que les trois premiers et la voiture suivie, et son en-tête l'ouvre en entier.

**Netteté sur téléphone.** En qualité basse, la résolution était plafonnée à 1 pixel par point : sur un écran de densité 3, l'image était nettement pixelisée. Le plafond passe à 1,5 ; si les images ralentissent, le site redescend seul jusqu'à 1.

## Mesures (après correction)

| Moment | Appels de dessin / image | Triangles / image | Processeur, boucle de rendu |
|---|---|---|---|
| Box | ≈ 115 | ≈ 0,56 M (max. 0,71 M) | 7 ms en moyenne, 12 ms au pire |
| Grille | ≈ 345 | ≈ 1,48 M | 6 à 9 ms en moyenne, 25 ms au pire |
| Course, départ | ≈ 310 | ≈ 1,09 M | 8 ms en moyenne, 23 à 29 ms au pire |
| Course, Kemmel | ≈ 335 | ≈ 1,32 M | 7 ms en moyenne, 12 ms au pire |
| Course, milieu du tour | ≈ 225 | ≈ 1,0 M | 5 ms en moyenne, 9 ms au pire |

Mesures sur iPhone 13 émulé, qualité basse choisie par le site.

Téléchargement : 630 ko de JavaScript compressé, puis les assets au fil du film (45 Mo en tout : circuit 27 Mo, voitures 16 Mo, équipe du box 2 Mo, son 0,3 Mo). Le box s'affiche avec sa seule voiture ; les autres voitures et la grille se chargent pendant la visite du box, le reste du circuit pendant le départ.

## Lecture

- **Mémoire vidéo** : ≈ 415 Mo de textures pendant la course, surtout les voitures (≈ 54 textures de 1024 px). Acceptable pour un téléphone récent ; c'était le principal risque (≈ 1,6 Go avant), il est traité.
- **Triangles** : la grille et la course dessinent ≈ 1,5 M de triangles, surtout les huit voitures (143 000 à 206 000 chacune, chaque modèle étant dessiné deux fois). C'est supportable pour un téléphone récent, lourd pour un téléphone d'entrée de gamme.
- **Processeur** : 7 à 9 ms par image en moyenne pour la boucle de rendu sur la machine de contrôle (simulation, caméra, son et soumission des appels WebGL), ce qui laisse de la marge sous les 16,7 ms d'une image à 60 FPS. Les pointes (25 ms) arrivent au chargement des zones du circuit.
- **Appels de dessin** : ≈ 350 par image, raisonnable pour WebGL 2.

## Pistes suivantes

1. Voitures de loin en version allégée (niveau de détail) : un modèle à ≈ 25 % des triangles pour les voitures à plus de 30 m de la caméra diviserait par deux à trois les triangles de la course.
2. Textures compressées pour le processeur graphique (KTX2 / Basis) : la mémoire vidéo des textures serait divisée par 4 à 6, au prix d'un outil de conversion de plus.
3. Relever les FPS réels sur un Mac (Safari et Chrome) et sur un iPhone : `?quality=low|medium|high` force un niveau pour comparer.
