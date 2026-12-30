'use strict';
/* Warenkorb an der Kasse speichern (sobald die E-Mail-Adresse angegeben ist), damit der Inhaber im Back-Office
   abgebrochene Bestellungen sieht. Eine Erinnerung per E-Mail gibt es nur mit Einwilligung (Kästchen an der Kasse,
   UWG § 7 Abs. 2 Nr. 2), höchstens einmal, mit Abmeldelink. Anonyme Besucher werden nur gezählt (stats.js). */
const express = require('express');
const crypto = require('crypto');
const { q } = require('../db');
const S = require('../security');
const M = require('../mail');
const { str, mailOk, ah, bad, lang } = require('../util');
const r = express.Router();

/* Artikel prüfen und mit Namen und Preisen vom Server festhalten */
async function snapshot(rawItems) {
  const { cleanItems, loadLines } = require('./orders').helpers;
  const items = cleanItems(rawItems);
  if (!items) return null;
  const lines = (await loadLines({ query: q }, items, false)).filter(l => !l.missing);
  if (!lines.length) return null;
  const out = lines.map(l => ({ slug: l.slug, code: l.code, name: (l.name && (l.name.de || l.name)) || l.slug, label: (l.label && (l.label.de || l.label)) || '', qty: l.qty, price_cents: l.price_cents }));
  return { items: out, total: out.reduce((a, l) => a + l.price_cents * l.qty, 0) };
}

r.post('/', ah(async (req, res) => {
  const b = req.body || {};
  const email = str(b.email, 254).toLowerCase();
  if (!mailOk(email)) return bad(res, 'email');
  if (await S.limited(req, 'cart', email)) return bad(res, 'rate_limited', 429);
  const snap = await snapshot(b.items);
  if (!snap) return bad(res, 'items');
  const consent = b.consent === true;
  const name = s => str(s, 80) || null;
  await q(`INSERT INTO carts (email, customer_id, first_name, last_name, phone, city, lang, items, total_cents, consent, consent_at, unsub_token)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CASE WHEN $10 THEN now() END, $11)
    ON CONFLICT (lower(email)) WHERE ordered_at IS NULL DO UPDATE SET
      customer_id = COALESCE(EXCLUDED.customer_id, carts.customer_id), first_name = COALESCE(EXCLUDED.first_name, carts.first_name),
      last_name = COALESCE(EXCLUDED.last_name, carts.last_name), phone = COALESCE(EXCLUDED.phone, carts.phone), city = COALESCE(EXCLUDED.city, carts.city),
      lang = EXCLUDED.lang, items = EXCLUDED.items, total_cents = EXCLUDED.total_cents, consent = EXCLUDED.consent,
      consent_at = CASE WHEN EXCLUDED.consent THEN COALESCE(carts.consent_at, now()) ELSE NULL END, updated_at = now()`,
  [email, req.customerId || null, name(b.vorname), name(b.nachname), str(b.telefon, 40) || null, name(b.ort), lang(b.lang), JSON.stringify(snap.items), snap.total, consent, crypto.randomBytes(24).toString('base64url')]);
  res.status(204).end();
}));

/* Abmeldung aus der Erinnerungs-E-Mail: keine weiteren Erinnerungen an diese Adresse */
const page = (lg, text) => `<!DOCTYPE html><html lang="${lg}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Adealte Heizwelt</title></head><body style="font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#15171c"><h1 style="font-size:22px">Adealte Heizwelt</h1><p>${text}</p><p><a href="/">adealteheizwelt</a></p></body></html>`;
const DONE = { de: 'Du bekommst keine Erinnerungen mehr an deinen Warenkorb.', fr: 'Vous ne recevrez plus de rappels concernant votre panier.', en: 'You will no longer receive reminders about your basket.', es: 'Ya no recibirás recordatorios sobre tu cesta.' };
r.get('/unsubscribe', ah(async (req, res) => {
  const t = str(req.query.t, 100);
  const c = t ? (await q('SELECT id, email, lang FROM carts WHERE unsub_token = $1', [t])).rows[0] : null;
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Robots-Tag', 'noindex');
  if (!c) return res.status(404).type('html').send(page('de', 'Link ungültig oder abgelaufen.'));
  await q('INSERT INTO reminder_optout (email) VALUES (lower($1)) ON CONFLICT DO NOTHING', [c.email]);
  await q('UPDATE carts SET consent = false WHERE lower(email) = lower($1)', [c.email]);
  res.type('html').send(page(c.lang, DONE[c.lang] || DONE.de));
}));

/* Erinnerung senden, wenn alles erlaubt ist. Gibt true zurück, wenn gesendet. */
async function remind(id) {
  const c = (await q(`SELECT c.* FROM carts c WHERE c.id = $1 AND c.consent AND c.reminded_at IS NULL AND c.ordered_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM reminder_optout o WHERE o.email = lower(c.email))
      AND NOT EXISTS (SELECT 1 FROM orders x WHERE lower(x.email) = lower(c.email) AND x.created_at > c.updated_at)`, [id])).rows[0];
  if (!c) return false;
  // zuerst markieren: auch bei einem Fehler höchstens eine Erinnerung
  const u = await q('UPDATE carts SET reminded_at = now() WHERE id = $1 AND reminded_at IS NULL RETURNING id', [id]);
  if (!u.rows.length) return false;
  const m = M.cartReminderMail(c.lang, { name: c.first_name, items: c.items, total: c.total_cents, token: c.unsub_token });
  await M.send({ to: c.email, ...m });
  return true;
}
/* Automatische Erinnerung (nur wenn im Back-Office eingeschaltet): 24 Stunden nach der letzten Änderung, höchstens 7 Tage danach */
async function remindDue(limit = 10) {
  const set = (await q("SELECT value FROM shop_settings WHERE key = 'cartReminderAuto'")).rows[0];
  if (!set || set.value !== true) return 0;
  const due = (await q(`SELECT id FROM carts WHERE consent AND reminded_at IS NULL AND ordered_at IS NULL
      AND updated_at < now() - interval '24 hours' AND updated_at > now() - interval '7 days' ORDER BY updated_at LIMIT $1`, [limit])).rows;
  let n = 0;
  for (const d of due) if (await remind(d.id)) n++;
  return n;
}

module.exports = r;
module.exports.remind = remind;
module.exports.remindDue = remindDue;
