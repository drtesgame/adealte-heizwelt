'use strict';
/* Back-office (C7): Bestellungen, Status, Export, Preise und Bestand, Einstellungen. Eigene Admin-Konten. */
const express = require('express');
const { q, tx } = require('../db');
const S = require('../security');
const M = require('../mail');
const { ordersFor } = require('../orderShape');
const { str, ah, bad } = require('../util');
const r = express.Router();

r.post('/login', ah(async (req, res) => {
  const email = str(req.body?.email, 254).toLowerCase();
  if (await S.limited(req, 'admin_login', email)) return bad(res, 'rate_limited', 429);
  // ADMIN_EMAIL/ADMIN_PASSWORD (Secrets bei Cloudflare): solange gesetzt, legt die Anmeldung damit das Konto an oder setzt sein Passwort.
  // So muss beim Start nichts berechnet werden. Nach der ersten Anmeldung ADMIN_PASSWORD löschen.
  const envMail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase(), envPw = process.env.ADMIN_PASSWORD || '';
  if (envMail && envPw.length >= 12 && email === envMail && S.sameSecret(req.body?.pw, envPw)) await require('../adminAccount').ensureAdmin(envMail, envPw);
  const a = await q('SELECT id, password_hash FROM admins WHERE lower(email)=$1', [email]);
  if (!(await S.verifyPassword(req.body?.pw, a.rows[0]?.password_hash))) return bad(res, 'invalid_login', 401);
  if (S.needsRehash(a.rows[0].password_hash)) await q('UPDATE admins SET password_hash=$1 WHERE id=$2', [await S.hashPassword(req.body.pw), a.rows[0].id]);
  await S.createSession(res, { adminId: a.rows[0].id });
  res.json({ ok: true });
}));
r.post('/logout', ah(async (req, res) => { await S.destroySession(req, res, true); res.json({ ok: true }); }));
r.get('/me', (req, res) => res.json({ admin: !!req.adminId }));

r.use(S.requireAdmin);

const STATUSES = ['eingegangen', 'bestaetigt', 'versendet', 'geliefert', 'storniert', 'erstattet', 'widerrufen'];

r.get('/orders', ah(async (req, res) => {
  const st = STATUSES.includes(req.query.status) ? req.query.status : null;
  const list = await ordersFor(st ? 'o.status=$1' : 'TRUE', st ? [st] : []);
  res.json({ orders: list.slice(0, 500) });
}));

r.patch('/orders/:num', ah(async (req, res) => {
  const status = str(req.body?.status, 20);
  if (!STATUSES.includes(status)) return bad(res, 'status');
  const out = await tx(async c => {
    const o = (await c.query('SELECT * FROM orders WHERE order_number=$1 FOR UPDATE', [req.params.num])).rows[0];
    if (!o) return null;
    // Rechnungsnummer fortlaufend bei Bestätigung (C3)
    if (status === 'bestaetigt' && !o.invoice_number) {
      await c.query(`UPDATE orders SET invoice_number = 'RE-' || to_char(now() AT TIME ZONE 'Europe/Berlin', 'YYYY') || '-' || lpad(nextval('invoice_number_seq')::text, 5, '0') WHERE id=$1`, [o.id]);
    }
    await c.query('UPDATE orders SET status=$1 WHERE id=$2', [status, o.id]);
    await c.query('INSERT INTO order_status_log (order_id, status, admin_id) VALUES ($1,$2,$3)', [o.id, status, req.adminId]);
    return o;
  });
  if (!out) return bad(res, 'not_found', 404);
  if (status === 'versendet' && out.status !== 'versendet') await M.send({ to: out.email, ...M.shippedMail(out.lang, out.order_number) }).catch(e => console.error('ship mail', e.message));
  // Nach der Lieferung: Einmal-Link zur Bewertung, nur einmal je Bestellung
  if (status === 'geliefert' && !out.review_token_hash) {
    const tok = S.newToken();
    const set = await q('UPDATE orders SET review_token_hash=$1 WHERE id=$2 AND review_token_hash IS NULL RETURNING id', [S.sha(tok), out.id]);
    if (set.rows[0]) await M.send({ to: out.email, ...M.reviewMail(out.lang, out.order_number, tok) }).catch(e => console.error('review mail', e.message));
  }
  const [o] = await ordersFor('o.id=$1', [out.id]);
  res.json({ order: o });
}));

/* Export für die Logistik: CSV (Semikolon, UTF-8 mit BOM, öffnet in Excel) */
r.get('/orders.csv', ah(async (req, res) => {
  await q('INSERT INTO admin_access_log (admin_id, action, target) VALUES ($1, $2, $3)', [req.adminId || null, 'export_orders', req.query.status || null]);
  const st = STATUSES.includes(req.query.status) ? req.query.status : null;
  const rows = (await q(`SELECT o.order_number, o.invoice_number, to_char(o.created_at AT TIME ZONE 'Europe/Berlin', 'DD.MM.YYYY HH24:MI') AS datum, o.status, o.email,
      o.ship_first_name, o.ship_last_name, o.ship_street, o.ship_zip, o.ship_city, o.ship_phone, o.payment_method, o.payment_status, o.shipping_method, o.shipping_cents, o.total_cents,
      i.sku, i.name, i.variant_label, i.qty, i.unit_price_cents, i.vat_rate
    FROM orders o JOIN order_items i ON i.order_id=o.id ${st ? 'WHERE o.status=$1' : ''} ORDER BY o.created_at, i.id`, st ? [st] : [])).rows;
  const head = ['Bestellnummer', 'Rechnungsnummer', 'Datum', 'Status', 'E-Mail', 'Vorname', 'Nachname', 'Straße', 'PLZ', 'Ort', 'Telefon', 'Zahlungsart', 'Zahlung', 'Versandart', 'Versand EUR', 'Gesamt EUR', 'Artikelnummer', 'Artikel', 'Variante', 'Menge', 'Einzelpreis EUR', 'MwSt %'];
  const cell = v => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
  const money = c => (c / 100).toFixed(2).replace('.', ',');
  const lines = rows.map(r0 => [r0.order_number, r0.invoice_number, r0.datum, r0.status, r0.email, r0.ship_first_name, r0.ship_last_name, r0.ship_street, r0.ship_zip, r0.ship_city, r0.ship_phone, r0.payment_method, r0.payment_status, r0.shipping_method === 'express' ? 'Express' : 'Standard', money(r0.shipping_cents), money(r0.total_cents), r0.sku, r0.name, r0.variant_label, r0.qty, money(r0.unit_price_cents), r0.vat_rate].map(cell).join(';'));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="bestellungen.csv"');
  res.send('\uFEFF' + [head.join(';'), ...lines].join('\r\n'));
}));

/* Zahlungseingang (Überweisung) bestätigen oder Erstattung vermerken */
r.patch('/orders/:num/payment', ah(async (req, res) => {
  const st = str(req.body?.payment_status, 20);
  if (!['offen', 'bezahlt', 'erstattet'].includes(st)) return bad(res, 'payment_status');
  const u = await q(`UPDATE orders SET payment_status=$1, paid_at = CASE WHEN $1='bezahlt' THEN COALESCE(paid_at, now()) ELSE paid_at END WHERE order_number=$2 RETURNING id`, [st, req.params.num]);
  if (!u.rows[0]) return bad(res, 'not_found', 404);
  const [o] = await ordersFor('o.id=$1', [u.rows[0].id]);
  res.json({ order: o });
}));

/* Bewertungen: alle ansehen; nur rechtswidrige Inhalte ausblenden (nicht schlechte Noten) */
r.get('/reviews', ah(async (req, res) => res.json({ reviews: (await q('SELECT s.*, o.order_number FROM shop_reviews s LEFT JOIN orders o ON o.id=s.order_id ORDER BY s.created_at DESC LIMIT 500')).rows })));
r.patch('/reviews/:id', ah(async (req, res) => { await q('UPDATE shop_reviews SET hidden=$1 WHERE id=$2', [!!req.body?.hidden, Number(req.params.id)]); res.json({ ok: true }); }));

r.get('/variants', ah(async (req, res) => {
  const v = await q(`SELECT v.id, v.sku, v.code, v.label->>'de' AS label, v.price_cents, v.active, p.slug, p.name->>'de' AS product, p.vat_rate
    FROM product_variants v JOIN products p ON p.id=v.product_id ORDER BY p.sort, v.sort`);
  res.json({ variants: v.rows });
}));
/* Preise ändern und Varianten ein- oder ausblenden; kein Bestand (unbegrenzt, Inhaber 25.12.2026) */
r.patch('/variants/:id', ah(async (req, res) => {
  const b = req.body || {}; const sets = []; const vals = [];
  if (b.price_cents != null) { const p = Math.round(Number(b.price_cents)); if (!(p > 0 && p < 10000000)) return bad(res, 'price'); vals.push(p); sets.push(`price_cents=$${vals.length}`); }
  if (b.active != null) { vals.push(!!b.active); sets.push(`active=$${vals.length}`); }
  if (!sets.length) return bad(res, 'nothing');
  vals.push(Number(req.params.id));
  const r0 = await q(`UPDATE product_variants SET ${sets.join(', ')} WHERE id=$${vals.length} RETURNING id, price_cents, active`, vals);
  if (!r0.rows[0]) return bad(res, 'not_found', 404);
  res.json({ variant: r0.rows[0] });
}));

// Kundenkartei, Warenkörbe ohne Bestellung, Erinnerungen, Protokoll der Einsichten
r.use('/', require('./adminCustomers'));
// Nachrichten zu Bestellungen (mit Überweisungsbelegen)
r.use('/', require('./messages').admin);

/* Accueil: was heute zu tun ist (Zähler), für die Liste „À faire“ */
r.get('/todo', ah(async (req, res) => {
  const one = async (sql, p = []) => (await q(sql, p)).rows[0].n;
  const open = `status NOT IN ('storniert', 'erstattet', 'widerrufen')`;
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    messages: await one(`SELECT count(*)::int n FROM order_messages WHERE sender = 'customer' AND read_at IS NULL`),
    toPay: await one(`SELECT count(*)::int n FROM orders WHERE payment_status = 'offen' AND ${open}`),
    toShip: await one(`SELECT count(*)::int n FROM orders WHERE payment_status = 'bezahlt' AND status IN ('eingegangen', 'bestaetigt')`),
    withdrawals: await one(`SELECT count(*)::int n FROM withdrawals w LEFT JOIN orders o ON o.id = w.order_id WHERE w.created_at > now() - interval '60 days' AND (o.id IS NULL OR o.status <> 'widerrufen')`),
    contact: await one(`SELECT count(*)::int n FROM contact_messages WHERE handled_at IS NULL`),
    carts: await one(`SELECT count(*)::int n FROM carts k WHERE k.consent AND k.reminded_at IS NULL AND k.ordered_at IS NULL AND k.updated_at < now() - interval '30 minutes'
      AND NOT EXISTS (SELECT 1 FROM reminder_optout o WHERE o.email = lower(k.email))`)
  });
}));

/* Tableau de bord: Besucher, Herkunft, Kasse, Bestellungen, Zahlungen, Konten je Tag (Berliner Zeit) */
r.get('/stats', ah(async (req, res) => {
  const ok = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v));
  const st = require('../stats');
  const to = ok(req.query.to) ? req.query.to : st.today();
  const from = ok(req.query.from) ? req.query.from : to;
  const span = (Date.parse(to) - Date.parse(from)) / 864e5;
  if (span < 0 || span > 366) return bad(res, 'period');
  res.setHeader('Cache-Control', 'no-store');
  res.json(await st.report(from, to));
}));
r.get('/settings', ah(async (req, res) => { const s = await q('SELECT key, value FROM shop_settings'); res.json({ settings: Object.fromEntries(s.rows.map(x => [x.key, x.value])) }); }));
r.patch('/settings', ah(async (req, res) => {
  const b = req.body || {};
  for (const k of ['versandStandard', 'versandExpress']) {
    if (!(k in b)) continue;
    const v = Math.round(Number(b[k]));
    if (b[k] === null || b[k] === '' || !(v >= 0 && v < 100000)) return bad(res, k);
    await q(`INSERT INTO shop_settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`, [k, JSON.stringify(v)]);
  }
  res.json({ ok: true });
}));

r.get('/withdrawals', ah(async (req, res) => res.json({ withdrawals: (await q('SELECT w.*, o.status AS order_status FROM withdrawals w LEFT JOIN orders o ON o.id=w.order_id ORDER BY w.created_at DESC LIMIT 500')).rows })));
r.get('/messages', ah(async (req, res) => res.json({ messages: (await q('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 500')).rows })));
r.patch('/messages/:id', ah(async (req, res) => { await q('UPDATE contact_messages SET handled_at = CASE WHEN $1 THEN now() ELSE NULL END WHERE id=$2', [!!req.body?.handled, Number(req.params.id)]); res.json({ ok: true }); }));

module.exports = r;
