'use strict';
/* E-Mail-Versand. MAIL_TRANSPORT=log schreibt nur in die Konsole (Standard).
   MAIL_TRANSPORT=resend nutzt die HTTP-API von Resend (RESEND_API_KEY). Eigene Domain mit SPF/DKIM einrichten (C4). */
const { load } = require('./siteData');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const outbox = []; // für Tests
async function send({ to, subject, html }) {
  // Ohne Angabe: Resend, sobald RESEND_API_KEY gesetzt ist, sonst nur Protokoll (es geht keine E-Mail hinaus)
  const t = process.env.MAIL_TRANSPORT || (process.env.RESEND_API_KEY ? 'resend' : 'log');
  if (t === 'resend') {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html })
    });
    if (!r.ok) throw new Error('Mailversand fehlgeschlagen: ' + r.status);
    return;
  }
  outbox.push({ to, subject, html });
  if (outbox.length > 50) outbox.shift();
  // MAIL_TRANSPORT=dbtest: nur für die Tests gegen den Cloudflare-Server (wrangler dev). Im Livebetrieb abgeschaltet.
  if (t === 'dbtest' && process.env.NODE_ENV !== 'production') {
    const { q } = require('./db');
    await q('CREATE TABLE IF NOT EXISTS test_outbox (id bigserial PRIMARY KEY, to_addr text, subject text, html text, created_at timestamptz DEFAULT now())');
    await q('INSERT INTO test_outbox (to_addr, subject, html) VALUES ($1,$2,$3)', [to, subject, html]);
  }
  console.log(`[mail] an ${to}: ${subject}`);
}

const L = ['de', 'fr', 'en', 'es'];
const pick = (lang, arr) => arr[Math.max(0, L.indexOf(lang))];
const base = () => (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const eur = (c, lang) => (c / 100).toLocaleString({ de: 'de-DE', fr: 'fr-FR', en: 'en-IE', es: 'es-ES' }[lang] || 'de-DE', { style: 'currency', currency: 'EUR' });
const wrap = body => `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#0a1a2e;max-width:640px">${body}<p style="color:#667">Adealte Heizwelt</p></div>`;

function verifyMail(lang, name, token) {
  const link = `${base()}/?verify=${encodeURIComponent(token)}`;
  return {
    subject: pick(lang, ['Bitte bestätige deine E-Mail-Adresse', 'Veuillez confirmer votre adresse e-mail', 'Please confirm your email address', 'Confirma tu correo electrónico']),
    html: wrap(`<p>${pick(lang, ['Hallo', 'Bonjour', 'Hello', 'Hola'])} ${esc(name)},</p><p>${pick(lang, ['bitte bestätige deine E-Mail-Adresse.', 'veuillez confirmer votre adresse e-mail.', 'please confirm your email address.', 'confirma tu correo electrónico.'])}</p><p><a href="${esc(link)}">${esc(link)}</a></p>`)
  };
}
function resetMail(lang, token) {
  const link = `${base()}/?reset=${encodeURIComponent(token)}`;
  return {
    subject: pick(lang, ['Neues Passwort festlegen', 'Choisir un nouveau mot de passe', 'Set a new password', 'Elegir una contraseña nueva']),
    html: wrap(`<p>${pick(lang, ['Mit diesem Link legst du ein neues Passwort fest. Er gilt einmal und 30 Minuten.', 'Ce lien permet de choisir un nouveau mot de passe. Il est valable une fois, pendant 30 minutes.', 'Use this link to set a new password. It works once, for 30 minutes.', 'Con este enlace eliges una contraseña nueva. Vale una vez, durante 30 minutos.'])}</p><p><a href="${esc(link)}">${esc(link)}</a></p><p>${pick(lang, ['Wenn du das nicht angefordert hast, ignoriere diese E-Mail.', 'Si vous n\'êtes pas à l\'origine de cette demande, ignorez cet e-mail.', 'If you did not ask for this, ignore this email.', 'Si no lo has pedido tú, ignora este correo.'])}</p>`)
  };
}
/* Bestellbestätigung mit AGB und Widerrufsbelehrung (dauerhafter Datenträger, C4) – Rechtstexte immer auf Deutsch (maßgeblich) */
/* Bankverbindung für Vorkasse aus BANK_HOLDER, BANK_IBAN, BANK_BIC */
function payBlock(lang, o) {
  if (!/Überweisung/.test(o.payment_method || '') || !process.env.BANK_IBAN) return '';
  const row = (k, v) => v ? `<tr><td>${k}</td><td><b>${esc(v)}</b></td></tr>` : '';
  return `<h2>${pick(lang, ['So bezahlst du', 'Comment payer', 'How to pay', 'Cómo pagar'])}</h2>
    <p>${pick(lang, ['Bitte überweise {0} mit der Bestellnummer {1} als Verwendungszweck. Wir liefern nach Zahlungseingang.', 'Merci de virer {0} avec le numéro de commande {1} en référence. Nous livrons dès réception du paiement.', 'Please transfer {0} with order number {1} as the reference. We deliver once payment has arrived.', 'Transfiere {0} con el número de pedido {1} como concepto. Enviamos cuando recibimos el pago.']).replace('{0}', '<b>' + eur(o.total_cents, lang) + '</b>').replace('{1}', '<b>' + esc(o.order_number) + '</b>')}</p>
    <table>${row(pick(lang, ['Kontoinhaber', 'Titulaire', 'Account holder', 'Titular']), process.env.BANK_HOLDER)}${row('IBAN', process.env.BANK_IBAN)}${row('BIC', process.env.BANK_BIC)}</table><hr>`;
}
function orderMail(lang, o) {
  const AW = load(); const legal = AW.legal('de');
  const rows = o.items.map(i => `<tr><td>${i.qty} × ${esc(i.name)}${i.variant_label ? ', ' + esc(i.variant_label) : ''}</td><td style="text-align:right">${eur(i.unit_price_cents * i.qty, lang)}</td></tr>`).join('');
  const vat = Object.entries(o.vat).sort((a, b) => b[0] - a[0]).map(([r, c]) => `<tr><td>${pick(lang, ['enthaltene MwSt.', 'dont TVA', 'incl. VAT', 'IVA incluido'])} ${r} %</td><td style="text-align:right">${eur(c, lang)}</td></tr>`).join('');
  return {
    subject: pick(lang, ['Eingang deiner Bestellung', 'Accusé de réception de votre commande', 'Your order has been received', 'Hemos recibido tu pedido']) + ' ' + o.order_number,
    html: wrap(`${payBlock(lang, o)}<p>${pick(lang, ['Danke! Wir haben deine Bestellung erhalten. Diese E-Mail bestätigt nur den Eingang; der Vertrag kommt mit unserer Auftragsbestätigung oder dem Versand zustande.', 'Merci ! Nous avons reçu votre commande. Cet e-mail confirme seulement la réception ; le contrat est conclu avec notre confirmation de commande ou l\'expédition.', 'Thank you! We have received your order. This email only confirms receipt; the contract is concluded with our order confirmation or dispatch.', '¡Gracias! Hemos recibido tu pedido. Este correo solo confirma la recepción; el contrato se celebra con nuestra confirmación del pedido o el envío.'])}</p>
      <table style="width:100%;border-collapse:collapse">${rows}
      <tr><td>${pick(lang, ['Zwischensumme', 'Sous-total', 'Subtotal', 'Subtotal'])}</td><td style="text-align:right">${eur(o.subtotal_cents, lang)}</td></tr>
      ${(o.discount_parts && o.discount_parts.length ? o.discount_parts : o.discount_cents ? [{ kind: o.discount_kind, percent: null, cents: o.discount_cents }] : []).map(x => `<tr><td>${discLabel(lang, x)}</td><td style="text-align:right">−${eur(x.cents, lang)}</td></tr>`).join('')}
      <tr><td>${pick(lang, o.shipping_method === 'express' ? ['Expressversand (2–3 Werktage)', 'Livraison express (2 à 3 jours ouvrables)', 'Express delivery (2–3 working days)', 'Envío exprés (2–3 días laborables)'] : ['Standardversand (5–7 Werktage)', 'Livraison standard (5 à 7 jours ouvrables)', 'Standard delivery (5–7 working days)', 'Envío estándar (5–7 días laborables)'])}</td><td style="text-align:right">${o.shipping_cents ? eur(o.shipping_cents, lang) : pick(lang, ['kostenlos', 'gratuite', 'free', 'gratis'])}</td></tr>
      <tr><td><b>${pick(lang, ['Gesamtsumme', 'Total', 'Total', 'Total'])}</b></td><td style="text-align:right"><b>${eur(o.total_cents, lang)}</b></td></tr>${vat}</table>
      ${o.msg_token ? `<p>${pick(lang, ['Fragen zur Lieferung oder Überweisungsbeleg senden:', 'Une question sur la livraison ou un justificatif de virement à envoyer :', 'Questions about delivery, or a transfer receipt to send:', '¿Preguntas sobre la entrega o un justificante de transferencia?'])} <a href="${base()}/bestellt?nr=${encodeURIComponent(o.order_number)}&amp;t=${encodeURIComponent(o.msg_token)}">${pick(lang, ['Nachricht schreiben', 'Écrire un message', 'Write a message', 'Escribir un mensaje'])}</a></p>` : ''}
      <hr><h2>${esc(legal.agb.title)}</h2>${legal.agb.html}<hr><h2>${esc(legal.widerruf.title)}</h2>${legal.widerruf.html}`)
  };
}
/* Bankverbindung, wenn der Kunde nachträglich auf Überweisung wechselt */
/* Rabattzeile: seit 30.12.2026 je Art getrennt (15 % auf Granulat, 10 % auf den Rest) */
function discLabel(lang, x) {
  const pc = x.percent ? ` −${x.percent} %` : '';
  if (x.kind === 'first') return pick(lang, ['Erste Bestellung von Granulat oder Briketts', 'Première commande de granulés ou briquettes', 'First pellet or briquette order', 'Primer pedido de pellets o briquetas']) + pc;
  if (x.kind === 'visit') return pick(lang, ['Willkommensrabatt', 'Remise de bienvenue', 'Welcome discount', 'Descuento de bienvenida']) + pc;
  return pick(lang, ['Willkommensgutschein', 'Bon de bienvenue', 'Welcome voucher', 'Cupón de bienvenida']) + pc;
}
function bankMail(lang, o) {
  return { subject: pick(lang, ['Bankverbindung für deine Bestellung', 'Coordonnées bancaires pour votre commande', 'Bank details for your order', 'Datos bancarios de tu pedido']) + ' ' + o.order_number, html: wrap(payBlock(lang, o)) };
}
/* Einladung zur Bewertung nach der Lieferung (nur Kunden mit Bestellung, Einmal-Link) */
/* Nachrichten zu einer Bestellung */
function adminMessageMail(num, text, hasFile) {
  return {
    subject: `Neue Nachricht zur Bestellung ${num}${hasFile ? ' (mit Anhang)' : ''}`,
    html: wrap(`<p>Zur Bestellung <b>${esc(num)}</b> ist eine Nachricht eingegangen${hasFile ? ' mit einem Anhang' : ''}:</p><blockquote style="border-left:3px solid #e7ddcf;margin:0;padding:4px 12px;white-space:pre-wrap">${esc(text)}</blockquote>
      <p>Antworten im Back-Office unter „Conversations“. Ein Überweisungsbeleg ist kein Zahlungseingang: Bestellung erst als bezahlt markieren, wenn das Geld auf dem Konto ist.</p>`)
  };
}
function customerMessageMail(lang, num, name, text, link) {
  return {
    subject: pick(lang, ['Neue Nachricht zu deiner Bestellung', 'Nouveau message concernant votre commande', 'New message about your order', 'Nuevo mensaje sobre tu pedido']) + ' ' + num,
    html: wrap(`<p>${pick(lang, ['Hallo', 'Bonjour', 'Hello', 'Hola'])}${name ? ' ' + esc(name) : ''},</p><blockquote style="border-left:3px solid #e7ddcf;margin:0;padding:4px 12px;white-space:pre-wrap">${esc(text)}</blockquote>
      <p><a href="${link}">${pick(lang, ['Antworten oder Beleg senden', 'Répondre ou envoyer un justificatif', 'Reply or send a receipt', 'Responder o enviar un justificante'])}</a></p>`)
  };
}
/* Erinnerung an den Warenkorb: nur mit Einwilligung, einmal, mit Abmeldelink (UWG § 7) */
function cartReminderMail(lang, c) {
  const unsub = `${base()}/api/carts/unsubscribe?t=${encodeURIComponent(c.token)}`;
  const rows = (c.items || []).map(i => `<tr><td style="padding:4px 12px 4px 0">${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''}</td><td style="padding:4px 0;text-align:right">${eur(i.price_cents * i.qty, lang)}</td></tr>`).join('');
  return {
    subject: pick(lang, ['Dein Warenkorb bei Adealte Heizwelt', 'Votre panier chez Adealte Heizwelt', 'Your basket at Adealte Heizwelt', 'Tu cesta en Adealte Heizwelt']),
    html: wrap(`<p>${pick(lang, ['Hallo', 'Bonjour', 'Hello', 'Hola'])}${c.name ? ' ' + esc(c.name) : ''},</p>
      <p>${pick(lang, ['du hattest diese Artikel an der Kasse. Wie gewünscht erinnern wir dich einmal daran.', 'vous aviez ces articles à la caisse. Comme vous l\'avez accepté, nous vous le rappelons une fois.', 'you had these items at the checkout. As you agreed, we are reminding you once.', 'tenías estos artículos en la caja. Como aceptaste, te lo recordamos una vez.'])}</p>
      <table style="border-collapse:collapse">${rows}</table>
      <p><a href="${base()}/warenkorb">${pick(lang, ['Zum Shop', 'Aller à la boutique', 'Go to the shop', 'Ir a la tienda'])}</a></p>
      <p style="font-size:13px;color:#667">${pick(lang, ['Preise können sich seit deinem Besuch geändert haben. Keine Erinnerungen mehr:', 'Les prix ont pu changer depuis votre visite. Ne plus recevoir de rappels :', 'Prices may have changed since your visit. No more reminders:', 'Los precios pueden haber cambiado desde tu visita. No recibir más recordatorios:'])} <a href="${unsub}">${pick(lang, ['abmelden', 'se désinscrire', 'unsubscribe', 'darse de baja'])}</a></p>`)
  };
}
function reviewMail(lang, num, token) {
  const link = `${base()}/bewerten?review=${encodeURIComponent(token)}`;
  return {
    subject: pick(lang, ['Wie zufrieden bist du mit deiner Bestellung?', 'Êtes-vous satisfait de votre commande ?', 'How happy are you with your order?', '¿Qué tal tu pedido?']) + ' ' + num,
    html: wrap(`<p>${pick(lang, ['Deine Bestellung {0} ist angekommen. Wir freuen uns über deine ehrliche Bewertung, gut oder schlecht. Sie erscheint mit deinem Vornamen und dem ersten Buchstaben deines Nachnamens im Shop.', 'Votre commande {0} est arrivée. Votre avis honnête, bon ou mauvais, nous intéresse. Il apparaîtra dans la boutique avec votre prénom et l\'initiale de votre nom.', 'Your order {0} has arrived. We would value your honest rating, good or bad. It appears in the shop with your first name and last initial.', 'Tu pedido {0} ha llegado. Nos interesa tu valoración sincera, buena o mala. Aparecerá en la tienda con tu nombre y la inicial de tu apellido.']).replace('{0}', esc(num))}</p>
      <p><a href="${link}">${pick(lang, ['Jetzt bewerten', 'Donner mon avis', 'Rate now', 'Valorar ahora'])}</a></p>`)
  };
}
function shippedMail(lang, num) {
  return {
    subject: pick(lang, ['Deine Bestellung ist unterwegs', 'Votre commande est en route', 'Your order is on its way', 'Tu pedido está en camino']) + ' ' + num,
    html: wrap(`<p>${pick(lang, ['Deine Bestellung {0} wurde versendet.', 'Votre commande {0} a été expédiée.', 'Your order {0} has been shipped.', 'Tu pedido {0} ha sido enviado.']).replace('{0}', esc(num))}</p>`)
  };
}
function withdrawalMail(lang, w) {
  return {
    subject: pick(lang, ['Eingangsbestätigung deines Widerrufs', 'Accusé de réception de votre rétractation', 'Acknowledgement of your withdrawal', 'Acuse de recibo de tu desistimiento']),
    html: wrap(`<p>${pick(lang, ['Wir haben deinen Widerruf erhalten.', 'Nous avons reçu votre rétractation.', 'We have received your withdrawal.', 'Hemos recibido tu desistimiento.'])}</p><p>${esc(w.order_number)} · ${esc(new Date(w.created_at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }))}</p>${w.items ? `<p>${esc(w.items)}</p>` : ''}`)
  };
}
module.exports = { adminMessageMail, customerMessageMail, cartReminderMail, send, outbox, verifyMail, resetMail, orderMail, shippedMail, withdrawalMail, bankMail, reviewMail };
