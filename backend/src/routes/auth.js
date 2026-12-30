'use strict';
const express = require('express');
const { q, tx } = require('../db');
const S = require('../security');
const M = require('../mail');
const { str, mailOk, SAL, ah, bad, lang, adrOut } = require('../util');
const { settings } = require('../catalog');
const r = express.Router();

async function meOf(id) {
  const c = await q('SELECT * FROM customers WHERE id=$1', [id]);
  if (!c.rows[0]) return null;
  const u = c.rows[0];
  const [cp, ad] = await Promise.all([
    q('SELECT code, expires_at, redeemed_at FROM coupons WHERE customer_id=$1', [id]),
    q('SELECT * FROM addresses WHERE customer_id=$1 ORDER BY created_at', [id])
  ]);
  const v = cp.rows[0];
  return {
    id: u.id, anrede: u.salutation, vorname: u.first_name, nachname: u.last_name, email: u.email, lang: u.lang,
    verified: !!u.email_verified_at, created: new Date(u.created_at).getTime(),
    voucher: v ? { code: v.code, expires: new Date(v.expires_at).getTime(), redeemed: v.redeemed_at ? new Date(v.redeemed_at).getTime() : false } : null,
    addresses: ad.rows.map(adrOut)
  };
}

async function sendVerify(customer) {
  const token = S.newToken();
  await q(`INSERT INTO email_tokens (customer_id, purpose, token_hash, expires_at) VALUES ($1,'verify',$2, now() + interval '48 hours')`, [customer.id, S.sha(token)]);
  await M.send({ to: customer.email, ...M.verifyMail(customer.lang, customer.first_name, token) });
}

r.get('/me', ah(async (req, res) => res.json({ me: req.customerId ? await meOf(req.customerId) : null })));

r.post('/register', ah(async (req, res) => {
  const b = req.body || {};
  const d = { anrede: str(b.anrede, 20), vorname: str(b.vorname, 100), nachname: str(b.nachname, 100), email: str(b.email, 254).toLowerCase(), pw: typeof b.pw === 'string' ? b.pw : '' };
  if (!SAL.includes(d.anrede) || !d.vorname || !d.nachname) return bad(res, 'name');
  if (!mailOk(d.email)) return bad(res, 'email');
  if (d.pw.length < 10 || d.pw.length > 200) return bad(res, 'password');
  if (b.ok !== true) return bad(res, 'terms');
  if (await S.limited(req, 'register', d.email)) return bad(res, 'rate_limited', 429);
  const exists = await q('SELECT 1 FROM customers WHERE lower(email)=$1', [d.email]);
  if (exists.rows.length) return bad(res, 'exists', 409);
  const c = await q(`INSERT INTO customers (salutation, first_name, last_name, email, password_hash, lang) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [d.anrede, d.vorname, d.nachname, d.email, await S.hashPassword(d.pw), lang(b.lang)]);
  await S.createSession(res, { customerId: c.rows[0].id });
  await sendVerify(c.rows[0]).catch(e => console.error('verify mail', e.message));
  await require('../stats').signup(require('../stats').whoOf(req)).catch(e => console.error('stats', e.message)); // nur Zahl je Tag und Herkunft
  res.status(201).json({ me: await meOf(c.rows[0].id) });
}));

r.post('/login', ah(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase(); const pw = req.body?.pw;
  if (await S.limited(req, 'login', email)) return bad(res, 'rate_limited', 429);
  const c = await q('SELECT id, password_hash FROM customers WHERE lower(email)=$1', [email]);
  const ok = await S.verifyPassword(pw, c.rows[0]?.password_hash);
  if (!ok) return bad(res, 'invalid_login', 401); // gleiche Antwort für unbekannte E-Mail und falsches Passwort
  if (S.needsRehash(c.rows[0].password_hash)) await q('UPDATE customers SET password_hash=$1 WHERE id=$2', [await S.hashPassword(pw), c.rows[0].id]);
  await S.createSession(res, { customerId: c.rows[0].id });
  res.json({ me: await meOf(c.rows[0].id) });
}));

r.post('/logout', ah(async (req, res) => { await S.destroySession(req, res, false); res.json({ ok: true }); }));

r.post('/verify', ah(async (req, res) => {
  const t = str(req.body?.token, 200);
  const set = await settings();
  const out = await tx(async c => {
    const k = await c.query(`UPDATE email_tokens SET used_at=now() WHERE token_hash=$1 AND purpose='verify' AND used_at IS NULL AND expires_at > now() RETURNING customer_id`, [S.sha(t)]);
    if (!k.rows[0]) return null;
    const id = k.rows[0].customer_id;
    await c.query('UPDATE customers SET email_verified_at = COALESCE(email_verified_at, now()) WHERE id=$1', [id]);
    // Gastbestellungen mit derselben, jetzt bestätigten E-Mail-Adresse ins Konto übernehmen
    await c.query('UPDATE orders SET customer_id=$1 WHERE customer_id IS NULL AND lower(email)=(SELECT lower(email) FROM customers WHERE id=$1)', [id]);
    // Willkommensgutschein startet mit der Bestätigung (K2, C2) – einmal je Konto
    // … und nur einmal je E-Mail-Adresse: kein neuer Gutschein nach Löschen und Neuanlegen des Kontos (Audit 28.12.2026)
    const claim = await c.query(`INSERT INTO welcome_claims (email_hash) SELECT sha256(convert_to(lower(email), 'UTF8')) FROM customers WHERE id=$1 ON CONFLICT DO NOTHING RETURNING 1`, [id]);
    if (claim.rows[0] && set.voucherPercent > 0) await c.query(`INSERT INTO coupons (customer_id, code, percent, expires_at) VALUES ($1,$2,$3, now() + ($4 || ' hours')::interval) ON CONFLICT (customer_id) DO NOTHING`,
      [id, 'WARM-' + S.code8(), set.voucherPercent, String(set.voucherHours)]);
    return id;
  });
  if (!out) return bad(res, 'invalid_token');
  res.json({ ok: true });
}));

r.post('/resend-verification', S.requireCustomer, ah(async (req, res) => {
  if (await S.limited(req, 'verify_resend')) return bad(res, 'rate_limited', 429);
  const c = await q('SELECT * FROM customers WHERE id=$1 AND email_verified_at IS NULL', [req.customerId]);
  if (c.rows[0]) await sendVerify(c.rows[0]);
  res.json({ ok: true });
}));

r.post('/forgot', ah(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  if (!(await S.limited(req, 'forgot', email)) && mailOk(email)) {
    const c = await q('SELECT id, lang FROM customers WHERE lower(email)=$1', [email]);
    if (c.rows[0]) {
      const token = S.newToken();
      await q(`INSERT INTO email_tokens (customer_id, purpose, token_hash, expires_at) VALUES ($1,'reset',$2, now() + interval '30 minutes')`, [c.rows[0].id, S.sha(token)]);
      await M.send({ to: email, ...M.resetMail(c.rows[0].lang, token) }).catch(e => console.error('reset mail', e.message));
    }
  }
  res.json({ ok: true }); // immer gleiche Antwort (K1)
}));

r.post('/reset', ah(async (req, res) => {
  const t = str(req.body?.token, 200); const pw = req.body?.pw;
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 200) return bad(res, 'password');
  const hash = await S.hashPassword(pw);
  const ok = await tx(async c => {
    const k = await c.query(`UPDATE email_tokens SET used_at=now() WHERE token_hash=$1 AND purpose='reset' AND used_at IS NULL AND expires_at > now() RETURNING customer_id`, [S.sha(t)]);
    if (!k.rows[0]) return false;
    await c.query('UPDATE customers SET password_hash=$1 WHERE id=$2', [hash, k.rows[0].customer_id]);
    await c.query(`UPDATE email_tokens SET used_at=now() WHERE customer_id=$1 AND purpose='reset' AND used_at IS NULL`, [k.rows[0].customer_id]);
    await c.query('DELETE FROM sessions WHERE customer_id=$1', [k.rows[0].customer_id]);
    return true;
  });
  if (!ok) return bad(res, 'invalid_token');
  res.json({ ok: true });
}));

module.exports = { router: r, meOf };
