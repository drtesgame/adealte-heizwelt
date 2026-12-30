'use strict';
/* Rückmeldungen der Zahlungsdienste. Diese Adressen sind ohne CSRF-Token erreichbar (Stripe und PayPal rufen sie auf),
   daher wird jede Rückmeldung beim Dienst selbst oder per Signatur geprüft. */
const express = require('express');
const { q } = require('../db');
const P = require('../payments');
const { ah } = require('../util');
const r = express.Router();

const base = req => (process.env.PUBLIC_URL || '').replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;
const back = (req, num, flag) => `${base(req)}/bestellt?nr=${encodeURIComponent(num)}&${flag}=1`;
const markPaid = id => q(`UPDATE orders SET payment_status='bezahlt', paid_at=now() WHERE id=$1 AND payment_status <> 'bezahlt'`, [id]);

/* Stripe-Webhook: rohen Text prüfen (Signatur), nur „checkout.session.completed“ mit bezahltem Status */
async function stripeWebhook(req, res) {
  if (!P.stripeVerify(req.body, req.headers['stripe-signature'])) return res.status(400).json({ error: 'signature' });
  let ev; try { ev = JSON.parse(req.body.toString('utf8')); } catch (e) { return res.status(400).json({ error: 'bad_json' }); }
  const s = ev.data?.object || {};
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(ev.type) && s.payment_status === 'paid') {
    const o = (await q(`SELECT id, total_cents FROM orders WHERE payment_ref=$1 AND payment_provider='stripe'`, [s.id])).rows[0];
    if (o && s.amount_total === o.total_cents && String(s.currency).toLowerCase() === 'eur') await markPaid(o.id);
  }
  if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(ev.type)) {
    await q(`UPDATE orders SET payment_status=$2 WHERE payment_ref=$1 AND payment_provider='stripe' AND payment_status='offen'`, [s.id, ev.type.endsWith('failed') ? 'fehlgeschlagen' : 'abgebrochen']);
  }
  res.json({ received: true });
}

/* PayPal: Kunde kommt nach der Freigabe zurück; Zahlung hier abschließen und Betrag prüfen */
r.get('/paypal/return', ah(async (req, res) => {
  const ref = String(req.query.token || '').slice(0, 64);
  const o = (await q(`SELECT id, order_number, total_cents, payment_status FROM orders WHERE payment_ref=$1 AND payment_provider='paypal'`, [ref])).rows[0];
  if (!o) return res.redirect(302, base(req) + '/');
  if (o.payment_status !== 'bezahlt') {
    let st = 'fehlgeschlagen';
    try { st = await P.paypalCapture(ref, o.total_cents); } catch (e) { console.error('PayPal Abschluss', o.order_number, e.message); }
    if (st === 'bezahlt') await markPaid(o.id); else await q(`UPDATE orders SET payment_status='fehlgeschlagen' WHERE id=$1 AND payment_status <> 'bezahlt'`, [o.id]);
  }
  res.redirect(302, back(req, o.order_number, 'ok'));
}));
r.get('/paypal/cancel', ah(async (req, res) => {
  const ref = String(req.query.token || '').slice(0, 64);
  const o = (await q(`UPDATE orders SET payment_status='abgebrochen' WHERE payment_ref=$1 AND payment_provider='paypal' AND payment_status='offen' RETURNING order_number`, [ref])).rows[0]
    || (await q(`SELECT order_number FROM orders WHERE payment_ref=$1 AND payment_provider='paypal'`, [ref])).rows[0];
  res.redirect(302, o ? back(req, o.order_number, 'abbruch') : base(req) + '/');
}));

module.exports = { router: r, stripeWebhook };
