'use strict';
/* Liest die Kataloge und Texte des Fronts (site/*.js) ein, damit Back end und Front dieselben Daten nutzen. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SITE = process.env.SITE_DIR || path.join(__dirname, '..', '..', 'site');
let cache = null;
function load() {
  if (cache) return cache;
  const ctx = { console };
  ctx.window = ctx; // wie im Browser: window ist das globale Objekt
  vm.createContext(ctx);
  for (const f of ['data.js', 'i18n.js', 'legal.js', 'seo.js']) {
    vm.runInContext(fs.readFileSync(path.join(SITE, f), 'utf8'), ctx, { filename: f });
  }
  cache = ctx.AW;
  return cache;
}
module.exports = { load, SITE };
