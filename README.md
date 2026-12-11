# LIGHTS OUT

Film interactif en sept actes, piloté par le scroll, autour de la saison 2026 de Formule 1.

> Projet personnel de portfolio. **Non officiel** : il n'est affilié ni à Formula 1, ni à la FIA, ni à aucune écurie.
> Les noms d'écuries, de voitures et de pilotes sont des marques ou des noms appartenant à leurs titulaires ; ils sont cités à titre informatif.

## Lancer en local

Node.js 22.12 ou plus récent (voir `.nvmrc`). Avec une version plus ancienne, `npm install` échoue volontairement.

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:5173. Paramètre `?quality=low|medium|high` pour forcer un niveau de qualité.
En développement, `?cam=px,py,pz,tx,ty,tz[,fov]` fixe la caméra sur un point de vue (inspection d'un décor).

Validation complète : `npm run check` (typecheck, lint, tests, build).

**Son** : coupé à l'arrivée. Le bouton « Activer le son » en haut de l'écran (ou la touche M) l'active et le coupe. Les moteurs sont de vrais enregistrements d'une F1 V6 turbo hybride (Monza 2014, domaine public), lus à la vitesse du régime de chaque voiture ; le reste est synthétisé dans le navigateur : ambiance du box (pistolets pneumatiques, compresseur, radio, voix de l'équipe, voiture sur le limiteur dans la pit lane), turbo, moteur électrique, pneus, vibreurs, vent, foule et feux de départ. Quand le scroll s'arrête, l'image se fige et le son s'étouffe.

## État

Phase 1 — Recherche : [docs/01-research.md](docs/01-research.md) · [docs/asset-inventory.md](docs/asset-inventory.md) · [docs/02-architecture.md](docs/02-architecture.md)

Phase 2 — Direction artistique : [docs/03-art-direction.md](docs/03-art-direction.md)

Phase 3 — Prototype : acte I jouable dans un box d'écurie animé (équipe au travail, écrans de télémétrie en direct, équipements, pit lane de nuit), caméra pilotée par le scroll, HUD façon retransmission, chapitres en bas d'écran.

Phase 4 — Acte II : la grille de départ de Spa-Francorchamps au crépuscule, huit voitures dans leurs emplacements, les cinq feux pilotés par le scroll (synchronisés avec le HUD), puis l'extinction des feux et le départ.

Phase 5 — Actes III à VII : la course, sur sept zones du vrai tracé.

- **III, Lights Out** : départ et premier virage.
- **IV, The Battle** : Eau Rouge et Kemmel.
- **V, The Overtake** : en Overtake Mode, aux Combes.
- **VI, The Final Lap** : Blanchimont et le Bus Stop.
- **VII, The Finish** : recharge, drapeau à damier, carton de fin.

Les voitures sont animées par un simulateur déterministe : puissance 2026, aspiration, freinage, voitures qui ne se touchent pas. Le scroll pilote le temps de la course, et la caméra enchaîne des plans façon retransmission. La course est imaginaire ; les faits techniques des légendes sont sourcés dans [docs/01-research.md](docs/01-research.md).

Suivi (demandes en cours, défauts connus) : [docs/suivi.md](docs/suivi.md)

Crédits et licences des assets : [CREDITS.md](CREDITS.md)
