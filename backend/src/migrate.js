'use strict';
/* Spielt alle SQL-Dateien aus migrations/ der Reihe nach ein, jede genau einmal.
   Auf Cloudflare gibt es kein Dateisystem: dort übergibt worker/index.mjs die Dateien mit setFiles(). */
const { q, tx, end } = require('./db');

let bundled = null;
const setFiles = list => { bundled = list; };
function files() {
  if (bundled) return bundled;
  const fs = require('fs'); const path = require('path');
  const dir = path.join(__dirname, '..', 'migrations');
  return fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort().map(name => ({ name, sql: fs.readFileSync(path.join(dir, name), 'utf8') }));
}

async function migrate() {
  await q('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await q('SELECT name FROM schema_migrations')).rows.map(r => r.name));
  for (const f of files()) {
    if (done.has(f.name)) continue;
    await tx(async c => { await c.query(f.sql); await c.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f.name]); });
    console.log('Migration angewendet:', f.name);
  }
}

module.exports = { migrate, setFiles };
if (require.main === module) migrate().then(() => end()).catch(e => { console.error(e); process.exit(1); });
