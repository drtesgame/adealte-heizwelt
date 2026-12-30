'use strict';
const express = require('express');
const { q } = require('../db');
const S = require('../security');
const { str, mailOk, SAL, ah, bad, adrIn, adrOut } = require('../util');
const { ordersFor } = require('../orderShape');
const { meOf } = require('./auth');
const r = express.Router();
r.use(S.requireCustomer);

r.patch('/', ah(async (req, res) => {
  const b = req.body || {};
  const d = { anrede: str(b.anrede, 20), vorname: str(b.vorname, 100), nachname: str(b.nachname, 100), email: str(b.email, 254).toLowerCase() };
  if (!SAL.includes(d.anrede) || !d.vorname || !d.nachname) return bad(res, 'name');
  if (!mailOk(d.email)) return bad(res, 'email');
  const cur = (await q('SELECT email FROM customers WHERE id=$1', [req.customerId])).rows[0];
  const taken = await q('SELECT 1 FROM customers WHERE lower(email)=$1 AND id<>$2', [d.email, req.customerId]);
  if (taken.rows.length) return bad(res, 'email_taken', 409);
  const changed = cur.email.toLowerCase() !== d.email;
  // Neue E-Mail-Adresse nur mit dem aktuellen Passwort: sonst könnte jemand mit einer fremden offenen Sitzung
  // die Adresse ändern und über „Passwort vergessen“ das Konto übernehmen (Audit 28.12.2026)
  if (changed) {
    if (await S.limited(req, 'email_change', cur.email)) return bad(res, 'rate_limited', 429);
    const h = await q('SELECT password_hash FROM customers WHERE id=$1', [req.customerId]);
    if (!(await S.verifyPassword(b.pw, h.rows[0]?.password_hash))) return bad(res, 'old_password', 403);
  }
  // Neue E-Mail-Adresse muss erneut bestätigt werden (K5)
  await q(`UPDATE customers SET salutation=$1, first_name=$2, last_name=$3, email=$4 ${changed ? ', email_verified_at=NULL' : ''} WHERE id=$5`, [d.anrede, d.vorname, d.nachname, d.email, req.customerId]);
  res.json({ me: await meOf(req.customerId), reverify: changed });
}));

r.post('/password', ah(async (req, res) => {
  const { old, neu } = req.body || {};
  const c = await q('SELECT password_hash FROM customers WHERE id=$1', [req.customerId]);
  if (!(await S.verifyPassword(old, c.rows[0]?.password_hash))) return bad(res, 'old_password', 403);
  if (typeof neu !== 'string' || neu.length < 10 || neu.length > 200) return bad(res, 'password');
  await q('UPDATE customers SET password_hash=$1 WHERE id=$2', [await S.hashPassword(neu), req.customerId]);
  await q(`UPDATE email_tokens SET used_at=now() WHERE customer_id=$1 AND purpose='reset' AND used_at IS NULL`, [req.customerId]);
  // andere Sitzungen beenden, aktuelle behalten
  await q('DELETE FROM sessions WHERE customer_id=$1 AND token_hash<>$2', [req.customerId, S.sha(req.cookies.aw_sid)]);
  res.json({ ok: true });
}));

r.get('/addresses', ah(async (req, res) => {
  const a = await q('SELECT * FROM addresses WHERE customer_id=$1 ORDER BY created_at', [req.customerId]);
  res.json({ addresses: a.rows.map(adrOut) });
}));
r.post('/addresses', ah(async (req, res) => {
  const a = adrIn(req.body);
  if (a.error) return bad(res, a.error);
  const n = await q('SELECT count(*)::int n FROM addresses WHERE customer_id=$1', [req.customerId]);
  if (n.rows[0].n >= 20) return bad(res, 'too_many');
  await q('INSERT INTO addresses (customer_id, first_name, last_name, street, zip, city, phone) VALUES ($1,$2,$3,$4,$5,$6,$7)', [req.customerId, a.first_name, a.last_name, a.street, a.zip, a.city, a.phone]);
  res.status(201).json({ me: await meOf(req.customerId) });
}));
r.delete('/addresses/:id', ah(async (req, res) => {
  await q('DELETE FROM addresses WHERE id=$1::uuid AND customer_id=$2', [req.params.id, req.customerId]).catch(() => {});
  res.json({ me: await meOf(req.customerId) });
}));

r.get('/orders', ah(async (req, res) => res.json({ orders: await ordersFor('o.customer_id=$1', [req.customerId]) })));

/* K6: Auskunft und Datenübertragbarkeit (Art. 15, 20 DSGVO) */
r.get('/export', ah(async (req, res) => {
  const me = await meOf(req.customerId);
  const orders = await ordersFor('o.customer_id=$1', [req.customerId]);
  res.json({ exportiert: new Date().toISOString(), konto: { anrede: me.anrede, vorname: me.vorname, nachname: me.nachname, email: me.email, erstellt: new Date(me.created).toISOString(), email_bestaetigt: me.verified, gutschein: me.voucher }, adressen: me.addresses, bestellungen: orders });
}));

/* K6: Konto löschen (Art. 17 DSGVO). Bestellungen bleiben wegen Aufbewahrungspflichten, ohne Kontobezug. */
r.delete('/', ah(async (req, res) => {
  await q('DELETE FROM customers WHERE id=$1', [req.customerId]);
  S.setCookie(res, 'aw_sid', '', { maxAge: 0 });
  res.json({ ok: true });
}));

module.exports = r;
