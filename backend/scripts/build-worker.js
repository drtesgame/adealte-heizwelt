'use strict';
/* Bereitet die Cloudflare-Fassung vor (läuft automatisch vor „wrangler deploy“ und „wrangler dev“, siehe wrangler.jsonc):
   1. worker/gen/bundle.mjs: Katalog und Texte des Fronts (site/data.js, i18n.js, legal.js, seo.js), index.html und die
      SQL-Migrationen als ein Modul. Auf Cloudflare gibt es kein Dateisystem.
   2. dist/: die öffentlichen Dateien des Shops (ohne interne Notizen) und das Back-Office unter /admin/,
      dazu _headers mit denselben Sicherheitsangaben wie der Node-Server. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SITE = process.env.SITE_DIR || path.join(ROOT, '..', 'site');
const ADMIN = path.join(ROOT, 'admin');
const MIG = path.join(ROOT, 'migrations');
const GEN = path.join(ROOT, 'worker', 'gen');
const DIST = path.join(ROOT, 'dist');

const read = f => fs.readFileSync(f, 'utf8');
const hash = crypto.createHash('sha256');

// 1. Modul mit Daten, Seitenvorlage und Migrationen
const parts = ['data.js', 'i18n.js', 'legal.js', 'seo.js'].map(f => { const t = read(path.join(SITE, f)); hash.update(f + '\0' + t); return `// ---- site/${f}\n${t}\n;`; });
const indexHtml = read(path.join(SITE, 'index.html'));
const migrations = fs.readdirSync(MIG).filter(f => f.endsWith('.sql')).sort().map(name => { const sql = read(path.join(MIG, name)); hash.update(name + '\0' + sql); return { name, sql }; });
const build = hash.digest('hex').slice(0, 16);
fs.mkdirSync(GEN, { recursive: true });
fs.writeFileSync(path.join(GEN, 'bundle.mjs'), `/* Automatisch erzeugt von scripts/build-worker.js. Nicht von Hand ändern. */
const window = { AW: {} };
const AW = window.AW;
${parts.join('\n')}
export default { AW: window.AW, indexHtml: ${JSON.stringify(indexHtml)}, migrations: ${JSON.stringify(migrations)}, build: ${JSON.stringify(build)} };
`);

// 2. Statische Dateien
const PUBLIC_EXT = /\.(js|css|webp|png|jpe?g|svg|ico|woff2?|txt|webmanifest)$/i;
fs.rmSync(DIST, { recursive: true, force: true });
let count = 0;
function copyDir(from, to) {
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const src = path.join(from, e.name), dst = path.join(to, e.name);
    if (e.isDirectory()) copyDir(src, dst);
    else if (e.isFile() && PUBLIC_EXT.test(e.name)) { fs.mkdirSync(to, { recursive: true }); fs.copyFileSync(src, dst); count++; }
  }
}
copyDir(SITE, DIST);
fs.mkdirSync(path.join(DIST, 'admin'), { recursive: true });
for (const f of ['index.html', 'admin.js', 'admin.css']) { fs.copyFileSync(path.join(ADMIN, f), path.join(DIST, 'admin', f)); count++; }
// Front im API-Modus (wie GET /config.js beim Node-Server)
fs.writeFileSync(path.join(DIST, 'config.js'), "window.AW_API = '/api';\n");
// index.html liefert immer der Worker aus (eigener <head> je Seite)
fs.rmSync(path.join(DIST, 'index.html'), { force: true });

const SEC = [
  'X-Content-Type-Options: nosniff',
  'X-Frame-Options: DENY',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  "Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  'Strict-Transport-Security: max-age=31536000; includeSubDomains'
];
fs.writeFileSync(path.join(DIST, '_headers'), [
  '/*', ...SEC.map(h => '  ' + h), '  Cache-Control: public, max-age=3600',
  '/admin/*', '  X-Robots-Tag: noindex, nofollow', '  ! Cache-Control', '  Cache-Control: no-store',
  '/config.js', '  ! Cache-Control', '  Cache-Control: no-store', ''
].join('\n'));
fs.writeFileSync(path.join(GEN, 'headers.json'), JSON.stringify(SEC.map(h => { const i = h.indexOf(':'); return [h.slice(0, i), h.slice(i + 2)]; })));
console.log(`Cloudflare-Fassung vorbereitet: ${count} Dateien in dist/, Stand ${build}`);
