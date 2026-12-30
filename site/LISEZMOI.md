# Adealtewarm – nouvelle version (aperçu)

Site front-end complet en allemand, construit à partir du cahier des charges (22.12.2026).
Fichiers : index.html, app.css, data.js (catalogue, prix, TVA), art.js (images neutres), legal.js (textes légaux en brouillon), app.js (pages, panier, compte, commande).

## Couvert
- Accueil, pages catégorie (/kategorie-…), 12 fiches produit (variantes couleur/quantité, prix TTC « inkl. MwSt. », « zzgl. Versand », prix au kg pour les pellets, bloc GPSR, fiche technique).
- Panier : max. 99 et stock, TVA par taux 7 % / 19 %, bon de bienvenue 10 % / 24 h (après confirmation de l'e-mail), contrôle des prix à l'ouverture (Q4).
- Commande en invité ou avec compte, récapitulatif, bouton « Zahlungspflichtig bestellen », numéro de commande continu, stock décrémenté, bon consommé une seule fois.
- Compte : inscription (Anrede obligatoire), connexion, mot de passe oublié (message identique), historique, carnet d'adresses, modification des données, export et suppression (RGPD).
- Pages légales en brouillon : Impressum, AGB, Widerruf + Muster-Widerrufsformular, fonction « Vertrag hier widerrufen » (bouton de rétractation en ligne, obligatoire depuis le 19.06.2026), Datenschutz, Versand, Altgeräte (ElektroG), Kontakt. Aucun lien mort.

## Champs jaunes à remplir (section 6)
Entreprise, adresse, téléphone, e-mail, n° de TVA, registre ; zone de livraison ; transporteur pellets ; moyens de paiement ; noms des couleurs ; prix définitifs (HD 75, FW 20, Radia S) ; fabricant/adresse/EAN/consignes de sécurité par produit ; WEEE ; fournisseur et certificat ENplus (sinon la mention reste retirée) ; frais de retour des palettes ; dates des AVV.

## Choix faits
- « du » conservé partout, y compris dans les textes légaux (à valider avec l'avocat).
- Pas de lien vers la plateforme ODR de l'UE (fermée le 20.07.2025).
- Images = illustrations neutres (droits des photos fabricant non confirmés). Aucun avis client, aucun label, aucune allégation « öko ».
- Le bon s'applique aussi aux pellets : à confirmer.

## Limites de l'aperçu
Pas de serveur : comptes, panier et commandes restent dans le navigateur. Pas d'e-mails, pas de paiement, pas de PDF de facture.
Pour appliquer au vrai site (Next.js sur Vercel + base Render), il faut l'accès au dépôt de code.

## Images (v2, 22.12.2026)
- Toutes les images sont des illustrations SVG dessinées pour ce site (art.js) : scènes d'ambiance (salon, chambre, bureau, pièce humide, poêle à pellets) et visuels produit. Aucune image tierce, donc aucune licence à suivre.
- Aucune photo de banque d'images n'a été ajoutée : Unsplash et les sites similaires ne sont pas accessibles depuis l'environnement de travail.
- Photos fabricant toujours exclues tant que les droits ne sont pas confirmés (L11, L12).
- Pour de vraies photos : fournir des photos dont le propriétaire détient les droits, ou des photos Unsplash/Pexels choisies (noter ici source, auteur et licence de chacune).

## Langues (v4, 23.12.2026)
- 4 langues : allemand (par défaut, marché allemand), français, anglais, espagnol. Sélecteur DE/FR/EN/ES dans l'en-tête ; le choix est gardé dans le navigateur.
- Textes de l'interface : i18n.js (une ligne par texte, dans l'ordre de, fr, en, es). Textes produits : tableaux [de, fr, en, es] dans data.js.
- Pages légales : legal.js. La version allemande fait foi ; les versions FR, EN, ES sont des traductions pour information, signalées en haut de chaque page avec un lien vers l'allemand. Toutes restent des brouillons à faire vérifier par un avocat.
- Tutoiement : « du » en allemand, « vous » en français, « tú » en espagnol.
- Les adresses de page (#agb, #produkt-…) restent les mêmes dans toutes les langues. Les formats de prix et de date suivent la langue choisie.

## Back end (v5, 23.12.2026)
- `config.js` vaut `AW_API = null` dans l'aperçu (données dans le navigateur). Servi par le back end (`../backend/`), il devient `AW_API = '/api'` et le site utilise la vraie base : catalogue, stock, comptes, bon, commandes, rétractation, contact.
- Voir `../backend/LISEZMOI.md` pour le déploiement.

## Présentation des produits (v6, 23.12.2026)
- Les photos sont posées sur un même fond « studio » (dégradé clair et ombre au sol). Les photos d'ambiance (liste `cover` dans data.js) restent plein cadre.
- Cartes : marque en pastille, pastilles de couleurs, deuxième photo au survol.
- Fiche : grande galerie avec flèches, compteur et vignettes ; clic pour l'agrandissement avec zoom 2,5x (clavier : flèches, Échap) ; choix du coloris par mini-photos.
- Bloc « Auf einen Blick » : uniquement des phrases reprises de la description (AW.HL dans data.js), plus les engagements de la boutique déjà affichés sur l'accueil.
- Barre d'achat fixe en bas quand le bouton « In den Warenkorb » sort de l'écran.
- Sans photo : le dessin reste, marqué « Illustration, Produktfoto folgt ».

## Nouvelle direction artistique (v7, 23.12.2026, demande de Grammy : « oublie le cahier des charges » côté design)
- Couleurs : blanc, anthracite #111318 et rouge braise #d63a1e (texte blanc lisible dessus). Mode sombre conservé.
- Police système, sans Google Fonts : en Allemagne, charger Google Fonts depuis les serveurs de Google sans accord pose un problème RGPD. Une police auto-hébergée peut être ajoutée plus tard.
- Accueil : bandeau d'engagements, hero anthracite avec 4 vrais produits et leurs prix, tuiles de catégories en couleur avec photo produit, sortiment avec achat rapide, marques, ambiance, étapes, bon de bienvenue.
- Cartes : bouton « In den Warenkorb » direct pour les articles sans choix, « Farbe wählen / Menge wählen » sinon.
- Textes juridiques, panier, commande et compte inchangés sur le fond.

## v8 (23.12.2026) : couverture, livraison, finitions
- Accueil : grande photo de couverture avec étiquette prix cliquable, sélection de 4 produits, bloc « Lieferung und Service » (4 cartes), plus de dessins.
- Fiche produit : encadré livraison (mode, délai, frais, retour) sous le prix ; les points à compléter sont regroupés dans un encadré pliable « offene Angaben ».
- Page Versand und Lieferung : les 4 cartes de livraison au-dessus du texte juridique.
- Vérifié par captures d'écran réelles (Chromium headless) sur ordinateur 1280 px et téléphone 390 px.

## v9 (23.12.2026) : modes de livraison

- Deux modes pour toute la commande, appareils et granulés : standard gratuit (5 à 7 jours ouvrables) et express 10,00 € (2 à 3 jours ouvrables). Montants dans data.js (AW.SHOP.versandStandard, versandExpress), délais dans i18n.js (dStd, dExp) et legal.js.
- Choix du mode à la caisse, rappel dans la page de vérification, la commande, l'e-mail et l'export CSV.
- La TVA des frais express est répartie au prorata entre 19 % et 7 % selon les articles du panier.
- Granulés : toujours livrés jusqu'au trottoir, dans les deux modes. Le transporteur reste à indiquer (jaune).
- Ajout à faire vérifier par l'avocat : le délai court à partir du lendemain de la commande, ou du lendemain du paiement en cas de virement préalable.

## v10 (23.12.2026) : infos du propriétaire

- Repris du formulaire « Adealtewarm : infos à compléter » : société Adealte bois, e-mail contact@adealtewarm.com (data.js, AW.OWNER).
- Pas de n° de TVA dans les mentions légales, à la demande du propriétaire. Registre du commerce : à envoyer plus tard (jaune).
- Livraison par le propre service de la boutique, partout en Allemagne. Retour gratuit des appareils et des palettes (rétractation).
- Paiement par virement uniquement. Coordonnées bancaires : AW.OWNER.bank dans data.js pour l'aperçu, BANK_HOLDER, BANK_IBAN, BANK_BIC sur le serveur.
- Restent en jaune : forme juridique, adresse, téléphone, registre, responsable § 18 MStV, règlement des litiges, délai de paiement, enlèvement des palettes, accès camion, coordonnées bancaires.

## v16 (24.12.2026)
- Compte obligatoire pour payer : on peut remplir le panier sans compte, mais la caisse demande de se connecter ou de créer un compte, puis revient à la caisse. Le serveur refuse aussi toute commande sans session client (POST /api/orders → 401 not_logged_in ; le devis /api/orders/quote reste ouvert). AGB § 2 adaptées dans les 4 langues.
- « Paiement uniquement par virement (Vorkasse) » affiché : bandeau du haut, fiche produit (encadré livraison), panier, caisse, page Versand.
- Fiches produit : bloc « Produktinformationen » (voir SPECS.md). Photos : voir IMAGES.md v16.
- Point juridique : en Allemagne, les autorités de protection des données (DSK, 2022) recommandent de proposer aussi une commande sans compte. Le compte obligatoire est mis comme demandé, à faire valider par l'avocat.

## v21 (25.12.2026) : nouveau nom « Adealte Heizwelt »
- Nom choisi par Grammy le 25.12.2026. Remplacé dans l'en-tête, le pied de page, le titre des pages, les CGV (4 langues), la signature des e-mails, le back-office et MAIL_FROM (.env.example).
- Logo : bûches reprises du logo envoyé par Grammy (« Adealte bois »), détourées (img/brand/holz.webp), entre « Adealte » et « Heizwelt ». Fichiers pour impression et réseaux : img/brand/logo-adealte-heizwelt-dunkel.png (fond brun), -hell.png (fond blanc), -transparent.png, police Inter Black.
- Inchangé, à faire par le propriétaire : adresse e-mail contact@adealtewarm.com, adresse adealtewarm.vercel.app, noms du service et de la base sur Render (render.yaml), nom de domaine éventuel. Le nom de la société « Adealte bois » dans les mentions légales reste tel quel (c'est l'entreprise, pas la boutique).

## v22 (25.12.2026) : e-mail et mentions légales
- E-mail de la boutique : contact@adealteheizwelt.com (site, CGV, mentions légales, MAIL_FROM).
- Impressum, CGV, Widerruf, Datenschutz remplis avec l'avis de situation SIRENE envoyé par Grammy (09.11.2026) : ADEALTE BOIS, Giacomo Caprani, entrepreneur individuel, 20 rue Pasteur, 33200 Bordeaux, SIREN 132 441 437, SIRET 132 441 437 00010, APE 47.91B. Non vérifié dans le registre public.
- Seul l'exploitant Giacomo Caprani figure dans les mentions légales (choix de Grammy, 25.12.2026).
- Encore en jaune : téléphone, inscription RNE/RCS, médiation des litiges, numéro de TVA (le vendeur est en France : TVA allemande et droit applicable à faire vérifier par l'avocat), numéros WEEE.
- TVA allemande (demande de Grammy, 25.12.2026) : déjà appliquée sur tous les prix, le panier, les e-mails et les factures du back-office ; 19 % pour les appareils, 7 % pour les granulés (UStG, Anlage 2 Nr. 48, bois de chauffage de la position 4401). Ajouté dans l'Impressum : ligne TVA avec le numéro de TVA en jaune. Une entreprise française qui vend à des particuliers allemands déclare cette TVA via le guichet unique OSS (impots.gouv.fr) ; à valider avec le comptable.
- v24 (25.12.2026) : Könighaus en blanc (3 vues) et de nouveau en noir (2 vues), avec les photos de Grammy. Prix du noir : 150 €, confirmé par Grammy le 25.12.2026 (stock 4 pièces repris du blanc).
- v25 (25.12.2026) : German Pellets a 3 vues (sac ENplus A1 de face, étiquette, granulés), avec les photos de Grammy. Les photos à l'ancienne étiquette ne sont pas utilisées. Reste sans photo : Excellent et la palette générique.
- v26 (25.12.2026) : Excellent a 3 vues (sac de 15 kg, palette avec sac, palette entière), avec les photos de Grammy. Tous les granulés de marque ont maintenant des photos ; reste la palette générique.
- v27 (25.12.2026) : la palette sans marque devient « FireStixx Premium Pellets » (choix de Grammy). Fiche en 4 langues avec les valeurs du fabricant (shop.firestixx.org) et de l'étiquette du sac : 6 mm, env. 4,9 kWh/kg, humidité env. 6–8 %, cendres ≤ 0,5 %, résistance ≥ 98,5 %, fines ≤ 0,5 %, densité ≥ 650 kg/m³, ENplus A1, résineux pur sans écorce. Prix et stocks repris de l'ancienne palette (300 kg 244,90 €, 990 kg 549,90 €, 1 980 kg 1 079,90 € ; stocks 20 / 14 / 6), à confirmer. Le slug reste « holzpellets-palette » pour ne pas casser le back-office.
- v28 (25.12.2026) : plus de gestion de stock, à la demande de Grammy (stock illimité chez le propriétaire). Aucun article ne s'affiche « Épuisé », aucune commande n'est refusée faute de stock, rien n'est décompté à la commande ni remis à l'annulation. Seule limite : 99 pièces par ligne de commande. Back-office : l'onglet devient « Prix » (prix et case « Actif » pour retirer une variante). API : le catalogue ne renvoie plus de stock. La colonne stock reste dans la base mais n'est plus utilisée (pas de migration). Tests back-end adaptés : « Alle Prüfungen bestanden ».
- v29 (28.12.2026) : prix des granulés donnés par Grammy le 25.12.2026. Prix HT convertis en TTC avec 7 % de TVA (Excellent déjà TTC). FireStixx 20 / 66 / 132 sacs : 144,45 / 449,40 / 861,35 €. Hoyer ½ / 1 palette : 230,05 / 422,65 €. Excellent : 160 / 310 €. Olimp : 144,45 / 283,55 €. German Pellets : 283,55 / 551,05 €. Demi-palettes ajoutées : Hoyer 33 sacs (495 kg), Excellent 35 sacs (525 kg), Olimp et German Pellets 33 sacs (495 kg, confirmé par Grammy le 28.12.2026). Noms sans « 1 palette », prix affichés « à partir de » sur les cartes. Tests back-end adaptés (TVA recalculée) : tous réussis.
- v30 (28.12.2026) : demande de Grammy « Anime le site, calculateur de statistiques, calculateur de prix ».
  - Page « Rechner » (#rechner), lien dans le menu, encart sur l'accueil et la catégorie Combustibles, lien sur chaque fiche granulés. 4 langues.
  - Calculateur de statistiques : besoin de chaleur et granulés par an selon la surface, l'état de la maison, la part chauffée et l'eau chaude ; sacs, palettes, place de stockage, équivalent fioul, consommation par mois (graphique) et coût annuel par marque (graphique). Valeurs indicatives, hypothèses affichées sous les calculateurs.
  - Calculateur de prix : article, quantité, livraison → total TTC, TVA incluse, prix au kg et au kWh pour les granulés, bouton « Ajouter au panier ». Bouton pour reprendre la quantité conseillée du premier calculateur.
  - Animations : apparition au défilement, transition entre pages, survol des cartes et boutons, compteurs qui montent, graphiques qui se dessinent, ombre de l'en-tête, pastille du panier. Tout est coupé si l'appareil demande moins d'animations.
  - Menu : sous 1240 px, les catégories passent dans le menu ☰ pour laisser la place au 5e lien.
- v31 (28.12.2026) : animations dans l'esprit de startfrost.de (demande de Grammy), avec notre propre code, nos textes et nos images, rien de copié.
  - Bandeau du haut qui défile en continu (droit de rétractation, livraison gratuite, express 10 €, demi-palette dès le prix le plus bas, virement, lien vers le calculateur) ; il s'arrête au survol.
  - Titre de l'accueil qui change toutes les 3,6 s (4 phrases), avec un fondu vers le haut.
  - Neige qui tombe doucement sur l'image d'accueil ; textes de l'accueil qui arrivent l'un après l'autre.
  - Bande de services qui défile sous l'image (livraison, express, retour, virement, livraison propre, TVA).
  - Correctif : le bord gauche de la photo d'accueil ne déborde plus pendant le zoom lent.
  - Tout est figé si l'appareil demande moins d'animations (pas de neige, bandeaux immobiles, titre fixe).
- v32 (28.12.2026) : demande de Grammy « pas d'émojis, animer les bandeaux de livraison, nouvelle couverture, vraies images seulement ».
  - Pictogrammes et symboles retirés partout (bandeaux, cartes, coches, crayon, flèches dans les textes) ; seules restent les icônes d'usage (compte, panier, langue, menu, navigation des photos).
  - Nouvelle couverture : vraie photo (Clay Banks, Unsplash, licence libre pour usage commercial), crédit affiché sur la photo.
  - Dreo argent et blanc : recolorations retirées, en attente de vraies photos.
  - Bandeau du haut : fond qui ondule, reflet qui le traverse, messages de livraison en surbrillance animée ; carte Express avec reflet ; prix « kostenlos / 10 € » qui pulsent légèrement. Tout est coupé si l'appareil demande moins d'animations.
- v33 (28.12.2026) : adresses réelles pour Google (`/produkt/…`, `/kategorie/…`, `/fr/…`), titre, description, canonique, hreflang, données produit (JSON-LD), sitemap.xml et robots.txt. Nouveau fichier `seo.js`. Le mode « vraies adresses » s'active quand la page est servie avec `<base href="/">` (back end ou build statique) ; l'aperçu reste en « # ». Détails dans `backend/LISEZMOI.md`.
- v35 (29.12.2026) : 4 nouveaux articles aux prix de Startfrost choisis par le propriétaire : granulés Heizfuxx Blue (300 / 495 / 975 kg), briquettes RUF Original Blue (palette 96 × 10 kg), allume-feu Flammingo (5 kg), sel de déneigement K+S (25 kg, nouvelle catégorie « Winterdienst »). TVA : 7 % granulés et briquettes (annexe 2 n° 48 b UStG), 19 % sel (seul le sel alimentaire est réduit, n° 39) et allume-feu (absent de l'annexe 2 ; à confirmer avec le comptable). Choix du format avec nombre de sacs et prix au kg pour tous les granulés ; date de livraison estimée (jours ouvrables, jours fériés nationaux exclus) sur les fiches et à la caisse. Photos envoyées par le propriétaire le 29.12.2026, mises sur fond blanc. Sel et allume-feu : mêmes conditions de livraison que les autres articles (choix du propriétaire, 29.12.2026). Textes écrits d'après les sites des fabricants, rien de Startfrost.
- v36 (29.12.2026) : notes d'avis publiées par des tiers sur 10 fiches (Amazon.de, site Flammingo, altruan.de), avec source, date et la mention que la boutique ne les a pas vérifiées (§ 5b UWG). Pas de données structurées d'avis pour Google. Liste et liens dans `BEWERTUNGEN.md`. Sans note : Könighaus P-Serie et les 5 granulés FireStixx, Hoyer, Excellent, Olimp, German Pellets.
- v37 (29.12.2026) : revue de design (demande de Grammy « donner un visage plus précis, professionnel et commercial »). Cartes produit alignées (nom sur 2 lignes, ligne TVA de hauteur fixe, boutons identiques, pastille « Lieferung inklusive » anthracite). Téléphone : 2 produits par ligne, filtres et catégories en bande à faire glisser, boutons de l'accueil pleine largeur. Fiche produit : choix de la variante et bouton « In den Warenkorb » (pleine largeur) juste sous le prix, encadré livraison ensuite. Accueil : la bande de services n'est plus recouverte, 5 cartes de livraison sur une ligne, cases vides retirées de « So funktioniert's », marques en grille, une seule couleur chaude pour les catégories, bouton du calculateur sans coupure, crédit photo déplacé. Texte « So funktioniert's » : commande avec compte (plus de commande en invité). Nom et logo inchangés, en attente de l'accord du propriétaire.
- v38 (30.12.2026) : nouveau logo « Signature Heizwelt », choisi par Grammy parmi 3 propositions : « Heizwelt » en Archivo ExtraBold, le point du i remplacé par une flamme rouge braise, « ADEALTE » en capitales espacées au-dessus (Archivo SemiBold, police libre OFL, texte vectorisé). Couleurs : anthracite #15171c, gris #6b6f78, braise #c63d1c (fond sombre : #f7f3ec, #b9b4ab, #ff7a4d). Fichiers dans img/brand : logo-heizwelt.svg/.png (fond clair), -dunkel (fond sombre), -schwarz et -weiss (une couleur), icon-heizwelt.svg (flamme blanche sur carré braise), favicon-32.png, apple-touch-icon.png, icon-512.png. En-tête, pied de page, icône du navigateur et logo des données Google (seo.js) mis à jour. Ancien logo gardé (holz.webp, logo-adealte-heizwelt-*.png).
- v39 (30.12.2026) : notes d'avis visibles (demande de Grammy « les notes de chaque produit sont où ? ») : étoiles dessinées en SVG (pas d'emoji), note et nombre d'avis sur chaque carte produit avec la source (Amazon.de, etc. ; masquée sur téléphone faute de place), et étoiles en haut de la fiche sous le nom, avec source, date et mention § 5b UWG inchangées. Valeurs inchangées (AW.RATINGS). Les cartes sans note gardent une ligne vide pour que les prix restent alignés.
- Couverture : 3 propositions Unsplash (licence Unsplash) dans adealtewarm/cover-options/ (kamin = Vije Vijendranath, flammen = Guido Jansen, schneehaus = Vidar Nordli-Mathisen), en attente du choix de Grammy ; couverture actuelle inchangée.
- v40 (30.12.2026) : nouvelle couverture de l'accueil, choisie par Grammy : flammes sur fond noir (Guido Jansen, licence Unsplash, crédit affiché). Détails dans IMAGES.md. Ancienne couverture gardée dans img/cover.
- v41 (30.12.2026) : couverture changée à la demande de Grammy pour la maison sous la neige, la nuit (Vidar Nordli-Mathisen, licence Unsplash, crédit affiché). Flammes et chalet gardés dans img/cover.
- v42 (30.12.2026) : couverture changée à la demande de Grammy pour le salon avec feu de cheminée (Vije Vijendranath, licence Unsplash, crédit affiché). En-tête : le logo anthracite disparaissait quand l'appareil du visiteur est en mode sombre (l'en-tête devenait sombre). L'en-tête est maintenant toujours anthracite #15171c avec le logo clair (logo-heizwelt-dunkel.svg), menus et icônes en blanc cassé, lien actif en braise ; le pied de page était déjà sombre. Retour en arrière : supprimer dans app.css le bloc « v42 » qui finit par « fin v42 » ; l'ancienne palette (en-tête blanc, logo anthracite) revient d'elle-même.
- v43 (30.12.2026) : à la demande de Grammy, la neige qui tombait sur la couverture est retirée, et le site passe en beige et blanc. Fonds blanc chaud #fffdf9 et beige #f4ede2 / #efe5d6 ; en-tête clair avec le logo anthracite ; bandeau défilant, couverture, bloc « Wärme genau dort » et pied de page en beige ; anthracite et braise gardés pour les textes, boutons et accents. Le site reste clair même si l'appareil du visiteur est en mode sombre, pour que le logo se voie toujours. Retour en arrière : supprimer dans app.css le bloc « v43 » jusqu'à « fin v43 ». L'en-tête anthracite de la v42 est gardé : il revient en ajoutant class="hdark" sur la balise <html>.
- DA v45 (30.12.2026), demandes de Grammy (affichage seulement, règles de remise inchangées) :
  - Crédit photo retiré de la couverture (`.herocov .ucred{display:none}`) ; auteur et licence restent dans IMAGES.md.
  - −10 % sur tout pendant 12 h : bandeau rouge braise en haut de l'en-tête (collant), compte à rebours HH:MM:SS dans une case blanche à côté, mis à jour chaque seconde ; il disparaît à la fin des 12 h (hdrDeal() dans app.js, #hdeal dans index.html). Sur l'accueil, l'ancien bandeau −10 % est remplacé par la bande −15 % granulés.
  - −15 % granulés (1re commande de granulés, dès une palette entière) : bande anthracite « −15 % » sur l'accueil, en haut de la catégorie Brennstoffe et sur chaque fiche de granulés ; pastille « −15 % Erstbestellung » sur les cartes de granulés ; dans le panier, la bande s'affiche s'il y a des granulés sans palette entière, et une ligne verte confirme la remise quand elle s'applique (pBand() dans app.js).
  - Bouton clair / sombre (lune / soleil) dans l'en-tête, choix gardé dans le navigateur (clé aw_theme). Clair beige et blanc par défaut ; theme.js applique le choix avant l'affichage. En sombre, l'en-tête anthracite v42 revient avec le logo clair, ainsi que couverture, bloc « Wärme genau dort » et pied de page sombres (bloc CSS « DA v45 » jusqu'à « fin v45 »).
