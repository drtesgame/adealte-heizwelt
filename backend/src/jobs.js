'use strict';
/* K7: Aufräumen – abgelaufene Sitzungen, alte Versuche und Einmal-Links löschen */
const { q, end } = require('./db');
async function purge() {
  const a = await q('DELETE FROM sessions WHERE expires_at < now()');
  const b = await q(`DELETE FROM auth_attempts WHERE created_at < now() - interval '2 days'`);
  const c = await q(`DELETE FROM email_tokens WHERE expires_at < now() - interval '7 days'`);
  // Besucherzählung: Zufallswerte und Hashwerte vergangener Tage löschen (danach keine Zuordnung mehr möglich)
  const day = require('./stats').today();
  const d = await q('DELETE FROM stat_seen WHERE day < $1', [day]);
  await q('DELETE FROM stat_salts WHERE day < $1', [day]);
  // Warenkörbe ohne Bestellung nach 90 Tagen löschen (Datenschutzerklärung), bestellte nach 30 Tagen (die Bestellung bleibt)
  const carts = await q(`DELETE FROM carts WHERE (ordered_at IS NULL AND updated_at < now() - interval '90 days') OR ordered_at < now() - interval '30 days'`);
  await q(`DELETE FROM admin_access_log WHERE created_at < now() - interval '2 years'`);
  // Anhänge (Überweisungsbelege) 90 Tage nach dem Hochladen löschen (Datenschutzerklärung)
  const files = await q(`DELETE FROM order_attachments WHERE created_at < now() - interval '90 days'`);
  // Erinnerung an den Warenkorb, nur wenn im Back-Office eingeschaltet und nur mit Einwilligung
  const reminders = await require('./routes/carts').remindDue();
  return { sessions: a.rowCount, attempts: b.rowCount, tokens: c.rowCount, visitorHashes: d.rowCount, carts: carts.rowCount, files: files.rowCount, reminders };
}
module.exports = { purge };
if (require.main === module) purge().then(r => { console.log('Bereinigt:', r); return end(); }).catch(e => { console.error(e); process.exit(1); });
