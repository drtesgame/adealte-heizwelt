'use strict';
const { q } = require('./db');
/* Bestellung im Format des Fronts */
async function ordersFor(where, params) {
  const o = await q(`SELECT o.*, c.code AS coupon_code FROM orders o LEFT JOIN coupons c ON c.id = o.coupon_id WHERE ${where} ORDER BY o.created_at DESC`, params);
  if (!o.rows.length) return [];
  const it = await q(`SELECT i.*, p.slug, v.code FROM order_items i LEFT JOIN products p ON p.id=i.product_id LEFT JOIN product_variants v ON v.id=i.variant_id WHERE i.order_id = ANY($1) ORDER BY i.id`, [o.rows.map(r => r.id)]);
  return o.rows.map(r => { const items = it.rows.filter(i => i.order_id === r.id); return ({
    num: r.order_number, invoice: r.invoice_number, date: new Date(r.created_at).getTime(), status: r.status, email: r.email, lang: r.lang,
    items: items.map(i => ({ slug: i.slug, v: i.code, sku: i.sku, name: i.name, label: i.variant_label || 'Standard', qty: i.qty, price: i.unit_price_cents, vat: i.vat_rate })),
    totals: { sub: r.subtotal_cents, disc: r.discount_cents, ship: r.shipping_cents, method: r.shipping_method || 'standard', shipKnown: true, total: r.total_cents, vat: r.vat, code: r.coupon_code || null, kind: r.discount_kind || (r.coupon_code ? 'voucher' : null), parts: r.discount_parts || null, hasDev: items.some(i => i.vat_rate === 19), hasPel: items.some(i => i.vat_rate === 7) },
    adr: { vorname: r.ship_first_name, nachname: r.ship_last_name, strasse: r.ship_street, plz: r.ship_zip, ort: r.ship_city, land: 'Deutschland', telefon: r.ship_phone || '' },
    pay: r.payment_method, payStatus: r.payment_status, payProvider: r.payment_provider || null, paidAt: r.paid_at ? new Date(r.paid_at).getTime() : null
  }); });
}
module.exports = { ordersFor };
