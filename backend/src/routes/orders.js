'use strict';
const express = require('express');
const { q, tx } = require('../db');
const M = require('../mail');
const { totals } = require('../money');
const { settings } = require('../catalog');
const { ordersFor } = require('../orderShape');
const { str, mailOk, ah, bad, lang, adrIn } = require('../util');
const S = require('../security');
const r = express.Router();

const PAYMENTS = () => (process.env.PAYMENT_METHODS || 'Vorkasse per Überweisung').split(',').map(s => s.trim()).filter(Boolean);

/* Warenkorbzeilen gegen die Datenbank prüfen (Preise immer vom Server, Q4) */
function cleanItems(items) {
  if (!Array.isArray(items) || !items.length || items.length > 50) return null;
  const m = new Map();
  for (const it of items) {
    const slug = str(it?.slug, 100), code = str(it?.v, 40), qty = Math.floor(Number(it?.qty));
    if (!slug || !code || !(qty >= 1 && qty <= 99)) return null;
    const k = slug + '\u0000' + code;
    m.set(k, Math.min(99, (m.get(k) || 0) + qty));
  }
  return [...m].map(([k, qty]) => { const [slug, code] = k.split('\u0000'); return { slug, code, qty }; });
}
async function loadLines(c, items, lock) {
  const rows = await c.query(`SELECT v.id AS variant_id, v.code, v.sku, v.price_cents, v.label, p.id AS product_id, p.slug, p.name, p.vat_rate, p.is_pellets
    FROM product_variants v JOIN products p ON p.id=v.product_id
    WHERE v.active AND p.active AND (p.slug, v.code) IN (SELECT * FROM unnest($1::text[], $2::text[]))
    ORDER BY v.id ${lock ? 'FOR UPDATE OF v' : ''}`, [items.map(i => i.slug), items.map(i => i.code)]);
  return items.map(i => {
    const row = rows.rows.find(x => x.slug === i.slug && x.code === i.code);
    return row ? { ...row, qty: i.qty, unit_price_cents: row.price_cents } : { missing: true, ...i };
  });
}
async function activeCoupon(c, customerId, lock) {
  if (!customerId) return null;
  const k = await c.query(`SELECT * FROM coupons WHERE customer_id=$1 AND redeemed_at IS NULL AND expires_at > now() ${lock ? 'FOR UPDATE' : ''}`, [customerId]);
  return k.rows[0] || null;
}

/* Vorschau der Summen (ohne Speichern) */
r.post('/quote', ah(async (req, res) => {
  const items = cleanItems(req.body?.items);
  if (!items) return bad(res, 'items');
  const { pool } = require('../db');
  const lines = await loadLines(pool, items, false);
  const set = await settings();
  const cp = await activeCoupon(pool, req.customerId, false);
  const ok = lines.filter(l => !l.missing);
  const m = req.body?.ship === 'express' ? 'express' : 'standard';
  const t = totals(ok, { voucherPercent: cp ? cp.percent : 0, shipCents: m === 'express' ? set.versandExpress : set.versandStandard, method: m });
  res.json({ totals: { ...t, code: cp && t.disc ? cp.code : null }, lines: lines.map(l => l.missing ? { slug: l.slug, v: l.code, missing: true } : { slug: l.slug, v: l.code, price: l.price_cents, available: 99 }) });
}));

/* Bestellung anlegen – alles in einer Transaktion (C1, C2, C3, C6) */
// Bestellen nur mit Kundenkonto (Vorgabe Inhaber 24.12.2026); Angebot (/quote) bleibt ohne Konto möglich
r.post('/', S.requireCustomer, ah(async (req, res) => {
  const b = req.body || {};
  const items = cleanItems(b.items);
  if (!items) return bad(res, 'items');
  const email = str(b.email, 254).toLowerCase();
  if (!mailOk(email)) return bad(res, 'email');
  const adr = adrIn(b.adr);
  if (adr.error) return bad(res, adr.error);
  const pay = str(b.pay, 80);
  if (!PAYMENTS().includes(pay)) return bad(res, 'payment_method');
  const lg = lang(b.lang);
  if (await S.limited(req, 'order', req.customerId)) return bad(res, 'rate_limited', 429);
  const set = await settings();
  const method = b.ship === 'express' ? 'express' : 'standard';

  const result = await tx(async c => {
    const lines = await loadLines(c, items, true);
    const miss = lines.find(l => l.missing);
    if (miss) return { error: 'item_unavailable', status: 409, slug: miss.slug };
    // Bestand unbegrenzt (Inhaber, 25.12.2026): keine Prüfung, keine Abbuchung
    const hasPel = lines.some(l => l.is_pellets), hasDev = lines.some(l => !l.is_pellets);
    if (hasPel && !adr.phone) return { error: 'phone', status: 400 };
    const cp = await activeCoupon(c, req.customerId, true);
    const t = totals(lines, { voucherPercent: cp ? cp.percent : 0, shipCents: method === 'express' ? set.versandExpress : set.versandStandard, method });
    if (b.expectedTotal != null && Number(b.expectedTotal) !== t.total) return { error: 'price_changed', status: 409, totals: t };
    const num = (await c.query(`SELECT 'AW-' || to_char(now() AT TIME ZONE 'Europe/Berlin', 'YYYY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0') AS n`)).rows[0].n;
    const o = (await c.query(`INSERT INTO orders (order_number, customer_id, email, lang, ship_first_name, ship_last_name, ship_street, ship_zip, ship_city, ship_phone,
        payment_method, subtotal_cents, discount_cents, shipping_cents, total_cents, vat, coupon_id, shipping_method)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING *`,
      [num, req.customerId || null, email, lg, adr.first_name, adr.last_name, adr.street, adr.zip, adr.city, hasPel ? adr.phone : null,
        pay, t.sub, t.disc, t.ship, t.total, JSON.stringify(t.vat), t.disc ? cp.id : null, method])).rows[0];
    for (const l of lines) {
      await c.query(`INSERT INTO order_items (order_id, product_id, variant_id, sku, name, variant_label, qty, unit_price_cents, vat_rate) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [o.id, l.product_id, l.variant_id, l.sku, l.name.de, l.label.de === 'Standard' ? null : l.label.de, l.qty, l.unit_price_cents, l.vat_rate]);
    }
    if (t.disc) {
      const u = await c.query('UPDATE coupons SET redeemed_at=now(), redeemed_order_id=$1 WHERE id=$2 AND redeemed_at IS NULL AND expires_at > now() RETURNING id', [o.id, cp.id]);
      if (!u.rows[0]) throw new Error('coupon race');
    }
    await c.query('INSERT INTO order_status_log (order_id, status) VALUES ($1, $2)', [o.id, 'eingegangen']);
    if (b.saveAddress && req.customerId) {
      const dup = await c.query('SELECT 1 FROM addresses WHERE customer_id=$1 AND street=$2 AND zip=$3 AND last_name=$4', [req.customerId, adr.street, adr.zip, adr.last_name]);
      if (!dup.rows.length) await c.query('INSERT INTO addresses (customer_id, first_name, last_name, street, zip, city, phone) VALUES ($1,$2,$3,$4,$5,$6,$7)', [req.customerId, adr.first_name, adr.last_name, adr.street, adr.zip, adr.city, adr.phone]);
    }
    return { order: o, lines };
  });
  if (result.error) return res.status(result.status).json(result);

  const o = result.order;
  const mail = M.orderMail(lg, { ...o, items: result.lines.map(l => ({ qty: l.qty, name: l.name[lg] || l.name.de, variant_label: l.label.de === 'Standard' ? '' : (l.label[lg] || l.label.de), unit_price_cents: l.unit_price_cents })) });
  await M.send({ to: email, ...mail }).catch(e => console.error('order mail', e.message));
  const [shaped] = await ordersFor('o.id=$1', [o.id]);
  res.status(201).json({ order: shaped });
}));

module.exports = r;
module.exports.PAYMENTS = PAYMENTS;
