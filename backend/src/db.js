'use strict';
const { Pool } = require('pg');

/* DATABASE_SSL: "verify" (Neon, Supabase: Zertifikat wird geprüft), "require" (verschlüsselt, ohne Prüfung), "disable" (lokal).
   SSL-Angaben in der Adresse (sslmode, channel_binding …) werden entfernt, damit nur DATABASE_SSL zählt. */
const mode = (process.env.DATABASE_SSL || 'require').toLowerCase();
const ssl = mode === 'disable' ? false : { rejectUnauthorized: mode === 'verify' };
function cleanUrl(u) {
  if (!u) return u;
  try {
    const x = new URL(u);
    ['sslmode', 'channel_binding', 'sslrootcert', 'sslcert', 'sslkey', 'ssl', 'uselibpqcompat'].forEach(k => x.searchParams.delete(k));
    return x.toString();
  } catch (e) { return u; }
}
/* Kurze Leerlaufzeit: offene Verbindungen schließen bald, damit eine kostenlose Datenbank (Neon) schlafen gehen kann */
const pool = new Pool({ connectionString: cleanUrl(process.env.DATABASE_URL), ssl, max: Number(process.env.DB_POOL_MAX || 5), idleTimeoutMillis: 10000, connectionTimeoutMillis: 20000 });

async function q(text, params) { return pool.query(text, params); }

/* Führt fn in einer Transaktion aus; bei Fehler ROLLBACK. */
async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { c.release(); }
}

module.exports = { pool, q, tx };
