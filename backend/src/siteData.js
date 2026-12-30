'use strict';
/* Liest die Kataloge und Texte des Fronts (site/*.js) ein, damit Back end und Front dieselben Daten nutzen.
   Auf Cloudflare gibt es weder Dateisystem noch vm: dort liefert worker/index.mjs die fertigen Daten mit setBundle(). */
const path = require('path');

// Ordner des Fronts (nur unter Node; auf Cloudflare gibt es __dirname nicht)
const SITE = process.env.SITE_DIR || (typeof __dirname === 'string' ? path.join(__dirname, '..', '..', 'site') : '/site');
let cache = null;
let html = null;
function setBundle(b) { cache = b.AW; html = b.indexHtml; }
function load() {
  if (cache) return cache;
  const fs = require('fs'); const vm = require('vm');
  const ctx = { console };
  ctx.window = ctx; // wie im Browser: window ist das globale Objekt
  vm.createContext(ctx);
  for (const f of ['data.js', 'i18n.js', 'legal.js', 'seo.js']) {
    vm.runInContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx, { filename: f });
  }
  cache = ctx.AW;
  return cache;
}
function indexHtml() {
  if (html == null) html = require('fs').readFileSync(path.join(SITE, 'index.html'), 'utf8');
  return html;
}
module.exports = { load, indexHtml, setBundle, SITE };
