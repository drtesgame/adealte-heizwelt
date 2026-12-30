# Notes d'avis affichées sur les fiches (v36, règle du 30.12.2026)

Chaque note vient d'une page que j'ai lue le **29.12.2026**. Seuls la note et le nombre d'avis sont repris, jamais le texte des avis.
Sur la fiche : source, date et la mention « Adealte Heizwelt ne les a pas vérifiés ni choisis » (§ 5b al. 3 UWG).
Ces notes ne sont **pas** dans les données structurées pour Google (pas d'`aggregateRating`), car ce ne sont pas des avis de la boutique.

**Seuil : une note ne s'affiche que si elle repose sur au moins 10 avis** (`rating()` dans `app.js`). Le 30.12.2026, Flammingo et K+S ont été remplacés par des sources avec plus de 10 avis.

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
| flammingo-holzwolle-anzuender-5kg | 4,4 | 372 | https://www.amazon.de/dp/B0BSNS8D5C (même carton de 5 kg ; lu le 30.12.2026, remplace flammingo.eu qui n'avait qu'1 avis) |
| ks-auftausalz-25kg | 4,8 | 80 | https://www.kaufland.de/product/214796361/ (même sac de 25 kg ; lu le 30.12.2026, remplace altruan.de qui n'avait que 5 avis) |
| koenighaus-p-serie-600-w | 4,0 | 38 | https://www.otto.de/kundenbewertungen/S074K0MK/ (toute la P-Serie, toutes puissances ; lu le 30.12.2026) |
| hoyer-pellets-990 | 4,4 | 16 | https://www.amazon.de/dp/B0CXN5C3JR (mêmes granulés Hoyer, offre de 2 sacs de 15 kg ; lu le 30.12.2026) |
| olimp-premium-975 | 4,4 | 71 | https://www.amazon.de/dp/B08WRMLCTM (mêmes granulés Olimp, offre de 2 sacs de 15 kg ; lu le 30.12.2026) |

Les notes Amazon couvrent toutes les variantes (couleurs, tailles) de l'offre lue.

## Sans note (recherche élargie le 30.12.2026 : grandes enseignes, Amazon, Kaufland, OTTO, OBI et revendeurs spécialisés de granulés)
- holzpellets-palette (FireStixx) : la seule note produit trouvée a 6 avis (brennstoffe-saarland.de), sous le seuil de 10. Les autres notes portent sur FireStixx comme livreur ou entreprise (holzpellets.net, heizpellets24.de, golocal), pas sur le produit.
- excellent-pellets-1050 : aucune note produit ; les revendeurs (energieholz-vest.de, scheipers-muehle.de) n'affichent que des avis isolés sans note moyenne.
- german-pellets-premium-975 : aucune note produit en Allemagne ; seules des notes d'entreprise pour German Pellets Benelux et Danemark sur Trustpilot, qui ne concernent pas ce produit.

## Avis de la boutique (depuis le 30.12.2026)
Séparés des notes ci-dessus : seuls les clients qui ont commandé peuvent écrire un avis, avec le lien reçu par e-mail une fois la commande livrée (un avis par commande). La section est vide au départ. L'admin peut masquer un avis, pas le modifier.
