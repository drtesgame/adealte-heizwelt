'use strict';
/* Durchlauf gegen eine echte, LEERE Test-Datenbank:
   DATABASE_URL=postgres://…/adealtewarm_test DATABASE_SSL=disable npm test
   Prüft Katalog, Konto, Gutschein, Bestellung (Gast und Konto), Bestand, Widerruf, Export, Löschung und Back-office. */
const assert = require('assert');
process.env.MAIL_TRANSPORT = 'log';
const { migrate } = require('../src/migrate');
const { seed } = require('../src/seed');
const { createApp } = require('../src/server');
const { q, pool } = require('../src/db');
const S = require('../src/security');
const M = require('../src/mail');

function client(base, hdr = {}) {
  const jar = {}; let csrf = null;
  const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  async function call(method, path, body) {
    if (method !== 'GET' && !csrf) csrf = (await call('GET', '/api/csrf')).body.token;
    const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie: cookie(), ...hdr, ...(csrf ? { 'x-csrf-token': csrf } : {}) }, body: body ? JSON.stringify(body) : undefined });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); const v = kv.slice(i + 1); if (/Max-Age=0/.test(c)) delete jar[kv.slice(0, i)]; else jar[kv.slice(0, i)] = v; }
    const txt = await r.text(); let json; try { json = JSON.parse(txt); } catch (e) { json = txt; }
    return { status: r.status, body: json };
  }
  return { get: p => call('GET', p), post: (p, b) => call('POST', p, b), patch: (p, b) => call('PATCH', p, b), del: p => call('DELETE', p), jar };
}
const step = (n, f) => f().then(() => console.log('✓', n));

process.env.BANK_IBAN = 'DE00 1234 TEST';
(async () => {
  await migrate(); await seed({ reset: true });

  await q('INSERT INTO admins (email, password_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING', ['admin@test.de', await S.hashPassword('admin-passwort-123')]);
  const srv = createApp().listen(0); const base = `http://127.0.0.1:${srv.address().port}`;
  const A = client(base), G = client(base), X = client(base);
  let num1, num2;

  await step('Health und Katalog', async () => {
    assert.equal((await A.get('/api/health')).body.db, 'ok');
    const c = (await A.get('/api/catalog')).body;
    assert.equal(c.products.length, 16);
    // v35: Steuersätze der neuen Artikel (Pellets, Briketts 7 %, Salz, Anzünder 19 %)
    const vat = Object.fromEntries(c.products.map(p => [p.slug, p.vat]));
    assert.deepEqual([vat['heizfuxx-pellets-blue'], vat['heizfuxx-ruf-blue-960'], vat['ks-auftausalz-25kg'], vat['flammingo-holzwolle-anzuender-5kg']], [7, 7, 19, 19]);
    assert.deepEqual(c.products.find(p => p.slug === 'heizfuxx-pellets-blue').variants.map(v => v.price), [25990, 34900, 53090]);
    assert.equal(c.settings.versandStandard, 0); assert.equal(c.settings.versandExpress, 1000);
    assert.ok(c.products[0].variants[0].photos.length > 0);
  });
  await step('CSRF und Herkunft werden geprüft', async () => {
    const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    assert.equal(r.status, 403);
  });
  await step('Registrierung, Bestätigung, Gutschein', async () => {
    const r = await A.post('/api/auth/register', { anrede: 'Frau', vorname: 'Eva', nachname: 'Test', email: 'eva@test.de', pw: 'geheim123', ok: true, lang: 'fr' });
    assert.equal(r.status, 201); assert.equal(r.body.me.verified, false); assert.equal(r.body.me.voucher, null);
    assert.equal((await X.post('/api/auth/register', { anrede: 'Frau', vorname: 'E', nachname: 'T', email: 'EVA@test.de', pw: 'geheim123', ok: true })).status, 409);
    const link = M.outbox.at(-1).html.match(/verify=([\w-]+)/)[1];
    assert.equal((await A.post('/api/auth/verify', { token: link })).status, 200);
    assert.equal((await A.post('/api/auth/verify', { token: link })).status, 400); // nur einmal
    const me = (await A.get('/api/auth/me')).body.me;
    assert.ok(me.verified && /^WARM-[A-Z0-9]{8}$/.test(me.voucher.code));
  });
  await step('Anmeldung: gleiche Antwort für unbekannt und falsch', async () => {
    const a = await X.post('/api/auth/login', { email: 'eva@test.de', pw: 'falsch-falsch' });
    const b = await X.post('/api/auth/login', { email: 'niemand@test.de', pw: 'falsch-falsch' });
    assert.equal(a.status, 401); assert.deepEqual(a.body, b.body);
  });
  const adr = { vorname: 'Eva', nachname: 'Test', strasse: 'Hauptstr. 1', plz: '10115', ort: 'Berlin', telefon: '030123' };
  const items = [{ slug: 'holzpellets-palette', v: '990', qty: 2 }, { slug: 'beurer-hd-75-cosy', v: 'c3', qty: 1 }];
  await step('Angebot mit Gutschein und MwSt. je Satz', async () => {
    const t = (await A.post('/api/orders/quote', { items })).body.totals;
    assert.equal(t.sub, 94880); assert.equal(t.disc, 9488); assert.equal(t.ship, 0); assert.equal(t.method, 'standard');
    assert.equal(t.total, 94880 - 9488);
    assert.deepEqual(t.vat, { 7: 5292, 19: 718 });
    const e = (await A.post('/api/orders/quote', { items, ship: 'express' })).body.totals;
    assert.equal(e.ship, 1000); assert.equal(e.method, 'express'); assert.equal(e.total, 94880 - 9488 + 1000);
    assert.equal(e.vat[7] + e.vat[19], 5292 + 718 + 62 + 8);
  });
  await step('Bestellung mit Konto: Gutschein einmalig', async () => {
    assert.equal((await A.post('/api/orders', { items, email: 'eva@test.de', adr: { ...adr, telefon: '' }, pay: 'Vorkasse per Überweisung' })).body.error, 'phone');
    assert.equal((await A.post('/api/orders', { items, email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung', expectedTotal: 1 })).body.error, 'price_changed');
    const r = await A.post('/api/orders', { items, email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung', saveAddress: true, lang: 'fr' });
    assert.equal(r.status, 201); num1 = r.body.order.num; assert.match(num1, /^AW-\d{4}-00001$/);
    assert.equal(r.body.order.totals.disc, 9488);
    assert.ok(M.outbox.at(-1).html.includes('Widerrufsbelehrung'));
    assert.ok(M.outbox.at(-1).html.includes('DE00 1234 TEST') && M.outbox.at(-1).html.includes(num1));
    const me = (await A.get('/api/auth/me')).body.me;
    assert.ok(me.voucher.redeemed); assert.equal(me.addresses.length, 1);
    const r2 = await A.post('/api/orders/quote', { items });
    assert.equal(r2.body.totals.disc, 0);
  });
  await step('Ohne Konto keine Bestellung; Bestand unbegrenzt', async () => {
    const g = await G.post('/api/orders', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'gast@test.de', adr, pay: 'Vorkasse per Überweisung' });
    assert.equal(g.status, 401); assert.equal(g.body.error, 'not_logged_in');
    assert.equal((await G.post('/api/orders/quote', { items })).status, 200); // Preis ansehen geht ohne Konto
    const big = await A.post('/api/orders', { items: [{ slug: 'koenighaus-p-serie-600-w', v: 'c1', qty: 99 }], email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung' });
    assert.equal(big.status, 201); // unbegrenzter Bestand: 99 Stück gehen immer
    assert.equal((await A.get('/api/catalog')).body.products[0].variants[0].stock, undefined);
    const r = await A.post('/api/orders', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung' });
    assert.equal(r.status, 201); num2 = r.body.order.num; assert.match(num2, /-00003$/);
    assert.equal((await A.post('/api/orders', { items, email: 'eva@test.de', adr, pay: 'Zahlungsart 2' })).body.error, 'payment_method');
  });
  await step('Kundenkonto: Bestellungen, Adressen, Daten, Passwort', async () => {
    const o = (await A.get('/api/account/orders')).body.orders;
    assert.equal(o.length, 3); assert.ok(o.some(x => x.items.length === 2));
    assert.equal((await A.get('/api/account/orders')).status, 200);
    assert.equal((await G.get('/api/account/orders')).status, 401);
    const p = await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva@test.de' });
    assert.equal(p.body.me.nachname, 'Muster');
    // neue E-Mail-Adresse nur mit aktuellem Passwort
    assert.equal((await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva2@test.de' })).status, 403);
    const p2 = await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva2@test.de', pw: 'geheim123' });
    assert.equal(p2.status, 200); assert.equal(p2.body.reverify, true);
    assert.equal((await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva@test.de', pw: 'geheim123' })).status, 200);
    assert.equal((await A.post('/api/account/password', { old: 'falsch', neu: 'neues-passwort' })).status, 403);
    assert.equal((await A.post('/api/account/password', { old: 'geheim123', neu: 'neues-passwort' })).status, 200);
  });
  await step('Passwort vergessen: gleiche Antwort, Einmal-Link', async () => {
    const a = await X.post('/api/auth/forgot', { email: 'eva@test.de' }); const b = await X.post('/api/auth/forgot', { email: 'keiner@test.de' });
    assert.deepEqual(a.body, b.body);
    const tok = M.outbox.filter(m => /reset=/.test(m.html)).at(-1).html.match(/reset=([\w-]+)/)[1];
    assert.equal((await X.post('/api/auth/reset', { token: tok, pw: 'drittes-passwort' })).status, 200);
    assert.equal((await X.post('/api/auth/reset', { token: tok, pw: 'drittes-passwort' })).status, 400);
    assert.equal((await A.get('/api/account/orders')).status, 401); // alte Sitzungen beendet
    assert.equal((await A.post('/api/auth/login', { email: 'eva@test.de', pw: 'drittes-passwort' })).status, 200);
  });
  await step('Online-Widerruf und Kontakt', async () => {
    const w = await G.post('/api/withdrawals', { name: 'Eva', email: 'eva@test.de', nr: num2, items: '' });
    assert.equal(w.status, 201);
    const linked = await q('SELECT order_id FROM withdrawals ORDER BY id DESC LIMIT 1'); assert.ok(linked.rows[0].order_id);
    await G.post('/api/withdrawals', { name: 'X', email: 'fremd@test.de', nr: num1 });
    const notLinked = await q('SELECT order_id FROM withdrawals ORDER BY id DESC LIMIT 1'); assert.equal(notLinked.rows[0].order_id, null);
    assert.equal((await G.post('/api/contact', { name: 'G', email: 'gast@test.de', msg: 'Hallo' })).status, 201);
  });
  await step('Back-office: Anmeldung, Status, Rechnungsnummer, Storno, Export, Preise', async () => {
    const B = client(base);
    assert.equal((await B.get('/api/admin/orders')).status, 401);
    assert.equal((await A.get('/api/admin/orders')).status, 401); // Kundensitzung reicht nicht
    assert.equal((await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' })).status, 200);
    assert.equal((await B.get('/api/admin/orders')).body.orders.length, 3);
    const c1 = await B.patch('/api/admin/orders/' + num1, { status: 'bestaetigt' }); assert.match(c1.body.order.invoice, /^RE-\d{4}-00001$/);
    await B.patch('/api/admin/orders/' + num1, { status: 'versendet' });
    assert.ok(/unterwegs|en route|on its way|camino/.test(M.outbox.at(-1).subject));
    await B.patch('/api/admin/orders/' + num2, { status: 'storniert' });
    assert.equal((await B.get('/api/admin/orders')).body.orders.find(o => o.num === num2).status, 'storniert');
    const csv = await B.get('/api/admin/orders.csv'); assert.ok(csv.body.includes('Bestellnummer;') && csv.body.includes(num1));
    const v = (await B.get('/api/admin/variants')).body.variants; const one = v.find(x => x.sku === 'AW-medisana-hu-665-std');
    await B.patch('/api/admin/variants/' + one.id, { price_cents: 2700 });
    const cat = (await A.get('/api/catalog')).body.products.find(p => p.slug === 'medisana-hu-665');
    assert.equal(cat.variants[0].price, 2700);
    await B.patch('/api/admin/settings', { versandExpress: 1290 });
    assert.equal((await A.get('/api/catalog')).body.settings.versandExpress, 1290);
    await B.patch('/api/admin/settings', { versandExpress: 1000 }); // zurück auf den Wert des Inhabers (10 €)
    await B.patch('/api/admin/variants/' + one.id, { price_cents: one.price_cents });
    assert.ok(csv.body.includes('Versandart;'));
    assert.equal((await B.get('/api/admin/withdrawals')).body.withdrawals.length, 2);
  });
  await step('Export und Konto löschen (Bestellungen bleiben)', async () => {
    const e = (await A.get('/api/account/export')).body; assert.equal(e.bestellungen.length, 3); assert.equal(e.adressen.length, 1);
    assert.equal((await A.del('/api/account')).status, 200);
    assert.equal((await A.get('/api/auth/me')).body.me, null);
    const o = await q('SELECT customer_id FROM orders WHERE order_number=$1', [num1]); assert.equal(o.rows[0].customer_id, null);
    // kein zweiter Willkommensgutschein nach Löschen und Neuanlegen
    const N = client(base);
    assert.equal((await N.post('/api/auth/register', { anrede: 'Frau', vorname: 'Eva', nachname: 'Neu', email: 'eva@test.de', pw: 'geheim123', ok: true })).status, 201);
    const link = M.outbox.at(-1).html.match(/verify=([\w-]+)/)[1];
    assert.equal((await N.post('/api/auth/verify', { token: link })).status, 200);
    assert.equal((await N.get('/api/auth/me')).body.me.voucher, null);
    assert.equal((await N.del('/api/account')).status, 200);
  });
  await step('Begrenzung der Anmeldeversuche', async () => {
    const Z = client(base); let last;
    for (let i = 0; i < 11; i++) last = await Z.post('/api/auth/login', { email: 'x@test.de', pw: 'falsch' });
    assert.equal(last.status, 429);
    // gefälschtes X-Forwarded-For umgeht die Sperre nicht: der Proxy (Render) hängt die echte Adresse hinten an, nur sie zählt
    const Y = client(base, { 'x-forwarded-for': '203.0.113.' + Math.floor(Math.random() * 200) + ', 127.0.0.1' });
    assert.equal((await Y.post('/api/auth/login', { email: 'y@test.de', pw: 'falsch' })).status, 429);
    // Sperre auch je E-Mail-Adresse
    await q('DELETE FROM auth_attempts');
    await q(`INSERT INTO auth_attempts (kind, ip, email) SELECT 'login', '198.51.100.' || g, 'z@test.de' FROM generate_series(1, 10) g`);
    assert.equal((await client(base).post('/api/auth/login', { email: 'z@test.de', pw: 'falsch' })).status, 429);
  });
  await step('Sicherheits-Header', async () => {
    const r = await fetch(base + '/'); assert.equal(r.headers.get('x-frame-options'), 'DENY'); assert.ok(r.headers.get('content-security-policy'));
    const html = await r.text(); assert.ok(html.includes('config.js'));
    assert.ok((await (await fetch(base + '/config.js')).text()).includes("'/api'"));
    assert.ok(!/unsafe-inline'; connect/.test(r.headers.get('content-security-policy')) && !/script-src[^;]*unsafe-inline/.test(r.headers.get('content-security-policy')));
    // interne Notizen werden nicht ausgeliefert, Skripte komprimiert
    for (const f of ['/LISEZMOI.md', '/IMAGES.md', '/SPECS.md', '/../backend/package.json', '/.env']) assert.equal((await fetch(base + f)).status, 404, f);
    const js = await fetch(base + '/app.js', { headers: { 'accept-encoding': 'gzip' } });
    assert.equal(js.status, 200); assert.equal(js.headers.get('content-encoding'), 'gzip'); assert.ok((await js.text()).includes('Adealte'));
    assert.equal((await fetch(base + '/img/brand/holz.webp')).status, 200);
  });
  await step('Echte Adressen für Suchmaschinen', async () => {
    const r = await fetch(base + '/fr/produkt/dreo-atom-316'); assert.equal(r.status, 200);
    const h = await r.text();
    assert.ok(h.includes('<base href="/">') && h.includes('<html lang="fr"'));
    assert.ok(/<link rel="canonical" href="[^"]*\/fr\/produkt\/dreo-atom-316">/.test(h));
    assert.equal((h.match(/hreflang=/g) || []).length, 5);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const prod = ld.find(x => x['@type'] === 'Product'); assert.ok(prod && prod.offers.length === 3);
    assert.equal(prod.offers[0].priceCurrency, 'EUR'); assert.equal(prod.offers[0].priceSpecification.valueAddedTaxIncluded, true);
    assert.ok(/<meta name="robots" content="noindex">/.test(h));  // Test läuft nicht im Livebetrieb
    assert.equal((await fetch(base + '/produkt/gibtsnicht')).status, 404);
    const red = await fetch(base + '/kategorie/brennstoffe/?x=1', { redirect: 'manual' }); assert.equal(red.status, 301); assert.equal(red.headers.get('location'), '/kategorie/brennstoffe?x=1');
    assert.equal((await fetch(base + '/fr', { redirect: 'manual' })).headers.get('location'), '/fr/');
    assert.ok((await (await fetch(base + '/robots.txt')).text()).includes('Disallow: /'));
    const sm = await (await fetch(base + '/sitemap.xml')).text(); assert.ok(sm.includes('/es/produkt/hoyer-pellets-990</loc>') && !sm.includes('/warenkorb'));
    assert.equal((await fetch(base + '/konto')).status, 200);
  });
  srv.close(); await pool.end(); console.log('Alle Prüfungen bestanden.');
})().catch(async e => { console.error('FEHLER:', e); await pool.end().catch(() => {}); process.exit(1); });
