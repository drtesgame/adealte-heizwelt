'use strict';
/* Nachrichten zu einer Bestellung: der Kunde schreibt aus seiner Bestellung (Kundenkonto oder Link aus der E-Mail,
   auch ohne Konto) und kann einen Überweisungsbeleg anhängen; der Inhaber antwortet im Back-Office.
   Ein Anhang markiert eine Bestellung NIE als bezahlt: das tut nur der Inhaber, wenn das Geld auf dem Konto ist.
   Anhänge: JPG, PNG, HEIC oder PDF bis 3 MB, Typ wird am Inhalt geprüft; Ausgabe nur zum Herunterladen. */
const express = require('express');
const crypto = require('crypto');
const { q } = require('../db');
const S = require('../security');
const M = require('../mail');
const { str, ah, bad } = require('../util');

const MAX_FILE = 3 * 1024 * 1024;
const MAX_TEXT = 2000;

/* Dateityp am Inhalt erkennen, nicht an der Angabe des Browsers */
function sniff(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: 'image/png', ext: 'png' };
  if (b.slice(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
  const brand = b.slice(4, 12).toString('latin1');
  if (/^ftyp(heic|heix|hevc|heim|heis|mif1|msf1)$/.test(brand)) return { mime: 'image/heic', ext: 'heic' };
  return null;
}
const safeName = (s, ext) => {
  const base = String(s || '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\.[^.]*$/, '').trim().slice(0, 60) || 'beleg';
  return `${base}.${ext}`;
};
const sameTok = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };

/* Bestellung des Kunden: eigenes Konto, Schlüssel aus dem Browser oder Link aus der E-Mail */
async function orderFor(req, nr, k) {
  const num = str(nr, 40).toUpperCase(); const key = str(k, 200);
  if (!num) return null;
  const o = (await q('SELECT id, order_number, email, lang, ship_first_name, msg_token, view_key_hash FROM orders WHERE order_number = $1', [num])).rows[0];
  if (!o) return null;
  if (req.customerId && (await q('SELECT 1 FROM orders WHERE id = $1 AND customer_id = $2', [o.id, req.customerId])).rows.length) return o;
  if (key && sameTok(key, o.msg_token)) return o;
  if (key && o.view_key_hash && S.sha(key).equals(o.view_key_hash)) return o;
  return null;
}
const shape = m => ({ id: Number(m.id), from: m.sender, body: m.body, date: new Date(m.created_at).getTime(), read: !!m.read_at,
  file: m.attachment_id ? { id: Number(m.attachment_id), name: m.name, mime: m.mime, size: m.size } : null });
async function thread(orderId) {
  return (await q(`SELECT m.*, a.name, a.mime, a.size FROM order_messages m LEFT JOIN order_attachments a ON a.id = m.attachment_id
    WHERE m.order_id = $1 ORDER BY m.id`, [orderId])).rows.map(shape);
}
const link = o => `${(process.env.PUBLIC_URL || '').replace(/\/$/, '')}/bestellt?nr=${encodeURIComponent(o.order_number)}&t=${encodeURIComponent(o.msg_token)}`;
async function notifyAdmin(o, text, hasFile) {
  const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) return;
  await M.send({ to, ...M.adminMessageMail(o.order_number, text, hasFile) }).catch(e => console.error('mail', e.message));
}

/* ---------- Kunde ---------- */
const customer = express.Router();
customer.post('/list', ah(async (req, res) => {
  const o = await orderFor(req, req.body?.nr, req.body?.k);
  if (!o) return bad(res, 'not_found', 404);
  await q(`UPDATE order_messages SET read_at = now() WHERE order_id = $1 AND sender = 'admin' AND read_at IS NULL`, [o.id]);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ messages: await thread(o.id) });
}));
customer.post('/', ah(async (req, res) => {
  const o = await orderFor(req, req.body?.nr, req.body?.k);
  if (!o) return bad(res, 'not_found', 404);
  const body = String(req.body?.body || '').replace(/\r\n/g, '\n').trim().slice(0, MAX_TEXT);
  if (!body) return bad(res, 'message');
  if (await S.limited(req, 'message', o.email)) return bad(res, 'rate_limited', 429);
  await q(`INSERT INTO order_messages (order_id, sender, body) VALUES ($1, 'customer', $2)`, [o.id, body]);
  await notifyAdmin(o, body, false);
  res.status(201).json({ messages: await thread(o.id) });
}));
/* Datei als Rohdaten (Content-Type egal, geprüft wird der Inhalt); nr, k und name in der Adresse */
customer.post('/file', express.raw({ type: () => true, limit: MAX_FILE + 1024 }), ah(async (req, res) => {
  const o = await orderFor(req, req.query.nr, req.query.k);
  if (!o) return bad(res, 'not_found', 404);
  const buf = Buffer.isBuffer(req.body) ? req.body : null;
  if (!buf || !buf.length) return bad(res, 'file');
  if (buf.length > MAX_FILE) return bad(res, 'file_too_large', 413);
  const t = sniff(buf);
  if (!t) return bad(res, 'file_type', 415);
  if (await S.limited(req, 'message', o.email)) return bad(res, 'rate_limited', 429);
  const n = (await q('SELECT count(*)::int AS n FROM order_attachments WHERE order_id = $1', [o.id])).rows[0].n;
  if (n >= 10) return bad(res, 'too_many_files', 429);
  const name = safeName(req.query.name, t.ext);
  const a = (await q('INSERT INTO order_attachments (order_id, mime, name, size, data) VALUES ($1, $2, $3, $4, $5) RETURNING id', [o.id, t.mime, name, buf.length, buf])).rows[0];
  const caption = String(req.query.note || '').trim().slice(0, 300);
  await q(`INSERT INTO order_messages (order_id, sender, body, attachment_id) VALUES ($1, 'customer', $2, $3)`, [o.id, caption, a.id]);
  await notifyAdmin(o, caption || name, true);
  res.status(201).json({ messages: await thread(o.id) });
}));
function sendFile(res, a) {
  res.setHeader('Content-Type', a.mime);
  res.setHeader('Content-Disposition', `attachment; filename="${a.name.replace(/"/g, '')}"`);
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Cache-Control', 'private, no-store');
  res.send(a.data);
}
customer.get('/file/:id', ah(async (req, res) => {
  const o = await orderFor(req, req.query.nr, req.query.k);
  if (!o) return bad(res, 'not_found', 404);
  const a = (await q('SELECT * FROM order_attachments WHERE id = $1 AND order_id = $2', [Number(req.params.id) || 0, o.id])).rows[0];
  if (!a) return bad(res, 'not_found', 404);
  sendFile(res, a);
}));

/* ---------- Back-Office (nach requireAdmin) ---------- */
const admin = express.Router();
admin.get('/conversations', ah(async (req, res) => {
  const rows = (await q(`SELECT o.order_number AS num, o.email, o.ship_first_name || ' ' || o.ship_last_name AS name, o.status, o.payment_status,
      max(m.created_at) AS last, count(*) FILTER (WHERE m.sender = 'customer' AND m.read_at IS NULL)::int AS unread,
      (array_agg(m.body ORDER BY m.id DESC))[1] AS preview, bool_or(m.attachment_id IS NOT NULL) AS files
    FROM order_messages m JOIN orders o ON o.id = m.order_id GROUP BY o.id ORDER BY max(m.created_at) DESC LIMIT 300`)).rows;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ conversations: rows, unread: rows.reduce((a, r) => a + r.unread, 0) });
}));
const orderByNum = async num => (await q(`SELECT id, order_number, email, lang, ship_first_name, ship_last_name, msg_token, status, payment_status, shipping_method, total_cents
  FROM orders WHERE order_number = $1`, [str(num, 40).toUpperCase()])).rows[0];
admin.get('/conversations/:num', ah(async (req, res) => {
  const o = await orderByNum(req.params.num);
  if (!o) return bad(res, 'not_found', 404);
  await q(`UPDATE order_messages SET read_at = now() WHERE order_id = $1 AND sender = 'customer' AND read_at IS NULL`, [o.id]);
  await q('INSERT INTO admin_access_log (admin_id, action, target) VALUES ($1, $2, $3)', [req.adminId || null, 'view_messages', o.order_number]);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ order: { num: o.order_number, email: o.email, name: o.ship_first_name + ' ' + o.ship_last_name, status: o.status, payment: o.payment_status, ship: o.shipping_method, total: o.total_cents }, messages: await thread(o.id) });
}));
admin.post('/conversations/:num', ah(async (req, res) => {
  const o = await orderByNum(req.params.num);
  if (!o) return bad(res, 'not_found', 404);
  const body = String(req.body?.body || '').replace(/\r\n/g, '\n').trim().slice(0, MAX_TEXT);
  if (!body) return bad(res, 'message');
  await q(`INSERT INTO order_messages (order_id, sender, body) VALUES ($1, 'admin', $2)`, [o.id, body]);
  await M.send({ to: o.email, ...M.customerMessageMail(o.lang, o.order_number, o.ship_first_name, body, link(o)) }).catch(e => console.error('mail', e.message));
  res.status(201).json({ messages: await thread(o.id) });
}));
admin.get('/attachments/:id', ah(async (req, res) => {
  const a = (await q('SELECT a.*, o.order_number FROM order_attachments a JOIN orders o ON o.id = a.order_id WHERE a.id = $1', [Number(req.params.id) || 0])).rows[0];
  if (!a) return bad(res, 'not_found', 404);
  await q('INSERT INTO admin_access_log (admin_id, action, target) VALUES ($1, $2, $3)', [req.adminId || null, 'view_attachment', a.order_number + ' ' + a.name]);
  sendFile(res, a);
}));

module.exports = { customer, admin, link, sniff };
