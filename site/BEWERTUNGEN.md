# Notes d'avis affichées sur les fiches (v36, règle du 30.12.2026)

Chaque note vient d'une page que j'ai lue le **29.12.2026**. Seuls la note et le nombre d'avis sont repris, jamais le texte des avis.
Sur la fiche : source, date et la mention « Adealte Heizwelt ne les a pas vérifiés ni choisis » (§ 5b al. 3 UWG).
Ces notes ne sont **pas** dans les données structurées pour Google (pas d'`aggregateRating`), car ce ne sont pas des avis de la boutique.

**Seuil : une note ne s'affiche que si elle repose sur au moins 10 avis** (`rating()` dans `app.js`). Aujourd'hui, Flammingo (1 avis) et K+S (5 avis) restent donc dans `data.js` mais ne s'affichent pas.

Pour mettre à jour : relire la page, changer `value`, `count` et `date` dans `AW.RATINGS` à la fin de `data.js`.

| Produit (slug) | Note | Avis | Source lue |
|---|---|---|---|
| beurer-hd-75-cosy | 4,2 | 9 296 | https://www.amazon.de/dp/B075LG1P79 |
| medisana-hu-665 | 4,2 | 26 928 | https://www.amazon.de/dp/B00N5TOVAS |
| beurer-fw-20-cosy | 4,1 | 2 045 | https://www.amazon.de/dp/B07ZS64WFG |
| dreo-atom-316 | 4,5 | 12 622 | https://www.amazon.de/dp/B0DK1Y66F6 (Atom 316 ; pas l'Atom 316 S) |
| delonghi-radia-s-trrs0920 | 4,5 | 7 152 | https://www.amazon.de/dp/B00ZUUEBOQ |
| comfee-mddf-20den7-wf | 4,4 | 7 223 | https://www.amazon.de/dp/B07MSL8YN7 |
| heizfuxx-pellets-blue | 4,2 | 224 | https://www.amazon.de/dp/B0DCBXWCZ3 (offre de 2 sacs de 15 kg ; la fiche le dit : même granulé, pas la palette) |
| heizfuxx-ruf-blue-960 | 4,5 | 193 | https://www.amazon.de/dp/B07DFK7YNG (palette 96 × 10 kg) |
| flammingo-holzwolle-anzuender-5kg | 5,0 | 1 (masquée, moins de 10) | https://flammingo.eu/products/flammingo-holzwolle-anzuender (site du fabricant, page 2,5 à 10 kg) |
| ks-auftausalz-25kg | 5,0 | 5 (masquée, moins de 10) | https://altruan.de/products/auftausalz-steinsalz-fur-den-winterdienst-trocken-sack-25-kg |

Les notes Amazon couvrent toutes les variantes (couleurs, tailles) de l'offre lue.

## Sans note (rien de fiable trouvé le 29.12.2026)
- koenighaus-p-serie-600-w : les offres Könighaus 600 W trouvées sur Amazon sont des radiateurs à image ou avec thermostat connecté, pas clairement la P-Serie.
- holzpellets-palette (FireStixx), hoyer-pellets-990, excellent-pellets-1050, olimp-premium-975, german-pellets-premium-975 : aucune note publiée trouvée chez le fabricant ou un grand revendeur allemand.

## Avis de la boutique (depuis le 30.12.2026)
Séparés des notes ci-dessus : seuls les clients qui ont commandé peuvent écrire un avis, avec le lien reçu par e-mail une fois la commande livrée (un avis par commande). La section est vide au départ. L'admin peut masquer un avis, pas le modifier.
