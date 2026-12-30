'use strict';
/* Bewertungen des Shops (§ 5b Abs. 3 UWG): nur Kunden mit Bestellung, über einen Einmal-Link nach der Lieferung.
   Alle Bewertungen werden veröffentlicht, auch schlechte. Der Inhaber kann nur rechtswidrige Inhalte ausblenden. */
const express = require('express');
const { q } = require('../db');
const S = require('../security');
const { str, ah, bad, lang } = require('../util');
const r = express.Router();

r.get('/', ah(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const s = (await q('SELECT count(*)::int AS n, round(avg(rating)::numeric, 1)::float AS avg FROM shop_reviews WHERE NOT hidden')).rows[0];
  const items = (await q(`SELECT rating, body, display_name, lang, created_at FROM shop_reviews WHERE NOT hidden ORDER BY created_at DESC LIMIT 30`)).rows;
  res.json({ count: s.n, avg: s.avg, items: items.map(x => ({ rating: x.rating, text: x.body, name: x.display_name, lang: x.lang, date: new Date(x.created_at).getTime() })) });
}));

async function byToken(t) {
  const tok = str(t, 200); if (!tok) return null;
  return (await q(`SELECT o.id, o.order_number, o.ship_first_name, o.ship_last_name, o.status, (SELECT 1 FROM shop_reviews s WHERE s.order_id=o.id) AS done
    FROM orders o WHERE o.review_token_hash=$1`, [S.sha(tok)])).rows[0] || null;
}
const nameOf = o => `${o.ship_first_name} ${(o.ship_last_name || '').trim().charAt(0)}.`.trim().slice(0, 60);

r.post('/check', ah(async (req, res) => {
  const o = await byToken(req.body?.token);
  if (!o || ['storniert', 'widerrufen'].includes(o.status)) return bad(res, 'review_link', 404);
  if (o.done) return bad(res, 'review_done', 409);
  res.json({ order: o.order_number, name: nameOf(o) });
}));

r.post('/', ah(async (req, res) => {
  const b = req.body || {};
  const o = await byToken(b.token);
  if (!o || ['storniert', 'widerrufen'].includes(o.status)) return bad(res, 'review_link', 404);
  const rating = Math.round(Number(b.rating));
  if (!(rating >= 1 && rating <= 5)) return bad(res, 'rating');
  const text = str(b.text, 1000);
  const ins = await q(`INSERT INTO shop_reviews (order_id, rating, body, display_name, lang) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (order_id) DO NOTHING RETURNING id`, [o.id, rating, text, nameOf(o), lang(b.lang)]);
  if (!ins.rows[0]) return bad(res, 'review_done', 409);
  res.status(201).json({ ok: true });
}));

module.exports = r;
