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

const P = require('../payments');
const PAYMENTS = () => P.methods();
const base = () => (process.env.PUBLIC_URL || '').replace(/\/$/, '');
/* Rücksprung nach der Zahlung: Bestätigungsseite des Shops mit Bestellnummer (der Schlüssel bleibt im Browser) */
const backUrl = (req, num) => (base() || `${req.protocol}://${req.get('host')}`) + '/bestellt?nr=' + encodeURIComponent(num);
/* Zahlungsseite bei Stripe oder PayPal anlegen und merken; bei Fehler bleibt die Bestellung bestehen */
async function startPayment(req, o) {
  try {
    const p = await P.start(o, backUrl(req, o.order_number));
    if (!p) return null;
    await q(`UPDATE orders SET payment_provider=$1, payment_ref=$2, payment_status='offen' WHERE id=$3`, [p.provider, p.ref, o.id]);
    return p.url;
  } catch (e) {
    console.error('Zahlung starten', o.order_number, e.message);
    await q(`UPDATE orders SET payment_status='fehlgeschlagen' WHERE id=$1`, [o.id]);
    return null;
  }
}
/* Bestellung für die Bestätigungsseite: eigene Bestellung im Konto oder mit dem Schlüssel aus dem Browser */
async function ownOrder(req, nr, key) {
  const num = str(nr, 40).toUpperCase(); const k = str(key, 200);
  const r = await q('SELECT * FROM orders WHERE order_number=$1', [num]);
  const o = r.rows[0]; if (!o) return null;
  if (req.customerId && o.customer_id === req.customerId) return o;
  if (k && o.view_key_hash && S.sha(k).equals(o.view_key_hash)) return o;
  return null;
}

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
  const rows = await c.query(`SELECT v.id AS variant_id, v.code, v.sku, v.price_cents, v.label, v.weight_kg, p.id AS product_id, p.slug, p.name, p.vat_rate, p.is_pellets, (p.is_pellets OR p.kind->>'de' = 'Holzbriketts') AS is_fuel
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

/* Rabatt auf die erste Bestellung: keine frühere Bestellung mit derselben E-Mail-Adresse oder derselben Lieferadresse.
   Stornierte Bestellungen und abgebrochene Online-Zahlungen zählen nicht. */
async function firstOrderOk(c, email, adr, customerId) {
  // „Erste Bestellung von Granulat oder Briketts“ (Inhaber 30.12.2026): frühere Bestellungen mit Pellets oder Holzbriketts zählen, andere nicht
  if (!email && !customerId) return true;
  const r = await c.query(`SELECT 1 FROM orders o WHERE o.status <> 'storniert' AND o.payment_status NOT IN ('abgebrochen', 'fehlgeschlagen')
      AND EXISTS (SELECT 1 FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = o.id AND (p.is_pellets OR p.kind->>'de' = 'Holzbriketts'))
      AND (($1::text IS NOT NULL AND lower(o.email) = lower($1)) OR ($2::text IS NOT NULL AND o.ship_zip = $2 AND norm_street(o.ship_street) = norm_street($3)) OR ($4::uuid IS NOT NULL AND o.customer_id = $4)) LIMIT 1`,
    [email, adr?.zip || null, adr?.street || '', customerId || null]);
  return !r.rows.length;
}
/* 15 % nur mit mindestens einer ganzen Palette Granulat oder Holzbriketts (Inhaber, 30.12.2026) */
const hasPallet = (set, lines) => lines.some(l => !l.missing && l.is_fuel && Number(l.weight_kg || 0) >= (set.firstOrderPalletKg || 900));
/* 10 % auf alle Artikel, 12 Stunden ab dem ersten Besuch (Zeitpunkt im signierten Cookie) */
const visitOk = (set, start) => !!(set.visitPercent && start && Date.now() - start < (set.visitHours || 12) * 3600e3);
/* Rabatt je Artikel, nie kombiniert: der höchste zustehende gilt. 15 % (erste Brennstoff-Bestellung) nur auf Granulat und Holzbriketts (Inhaber, 30.12.2026),
   10 % (erste 12 Stunden) und Gutschein auf alles. */
function pctOf(set, cp, first, visit) {
  return l => {
    const c = [[first && l.is_fuel ? set.firstOrderPercent || 0 : 0, 'first'], [visit ? set.visitPercent || 0 : 0, 'visit'], [cp ? cp.percent : 0, 'voucher']].sort((a, b) => b[0] - a[0])[0];
    return c[0] ? c : [0, null];
  };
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
  // Ohne E-Mail-Adresse (Warenkorb) gilt der Erstbestellungsrabatt vorläufig; geprüft wird an der Kasse
  const email = str(req.body?.email, 254).toLowerCase(); const a = req.body?.adr ? adrIn(req.body.adr) : null;
  const first = await firstOrderOk(pool, mailOk(email) ? email : null, a && !a.error ? a : null, req.customerId);
  const pal = hasPallet(set, ok);
  const t = totals(ok, { pctOf: pctOf(set, cp, first && pal, visitOk(set, req.visitStart)), shipCents: m === 'express' ? set.versandExpress : set.versandStandard, method: m });
  res.json({ totals: { ...t, code: t.parts.some(x => x.kind === 'voucher') ? cp.code : null, firstChecked: mailOk(email), firstPercent: set.firstOrderPercent, needsPallet: first && !pal, visitEnds: visitOk(set, req.visitStart) ? req.visitStart + (set.visitHours || 12) * 3600e3 : null }, first, lines: lines.map(l => l.missing ? { slug: l.slug, v: l.code, missing: true } : { slug: l.slug, v: l.code, price: l.price_cents, available: 99 }) });
}));

/* Bestellung anlegen – alles in einer Transaktion (C1, C2, C3, C6) */
// Bestellen auch ohne Kundenkonto (Wunsch des Inhabers 30.12.2026, vorher Pflichtkonto); Konto wird nach der Bestellung angeboten
r.post('/', ah(async (req, res) => {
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
  if (await S.limited(req, 'order', req.customerId || email)) return bad(res, 'rate_limited', 429);
  const set = await settings();
  const method = b.ship === 'express' ? 'express' : 'standard';

  const viewKey = S.newToken();
  const result = await tx(async c => {
    const lines = await loadLines(c, items, true);
    const miss = lines.find(l => l.missing);
    if (miss) return { error: 'item_unavailable', status: 409, slug: miss.slug };
    // Bestand unbegrenzt (Inhaber, 25.12.2026): keine Prüfung, keine Abbuchung
    const hasPel = lines.some(l => l.is_pellets), hasDev = lines.some(l => !l.is_pellets);
    if (hasPel && !adr.phone) return { error: 'phone', status: 400 };
    const cp = await activeCoupon(c, req.customerId, true);
    // gleichzeitige Erstbestellungen derselben Adresse nacheinander prüfen
    await c.query('SELECT pg_advisory_xact_lock(hashtext($1)), pg_advisory_xact_lock(hashtext($2))', ['first:' + email, 'first:' + adr.zip]);
    const t = totals(lines, { pctOf: pctOf(set, cp, hasPallet(set, lines) && await firstOrderOk(c, email, adr, req.customerId), visitOk(set, req.visitStart)), shipCents: method === 'express' ? set.versandExpress : set.versandStandard, method });
    if (b.expectedTotal != null && Number(b.expectedTotal) !== t.total) return { error: 'price_changed', status: 409, totals: t };
    const num = (await c.query(`SELECT 'AW-' || to_char(now() AT TIME ZONE 'Europe/Berlin', 'YYYY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0') AS n`)).rows[0].n;
    const o = (await c.query(`INSERT INTO orders (order_number, customer_id, email, lang, ship_first_name, ship_last_name, ship_street, ship_zip, ship_city, ship_phone,
        payment_method, subtotal_cents, discount_cents, shipping_cents, total_cents, vat, coupon_id, shipping_method, view_key_hash, payment_provider, discount_kind, discount_parts)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) RETURNING *`,
      [num, req.customerId || null, email, lg, adr.first_name, adr.last_name, adr.street, adr.zip, adr.city, hasPel ? adr.phone : null,
        pay, t.sub, t.disc, t.ship, t.total, JSON.stringify(t.vat), t.parts.some(x => x.kind === 'voucher') ? cp.id : null, method, S.sha(viewKey), P.providerOf(pay), t.kind, t.parts.length ? JSON.stringify(t.parts) : null])).rows[0];
    for (const l of lines) {
      await c.query(`INSERT INTO order_items (order_id, product_id, variant_id, sku, name, variant_label, qty, unit_price_cents, vat_rate) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [o.id, l.product_id, l.variant_id, l.sku, l.name.de, l.label.de === 'Standard' ? null : l.label.de, l.qty, l.unit_price_cents, l.vat_rate]);
    }
    if (t.parts.some(x => x.kind === 'voucher')) {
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
  const redirect = o.payment_provider ? await startPayment(req, o) : null;
  const [shaped] = await ordersFor('o.id=$1', [o.id]);
  res.status(201).json({ order: shaped, key: viewKey, redirect });
}));

/* Bestellung nach der Rückkehr von Stripe/PayPal wieder anzeigen (auch für Gäste mit Schlüssel) */
r.post('/view', ah(async (req, res) => {
  let o = await ownOrder(req, req.body?.nr, req.body?.k);
  if (!o) return bad(res, 'not_found', 404);
  // Ohne Webhook: Stand direkt bei Stripe nachfragen
  if (o.payment_provider === 'stripe' && o.payment_status === 'offen' && o.payment_ref && P.stripeOn()) {
    try {
      const st = await P.stripeState(o.payment_ref);
      if (st !== 'offen') await q(`UPDATE orders SET payment_status=$1, paid_at = CASE WHEN $1='bezahlt' THEN now() ELSE paid_at END WHERE id=$2 AND payment_status='offen'`, [st, o.id]);
    } catch (e) { console.error('Stripe Stand', e.message); }
  }
  if (req.body?.abbruch && o.payment_status === 'offen' && o.payment_provider) await q(`UPDATE orders SET payment_status='abgebrochen' WHERE id=$1 AND payment_status='offen'`, [o.id]);
  const [shaped] = await ordersFor('o.id=$1', [o.id]);
  res.json({ order: shaped });
}));

/* Zahlung erneut starten oder auf Überweisung wechseln, solange nichts bezahlt ist */
r.post('/pay', ah(async (req, res) => {
  const o = await ownOrder(req, req.body?.nr, req.body?.k);
  if (!o) return bad(res, 'not_found', 404);
  if (o.payment_status === 'bezahlt' || ['storniert', 'erstattet', 'widerrufen'].includes(o.status)) return bad(res, 'not_payable', 409);
  const m = str(req.body?.pay, 80);
  if (!PAYMENTS().includes(m)) return bad(res, 'payment_method');
  if (await S.limited(req, 'order', o.email)) return bad(res, 'rate_limited', 429);
  await q(`UPDATE orders SET payment_method=$1, payment_provider=$2, payment_ref=NULL, payment_status='offen' WHERE id=$3`, [m, P.providerOf(m), o.id]);
  const fresh = (await q('SELECT * FROM orders WHERE id=$1', [o.id])).rows[0];
  const redirect = fresh.payment_provider ? await startPayment(req, fresh) : null;
  if (!fresh.payment_provider) await M.send({ to: o.email, ...M.bankMail(o.lang, fresh) }).catch(e => console.error('bank mail', e.message));
  const [shaped] = await ordersFor('o.id=$1', [o.id]);
  res.json({ order: shaped, redirect });
}));

module.exports = r;
module.exports.PAYMENTS = PAYMENTS;
