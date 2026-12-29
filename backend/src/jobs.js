'use strict';
/* K7: Aufräumen – abgelaufene Sitzungen, alte Versuche und Einmal-Links löschen */
const { q, pool } = require('./db');
async function purge() {
  const a = await q('DELETE FROM sessions WHERE expires_at < now()');
  const b = await q(`DELETE FROM auth_attempts WHERE created_at < now() - interval '2 days'`);
  const c = await q(`DELETE FROM email_tokens WHERE expires_at < now() - interval '7 days'`);
  return { sessions: a.rowCount, attempts: b.rowCount, tokens: c.rowCount };
}
module.exports = { purge };
if (require.main === module) purge().then(r => { console.log('Bereinigt:', r); return pool.end(); }).catch(e => { console.error(e); process.exit(1); });
