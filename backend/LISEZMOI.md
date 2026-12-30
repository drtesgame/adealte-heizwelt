# Back end Adealtewarm

API, base de données et back-office de la boutique, construits d'après le cahier des charges (22.12.2026). Node.js 20+, Express, PostgreSQL 14+ (Render propose PostgreSQL 16). Le même serveur sert la boutique (`../site/`), l'API (`/api`) et le back-office (`/admin`).

## Ce qui est couvert

| Point du cahier | Où |
| --- | --- |
| Catalogue, variantes, photos, TVA 7 % / 19 %, prix au kg | `migrations/001_init.sql`, `src/catalog.js` ; données reprises de `site/data.js` par `npm run seed` |
| Comptes (Anrede obligatoire, mot de passe ≥ 10, scrypt sous Node, PBKDF2-SHA256 sur Cloudflare, mise à niveau à la connexion), sessions en cookie HttpOnly, seule l'empreinte SHA-256 en base | `src/security.js`, `src/routes/auth.js` |
| CSRF, limitation des tentatives (10 connexions / 15 min, 5 inscriptions / h), même réponse pour e-mail inconnu ou mauvais mot de passe | `src/security.js` |
| K1 mot de passe oublié (lien unique, 30 min, réponse identique), K2 confirmation de l'e-mail | `src/routes/auth.js` |
| C2 bon de bienvenue : créé à la confirmation de l'e-mail, 10 % / 24 h, utilisé une seule fois dans la transaction de commande | `src/routes/auth.js`, `src/routes/orders.js` |
| C1 commande sans compte, C3 numéro de commande continu (AW-2026-00001) et numéro de facture continu à la confirmation (RE-2026-00001), C6 stock décrémenté, « épuisé » automatique | `src/routes/orders.js`, `src/routes/admin.js` |
| Q4 prix toujours recalculés côté serveur ; la commande est refusée si le total a changé | `src/routes/orders.js` |
| C4 e-mails : accusé de réception avec CGV et information sur la rétractation (support durable), avis d'expédition, confirmation d'e-mail, rétractation | `src/mail.js` |
| C7 back-office séparé : commandes, statuts, export CSV, prix et stock, frais de port, rétractations, messages | `src/routes/admin.js`, `admin/` |
| K3 historique, K4 carnet d'adresses, K5 modifier ses données, K6 export et suppression du compte (les commandes restent, sans lien au compte) | `src/routes/account.js` |
| K7 purge des sessions et tentatives expirées (toutes les 6 h) | `src/jobs.js` |
| Q2 en-têtes de sécurité (CSP, HSTS en production, Permissions-Policy) | `src/security.js` |
| Q5 `updated_at` automatique (déclencheurs SQL) | `migrations/001_init.sql` |
| Fonction de rétractation en ligne (« Vertrag hier widerrufen ») | `src/routes/public.js` |
| Tests de bout en bout sur une vraie base | `test/smoke.js` |

Le front (`../site/`) marche en deux modes : sans serveur (aperçu, données dans le navigateur) ou branché sur cette API quand il est servi par ce back end (`/config.js` active le mode serveur).

## Lancer en local

```bash
cd backend
npm ci
cp .env.example .env          # puis renseigner DATABASE_URL (DATABASE_SSL=disable en local)
set -a; . ./.env; set +a
npm run migrate               # crée les tables
npm run seed                  # charge le catalogue depuis ../site/data.js
ADMIN_EMAIL=vous@exemple.de ADMIN_PASSWORD='au moins 12 caractères' npm run create-admin
npm start                     # http://localhost:3000 (boutique) et http://localhost:3000/admin
```

Tests (sur une base vide dédiée, jamais la base de production) :

```bash
DATABASE_URL=postgres://…/adealtewarm_test DATABASE_SSL=disable npm test
```

## Mettre en ligne (gratuit : Render + Neon, Vercel en option) — mis à jour le 29.12.2026

Le guide pas à pas pour le propriétaire est dans le Claude Doc « Mettre Adealte Heizwelt en ligne ». Résumé technique :

- **Base de données : Neon** (offre gratuite sans date de fin, 1 Go par projet, 100 heures de calcul par mois, mise en veille après 5 min sans requête). La base gratuite de Render expire après 30 jours, celle de Supabase se met en pause après 7 jours sans activité : non retenues. Prendre l'adresse « directe » (pas « pooled ») et `DATABASE_SSL=verify`. Les paramètres `sslmode` et `channel_binding` de l'adresse sont ignorés (`src/db.js`).
- **Serveur : Render, service web gratuit** (`render.yaml` à la racine du dépôt). Le plan gratuit n'a ni console ni tâches ponctuelles : au démarrage, le serveur applique les migrations, charge le catalogue (`seed`, sans toucher aux prix modifiés dans le back-office ; `SEED_ON_START=0` pour désactiver) et crée l'admin si `ADMIN_EMAIL` et `ADMIN_PASSWORD` sont définis. Supprimer `ADMIN_PASSWORD` après la première connexion.
- Limites du Render gratuit : mise en veille après 15 minutes sans visite, environ une minute pour se réveiller ; pendant la veille, Render répond lui-même à /robots.txt par « Disallow: / ». 750 heures par mois. Pour une boutique ouverte au public, le plan payant le plus petit évite la veille (décision du propriétaire).
- **Vercel (option)** : `vercel.json` à la racine construit la version statique (`scripts/build-static.js`, pages prêtes pour Google) et transmet `/api` et `/admin` au serveur Render. Remplacer `ADRESSE-RENDER` par l'adresse Render, mettre `TRUST_PROXY=2` sur Render et `PUBLIC_URL` = adresse Vercel. Sans Vercel, Render sert tout (site, API, back-office) : c'est la voie la plus simple.
- E-mails : Render gratuit bloque les ports SMTP ; utiliser Resend (`MAIL_TRANSPORT=resend`, `RESEND_API_KEY`), qui passe par HTTPS.
- Après la mise en ligne : déclarer `/sitemap.xml` dans Google Search Console.

## Ce qui reste à faire par le propriétaire

- **Frais de livraison** : standard et express, un montant par commande, modifiables dans le back-office (Réglages). Par défaut 0 € et 10 €. La migration 002 ajoute le mode de livraison aux commandes.
- **Paiement réel** : aucun paiement en ligne n'est branché. Seul « Vorkasse per Überweisung » est accepté, comme demandé par le propriétaire. Les coordonnées bancaires (BANK_HOLDER, BANK_IBAN, BANK_BIC) apparaissent dans l’e-mail de commande ; sans BANK_IBAN, le serveur affiche un avertissement au démarrage. Un prestataire (PayPal, Stripe, Mollie…) se branche dans `src/routes/orders.js` après la création de la commande.
- **E-mails** : prestataire sur le domaine propre avec SPF et DKIM (`MAIL_TRANSPORT=resend` + `RESEND_API_KEY`, ou adapter `src/mail.js`). En mode `log`, rien n'est envoyé.
- **Domaine propre** et HTTPS (I6), puis `PUBLIC_URL`.
- **Données de l'ancien site** : ce back end a son propre schéma. Les comptes et commandes de l'ancienne base ne sont pas repris automatiquement ; il faudra un script d'import une fois l'accès à l'ancienne base et au dépôt disponible.
- **Facture PDF** (C3) : le numéro de facture continu existe ; la génération du PDF reste à ajouter.
- Contrats de sous-traitance (AVV) avec Render, l'hébergeur et le prestataire d'e-mail ; textes légaux à faire valider par un avocat.

## Audit du 28.12.2026 (corrections)
- Limite de tentatives : l'adresse IP vient de `req.ip` (proxy de confiance : 1, comme chez Render). Avant, un en-tête X-Forwarded-For inventé suffisait à contourner la limite. Limite ajoutée aussi par adresse e-mail (connexion, mot de passe oublié, back-office) et par client pour les commandes.
- Le serveur ne livre plus que les fichiers du site (js, css, images). Les notes internes (LISEZMOI.md, IMAGES.md, SPECS.md) étaient lisibles par tout le monde.
- En production (NODE_ENV=production), la page d'accueil est servie sans « noindex » et sans « Vorschau » dans le titre. Sinon Google n'aurait jamais indexé la boutique.
- JS, CSS et HTML compressés (gzip) : environ 75 % de données en moins.
- CSP sans 'unsafe-inline' pour les scripts ; plus d'image externe autorisée.
- Changer d'adresse e-mail demande le mot de passe actuel (empêche la prise de contrôle d'un compte via une session ouverte).
- Bon de bienvenue : une seule fois par adresse e-mail, même après suppression et recréation du compte (table welcome_claims, migration 003, hash de l'adresse seulement).
- Un lien de réinitialisation du mot de passe devient invalide dès que le mot de passe change.
- Les tests (npm test) couvrent ces points. La base de test doit être vide à chaque lancement.

## Adresses réelles et référencement Google (28.12.2026)
- Chaque page a maintenant sa vraie adresse, sans « # » : `/produkt/dreo-atom-316`, `/kategorie/brennstoffe`, `/rechner`, `/impressum`… Les autres langues ont un préfixe : `/fr/…`, `/en/…`, `/es/…` (l'allemand n'en a pas).
- Le serveur envoie pour chaque adresse sa propre balise `<title>`, sa description, son adresse canonique, les liens `hreflang` vers les 4 langues, les balises Open Graph et, pour les produits, des données structurées `Product` (prix TTC en EUR, disponible, marque, photos) et un fil d'Ariane. Les règles sont dans `site/seo.js` (partagé avec le navigateur) et `src/seo.js`.
- Un court contenu (titre, texte, liens) est déjà dans la page pour les robots qui n'exécutent pas JavaScript ; l'application le remplace au chargement.
- `/sitemap.xml` liste les pages publiques dans les 4 langues. `/robots.txt` interdit le panier, la caisse et le compte, et donne l'adresse du sitemap.
- Indexation seulement avec `NODE_ENV=production` (et `PUBLIC_URL` renseigné pour des adresses canoniques exactes). Sinon toutes les pages restent en « noindex » et robots.txt bloque tout.
- Adresses mal écrites redirigées (301) : `/fr` → `/fr/`, `/produkt/x/` → `/produkt/x`. Adresse inconnue : code 404.
- Les anciens liens avec « # » (`/#produkt-dreo-atom-316`) sont redirigés vers la nouvelle adresse dans le navigateur.
- Après la mise en ligne : déclarer `https://votre-domaine/sitemap.xml` dans Google Search Console.
- Hébergement statique sans ce serveur (Vercel par ex.) : `PUBLIC_URL=https://votre-domaine INDEX=1 npm run build:static -- ../dist`, puis publier `dist/`. Sans back end, comptes et commandes restent simulés dans le navigateur, comme dans l'aperçu.
- L'aperçu Claude (fichiers de `site/` sans serveur) garde les liens avec « # » : c'est voulu, l'aperçu ne peut pas servir d'autres adresses.

## Commande sans compte, paiements, avis et remises (30.12.2026)
- **Commande sans compte** : la caisse ne demande plus de compte. La confirmation propose d'en créer un ; après la confirmation de l'adresse e-mail, les commandes passées avec cette adresse rejoignent le compte. Un lien secret (`/bestellt?nr=…`, clé stockée en hash) permet au client de revoir sa commande.
- **Paiements** : uniquement le virement anticipé (« Vorkasse per Überweisung »), décision du propriétaire du 30.12.2026. La carte (Stripe) et PayPal, ajoutés le même jour, ont été retirés du code, des textes et du guide. La colonne `payment_status` reste : l'admin y marque une commande « bezahlt » quand le virement est arrivé.
- **Avis de la boutique** (`src/routes/reviews.js`, table `shop_reviews`) : seulement par le lien envoyé au client quand la commande passe à « geliefert », un avis par commande ; l'admin peut masquer un avis.
- **Remises** (règles du propriétaire, 30.12.2026), calculées **article par article** : chaque article reçoit une seule remise, la meilleure à laquelle il a droit ; livraison exclue ; TVA calculée par taux après remise ; détail enregistré dans `orders.discount_parts` (migration 005) et affiché ligne par ligne (panier, e-mail, compte) :
  - `visitPercent` 10 % sur tout pendant `visitHours` 12 h depuis la première visite. L'heure de la première visite est dans un cookie signé `aw_fv` (clé `visitSecret` dans `shop_settings`) : le client ne peut ni la prolonger ni la relancer.
  - `firstOrderPercent` 15 % **sur les granulés et les briquettes de bois** (choix du propriétaire, 30.12.2026 ; les autres articles gardent leur prix ou les 10 % s'ils sont encore valables) de la première commande de combustible avec au moins une palette entière de granulés ou de briquettes (`firstOrderPalletKg` 900 kg ; briquettes = produits de type « Holzbriketts »). « Première » = aucune commande précédente contenant des granulés ou des briquettes avec la même e-mail, la même adresse (rue normalisée + code postal) ou le même compte ; commandes annulées et paiements en ligne abandonnés exclus.
  - L'ancien bon de bienvenue (`voucherPercent`) est à 0, donc désactivé.

## Cloudflare Workers (version en ligne depuis le 30.12.2026)

Le même serveur Express tourne sur Cloudflare Workers, dans l'offre gratuite. Mise en ligne : guide « Mettre Adealte Heizwelt en ligne » (Neon + Cloudflare).

Mise en ligne automatique : à chaque envoi sur `main`, GitHub Actions (`.github/workflows/deploy.yml`) lance `npx wrangler deploy` dans `backend/`. Il faut deux secrets du dépôt GitHub : `CLOUDFLARE_API_TOKEN` (jeton « Modifier Cloudflare Workers ») et `CLOUDFLARE_ACCOUNT_ID`. On peut aussi la relancer à la main : Actions > Deploy > Run workflow.

| Fichier | Rôle |
| --- | --- |
| `wrangler.jsonc` | configuration du Worker : fichiers statiques (`dist/`), tâche planifiée toutes les 6 h, variables non secrètes |
| `worker/index.mjs` | point d'entrée : une connexion à la base par requête, mise en place automatique (migrations + catalogue) à la première requête API d'une nouvelle version, comptage des visites après la réponse |
| `scripts/build-worker.js` | lancé par wrangler avant chaque envoi : regroupe les données du front, `index.html` et les migrations dans `worker/gen/`, remplit `dist/` (fichiers publics + back-office + `_headers`) |
| `worker/shims/` | remplaçants de `iconv-lite` et `vm`, inutilisables sur Workers |
| `test/worker.sh` | lance `wrangler dev` sur une base de test vide et passe `test/smoke.js` contre lui |

Secrets (dans Cloudflare, jamais dans le dépôt) : `DATABASE_URL`, `PUBLIC_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (jusqu'à la première connexion admin, qui crée le compte), `BANK_HOLDER`, `BANK_IBAN`, `BANK_BIC`, `ADMIN_NOTIFY_EMAIL`, `RESEND_API_KEY`, `MAIL_FROM`. Facultatif : `PBKDF2_ITER`, `PASSWORD_HASH=scrypt` (avec Workers Paid).

Limites gratuites prises en compte : 10 ms de calcul par requête (d'où PBKDF2 25 000 tours, environ 5 ms), pièces jointes dans Neon (R2 exige une carte), relances et nettoyage dans la tâche planifiée.

## Tableau de bord, clients, paniers, conversations (30.12.2026)

- `src/stats.js` : visites et visiteurs par jour, pays et région (Cloudflare), caisse ouverte, comptes créés. Aucune IP ni cookie : empreinte SHA-256 avec un sel du jour, effacée le lendemain. `GET /api/admin/stats?from&to`.
- `src/routes/adminCustomers.js` : fiches clients (comptes et invités), export CSV, paniers sans commande, relance unique avec accord (case « Erinnerung per E-Mail erlauben », UWG § 7), désinscription, journal des consultations (`admin_access_log`).
- `src/routes/carts.js` : panier enregistré à la caisse dès l'e-mail donné ; relance automatique à 24 h, désactivée par défaut.
- `src/routes/messages.js` : messages par commande (lien avec jeton dans l'e-mail de confirmation, aussi sans compte), justificatif de virement JPG/PNG/HEIC/PDF ≤ 3 Mo (type vérifié sur le contenu), téléchargement seulement ; un justificatif ne marque jamais la commande payée.
- Aperçu du back-office avec données inventées : `scripts/admin-demo.js` (jamais servi par la boutique).
