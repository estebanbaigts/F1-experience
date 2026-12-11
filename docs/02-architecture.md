# LIGHTS OUT — Architecture proposée

## Stack

| Choix | Pourquoi | Alternative écartée |
|---|---|---|
| **Vite + React 19 + TypeScript strict** | DX rapide, interface (UI) en composants, typage | Next.js : le SSR n'apporte rien à une expérience WebGL |
| **Three.js via React Three Fiber** | Cycle de vie et dispose automatiques des objets, `Suspense` pour charger les actes à la demande, scènes isolées en composants | Three.js « nu » : plus de code d'orchestration et de nettoyage à écrire à la main |
| **@react-three/drei** (imports ciblés) | `useGLTF`, `useKTX2`, `Environment`, `PerformanceMonitor` | — |
| **@react-three/postprocessing** | Bloom, blur directionnel, vignette, grain, aberration chromatique : un seul pass fusionné | Passes EffectComposer à la main |
| **GSAP + ScrollTrigger** | Timeline maîtresse pilotée par le scroll, `scrub`, labels par acte. GSAP est gratuit (plugins compris) depuis 2025 | Lenis : à ajouter seulement si le scroll natif ne suffit pas |
| **Web Audio API native** | Moteur synthétisé, mixage par bus, aucune dépendance | Howler : inutile ici |
| **Vitest + Playwright** | Tests unitaires (timeline, maths des trajectoires) + tests E2E et captures d'écran | — |
| **gltf-transform (dev)** | Compression Meshopt + KTX2 des modèles | — |
| **ESLint + Prettier** | Qualité du code | — |

Pas de gestionnaire d'état global : un petit store maison (`useSyncExternalStore`) suffit pour la progression, l'acte en cours, le son et le niveau de qualité.

## Principe central : « le Directeur »

> **Révision du 11 décembre 2026** : le scroll ne pilote plus le film. Il ralentissait la course et empêchait de regarder où l'on voulait. Le Directeur suit désormais une **horloge du film** (`src/director/film.ts`) : chaque acte a son temps propre, qui avance en temps réel sauf en pause. Les actions du visiteur font avancer l'histoire : visite libre du box (`camera-controls`, murs du box comme butées), feux de départ allumés puis éteints par le visiteur (`src/director/startSequence.ts`), course jouée en temps réel et enchaînement automatique des actes. Pendant la course, le visiteur choisit la voiture suivie (classement cliquable) et la caméra (`src/scenes/race/raceView.ts`) : plans de la réalisation, poursuite, embarquée, caméras fixes de bord de piste ou orbite libre autour de la voiture. Le schéma ci-dessous décrit le plan d'origine.

> **Révision du 11 décembre 2026, soir** : les cinq actes de course (III à VII), qui s'arrêtaient et repartaient, deviennent un seul acte : un tour complet de Spa (`src/scenes/race/lap.ts`). Le film compte trois actes : box, grille, tour. Le tirage de la course (`src/scenes/race/draw.ts`) part d'une graine (aléatoire, ou `?course=<nombre>`) : ordre de la grille, puissance et rythme de chaque voiture, temps de réaction. Le simulateur (`sim.ts`) suit un scénario jusqu'à la sortie du premier virage puis fait la course seul : trajectoire, aspiration, dépassements, Overtake Mode, voitures qui ne se touchent jamais. La réalisation est tirée aussi : une suite de plans ancrés sur la position de la voiture suivie le long du tour, avec plusieurs variantes par passage. Les zones du circuit se chargent en arrière-plan et ne s'affichent qu'autour de la caméra (`src/scenes/circuit/zones.ts`).

```
scroll ──► ScrollTrigger (scrub) ──► progress ∈ [0,1]
                                         │
                                Director (timeline maîtresse)
                    ┌──────────┬────────┴────────┬──────────┐
                ActeI(t)   ActeII(t)  …       ActeVII(t)     # t local ∈ [0,1]
                    │
     ┌──────────────┼───────────────┬──────────────┐
  CameraRig     CarRig(s)        Lighting       AudioCue
 (rails/plans)  (trajectoires)  (états lumière) (événements son)
```

- Un **seul `<Canvas>`** persistant. Chaque acte est un module qui déclare sa durée en « écrans de scroll », ses plans de caméra, ses assets et ses événements sonores.
- La progression du scroll est **lissée** dans la boucle `useFrame` (amortissement), ce qui évite les saccades de la molette.
- Les **ralentis** sont gérés par une courbe de remappage temps-film → temps-simulation, définie par acte.
- Un acte n'est monté que dans sa fenêtre plus une marge ; ses assets sont **préchargés pendant l'acte précédent** ; quand il sort de la fenêtre, ses ressources sont libérées (dispose).

## Arborescence

```
src/
  app/                 # point d'entrée, providers, détection des capacités
  ui/                  # interface DOM : navigation des actes, progression, son, passer/revoir
  director/            # timeline maîtresse, store de progression, remappage du temps
  scenes/
    act1-garage/       # index.tsx + config.ts + shots.ts
    act2-grid/         # grille, feux de départ, crépuscule
    circuit/           # zones du circuit chargées à la demande
    sky/               # ciel et brouillard partagés (crépuscule → nuit)
    race/              # acte III : tracé, tirage, simulateur, tour et réalisation, caméra de course
  cameras/             # CameraRig, rails sur spline, shake, FOV dynamique
  cars/                # modèle APEX-26, matériaux, livrées, roues, aéro active
  track/               # spline du circuit, asphalte, vibreurs, tribunes (instancing)
  fx/                  # post-process, shaders GLSL (vitesse, chaleur, pluie de lumière)
  audio/               # moteur synthétisé, bus, cues
  data/teams.ts        # 11 écuries : noms, châssis, pilotes, couleurs, sources
  config/quality.ts    # profils de qualité (haut / moyen / bas / mobile)
  lib/                 # maths, dispose, utilitaires
public/assets/         # GLB/KTX2 compressés uniquement
docs/                  # recherche, DA, architecture, crédits
```

## Performance et fiabilité

- **Profils de qualité** choisis selon le GPU (`WEBGL_debug_renderer_info` + benchmark d'une seconde) et ajustés en continu par `PerformanceMonitor` : DPR, ombres, effets, nombre de voitures.
- **Connexion lente** (`navigator.connection.effectiveType`) → assets basse définition, préchargement réduit.
- **Pas de WebGL** → version « storyboard » : images fixes rendues par nos soins + texte, même narration.
- **`prefers-reduced-motion`** → pas de tremblement ni de blur, transitions en fondu, caméras adoucies.
- **Mobile** → plans recadrés en portrait, scènes allégées ; la scène prend les gestes (glisser, pincer), la page ne défile pas.
- Le bandeau de chapitres ouvre n'importe quel acte ; à l'arrivée, « Nouvelle course », « Revoir celle-ci » et « Changer de voiture » relancent le film.

## Validation (scripts npm)

`typecheck` · `lint` · `test` (Vitest) · `build` · `e2e` (Playwright : chargement, navigation entre actes, fallback sans WebGL, reduced motion, viewport mobile) · `size` (budget de bundle et d'assets).
