'use strict';
/* Back-Office: Kundenkartei (Konten und Gastbestellungen), Warenkörbe ohne Bestellung, Erinnerungen und
   Protokoll der Einsichten. Nur mit Admin-Sitzung (eingebunden nach requireAdmin in routes/admin.js).
   Jede Einsicht in eine Kundenkarte, jeder Export und jede Erinnerung wird protokolliert (admin_access_log). */
const express = require('express');
const { q } = require('../db');
const { ordersFor } = require('../orderShape');
const { str, ah, bad, mailOk } = require('../util');
const r = express.Router();

const log = (req, action, target) => q('INSERT INTO admin_access_log (admin_id, action, target) VALUES ($1, $2, $3)', [req.adminId || null, action, target || null]);
const like = s => '%' + String(s).replace(/[\\%_]/g, m => '\\' + m) + '%';

/* Eine Zeile je E-Mail-Adresse: Konto und/oder Bestellungen */
const LIST = `
  WITH o AS (
    SELECT lower(email) AS e, count(*)::int AS n, coalesce(sum(total_cents), 0)::bigint AS spent, max(created_at) AS last,
      (array_agg(ship_first_name || ' ' || ship_last_name ORDER BY created_at DESC))[1] AS name,
      (array_agg(ship_phone ORDER BY created_at DESC) FILTER (WHERE coalesce(ship_phone, '') <> ''))[1] AS phone,
      (array_agg(ship_zip || ' ' || ship_city ORDER BY created_at DESC))[1] AS city
    FROM orders GROUP BY 1),
  c AS (
    SELECT lower(c.email) AS e, c.id, c.first_name || ' ' || c.last_name AS name, c.created_at, c.email_verified_at,
      (SELECT a.phone FROM addresses a WHERE a.customer_id = c.id AND coalesce(a.phone, '') <> '' ORDER BY a.created_at DESC LIMIT 1) AS phone,
      (SELECT a.zip || ' ' || a.city FROM addresses a WHERE a.customer_id = c.id ORDER BY a.created_at DESC LIMIT 1) AS city
    FROM customers c),
  k AS (SELECT lower(email) AS e, count(*)::int AS open FROM carts WHERE ordered_at IS NULL GROUP BY 1)
  SELECT coalesce(c.e, o.e) AS email, coalesce(c.name, o.name) AS name, coalesce(o.phone, c.phone) AS phone, coalesce(o.city, c.city) AS city,
    coalesce(o.n, 0) AS orders, coalesce(o.spent, 0)::bigint AS spent, o.last, (c.id IS NOT NULL) AS account, c.created_at AS account_since,
    (c.email_verified_at IS NOT NULL) AS verified, coalesce(k.open, 0) AS open_carts
  FROM c FULL JOIN o ON o.e = c.e LEFT JOIN k ON k.e = coalesce(c.e, o.e)
  WHERE ($1 = '' OR coalesce(c.e, o.e) ILIKE $2 OR coalesce(c.name, o.name) ILIKE $2 OR coalesce(o.phone, c.phone, '') ILIKE $2 OR coalesce(o.city, c.city, '') ILIKE $2)
  ORDER BY greatest(o.last, c.created_at) DESC NULLS LAST`;

r.get('/customers', ah(async (req, res) => {
  const s = str(req.query.q, 80);
  const rows = (await q(LIST + ' LIMIT 300', [s, like(s)])).rows.map(x => ({ ...x, spent: Number(x.spent) }));
  res.setHeader('Cache-Control', 'no-store');
  res.json({ customers: rows });
}));

r.get('/customers/detail', ah(async (req, res) => {
  const email = str(req.query.email, 254).toLowerCase();
  if (!mailOk(email)) return bad(res, 'email');
  const c = (await q(`SELECT id, salutation, first_name, last_name, email, lang, created_at, email_verified_at FROM customers WHERE lower(email) = $1`, [email])).rows[0] || null;
  const addresses = c ? (await q('SELECT first_name, last_name, street, zip, city, country, phone FROM addresses WHERE customer_id = $1 ORDER BY created_at DESC', [c.id])).rows : [];
  const orders = await ordersFor('lower(o.email) = $1', [email]);
  const carts = (await q(`SELECT id, items, total_cents, consent, consent_at, reminded_at, ordered_at, created_at, updated_at FROM carts WHERE lower(email) = $1 ORDER BY updated_at DESC LIMIT 20`, [email])).rows;
  const optout = !!(await q('SELECT 1 FROM reminder_optout WHERE email = $1', [email])).rows.length;
  if (!c && !orders.length && !carts.length) return bad(res, 'not_found', 404);
  await log(req, 'view_customer', email);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ email, account: c && { ...c, id: undefined }, addresses, orders, carts, optout });
}));

const cell = v => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
r.get('/customers.csv', ah(async (req, res) => {
  const rows = (await q(LIST, ['', '%'])).rows;
  await log(req, 'export_customers', rows.length + ' Zeilen');
  const head = ['E-Mail', 'Name', 'Telefon', 'PLZ Ort', 'Bestellungen', 'Umsatz EUR', 'Letzte Bestellung', 'Konto', 'Konto seit', 'Offene Warenkörbe'];
  const d = t => (t ? new Date(t).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }) : '');
  const lines = rows.map(x => [x.email, x.name, x.phone, x.city, x.orders, (Number(x.spent) / 100).toFixed(2).replace('.', ','), d(x.last), x.account ? 'ja' : 'nein', d(x.account_since), x.open_carts].map(cell).join(';'));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="kunden.csv"');
  res.setHeader('Cache-Control', 'no-store');
  res.send('\uFEFF' + [head.join(';'), ...lines].join('\r\n'));
}));

/* Warenkörbe ohne Bestellung (älter als 30 Minuten gelten als abgebrochen) */
r.get('/carts', ah(async (req, res) => {
  const rows = (await q(`SELECT k.id, k.email, k.first_name, k.last_name, k.phone, k.city, k.lang, k.items, k.total_cents, k.consent, k.consent_at,
      k.reminded_at, k.created_at, k.updated_at, (k.customer_id IS NOT NULL) AS account,
      EXISTS (SELECT 1 FROM reminder_optout o WHERE o.email = lower(k.email)) AS optout
    FROM carts k WHERE k.ordered_at IS NULL AND k.updated_at < now() - interval '30 minutes' ORDER BY k.updated_at DESC LIMIT 300`)).rows;
  const auto = (await q("SELECT value FROM shop_settings WHERE key = 'cartReminderAuto'")).rows[0]?.value === true;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ carts: rows, auto });
}));

r.post('/carts/:id/remind', ah(async (req, res) => {
  const id = str(req.params.id, 40);
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad(res, 'not_found', 404);
  const sent = await require('./carts').remind(id);
  if (!sent) return bad(res, 'not_allowed', 409); // ohne Einwilligung, abgemeldet, bereits erinnert oder bestellt
  await log(req, 'cart_reminder', id);
  res.json({ ok: true });
}));

r.patch('/carts/auto', ah(async (req, res) => {
  const on = req.body?.auto === true;
  await q(`INSERT INTO shop_settings (key, value) VALUES ('cartReminderAuto', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [JSON.stringify(on)]);
  await log(req, on ? 'cart_reminder_auto_on' : 'cart_reminder_auto_off', null);
  res.json({ auto: on });
}));

r.get('/access-log', ah(async (req, res) => {
  const rows = (await q(`SELECT l.created_at, l.action, l.target, a.email AS admin FROM admin_access_log l LEFT JOIN admins a ON a.id = l.admin_id ORDER BY l.id DESC LIMIT 200`)).rows;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ log: rows });
}));

module.exports = r;
