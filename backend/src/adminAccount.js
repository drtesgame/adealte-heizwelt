'use strict';
/* Admin-Konto anlegen oder Passwort ändern (beim Start aus ADMIN_EMAIL/ADMIN_PASSWORD oder mit npm run create-admin). */
const { q } = require('./db');
const { hashPassword } = require('./security');
async function ensureAdmin(rawEmail, pw) {
  const email = String(rawEmail || '').trim().toLowerCase();
  if (!email || String(pw || '').length < 12) throw new Error('ADMIN_EMAIL und ADMIN_PASSWORD (mindestens 12 Zeichen) setzen.');
  const h = await hashPassword(pw);
  const r = await q('UPDATE admins SET password_hash=$1 WHERE lower(email)=$2 RETURNING id', [h, email]);
  if (!r.rows.length) await q('INSERT INTO admins (email, password_hash) VALUES ($1,$2)', [email, h]);
  console.log('Admin-Konto bereit:', email);
}
module.exports = { ensureAdmin };
