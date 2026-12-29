# Caractéristiques techniques : sources et points ouverts (23.12.2026)

Valeurs dans `AW.SPECS` (data.js), en 4 langues. `null` = ligne jaune « laut Datenblatt / laut Lieferant » à compléter par le propriétaire.
Règle suivie : page du fabricant d'abord, puis grand revendeur allemand ; en cas de désaccord, valeur du fabricant ou ligne laissée vide.

| Produit | Sources | À confirmer par le propriétaire |
|---|---|---|
| Beurer HD 75 Cosy | beurer.com (fiches 40019, 42106, 42416), fiche technique Beurer, magazine Beurer | Poids exact par coloris (1,67 à 1,9 kg selon la fiche) |
| Beurer FW 20 Cosy | beurer.com (53106, 53145), fiche technique Beurer | Poids exact par coloris (420 à 550 g) |
| Medisana HU 665 | medisana.de / medisana.com (fiche produit, 60 W) | Certains revendeurs et une page Medisana indiquent 100 W : la fiche produit Medisana dit 60 W, retenu. Longueur de câble et garantie non trouvées |
| Dreo Atom 316 | dreo.com (modes, sécurité), MediaMarkt.de (1500 W, 20 m², poids « laut Hersteller » 1,74 kg, 15,3 × 24,5 × 15,3 cm), notice (paliers 1000/1300/1500 W) | Poids et dimensions varient selon les sources (1,25 à 1,78 kg) : MediaMarkt retenu. Câble (1,5 ou 2 m) et garantie laissés vides |
| Könighaus P-Serie 600 W | koenighaus-infrarot.de / .com (dimensions, surface, IP44, 75–125 °C, câble 1,8 m), page garantie Könighaus | Poids du modèle 600 W (la série va de 1,9 à 6 kg). Vérifier si ta version inclut un thermostat |
| De'Longhi Radia S TRRS0920 | delonghi.com (60 m³, roulettes), MediaMarkt.de (paliers, poids « laut Hersteller » 12,2 kg, garantie 2 ans, réf. 0185392302), revendeurs UE (9 éléments, 230 V, dimensions 16 × 47,2 × 65 cm) | Le poids varie de 11,6 à 12,7 kg selon les revendeurs ; MediaMarkt (donnée fabricant) retenu. Longueur de câble |
| Comfee MDDF-20DEN7-WF | feelcomfee.com (fiche DE et catalogue Comfee : 20 l/24 h, 40 m², 3 l, R290, 41/43/46 dB(A), 5–32 °C, 15,1 kg, 1,5 m) | Puissance : 360 W (catalogue DE) contre 440 W (fiche Comfee Italie), ligne laissée vide. Garantie |
| Hoyer, 990 kg | hoyer.de (15 kg, 66 sacs, dimensions palette, ENplus A1 et DINplus, résineux écorcés), Bauhaus.info (6 mm) | Fournisseur ; numéro ENplus si tu veux l'afficher |
| Excellent, 1050 kg | Revendeurs allemands (Scheipers Mühle, Energieholz Vest) : 6 mm, 70 × 15 kg, ENplus A1 BE 003, DINplus 7A145 | Données de revendeurs, pas du fabricant (usine de Vielsalm, Belgique). Fournisseur |
| Olimp Premium, 975 kg | Revendeurs (DE, PL, IT) et certificats : 65 × 15 kg, pin et épicéa, ENplus A1 PL 001, DINplus 7A247 (Stelmet) | Diamètre : Olimp existe en 6 et 8 mm, à confirmer. Fournisseur |
| German Pellets, 975 kg | german-pellets.de (ENplus A1, sacs de 15 kg), german-pellets.be (6 mm) | German Pellets annonce 66 sacs = 990 kg par palette, alors que la boutique affiche 975 kg : nombre de sacs à confirmer. Fournisseur |
| Holzpellets auf der Palette (générique) | aucune | Tout, selon ton fournisseur |

Pouvoir calorifique des granulés : affiché comme « ≥ 4,6 kWh/kg, valeur minimale de la norme ENplus A1 », pas comme une mesure du lot.
Les mentions ENplus et DINplus reprennent ce que disent le fabricant ou les revendeurs. L'association ENplus encadre l'usage de sa marque par les revendeurs : à vérifier avec ton fournisseur avant la mise en ligne.

## Fiches produit détaillées (v16, 24.12.2026) : `AW.INFO` dans data.js

Blocs Anwendung, Lieferumfang, Verbrauch, Pflege, Sicherheit, Garantie, en 4 langues. Sources : beurer.com 42400 et 53106 (FAQ, données techniques, adresse du fabricant), de.dreo.com (Spezifikationen, Lieferumfang), koenighaus-infrarot.com (P-Series), plus les valeurs déjà vérifiées de `AW.SPECS`.
- Consommation = puissance maximale × 1 heure (calcul, pas une mesure). Granulés : 4,6 kWh/kg minimum ENplus A1 × poids.
- Dreo : la page indique « Fernbedienung » dans le contenu de la boîte, mais « ohne Fernbedienung » dans les caractéristiques : affiché « laut Dreo », à confirmer.
- En jaune (à compléter) : garantie Medisana, Dreo, Comfee ; thermostat Könighaus ; tuyau d'évacuation et puissance Comfee ; taille des sacs de la palette générique.
- Les consignes générales (débrancher avant nettoyage, ne pas couvrir un radiateur) sont des consignes standard de ces appareils ; la notice livrée fait foi (mention affichée sous le bloc).

## v22 (25.12.2026) : caractéristiques « vendeur »
- Appareils : ligne Stromverbrauch (puissance × 1 h, calcul), Endtemperatur (Beurer, mesure normalisée selon Beurer), Wärmeabgabe (Könighaus, De'Longhi). Comfee : consommation laissée en jaune (360 ou 440 W selon les sources).
- Granulés ENplus A1 (Hoyer, Excellent, Olimp, German Pellets) : humidité ≤ 10 %, cendres ≤ 0,7 %, longueur 3,15–40 mm, durabilité ≥ 98 %, fines ≤ 1 %, masse volumique 600–750 kg/m³, fusibilité des cendres ≥ 1200 °C : ce sont les limites de la norme, pas des mesures du lot. Énergie de la palette = poids × 4,6 kWh/kg ; équivalent fioul ≈ 10 kWh par litre.
- Olimp : diamètre 6 mm lu sur le sac (photo de Grammy).
- Le tableau imprimé au dos du sac Hoyer est illisible sur la photo reçue.
