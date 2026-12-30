'use strict';
/* Katalog im Format, das der Front (site/app.js) erwartet. */
const { q } = require('./db');
const LANGS = ['de', 'fr', 'en', 'es'];
const arr = o => LANGS.map(l => (o || {})[l] ?? (o || {}).de ?? '');

async function settings() {
  const r = await q('SELECT key, value FROM shop_settings');
  const s = Object.fromEntries(r.rows.map(x => [x.key, x.value]));
  return { versandStandard: s.versandStandard ?? 0, versandExpress: s.versandExpress ?? 1000, voucherPercent: s.voucherPercent ?? 0, voucherHours: s.voucherHours ?? 24, visitPercent: s.visitPercent ?? 10, visitHours: s.visitHours ?? 12, firstOrderPercent: s.firstOrderPercent ?? 15, firstOrderPalletKg: s.firstOrderPalletKg ?? 900 };
}

async function catalog() {
  const [p, v, f] = await Promise.all([
    q('SELECT * FROM products WHERE active ORDER BY sort, id'),
    q('SELECT * FROM product_variants WHERE active ORDER BY product_id, sort, id'),
    q('SELECT * FROM product_photos ORDER BY sort, id')
  ]);
  return p.rows.map(x => {
    const vars = v.rows.filter(y => y.product_id === x.id).map(y => ({
      id: y.code, label: y.label.de, labels: arr(y.label), hex: y.hex || undefined,
      kg: y.weight_kg != null ? Number(y.weight_kg) : undefined, price: y.price_cents,
      photos: f.rows.filter(z => z.variant_id === y.id).map(z => z.path)
    }));
    return {
      slug: x.slug, name: arr(x.name), type: x.type, cat: x.category_id, kind: x.kind.de, brand: x.brand || undefined, model: x.model || undefined,
      vat: x.vat_rate, from: x.price_from, pellets: x.is_pellets, generic: x.is_generic, nonEU: x.non_eu === 'yes', nonEUcheck: x.non_eu === 'check',
      variantLabel: x.variant_label || undefined, desc: arr(x.description),
      ph: Object.fromEntries(Object.entries(x.owner_notes || {}).map(([k, o]) => [k, arr(o)])),
      photos: f.rows.filter(z => z.product_id === x.id && z.variant_id == null).map(z => z.path),
      variants: vars
    };
  }).filter(x => x.variants.length);
}
module.exports = { catalog, settings };
