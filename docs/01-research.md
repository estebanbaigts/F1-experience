# LIGHTS OUT — Phase 1 : Recherche

> Projet personnel de portfolio. Il n'est affilié ni à Formula 1, ni à la FIA, ni à aucune écurie.
> Recherche arrêtée au 9 décembre 2026.

## 1. Saison 2026 : ce qui change visuellement

Le règlement 2026 compte beaucoup pour la mise en scène : les voitures ont des proportions nettement différentes de celles de 2022-2025.

| Paramètre | 2025 | 2026 | Conséquence pour la 3D |
|---|---|---|---|
| Empattement max. | 3600 mm | **3400 mm** | Voiture plus courte et plus ramassée |
| Largeur max. | 2000 mm | **1900 mm** | Silhouette plus étroite |
| Largeur du fond | — | −150 mm | Pontons et fond redessinés |
| Pneus avant / arrière | 305 / 405 mm | **280 / 375 mm** | Roues de 18" plus fines |
| Masse minimale | 798 kg | **768 kg** | — |
| Aéro active | DRS (aileron arrière) | **Ailerons avant ET arrière mobiles** | Des volets qui s'ouvrent en ligne droite : un geste visuel à exploiter (actes III et VI) |
| Objectifs aéro | — | −30 % d'appui, −55 % de traînée | — |

Sources : [FIA – nouvelle ère](https://api.fia.com/news/f1s-new-era-everything-you-need-know-about-how-fia-making-formula-1-more-competitive-more), [F1 – règlement aéro 2026 expliqué](https://www.formula1.com/en/latest/article/2026-regulations-explained-all-you-need-to-know-about-f1s-new-aerodynamics.7IAt0auc32UkCEFE5ypkTB), [Silverstone – règlement 2026](https://www.silverstone.co.uk/index.php/news/f1-2026-rules-and-regulations-talking-points), [Mercedes – évolution du châssis](https://www.mercedesamgf1.com/facts-and-stats-chassis-regulation-changes).
La géométrie finale doit être vérifiée dans le règlement technique de la FIA (catégorie 2182) avant de modéliser.

## 2. Les 11 écuries, leurs voitures et leurs pilotes

Voir [`asset-inventory.md`](./asset-inventory.md) pour l'inventaire complet.
Les pilotes indiqués sont ceux du début de saison. Les éventuels changements en cours de saison ne sont pas vérifiés.

## 3. Ressources visuelles et licences : le constat

### 3.1 Modèles 3D
- **Aucun modèle 3D fidèle d'une monoplace 2026 d'une écurie précise** (MCL40, SF-26, W17…) n'a été trouvé sous une licence compatible avec une publication web.
- On trouve sur Sketchfab des modèles « 2026 » génériques sous CC-BY (par exemple ceux de l'auteur *Abu Saif* et *F1 2026 concept* de Qvist_designs). Ce sont des **interprétations de fans**, pas les voitures des écuries. Les présenter comme des MCL40 ou des SF-26 serait exactement la tromperie que tu veux éviter.
- *FIA F1 2026 FOM Car* (Matt3Dcrap) est sous CC BY-NC-SA : utilisable pour un portfolio non commercial, mais avec obligation de partage à l'identique. C'est aussi un modèle générique (la maquette FIA/FOM), pas la voiture d'une écurie.
- Des places de marché payantes (TurboSquid, CGTrader) vendent parfois des modèles d'écuries sous licence « éditoriale ». **Non vérifié** : à contrôler modèle par modèle. Une licence éditoriale ne couvre généralement pas un usage interactif ou promotionnel.

### 3.2 Photos et vidéos
- Les images de formula1.com, Getty Images, LAT et Motorsport Images sont **éditoriales et protégées**. Leur réutilisation demande une licence payante.
- Wikimedia Commons ne contient pas, à ma connaissance, de catégorie exploitable de photos libres des voitures 2026.
- Les kits presse des écuries sont réservés aux médias et à un usage éditorial. Un site de portfolio n'est pas un média.

### 3.3 Marques, livrées et sponsors
- Les logos d'écuries, les logos de sponsors (Oracle, Visa, Revolut, Atlassian, BWT…) et les marques F1/FIA sont des marques déposées. Les lignes directrices F1 tolèrent l'usage **des mots** pour informer, pas des logos pour habiller une création ([F1 – Guidelines](https://www.formula1.com/en/toolbar/guidelines.html)).
- Reproduire des livrées complètes avec sponsors sur un modèle 3D fait maison revient à afficher ces marques sans autorisation. C'est **le point de risque principal** du projet, même pour un portfolio non commercial.

### 3.4 Son
- Aucun enregistrement embarqué officiel n'est utilisable librement.
- Solution proposée : **un moteur sonore synthétisé en Web Audio** (harmoniques pilotées par le régime + bruit filtré + couches d'ambiance). Aucune contrainte de licence, une réactivité parfaite au scroll, et un vrai argument technique pour le portfolio. Les ambiances de foule pourront venir de bibliothèques CC0 (Freesound), avec une licence vérifiée fichier par fichier.

## 4. Conclusion sur les voitures : ce qui est possible honnêtement

| Option | Fidélité | Risque juridique | Coût |
|---|---|---|---|
| **A. Modèle maison, géométrie conforme au règlement 2026, « études de livrée » aux couleurs des écuries, sans logos de sponsors** | Proportions 2026 exactes, identité chromatique reconnaissable, forme de carrosserie interprétée | Faible | Temps de modélisation |
| B. Même modèle + logos et sponsors réels | Visuellement la plus proche | **Élevé** (marques de tiers) | — |
| C. Modèles payants sous licence éditoriale | Bonne si le modèle est bon | Moyen : la licence doit couvrir l'usage web interactif | 50–400 € par voiture, à vérifier |
| D. Photos ou vidéos sous licence (Getty, Motorsport Images) | Réelle | Faible si la licence est achetée | Élevé, et peu compatible avec la 3D temps réel |

**Recommandation : A.** Le site affichera clairement « interprétation » / « livery study » et nommera les voitures de façon factuelle (« inspirée de la livrée McLaren MCL40 »). La carrosserie propre à chaque écurie ne peut pas être reproduite fidèlement sans plans : seules les **proportions réglementaires** et les **schémas de couleurs** seront exacts. **Ta validation est nécessaire avant la phase 2** (voir la question en fin de rapport).

## 5. Références de réalisation (analyse, pas de reprise)

- **Retransmission TV F1** : grammaire des plans (caméra de bord de piste en panoramique, T-cam au-dessus de l'arceau, caméra embarquée, caméra au ras des roues, drone sur un virage). On reprend cette *grammaire*, sans habillage graphique FOM.
- ***Le Mans 66* / *Rush*** : contre-plongées très basses, vibrations, cut sur les mains, ralenti au freinage, son qui se coupe avant l'impact.
- **Films publicitaires automobiles de nuit** : light-painting, éclairage par bandes (softbox linéaires) qui glisse sur la carrosserie : c'est la base de l'acte I.
- **Expériences WebGL au scroll** (sites de lancement de produits, studios créatifs) : une seule scène persistante dont la caméra suit une spline pilotée par le scroll, avec des passages de témoin entre « plans » plutôt que des pages successives.

## 6. Faisabilité technique

| Besoin | Approche | Faisabilité |
|---|---|---|
| Voiture photoréaliste | PBR (MeshPhysicalMaterial avec clearcoat pour le vernis et la fibre de carbone), environnement HDRI de nuit, lumières rectangulaires (RectAreaLight) pour les bandes du garage | ✅ |
| Ombres de contact | Ombres précalculées (baked AO) sous la voiture + ContactShadows | ✅ |
| Motion blur | Blur radial / directionnel en post-process, piloté par la vitesse de caméra (vrai flou par vecteurs de vitesse trop coûteux) | ✅ approximatif mais crédible |
| Sensation de vitesse | FOV dynamique, tremblement de caméra procédural, défilement des textures de piste, particules, blur | ✅ |
| Ralenti | Découplage entre le « temps du film » (scroll) et le temps de simulation : le scroll avance une timeline dont la vitesse locale varie | ✅ |
| Bataille et dépassement | Trajectoires sur des splines de piste ; paramètre de position de chaque voiture = fonction(progression) ; caméras sur des rails | ✅ cœur du projet |
| Tribunes, public | Instancing (InstancedMesh) + imposteurs | ✅ |
| 11 voitures sur la grille | Une seule géométrie, 11 matériaux de livrée (atlas), instancing | ✅ |
| Son réactif | Web Audio : oscillateurs + bruit + convolution, régime lié à la vitesse | ✅ |

## 7. Risques de performance

1. **Fillrate du post-processing** sur écrans Retina / 4K → plafonner le DPR (1,5 sur desktop, 1–1,25 sur mobile) et réduire la résolution de certains effets.
2. **Mémoire GPU des textures** → KTX2 (Basis) obligatoire, atlas de livrées, mipmaps.
3. **Nombre de draw calls** sur la grille et dans les tribunes → instancing, fusion des géométries statiques.
4. **Compilation des shaders** au changement d'acte (saccades) → précompiler (`renderer.compile`) pendant le chargement de l'acte précédent.
5. **Changement d'environnement** entre actes → une seule scène, des « décors » montés et démontés avec un dispose explicite.
6. **Mobile** → expérience dédiée : pas de RectAreaLight, ombres précalculées seulement, plans recadrés en portrait, moins de voitures.
7. **Scroll jitter** sur iOS → ScrollTrigger `normalizeScroll` uniquement sur tactile, valeurs lissées dans la boucle de rendu.

## 8. Limitations à accepter dès maintenant

- Les carrosseries ne seront pas des copies fidèles des voitures des écuries (pas de données CAO publiques).
- Pas de logos de sponsors sans ton arbitrage explicite (et idéalement des autorisations).
- ~~Le circuit sera **fictif**~~ Mise à jour du 9 décembre 2026 : le porteur du projet a fourni un modèle CC-BY de Spa-Francorchamps, utilisé à l'acte II (voir [`asset-inventory.md`](./asset-inventory.md) et [`CREDITS.md`](../CREDITS.md)). Les marques visibles sur ses installations restent hors licence.
- Le son sera synthétisé, pas enregistré : crédible et réactif, mais pas un enregistrement de V6 2026.

## 9. Acte II : faits utilisés dans les légendes

| Fait | Source |
|---|---|
| Spa-Francorchamps : 7,004 km, le circuit le plus long du calendrier ; Grand Prix de Belgique 2026 au calendrier (17-19 juillet) | [F1 – circuit 2026](https://www.formula1.com/en/racing/2026/belgium/circuit), [F1 – guide du circuit](https://www.formula1.com/en/latest/article/circuit-guide-everything-you-need-to-know-about-the-circuit-de-spa-francorchamps.pC5N3J3W9LEj8REFvU6FX) |
| Onze écuries, 22 voitures ; Cadillac est la onzième | [FIA – entry list 2026](https://www.fia.com/events/fia-formula-one-world-championship/season-2026/2026-fia-formula-one-world-championship-entry) |
| MGU-K de 120 à 350 kW, V6 thermique ≈ 400 kW, suppression du MGU-H | [F1 – nouveaux moteurs](https://www.formula1.com/en/latest/article/all-you-need-to-know-about-f1s-new-power-units.14jfv7a36905uDJDdNyfQd), [Motor Sport – moteurs 2026](https://www.motorsportmagazine.com/articles/single-seaters/f1/all-the-key-aspects-changing-on-f1s-2026-engines), [Mercedes – règlement moteur](https://www.mercedesamgf1.com/facts-and-stats-power-unit-regulation-changes) |
| Carburant 100 % durable (carbone capté, déchets, biomasse non alimentaire) | [F1 – nouveaux moteurs](https://www.formula1.com/en/latest/article/all-you-need-to-know-about-f1s-new-power-units.14jfv7a36905uDJDdNyfQd) |
| Cinq feux rouges allumés un par un, à une seconde d'intervalle, puis éteints ensemble après un délai variable | [Règlement sportif 2026 (procédure de départ)](https://www.mintlify.com/TracingInsights/26Regs/sporting/race-procedures), [F1 – les départs](https://www.formula1.com/en/latest/article.rapid-decisions-driver-skills-and-intricate-procedures-why-race-starts-are.3uziERC5iPE5EYOPRmerXU.html), [Autosport – procédure des feux](https://www.autosport.com/f1/news/fia-quick-french-gp-f1-start-light-procedure-was-within-tolerances-4985533/4985533/) |

Choix de mise en scène, sans valeur documentaire : le crépuscule (les courses à Spa se disputent l'après-midi), la composition de la grille (deux voitures par modèle disponible), l'accélération au départ (≈ 1,3 g) et les temps de réaction (0,18 à 0,32 s).

## 10. Course : calibrage du profil de vitesse

| Fait | Source |
|---|---|
| Pole du Grand Prix de Belgique 2025 : 1:40.562 (Norris) ; c'est le temps visé par le rythme de qualification du modèle (`QUALI_PACE`, 1:40.6) | [FIA – Norris en pole en Belgique](https://www.fia.com/news/f1-norris-takes-belgium-pole-ahead-piastri-and-leclerc), [F1 – compte rendu des qualifications](https://www.formula1.com/en/latest/article/norris-surges-to-pole-position-in-belgium-ahead-of-piastri-and-leclerc.6QXNBCk9O1LGEklRa3UQ40) |
| Monoplace 2026 : ≈ 400 kW (V6) + 350 kW (MGU-K) | voir §9 |

Hypothèses du modèle, sans valeur documentaire : adhérence et appui calibrés sur ce temps (plafond latéral de 6 g), freinage de 1,2 g plus l'appui, vitesse de pointe de 331 km/h. Le rythme de course (`RACE_PACE`, 1:44.2) suppose le carburant à bord et des pneus usés ; ce n'est pas une mesure.
