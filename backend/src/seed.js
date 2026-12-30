'use strict';
/* Legt Kategorien, Produkte, Varianten und Fotos aus site/data.js an.
   Bestehende Preise und Bestände bleiben erhalten; mit --reset werden sie überschrieben. */
const { load } = require('./siteData');
const { tx, pool } = require('./db');

const LANGS = ['de', 'fr', 'en', 'es'];
const obj = v => Array.isArray(v) ? Object.fromEntries(LANGS.map((l, i) => [l, v[i] ?? v[0]])) : Object.fromEntries(LANGS.map(l => [l, v]));
const fromTX = (AW, key, fb) => AW.TX[key] ? obj(AW.TX[key]) : obj(fb);

async function seed({ reset = false } = {}) {
  const AW = load();
  await tx(async c => {
    for (const [i, cat] of AW.CATS.entries()) {
      await c.query(`INSERT INTO categories (id, sort, name, intro) VALUES ($1,$2,$3,$4)
        ON CONFLICT (id) DO UPDATE SET sort=EXCLUDED.sort, name=EXCLUDED.name, intro=EXCLUDED.intro`,
        [cat.id, i, fromTX(AW, 'cat_' + cat.id, cat.name), fromTX(AW, 'intro_' + cat.id, cat.intro)]);
    }
    for (const [i, p] of AW.PRODUCTS.entries()) {
      const notes = Object.fromEntries(Object.entries(p.ph || {}).map(([k, v]) => [k, obj(v)]));
      const r = await c.query(`INSERT INTO products (slug, category_id, sort, type, brand, model, name, kind, description, owner_notes, vat_rate, is_pellets, is_generic, price_from, non_eu, variant_label)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (slug) DO UPDATE SET category_id=EXCLUDED.category_id, sort=EXCLUDED.sort, type=EXCLUDED.type, brand=EXCLUDED.brand, model=EXCLUDED.model,
          name=EXCLUDED.name, kind=EXCLUDED.kind, description=EXCLUDED.description, owner_notes=EXCLUDED.owner_notes, vat_rate=EXCLUDED.vat_rate,
          is_pellets=EXCLUDED.is_pellets, is_generic=EXCLUDED.is_generic, price_from=EXCLUDED.price_from, non_eu=EXCLUDED.non_eu, variant_label=EXCLUDED.variant_label
        RETURNING id`,
        [p.slug, p.cat, i, p.type, p.brand || null, p.model || null, obj(p.name), fromTX(AW, 'kind_' + p.kind, p.kind), obj(p.desc), notes, p.vat,
          !!p.pellets, !!p.generic, !!p.from, p.nonEU ? 'yes' : p.nonEUcheck ? 'check' : null, p.variantLabel || null]);
      const pid = r.rows[0].id;
      await c.query('DELETE FROM product_photos WHERE product_id=$1', [pid]);
      for (const [k, f] of (p.photos || []).entries()) await c.query('INSERT INTO product_photos (product_id, path, sort) VALUES ($1,$2,$3)', [pid, f, 100 + k]);
      for (const [j, v] of p.variants.entries()) {
        const label = v.kg ? obj(v.label) : fromTX(AW, 'v_' + v.label, v.label);
        const vr = await c.query(`INSERT INTO product_variants (product_id, code, sku, label, hex, weight_kg, price_cents, sort)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT (product_id, code) DO UPDATE SET label=EXCLUDED.label, hex=EXCLUDED.hex, weight_kg=EXCLUDED.weight_kg, sort=EXCLUDED.sort
            ${reset ? ', price_cents=EXCLUDED.price_cents' : ''}
          RETURNING id`,
          [pid, v.id, `AW-${p.slug}-${v.id}`, label, v.hex || null, v.kg || null, v.price, j]);
        for (const [k, f] of (v.photos || []).entries()) await c.query('INSERT INTO product_photos (product_id, variant_id, path, sort) VALUES ($1,$2,$3,$4)', [pid, vr.rows[0].id, f, k]);
      }
      // Varianten, die nicht mehr im Katalog stehen, ausblenden (Bestellungen behalten ihren Bezug)
      await c.query('UPDATE product_variants SET active = (code = ANY($2)) WHERE product_id=$1', [pid, p.variants.map(v => v.id)]);
    }
    const defaults = { versandStandard: AW.SHOP.versandStandard, versandExpress: AW.SHOP.versandExpress, voucherPercent: AW.SHOP.voucherPercent, voucherHours: AW.SHOP.voucherHours, visitPercent: AW.SHOP.visitPercent ?? 10, visitHours: AW.SHOP.visitHours ?? 12, firstOrderPercent: AW.SHOP.firstOrderPercent ?? 15, firstOrderPalletKg: AW.SHOP.firstOrderPalletKg ?? 900 };
    for (const [k, v] of Object.entries(defaults)) {
      await c.query(`INSERT INTO shop_settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO ${reset ? 'UPDATE SET value=EXCLUDED.value' : 'NOTHING'}`, [k, JSON.stringify(v)]);
    }
  });
  console.log(`Katalog eingespielt: ${AW.PRODUCTS.length} Produkte${reset ? ' (Preise und Bestände zurückgesetzt)' : ''}.`);
}
module.exports = { seed };
if (require.main === module) seed({ reset: process.argv.includes('--reset') }).then(() => pool.end()).catch(e => { console.error(e); process.exit(1); });
