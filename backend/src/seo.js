'use strict';
/* Seiten mit eigenem <head> ausliefern: Titel, Beschreibung, kanonische Adresse, Sprachversionen (hreflang),
   Produktdaten (JSON-LD) und ein kurzer Inhalt für Suchmaschinen. Die Angaben kommen aus site/seo.js,
   dieselbe Datei, die der Browser beim Blättern nutzt. */
const fs = require('fs');
const path = require('path');
const { load, SITE } = require('./siteData');

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = o => JSON.stringify(o).replace(/</g, '\\u003c');

/* Kurzer Inhalt im <main>, den die App beim Start ersetzt: Überschrift, Text und Links für Suchmaschinen ohne JavaScript */
function prerender(AW, H) {
  const S = AW.seo, l = H.lang, r = H.route;
  const pick = v => Array.isArray(v) ? (v[S.LANGS.indexOf(l)] ?? v[0]) : v;
  const tx = (k, fb) => (AW.TX[k] ? pick(AW.TX[k]) : fb);
  const link = (route, text) => `<li><a href="${esc(S.toPath(route, l))}">${esc(text)}</a></li>`;
  const cats = `<ul>${AW.CATS.map(c => link('kategorie-' + c.id, tx('cat_' + c.id, c.id))).join('')}</ul>`;
  let body = '';
  if (H.status !== 200) body = `<h1>${esc(H.title)}</h1><p><a href="${esc(S.toPath('start', l))}">Adealte Heizwelt</a></p>${cats}`;
  else if (r === 'start' || r === 'sortiment') body = `<h1>${esc(H.title)}</h1><p>${esc(H.description)}</p>${cats}<ul>${AW.PRODUCTS.map(p => link('produkt-' + p.slug, pick(p.name))).join('')}</ul>`;
  else if (r.startsWith('kategorie-')) { const c = r.slice(10); body = `<h1>${esc(tx('cat_' + c, c))}</h1><p>${esc(tx('intro_' + c, ''))}</p><ul>${AW.PRODUCTS.filter(p => p.cat === c).map(p => link('produkt-' + p.slug, pick(p.name))).join('')}</ul>${cats}`; }
  else if (r.startsWith('produkt-')) { const p = AW.PRODUCTS.find(x => x.slug === r.slice(8)); body = `<h1>${esc(pick(p.name))}</h1><p>${esc(pick(p.desc))}</p><p>${esc(H.description)}</p><p><a href="${esc(S.toPath('kategorie-' + p.cat, l))}">${esc(tx('cat_' + p.cat, p.cat))}</a></p>`; }
  else body = `<h1>${esc(H.title.replace(/ \| Adealte Heizwelt$/, ''))}</h1>`;
  return `<div class="wrap empty">${body}</div>`;
}

/* index.html für eine Seite anpassen. index: true nur im Livebetrieb (sonst überall noindex). */
function renderPage(html, H, origin, index) {
  const AW = load();
  const canIndex = index && H.index;
  const head = [
    '<base href="/">',
    ...(H.canonical ? [`<link rel="canonical" href="${esc(H.canonical)}">`] : []),
    ...H.alternates.map(a => `<link rel="alternate" hreflang="${esc(a.lang)}" href="${esc(a.href)}">`),
    `<meta property="og:site_name" content="Adealte Heizwelt">`,
    `<meta property="og:title" content="${esc(H.title)}">`,
    `<meta property="og:description" content="${esc(H.description)}">`,
    `<meta property="og:type" content="${esc(H.ogType)}">`,
    `<meta property="og:url" content="${esc(H.canonical || origin + H.path)}">`,
    `<meta property="og:locale" content="${esc(H.ogLocale)}">`,
    ...(H.image ? [`<meta property="og:image" content="${esc(origin + H.image)}">`] : []),
    ...H.jsonld.map(j => `<script type="application/ld+json">${ld(j)}</script>`)
  ].join('\n');
  return html
    .replace(/<html lang="[a-z]+">/, () => `<html lang="${H.lang}"${canIndex ? ' data-index="1"' : ''}>`)
    .replace(/<meta charset="utf-8">\n/, m => m + head + '\n')
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(H.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(H.description)}">`)
    .replace(/<meta name="robots" content="[^"]*">/, () => `<meta name="robots" content="${canIndex ? H.robots : 'noindex'}">`)
    .replace(/<main id="main" tabindex="-1">[\s\S]*?<\/main>/, () => `<main id="main" tabindex="-1">${prerender(AW, H)}</main>`);
}

let tpl = null;
const template = () => tpl || (tpl = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'));

/* Seite zu einer Adresse: { status, redirect } oder { status, html } */
function page(reqPath, origin, index) {
  const AW = load();
  const { lang, route } = AW.seo.fromPath(reqPath);
  const H = AW.seo.head(route || '\u0000', lang, origin);
  if (H.status === 200 && reqPath !== H.path) return { status: 301, redirect: H.path };  // z. B. /fr → /fr/, /produkt/x/ → /produkt/x
  if (H.status === 404) H.path = reqPath;
  return { status: H.status, html: renderPage(template(), H, origin, index) };
}

module.exports = { page, renderPage, prerender };
