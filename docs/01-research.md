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
- **Révision du 11 décembre 2026 :** le moteur synthétisé ne ressemblait pas à une F1 actuelle. Il est remplacé par de vrais enregistrements de bord de piste, sous licence libre (voir §12).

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

## 11. Actes III à VII : faits utilisés dans les légendes

La course est imaginaire : les positions, les dépassements et l'écart à l'arrivée sont mis en scène. Les légendes n'affirment comme faits que les points ci-dessous ; les vitesses suivies de « dans notre modèle » sont des sorties du simulateur, pas des mesures.

| Fait | Source |
|---|---|
| Grand Prix de Belgique : 44 tours de 7,004 km (308 km) | [F1 – circuit 2026](https://www.formula1.com/en/racing/2026/belgium/circuit) |
| Pneus 280 / 375 mm, masse minimale 768 kg, −30 % d'appui et −55 % de traînée visés | voir §1 |
| Eau Rouge – Raidillon : jusqu'à 17 % de pente, environ 40 m de dénivelé, passé à fond | [Ferrari – Spa-Francorchamps](https://www.ferrari.com/hypercar/spa-francorchamps), [Motorsport – Eau Rouge reste à fond](https://www.motorsport.com/f1/news/eau-rouge-remains-flat-out-revamped-spa/10356968/) |
| *Corner Mode* (ailerons en position d'appui) et *Straight Mode* (ailerons avant et arrière ouverts sur les lignes droites désignées, pour tous) | [Motor Sport – les noms des modes](https://www.motorsportmagazine.com/articles/single-seaters/f1/explained-the-new-mode-names-for-active-aero-and-energy-boost-for-f1-2026/), [Silverstone – l'aéro active](https://www.silverstone.co.uk/news/active-aero-explained-f101-beginners-guide-f1s-aerodynamics-2026) |
| *Overtake Mode* : énergie électrique supplémentaire à moins d'une seconde de la voiture de devant ; il remplace le DRS | [McLaren – le règlement 2026](https://www.mclaren.com/racing/formula-1/2026/explaining-f1s-new-2026-regulations/), [Silverstone – Overtake Mode](https://www.silverstone.co.uk/index.php/news/overtake-mode-explained-f101-beginners-guide-f1s-new-overtaking-aid) |
| La puissance du MGU-K décroît à haute vitesse ; en Overtake Mode, les 350 kW restent disponibles plus longtemps (jusque vers 337–340 km/h, puis décroissance jusqu'à 355 km/h) | [PlanetF1 – Overtake Mode](https://www.planetf1.com/news/explained-how-f1-new-overtaking-mode-will-work), [The Race – les moteurs 2026](https://www.the-race.com/formula-1/f1-2026-new-power-unit-engine-rules-explained/) |
| Les feux arrière clignotent quand la voiture recharge sa batterie (le MGU-K récupère pendant que le V6 pousse) | [The Race – les feux arrière](https://www.the-race.com/formula-1/f1-2026-cars-what-flashing-rear-lights-mean/), [Motorsport – feux LED et énergie](https://www.motorsport.com/f1/news/how-rear-led-lights-can-indicate-energy-levels-on-f1-2026-cars/10802543/), [Honda – le règlement 2026](https://global.honda/en/F1/features/2026_Commentary/regulations/) |
| L'énergie récupérable par tour est plafonnée, et ce plafond a été revu en cours de saison | [F1 – ajustements du règlement 2026](https://www.formula1.com/en/latest/article/refinements-to-2026-f1-regulations-agreed-by-all-stakeholders.1xA0TRau0DvyId6R7oZjFv), [Motor Sport – les changements de mi-saison](https://www.motorsportmagazine.com/articles/single-seaters/f1/2026-f1-mid-season-rules-changes-whats-been-agreed-and-why/) |

**Points non tranchés.** Les sources divergent sur les seuils exacts de l'Overtake Mode (337, 338 ou 340 km/h) et sur la valeur du plafond d'énergie (7, 8 ou 8,5 MJ selon l'article et le circuit). Les légendes ne citent donc aucun de ces chiffres. Le texte du règlement technique de la FIA reste la référence à vérifier.

**Hypothèses du simulateur** (`src/scenes/race/sim.ts`), sans valeur documentaire :

- **Moteur** : ≈ 400 kW (V6) + 350 kW (MGU-K) pour ≈ 850 kg avec carburant.
- **MGU-K** : décroissance linéaire de 290 à 345 km/h, ou de 337 à 355 km/h en Overtake Mode.
- **Recharge** : réduit la part électrique.
- **Aspiration** : jusqu'à 15 % de traînée en moins à moins de 45 m.
- **Freinage et virages** : profil de vitesse calibré au §10.
- **Récit** : positions de départ reprises de la grille de l'acte II, puis trajectoires latérales, rythmes et moments d'Overtake Mode écrits à la main.

## 12. Son : choix de conception

Les moteurs sont de **vrais enregistrements** ; tout le reste est synthétisé en Web Audio (`src/audio/`). Rien n'est créé ni téléchargé avant que le visiteur active le son.

**Enregistrements de F1 sous licence libre (recherche du 11 décembre 2026).** Recherche sur Freesound. Il n'existe aucun enregistrement libre d'une F1 2026 : les seuls sons publiés de ces moteurs sont des teasers d'écuries, sous droits. Les moteurs 2026 restent des V6 1,6 L turbo, sans MGU-H. Selon les motoristes, le son change peu : un peu plus fort, plus de variations entre accélération et lever de pied ([Autosport](https://www.autosport.com/f1/news/why-fans-experience-of-f1-noise-is-unlikely-to-change-much-with-2026-rules/10644915/), [The Race – premier son Honda 2026](https://www.the-race.com/formula-1/first-f1-2026-engine-sound-reveal-honda/), [Motorsport.com – Audi](https://www.motorsport.com/f1/news/audi-hails-more-aggressive-engine-sound-for-f1-in-2026/10791433/)). Le plus proche disponible : des V6 turbo hybrides de 2014 à 2018.

| Enregistrement | Lieu, année | Licence | Usage |
|---|---|---|---|
| [Monza track side](https://freesound.org/people/wandererscapes/sounds/410894/) (wandererscapes) | Monza, Grand Prix d'Italie 2014 | CC0 | **Utilisé** : deux passages à régime stable, découpés en boucles sans couture (`public/assets/audio/`) |
| [MONTREAL GP PRACTICE](https://freesound.org/people/gnc1000/sounds/434048/) (gnc1000) | Montréal, essais libres 1, 2018 | CC-BY 4.0 | Repéré : une vingtaine de passages isolés, pour des passages enregistrés devant les caméras fixes |
| [Formula F1 Racing](https://freesound.org/people/monkeyman535/sounds/400130/) (monkeyman535) | Montréal, 2017 | CC-BY 4.0 | Repéré |
| Enregistrements de 2006 à 2013 (Suzuka, Melbourne, Interlagos, Shanghai) | — | CC0 ou CC-BY | **Écartés** : moteurs V8 ou V10, un autre son |
| « live formula 1 racing » (Geoff-Bremner-Audio, 2024) | — | CC-BY-NC | **Écarté** : usage non commercial seulement |

Les fichiers viennent des extraits « HQ » publics des fiches Freesound (MP3 à environ 180 kbit/s). Les fichiers d'origine, accessibles avec un compte, donneraient une meilleure qualité.

| Élément | Construction | Base factuelle ou choix |
|---|---|---|
| Moteur | Boucle enregistrée, lue plus vite ou plus lentement selon le régime (vitesse de lecture = régime ÷ régime de la boucle × Doppler) ; deux boucles réparties entre les voitures, démarrées à des points différents. Harmoniques aiguës recréées par saturation (« exciter »), dosées par l'accélérateur. Accélérateur relâché : son plus sourd, plus bas, pétarades | Enregistrement réel d'un V6 turbo hybride (Monza 2014). Régime de la boucle déduit de sa raie principale : un V6 quatre temps allume trois fois par tour, raie = régime × 3 ÷ 60 (433 Hz ↔ 8 660 tr/min). Dosage de l'exciter : **choix**, réglé à la mesure puis à l'écoute |
| Régime et rapports | Huit rapports ; passage du rapport supérieur à 11 800 tr/min ; rétrogradage dès que le rapport inférieur passe sous la zone de changement ; 10 400 tr/min tenus sur la grille feux allumés | Huit rapports avant ([F1 Chronicle – boîte 2026](https://f1chronicle.com/f1-gearbox-rules-2026), à confirmer dans l'article C9 du [règlement technique FIA](https://api.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_17_-_2026-04-28.pdf)). Régimes et vitesses par rapport : hypothèses |
| Turbo et MGU-K | Sifflement synthétisé qui suit la pression supposée, discret, ajouté à l'enregistrement ; sifflement électrique proportionnel à la vitesse, plus fort pendant la recharge | Choix |
| Pneus, vibreurs | Roulement (bruit grave qui croît avec la vitesse), crissement au-delà de ≈ 3,8 g latéraux, grondement haché sur les vibreurs | Choix |
| Distance | Niveau inverse à la distance, aigus atténués par l'air, effet Doppler, échappement plus fort vu de l'arrière | Physique simplifiée |
| Feux de départ | Claquement de relais et bip court à chaque feu, rien à l'extinction | **Convention** des habillages TV et des jeux : le portique réel est silencieux |
| Box | Pistolets de roue, compresseur, radio, outils, voix (formants de voyelles, trop lointaines pour former des mots), voiture sur le limiteur dans la pit lane (80 km/h) | 80 km/h dans la pit lane à Spa ([RacingNews365 – amendes en essais libres 2025](https://racingnews365.com/verstappen-and-perez-fined-after-belgian-gp-first-practice)). Le reste : choix |
| Pause | Le son de la course s'étouffe et baisse, puis revient à la reprise | Choix de mise en scène |

Contrôle : rendus hors ligne de chaque acte (OfflineAudioContext), vérifiés sur leurs spectrogrammes et leurs niveaux (crête sous −0,5 dBFS grâce au limiteur).
