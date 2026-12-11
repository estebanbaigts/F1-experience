# LIGHTS OUT

Film interactif en trois actes autour de la saison 2026 de Formule 1 : on explore le box à la souris, on lance soi-même les feux de départ, puis un tour complet de Spa-Francorchamps se joue en temps réel. La grille, les écarts et le scénario de la course sont tirés au hasard à chaque visite.

> Projet personnel de portfolio. **Non officiel** : il n'est affilié ni à Formula 1, ni à la FIA, ni à aucune écurie.
> Les noms d'écuries, de voitures et de pilotes sont des marques ou des noms appartenant à leurs titulaires ; ils sont cités à titre informatif.

**En ligne : https://estebanbaigts.github.io/F1-experience/** (publié par GitHub Pages à chaque push sur `main`, voir `.github/workflows/deploy.yml`).

## Lancer en local

Node.js 22.12 ou plus récent (voir `.nvmrc`). Avec une version plus ancienne, `npm install` échoue volontairement.

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:5173. Paramètre `?quality=low|medium|high` pour forcer un niveau de qualité, `?course=<nombre>` pour rejouer une course tirée (même grille, même déroulé).
En développement, `?cam=px,py,pz,tx,ty,tz[,fov]` fixe la caméra sur un point de vue (inspection d'un décor).

Validation complète : `npm run check` (typecheck, lint, tests, build).

## Commandes

| Moment | Action |
|---|---|
| Box (acte I) | Glisser pour tourner autour de la voiture, molette ou pincement pour zoomer. Les points numérotés posés sur la voiture (ou les repères du bandeau de chapitres) amènent la caméra sur une pièce : aileron avant, roues, gabarit, cockpit, aileron arrière. Tourner à nouveau ramène la vue d'ensemble. « Rejoindre la grille » éteint le box et part sur la grille. |
| Grille (acte II) | « Allumer les feux » (ou Espace) : les cinq feux s'allument, un par seconde. Une fois les cinq allumés, « Extinction des feux » (ou Espace) donne le départ, au moment que vous choisissez. |
| Course (acte III) | Un tour complet, du départ au drapeau, sans coupure. Espace : pause ; les repères du bandeau sautent à un virage. À l'arrivée : « Nouvelle course » (nouveau tirage), « Revoir celle-ci » ou « Changer de voiture ». |
| Voiture suivie | Le classement en haut à gauche liste les voitures en piste avec leur écart : un clic sur une ligne (ou les touches 1 à 9, par position) suit cette voiture, et le HUD affiche sa vitesse. |
| Caméra | En haut à droite (ou touche C pour passer à la suivante) : Réalisation (les plans du film), Poursuite (derrière la voiture suivie), Embarquée (au-dessus du cockpit), Bord de piste (caméras fixes qui se relaient le long du circuit, au zoom), Libre (glisser pour tourner autour de la voiture, molette pour la distance). Sur téléphone, un seul bouton passe d'une caméra à l'autre. |
| Partout | Le bandeau en bas ouvre n'importe quel acte ; M coupe ou active le son. |

**Son** : coupé à l'arrivée. Le bouton « Activer le son » en haut de l'écran (ou la touche M) l'active et le coupe. Les moteurs sont de vrais enregistrements d'une F1 V6 turbo hybride (Monza 2014, domaine public), lus à la vitesse du régime de chaque voiture ; le reste est synthétisé dans le navigateur : ambiance du box (pistolets pneumatiques, compresseur, radio, voix de l'équipe, voiture sur le limiteur dans la pit lane), turbo, moteur électrique, pneus, vibreurs, vent, foule et feux de départ. En pause, l'image se fige et le son s'étouffe.

## État

Phase 1 — Recherche : [docs/01-research.md](docs/01-research.md) · [docs/asset-inventory.md](docs/asset-inventory.md) · [docs/02-architecture.md](docs/02-architecture.md)

Phase 2 — Direction artistique : [docs/03-art-direction.md](docs/03-art-direction.md)

Phase 3 — Prototype : acte I jouable dans un box d'écurie animé (équipe au travail, écrans de télémétrie en direct, équipements, pit lane de nuit), HUD façon retransmission, chapitres en bas d'écran.

Phase 4 — Acte II : la grille de départ de Spa-Francorchamps au crépuscule, huit voitures dans leurs emplacements, les cinq feux (synchronisés avec le HUD), puis l'extinction des feux et le départ.

Phase 5 — La course, sur le vrai tracé de Spa-Francorchamps (dix zones extraites du modèle du circuit).

Les voitures sont animées par un simulateur déterministe : puissance 2026, aspiration, freinage, dépassements, Overtake Mode dans ses zones, voitures qui ne se touchent pas. La caméra enchaîne des plans façon retransmission ; les roues tournent, les feux arrière clignotent pendant la recharge et le fond plat fait des étincelles au fond d'Eau Rouge.

Phase 6 — Interaction : le défilement de la page est remplacé par une horloge du film et par les actions du visiteur (box libre, feux de départ lancés par le visiteur, course en temps réel, pause, navigation par chapitres). La course est imaginaire ; les faits techniques des légendes sont sourcés dans [docs/01-research.md](docs/01-research.md).

Phase 7 — Un tour, tiré au hasard : les cinq actes de course, qui s'arrêtaient et repartaient, sont remplacés par un seul tour continu. À chaque visite, l'ordre de la grille (deux Ferrari, deux Red Bull, deux Mercedes, deux Audi), le rythme de chaque voiture, les temps de réaction au départ et la réalisation (choix des plans) sont tirés au hasard : la voiture de tête et le vainqueur changent d'une course à l'autre.

Performances (processeur graphique, processeur, FPS, téléphone) : [docs/perf.md](docs/perf.md)

Suivi (demandes en cours, défauts connus) : [docs/suivi.md](docs/suivi.md)

Crédits et licences des assets : [CREDITS.md](CREDITS.md)
