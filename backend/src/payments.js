'use strict';
/* Online-Zahlung über Stripe Checkout (Karte) und PayPal Checkout. Beide sind nur aktiv, wenn ihre Schlüssel
   als Umgebungsvariablen gesetzt sind. Ohne Schlüssel bleibt es bei Vorkasse per Überweisung.
   Stripe:  STRIPE_SECRET_KEY, optional STRIPE_WEBHOOK_SECRET (Webhook /api/pay/stripe/webhook)
   PayPal:  PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_ENV=live|sandbox (Standard: live)
   Es werden nur Betrag, Bestellnummer und E-Mail-Adresse übermittelt; Karten- oder Kontodaten sieht der Shop nie. */
const crypto = require('crypto');

const BANK = 'Vorkasse per Überweisung';
const CARD = 'Kreditkarte';
const PAYPAL = 'PayPal';
const stripeOn = () => !!process.env.STRIPE_SECRET_KEY;
const paypalOn = () => !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
/* Reihenfolge an der Kasse: PayPal, Karte, Überweisung */
function methods() {
  const base = (process.env.PAYMENT_METHODS || BANK).split(',').map(s => s.trim()).filter(Boolean);
  return [...(paypalOn() ? [PAYPAL] : []), ...(stripeOn() ? [CARD] : []), ...base];
}
const providerOf = m => m === CARD ? 'stripe' : m === PAYPAL ? 'paypal' : null;
const LOCALES = { de: 'de', fr: 'fr', en: 'en', es: 'es' };

/* ---------- Stripe ---------- */
async function stripe(method, path, form) {
  const r = await fetch('https://api.stripe.com/v1' + path, {
    method, headers: { Authorization: 'Bearer ' + process.env.STRIPE_SECRET_KEY, ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: form ? new URLSearchParams(form).toString() : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Stripe ' + r.status + ': ' + (j.error?.message || ''));
  return j;
}
async function stripeSession(o, back) {
  const s = await stripe('POST', '/checkout/sessions', {
    mode: 'payment', locale: LOCALES[o.lang] || 'de', customer_email: o.email, client_reference_id: o.order_number,
    'metadata[order]': o.order_number, 'payment_intent_data[metadata][order]': o.order_number,
    'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(o.total_cents),
    'line_items[0][price_data][product_data][name]': 'Adealte Heizwelt – Bestellung ' + o.order_number,
    success_url: back + '&ok=1', cancel_url: back + '&abbruch=1'
  });
  return { ref: s.id, url: s.url };
}
/* Stand einer Stripe-Sitzung: 'bezahlt' | 'offen' | 'abgebrochen' */
async function stripeState(ref) {
  const s = await stripe('GET', '/checkout/sessions/' + encodeURIComponent(ref));
  return s.payment_status === 'paid' ? 'bezahlt' : s.status === 'expired' ? 'abgebrochen' : 'offen';
}
/* Webhook-Signatur prüfen (Header Stripe-Signature: t=…,v1=…), 5 Minuten Toleranz */
function stripeVerify(raw, header, secret = process.env.STRIPE_WEBHOOK_SECRET, now = Date.now()) {
  if (!secret || !header || !Buffer.isBuffer(raw)) return false;
  const parts = Object.fromEntries(String(header).split(',').map(x => x.split('=')).filter(x => x.length === 2).map(([k, v]) => [k.trim(), v.trim()]));
  const t = Number(parts.t); if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const sigs = String(header).split(',').filter(x => x.trim().startsWith('v1=')).map(x => x.trim().slice(3));
  const exp = crypto.createHmac('sha256', secret).update(`${t}.`).update(raw).digest('hex');
  return sigs.some(s => s.length === exp.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(exp)));
}

/* ---------- PayPal ---------- */
const ppBase = () => process.env.PAYPAL_ENV === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
async function ppToken() {
  const r = await fetch(ppBase() + '/v1/oauth2/token', {
    method: 'POST', body: 'grant_type=client_credentials',
    headers: { Authorization: 'Basic ' + Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('PayPal Anmeldung ' + r.status);
  return j.access_token;
}
async function paypal(method, path, body, idem) {
  const r = await fetch(ppBase() + path, { method, headers: { Authorization: 'Bearer ' + await ppToken(), 'Content-Type': 'application/json', ...(idem ? { 'PayPal-Request-Id': idem } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, body: j };
}
async function paypalOrder(o, origin) {
  const r = await paypal('POST', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{ reference_id: o.order_number, invoice_id: o.order_number, description: 'Adealte Heizwelt ' + o.order_number, amount: { currency_code: 'EUR', value: (o.total_cents / 100).toFixed(2) } }],
    payment_source: { paypal: { experience_context: { brand_name: 'Adealte Heizwelt', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', locale: { de: 'de-DE', fr: 'fr-FR', en: 'en-DE', es: 'es-ES' }[o.lang] || 'de-DE',
      return_url: origin + '/api/pay/paypal/return', cancel_url: origin + '/api/pay/paypal/cancel' } } }
  }, 'aw-' + o.id + '-' + Date.now());
  if (r.status >= 300) throw new Error('PayPal Bestellung ' + r.status);
  const link = (r.body.links || []).find(l => l.rel === 'payer-action' || l.rel === 'approve');
  if (!link) throw new Error('PayPal ohne Freigabelink');
  return { ref: r.body.id, url: link.href };
}
/* Zahlung abschließen; gibt 'bezahlt' oder 'fehlgeschlagen' zurück, prüft Betrag und Währung */
async function paypalCapture(ref, cents) {
  const r = await paypal('POST', `/v2/checkout/orders/${encodeURIComponent(ref)}/capture`, {}, 'cap-' + ref);
  const done = r.body.status === 'COMPLETED' || (r.status === 422 && /ORDER_ALREADY_CAPTURED/.test(JSON.stringify(r.body)));
  if (!done) return 'fehlgeschlagen';
  if (r.body.purchase_units) {
    const cap = r.body.purchase_units[0]?.payments?.captures?.[0]?.amount;
    if (cap && (cap.currency_code !== 'EUR' || Math.round(Number(cap.value) * 100) !== cents)) return 'fehlgeschlagen';
  }
  return 'bezahlt';
}

/* Zahlungsseite für eine Bestellung anlegen; back = Rücksprungadresse des Shops */
async function start(o, back) {
  if (o.payment_provider === 'stripe' || providerOf(o.payment_method) === 'stripe') return { provider: 'stripe', ...(await stripeSession(o, back)) };
  if (o.payment_provider === 'paypal' || providerOf(o.payment_method) === 'paypal') return { provider: 'paypal', ...(await paypalOrder(o, new URL(back).origin)) };
  return null;
}

module.exports = { BANK, CARD, PAYPAL, methods, providerOf, stripeOn, paypalOn, start, stripeState, stripeVerify, paypalCapture };
