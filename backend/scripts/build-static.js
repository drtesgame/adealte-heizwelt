'use strict';
/* Statische Fassung des Shops mit echten Adressen, z. B. für Vercel:
   PUBLIC_URL=https://www.example.de INDEX=1 node scripts/build-static.js ../dist
   Schreibt für jede Seite und Sprache eine eigene index.html (Titel, Beschreibung, kanonische Adresse, hreflang, Produktdaten),
   dazu sitemap.xml, robots.txt und 404.html. STATIC_API=1: Konto und Bestellungen über /api (Vercel leitet an Render weiter). Ohne STATIC_API laufen Konto und Bestellungen nur im Browser (wie die Vorschau). */
const fs = require('fs');
const path = require('path');
const { load, SITE } = require('../src/siteData');
const seo = require('../src/seo');

const out = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'dist'));
// Sur Vercel : adresse du projet et indexation en production prises automatiquement si PUBLIC_URL / INDEX ne sont pas donnés
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '';
const origin = (process.env.PUBLIC_URL || vercelUrl).replace(/\/$/, '');
const index = process.env.INDEX ? process.env.INDEX === '1' : process.env.VERCEL_ENV === 'production';
if (!/^https?:\/\//.test(origin)) { console.error('PUBLIC_URL fehlt (z. B. https://www.example.de).'); process.exit(1); }
if (out === SITE || out.startsWith(SITE + path.sep)) { console.error('Ziel darf nicht im Ordner site/ liegen.'); process.exit(1); }

const AW = load();
fs.rmSync(out, { recursive: true, force: true });
const copy = (src, dst) => {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name.startsWith('.') || /\.md$/i.test(e.name) || e.name === 'index.html') continue;
    const a = path.join(src, e.name), b = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copy(a, b); } else fs.copyFileSync(a, b);
  }
};
fs.mkdirSync(out, { recursive: true });
copy(SITE, out);

const write = (rel, body) => { const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); };
const all = ['start', ...AW.CATS.map(c => 'kategorie-' + c.id), ...AW.PRODUCTS.map(p => 'produkt-' + p.slug), 'rechner', 'kontakt', ...AW.LEGAL_IDS,
  'warenkorb', 'kasse', 'bestellt', 'konto', 'passwort-vergessen', 'passwort-neu', 'vertrag-widerrufen', 'sortiment'];
let n = 0;
for (const r of all) for (const l of AW.seo.LANGS) {
  const p = AW.seo.toPath(r, l);
  const res = seo.page(p, origin, index);
  if (res.status !== 200) throw new Error(`${p}: ${res.status}`);
  write(path.join(p, 'index.html'), res.html); n++;
}
write('404.html', seo.page('/404-nicht-gefunden', origin, false).html);
write('sitemap.xml', AW.seo.sitemap(origin));
write('robots.txt', AW.seo.robots(origin, index));
// STATIC_API=1 : la page parle à l'API sous /api (Vercel la transmet au serveur Render, voir vercel.json à la racine)
if (process.env.STATIC_API === '1') write('config.js', "window.AW_API = '/api';\n");
console.log(`${n} Seiten nach ${out} geschrieben${index ? '' : ' (noindex: INDEX=1 setzen, wenn die Seite in Google erscheinen soll)'}.`);
