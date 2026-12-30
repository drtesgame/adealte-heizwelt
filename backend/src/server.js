'use strict';
const path = require('path');
const fs = require('fs');
const zlib = require('zlib');
const express = require('express');
const S = require('./security');
const { migrate } = require('./migrate');
const { purge } = require('./jobs');
const { SITE, load } = require('./siteData');
const seo = require('./seo');

/* Text-Dateien (JS, CSS, SVG, HTML) gzip-komprimiert ausliefern, im Speicher zwischengespeichert. Spart rund 75 % der Datenmenge. */
const TYPES = { js: 'application/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml' };
const zcache = new Map();
function sendText(req, res, type, body, etag) {
  res.setHeader('Content-Type', type); res.setHeader('Vary', 'Accept-Encoding');
  if (etag) { res.setHeader('ETag', etag); if (req.headers['if-none-match'] === etag) return res.status(304).end(); }
  if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && body.length > 1024) {
    const key = etag || null; let z = key && zcache.get(key);
    if (!z) { z = zlib.gzipSync(body, { level: 9 }); if (key) zcache.set(key, z); }
    res.setHeader('Content-Encoding', 'gzip'); return res.send(z);
  }
  res.send(body);
}
function sendStatic(req, res, next) {
  const file = path.join(SITE, path.normalize(req.path).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(SITE + path.sep)) return res.status(404).end();
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return next();
    const ext = path.extname(file).slice(1).toLowerCase();
    res.setHeader('Cache-Control', S.PROD ? 'public, max-age=3600' : 'no-cache');
    sendText(req, res, TYPES[ext], fs.readFileSync(file), `W/"${st.size.toString(16)}-${st.mtimeMs.toString(16)}"`);
  });
}

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', Number(process.env.TRUST_PROXY || 1));  // 1 = nur Render davor; 2 = Vercel leitet /api an Render weiter
  app.use(S.headers);
  // Stripe schickt Zahlungsbestätigungen an diese Adresse; die Signatur braucht den unveränderten Text, daher vor express.json
  app.post('/api/pay/stripe/webhook', express.raw({ type: '*/*', limit: '200kb' }), (req, res, next) => require('./routes/pay').stripeWebhook(req, res).catch(next));
  app.use(express.json({ limit: '100kb' }));

  // Front im API-Modus: config.js schaltet site/app.js auf den Server um
  app.get('/config.js', (req, res) => { res.type('application/javascript').setHeader('Cache-Control', 'no-store'); res.send("window.AW_API = '/api';\n"); });

  const api = express.Router();
  api.use(S.sessionMiddleware); // Sitzung nur für die API lesen: keine Datenbankabfrage je Bild oder Skript
  api.use(S.firstVisit);
  api.use(S.csrf);
  api.use('/', require('./routes/public'));
  api.use('/auth', require('./routes/auth').router);
  api.use('/account', require('./routes/account'));
  api.use('/orders', require('./routes/orders'));
  api.use('/pay', require('./routes/pay').router);
  api.use('/reviews', require('./routes/reviews'));
  api.use('/admin', require('./routes/admin'));
  api.use((req, res) => res.status(404).json({ error: 'not_found' }));
  app.use('/api', api);

  app.use('/admin', (req, res, next) => { res.setHeader('X-Robots-Tag', 'noindex, nofollow'); res.setHeader('Cache-Control', 'no-store'); next(); }, express.static(path.join(__dirname, '..', 'admin'), { index: 'index.html' }));

  // Seiten mit echten Adressen (/produkt/…, /kategorie/…, /fr/…): jede bekommt ihren eigenen <head> (Titel, Beschreibung,
  // kanonische Adresse, hreflang, Produktdaten). Nur im Livebetrieb (NODE_ENV=production) dürfen Suchmaschinen indexieren.
  const origin = req => (process.env.PUBLIC_URL || '').replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;
  app.get('/robots.txt', (req, res) => { res.type('text/plain').setHeader('Cache-Control', 'public, max-age=3600'); res.send(load().seo.robots(origin(req), S.PROD)); });
  app.get('/sitemap.xml', (req, res) => { res.type('application/xml').setHeader('Cache-Control', 'public, max-age=3600'); res.send(load().seo.sitemap(origin(req))); });
  app.get('*', (req, res, next) => {
    if (/\.[a-z0-9]+$/i.test(req.path) && req.path !== '/index.html') return next();
    const r = seo.page(req.path, origin(req), S.PROD);
    if (r.redirect) { const q = req.originalUrl.indexOf('?'); return res.redirect(301, r.redirect + (q >= 0 ? req.originalUrl.slice(q) : '')); }
    res.status(r.status).setHeader('Cache-Control', 'no-cache');
    if (r.status !== 200) res.setHeader('X-Robots-Tag', 'noindex');
    sendText(req, res, 'text/html; charset=utf-8', Buffer.from(r.html));
  });

  // Nur die Dateien des Shops ausliefern, keine internen Notizen (LISEZMOI.md, IMAGES.md, SPECS.md …)
  const PUBLIC_EXT = /\.(js|css|webp|png|jpe?g|svg|ico|woff2?|txt|webmanifest)$/i;
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.split('/').some(seg => seg.startsWith('.')) || !PUBLIC_EXT.test(req.path)) return res.status(404).type('text/plain').send('Nicht gefunden');
    if (/\.(js|css|svg)$/i.test(req.path)) return sendStatic(req, res, next);
    next();
  });
  app.use(express.static(SITE, { index: false, maxAge: S.PROD ? '1h' : 0 }));

  app.use((err, req, res, next) => {
    console.error(err);
    if (res.headersSent) return next(err);
    res.status(err.type === 'entity.parse.failed' ? 400 : 500).json({ error: err.type === 'entity.parse.failed' ? 'bad_json' : 'server_error' });
  });
  return app;
}

async function main() {
  if (!process.env.DATABASE_URL) { console.error('DATABASE_URL fehlt.'); process.exit(1); }
  await migrate();
  // Kostenloses Render hat keine Konsole: Katalog und Admin-Konto daher beim Start einrichten.
  // seed() ergänzt Produkte und Fotos aus site/data.js und lässt im Back-Office geänderte Preise unverändert.
  if (process.env.SEED_ON_START !== '0') await require('./seed').seed();
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await require('./adminAccount').ensureAdmin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    console.warn('Hinweis: ADMIN_PASSWORD ist gesetzt. Nach der ersten Anmeldung im Back-Office die Variable in Render löschen.');
  }
  if (S.PROD && !/^https:\/\//.test(process.env.PUBLIC_URL || '')) console.warn('Hinweis: PUBLIC_URL fehlt oder ist nicht https. Links in E-Mails (Bestätigung, Passwort) funktionieren dann nicht.');
  const P = require('./payments');
  console.log('Zahlungsarten:', P.methods().join(', '));
  if (P.stripeOn() && !process.env.STRIPE_WEBHOOK_SECRET) console.warn('Hinweis: STRIPE_WEBHOOK_SECRET fehlt. Kartenzahlungen werden dann nur beim Zurückkehren des Kunden geprüft.');
  if (!process.env.BANK_IBAN) console.warn('Hinweis: BANK_IBAN fehlt. Kunden bekommen bei Vorkasse keine Bankverbindung in der Bestellbestätigung.');
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, () => console.log(`Adealte Heizwelt läuft auf Port ${port}`));
  const run = () => purge().catch(e => console.error('purge', e.message));
  run(); setInterval(run, 6 * 3600e3).unref();
}
module.exports = { createApp };
if (require.main === module) main();
