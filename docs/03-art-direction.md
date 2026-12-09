# LIGHTS OUT — Phase 2 : Directions artistiques

Trois pistes distinctes, évaluées sur la même grille. Une seule est retenue.

---

## Direction 1 — NOCTURNE *(retenue)*

> « Une course filmée comme un documentaire de nuit. La lumière ne décore pas : elle révèle. »

| | |
|---|---|
| **Univers** | Circuit de nuit, garage plongé dans le noir, bitume mouillé de rosée qui reflète les projecteurs. Le noir est le matériau principal : la voiture sort de l'ombre au lieu d'être posée sur un fond. |
| **Typographie** | **Archivo** variable : sa largeur ultra-condensée (`wdth` 62) sert aux titres monumentaux, sa largeur normale au texte courant. **JetBrains Mono** pour les annotations techniques (cotes, temps, numéros de plan). Deux familles, tous les poids au même endroit. Licence OFL. |
| **Palette** | `#050506` noir profond · `#14161A` graphite · `#2A2D33` acier · `#E8ECF2` blanc froid · **`#FF2A1F`** rouge signal « feux de départ », réservé aux feux, au freinage et à l'acte en cours. Les couleurs des écuries n'apparaissent **que sur les voitures**. |
| **Lumière** | Contraste fort, peu de sources. Bandes lumineuses linéaires (softbox de studio automobile) qui glissent sur la carrosserie. Projecteurs de piste en blanc froid (6 500 K), contre-jours sodium (2 200 K) au loin. Bloom discret, uniquement sur les vraies sources. |
| **Caméra** | Grammaire de retransmission : longues focales (85–200 mm) pour l'écrasement de la profondeur, travellings lents et lourds, caméra au ras du sol, caméra embarquée. Jamais de rotation gratuite : chaque mouvement suit une voiture ou révèle un élément. |
| **Mouvement** | Lent et pesant à l'arrêt (easing `power3.inOut`), brutal à l'accélération (FOV qui s'ouvre, tremblement, blur directionnel). Les ralentis passent par un remappage du temps, pas par une simple pause. |
| **Son** | Le silence d'abord : bourdonnement électrique du garage, cliquetis du métal qui refroidit. Puis montée du V6 synthétisé, foule filtrée en passe-bas comme vue de l'intérieur du casque. Les coupures de son marquent les moments forts (extinction des feux, point de freinage). |
| **Références** | Publicités automobiles de nuit en light-painting · documentaires de course en longue focale · *Le Mans 66* (contre-plongées, freinage) · retransmissions TV pour la grammaire des plans. |

**Pourquoi elle :** c'est la plus fidèle au brief (sombre, haut de gamme, circuit de nuit). Le noir masque les limites d'un modèle maison et valorise les matériaux. Les livrées colorées ressortent sans effort. C'est aussi la plus performante : peu de sources de lumière, des décors partiellement dans l'ombre, donc moins de géométrie à rendre.

---

## Direction 2 — BLUEPRINT

> « La voiture comme objet d'ingénierie : du plan au métal. »

| | |
|---|---|
| **Univers** | Studio blanc infini, puis bascule vers la piste. Chaque acte commence en filaire (wireframe) et se « matérialise ». |
| **Typographie** | Grotesque suisse (Inter Tight) + monospace (IBM Plex Mono) ; grilles visibles, cotes techniques. |
| **Palette** | Blanc papier, gris ligne, bleu cyan d'épure, rouge pour les annotations. |
| **Lumière** | Diffuse et uniforme, sans ombres dures ; éclairage de produit. |
| **Caméra** | Orthographique au départ (vues de face, de côté, de dessus), puis passage en perspective. |
| **Mouvement** | Précis et mécanique, easing linéaire ou en paliers, animations d'éclaté des pièces. |
| **Son** | Clics, tonalités sinus, design sonore minimal, électronique. |
| **Références** | Planches techniques d'ingénierie · keynotes de présentation de produits · Swiss style. |

**Limite :** très élégante, mais elle met en avant la précision de la géométrie, précisément le point où un modèle maison est le plus exposé. Elle s'éloigne aussi de « vivre une course » pour aller vers « comprendre une voiture ».

---

## Direction 3 — GRAIN 16

> « La course comme souvenir de pellicule. »

| | |
|---|---|
| **Univers** | Image de film 16 mm : grain, halation rouge autour des sources lumineuses, légères sautes, coucher de soleil. |
| **Typographie** | Serif éditoriale à fort contraste (Fraunces) + grotesque condensée pour les chiffres. |
| **Palette** | Noirs chauds, crème, orange tungstène, rouge brique. |
| **Lumière** | Heure dorée puis crépuscule, contre-jour, flares. |
| **Caméra** | Caméra à l'épaule, zooms optiques, recadrages imparfaits et assumés. |
| **Mouvement** | Organique, micro-tremblements, cadences par paliers (effet 18 i/s). |
| **Son** | Saturation analogique, souffle de bande, montée de cordes. |
| **Références** | *Rush* · photographie de course des années 70 · clips de mode. |

**Limite :** très forte identité, mais le traitement rétro va à l'encontre de la modernité des voitures 2026. Le post-traitement (grain, halation) coûte cher sur mobile.

---

## Décision

**NOCTURNE.** Deux éléments empruntés aux autres pistes, avec une fonction narrative :
- de **BLUEPRINT** : les annotations techniques en monospace (cotes 2026, temps au tour), toujours discrètes ;
- de **GRAIN 16** : un grain de film très léger (désactivé en mode `reduced-motion` et sur les appareils peu puissants) pour unifier l'image.

## Identité « LIGHTS OUT » (livrées sans marques réelles)

Les voitures portent les couleurs des écuries, sans logos de tiers. Les emplacements de sponsors sont remplacés par la signalétique fictive du projet (numéros, codes de châssis, marquages techniques).
