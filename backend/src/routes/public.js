'use strict';
const express = require('express');
const { q } = require('../db');
const S = require('../security');
const M = require('../mail');
const { catalog, settings } = require('../catalog');
const { PAYMENTS } = require('./orders');
const { str, mailOk, ah, bad, lang } = require('../util');
const r = express.Router();

r.get('/health', ah(async (req, res) => {
  try { await q('SELECT 1'); res.json({ ok: true, db: 'ok' }); }
  catch (e) { res.status(503).json({ ok: false, db: 'down' }); }
}));

r.get('/csrf', (req, res) => res.json({ token: S.issueCsrf(req, res) }));

r.get('/catalog', ah(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ products: await catalog(), settings: { ...(await settings()), paymentMethods: PAYMENTS() }, visitStart: req.visitStart, now: Date.now() });
}));

r.post('/contact', ah(async (req, res) => {
  const b = req.body || {};
  const d = { name: str(b.name, 120), email: str(b.email, 254), nr: str(b.nr, 40) || null, msg: str(b.msg, 5000) };
  if (!d.name || !d.msg || !mailOk(d.email)) return bad(res, 'fields');
  if (await S.limited(req, 'contact', d.email)) return bad(res, 'rate_limited', 429);
  await q('INSERT INTO contact_messages (name, email, order_number, message) VALUES ($1,$2,$3,$4)', [d.name, d.email, d.nr, d.msg]);
  res.status(201).json({ ok: true });
}));

/* Online-Widerruf („Vertrag hier widerrufen“). Bestellung wird nur verknüpft, wenn die E-Mail-Adresse passt. */
r.post('/withdrawals', ah(async (req, res) => {
  const b = req.body || {};
  const d = { name: str(b.name, 120), email: str(b.email, 254), nr: str(b.nr, 40).toUpperCase(), items: str(b.items, 2000) || null };
  if (!d.name || !d.nr || !mailOk(d.email)) return bad(res, 'fields');
  if (await S.limited(req, 'withdraw', d.email)) return bad(res, 'rate_limited', 429);
  const o = await q('SELECT id, lang FROM orders WHERE order_number=$1 AND lower(email)=lower($2)', [d.nr, d.email]);
  const w = (await q('INSERT INTO withdrawals (order_id, order_number, name, email, items) VALUES ($1,$2,$3,$4,$5) RETURNING *', [o.rows[0]?.id || null, d.nr, d.name, d.email, d.items])).rows[0];
  await M.send({ to: d.email, ...M.withdrawalMail(lang(o.rows[0]?.lang || b.lang), w) }).catch(e => console.error('withdraw mail', e.message));
  res.status(201).json({ ok: true, at: new Date(w.created_at).getTime() });
}));

/* Kasse geöffnet: für die Statistik im Back-Office, einmal je Besucher und Tag, anonym */
r.post('/stats/checkout', ah(async (req, res) => {
  const st = require('../stats');
  await st.checkout(st.whoOf(req));
  res.status(204).end();
}));

module.exports = r;
