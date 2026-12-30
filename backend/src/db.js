'use strict';
const { Pool, Client } = require('pg');

/* DATABASE_SSL: "verify" (Neon, Supabase: Zertifikat wird geprüft), "require" (verschlüsselt, ohne Prüfung), "disable" (lokal).
   SSL-Angaben in der Adresse (sslmode, channel_binding …) werden entfernt, damit nur DATABASE_SSL zählt. */
function sslOf() {
  const mode = (process.env.DATABASE_SSL || 'require').toLowerCase();
  return mode === 'disable' ? false : { rejectUnauthorized: mode === 'verify' };
}
function cleanUrl(u) {
  if (!u) return u;
  try {
    const x = new URL(u);
    ['sslmode', 'channel_binding', 'sslrootcert', 'sslcert', 'sslkey', 'ssl', 'uselibpqcompat'].forEach(k => x.searchParams.delete(k));
    return x.toString();
  } catch (e) { return u; }
}

/* Zwei Betriebsarten:
   - Node (Render, Tests): ein Pool für alle Anfragen.
   - Cloudflare Workers: Verbindungen dürfen nicht von einer Anfrage zur nächsten weiterleben. worker/index.mjs legt daher
     je Anfrage einen Speicher an (requestScope); q() nutzt darin eine eigene Verbindung, die am Ende der Anfrage schließt. */
let pool = null;
function getPool() {
  if (!pool) pool = new Pool({ connectionString: cleanUrl(process.env.DATABASE_URL), ssl: sslOf(), max: Number(process.env.DB_POOL_MAX || 5), idleTimeoutMillis: 10000, connectionTimeoutMillis: 20000 });
  return pool;
}
let als = null;
try { als = new (require('async_hooks').AsyncLocalStorage)(); } catch (e) { als = null; }

/* Für Workers: fn innerhalb eines Anfrage-Speichers ausführen. url: Adresse der Datenbank (Hyperdrive oder DATABASE_URL).
   close() wartet, bis keine Abfrage mehr läuft, und schließt dann die Verbindungen dieser Anfrage. */
function requestScope(url, ssl, fn) {
  const clients = [];
  let pending = 0;
  const open = async () => {
    const c = new Client({ connectionString: cleanUrl(url), ssl, connectionTimeoutMillis: 20000 });
    const query = c.query.bind(c);
    c.query = (...a) => { pending++; const p = query(...a); Promise.resolve(p).then(() => pending--, () => pending--); return p; };
    clients.push(c); await c.connect(); return c;
  };
  let main = null;
  const store = { client: () => (main || (main = open())), extra: open };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function close() {
    for (let i = 0; i < 200 && pending > 0; i++) await sleep(50);
    await Promise.all(clients.map(c => c.end().catch(() => {})));
  }
  return { run: () => als.run(store, fn), close };
}
const scope = () => (als && als.getStore()) || null;

async function q(text, params) {
  const s = scope();
  if (s) return (await s.client()).query(text, params);
  return getPool().query(text, params);
}

/* Führt fn in einer Transaktion aus; bei Fehler ROLLBACK. */
async function tx(fn) {
  const s = scope();
  const c = s ? await s.extra() : await getPool().connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { if (!s) c.release(); }
}

const end = () => (pool ? pool.end() : Promise.resolve());
module.exports = { get pool() { return getPool(); }, q, tx, end, requestScope, sslOf };
