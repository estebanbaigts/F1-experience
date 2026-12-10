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

## État

Phase 1 — Recherche : [docs/01-research.md](docs/01-research.md) · [docs/asset-inventory.md](docs/asset-inventory.md) · [docs/02-architecture.md](docs/02-architecture.md)

Phase 2 — Direction artistique : [docs/03-art-direction.md](docs/03-art-direction.md)

Phase 3 — Prototype : acte I jouable dans un box d'écurie animé (équipe au travail, écrans de télémétrie en direct, équipements, pit lane de nuit), caméra pilotée par le scroll, HUD façon retransmission, chapitres en bas d'écran.

Phase 4 — Acte II : la grille de départ de Spa-Francorchamps au crépuscule, huit voitures dans leurs emplacements, les cinq feux pilotés par le scroll (synchronisés avec le HUD), puis l'extinction des feux et le départ. Actes III à VII en production.

Crédits et licences des assets : [CREDITS.md](CREDITS.md)
