'use strict';
/* Durchlauf gegen eine echte, LEERE Test-Datenbank:
   DATABASE_URL=postgres://…/adealtewarm_test DATABASE_SSL=disable npm test
   Gegen die Cloudflare-Fassung (wrangler dev mit derselben Datenbank, siehe test/worker.sh):
   BASE_URL=http://127.0.0.1:8799 DATABASE_URL=… DATABASE_SSL=disable node test/smoke.js
   Prüft Katalog, Konto, Gutschein, Bestellung (Gast und Konto), Bestand, Widerruf, Export, Löschung und Back-office. */
const assert = require('assert');
const REMOTE = process.env.BASE_URL || null; // Cloudflare-Fassung unter wrangler dev
process.env.MAIL_TRANSPORT = REMOTE ? 'dbtest' : 'log'; // dbtest: E-Mails landen in test_outbox (nur außerhalb des Livebetriebs)
process.env.ADMIN_NOTIFY_EMAIL = 'inhaber@test.de';
const { migrate } = require('../src/migrate');
const { seed } = require('../src/seed');
const { createApp } = require('../src/server');
const { q, end } = require('../src/db');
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
async function OUT() {
  if (!REMOTE) return M.outbox;
  const r = await q('SELECT to_addr AS "to", subject, html FROM test_outbox ORDER BY id');
  return r.rows;
}
const step = (n, f) => f().then(() => console.log('✓', n));

process.env.BANK_IBAN = 'DE00 1234 TEST';
(async () => {
  await migrate(); await seed({ reset: true });
  if (REMOTE) { await q('DROP TABLE IF EXISTS test_outbox'); assert.equal((await fetch(REMOTE + '/api/health')).status, 200); } // Einrichtung im Worker auslösen
  // Ältere Prüfungen ohne Besuchsrabatt und mit dem früheren 10-%-Gutschein (seit 30.12.2026 standardmäßig aus); eigener Schritt unten
  await q(`UPDATE shop_settings SET value='0' WHERE key='visitPercent'`); await q(`UPDATE shop_settings SET value='10' WHERE key='voucherPercent'`);

  await q('INSERT INTO admins (email, password_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING', ['admin@test.de', await S.hashPassword('admin-passwort-123')]);
  const srv = REMOTE ? { close() {} } : createApp().listen(0); const base = REMOTE || `http://127.0.0.1:${srv.address().port}`;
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
    const r = await A.post('/api/auth/register', { anrede: 'Frau', vorname: 'Eva', nachname: 'Test', email: 'eva@test.de', pw: 'geheim12345', ok: true, lang: 'fr' });
    assert.equal(r.status, 201); assert.equal(r.body.me.verified, false); assert.equal(r.body.me.voucher, null);
    assert.equal((await X.post('/api/auth/register', { anrede: 'Frau', vorname: 'E', nachname: 'T', email: 'EVA@test.de', pw: 'geheim12345', ok: true })).status, 409);
    assert.equal((await X.post('/api/auth/register', { anrede: 'Frau', vorname: 'K', nachname: 'Kurz', email: 'kurz@test.de', pw: 'kurz12345', ok: true })).status, 400); // mindestens 10 Zeichen
    const link = (await OUT()).at(-1).html.match(/verify=([\w-]+)/)[1];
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
  await step('Angebot: 15 % nur auf das Granulat, Rest mit dem besten anderen Rabatt, MwSt. je Satz', async () => {
    const t = (await A.post('/api/orders/quote', { items })).body.totals;
    // Granulat 89880 → 15 % = 13482 (7 %); Heizdecke 5000 → Gutschein 10 % = 500 (19 %); je Artikel nur ein Rabatt
    assert.equal(t.sub, 94880); assert.equal(t.disc, 13982); assert.equal(t.kind, 'first'); assert.equal(t.ship, 0); assert.equal(t.method, 'standard');
    assert.deepEqual(t.parts, [{ kind: 'first', percent: 15, cents: 13482 }, { kind: 'voucher', percent: 10, cents: 500 }]);
    assert.equal(t.total, 94880 - 13982);
    assert.deepEqual(t.vat, { 7: Math.round(76398 * 7 / 107), 19: Math.round(4500 * 19 / 119) });
    const e = (await A.post('/api/orders/quote', { items, ship: 'express' })).body.totals;
    assert.equal(e.ship, 1000); assert.equal(e.disc, 13982); assert.equal(e.total, 94880 - 13982 + 1000); // Express wird nicht rabattiert
    const p7 = Math.round(1000 * 76398 / 80898);
    assert.deepEqual(e.vat, { 7: Math.round(76398 * 7 / 107) + Math.round(p7 * 7 / 107), 19: Math.round(4500 * 19 / 119) + Math.round((1000 - p7) * 19 / 119) });
  });
  await step('Bestellung mit Konto: Erstbestellungsrabatt statt Gutschein, nicht kombinierbar', async () => {
    assert.equal((await A.post('/api/orders', { items, email: 'eva@test.de', adr: { ...adr, telefon: '' }, pay: 'Vorkasse per Überweisung' })).body.error, 'phone');
    assert.equal((await A.post('/api/orders', { items, email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung', expectedTotal: 1 })).body.error, 'price_changed');
    const r = await A.post('/api/orders', { items, email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung', saveAddress: true, lang: 'fr' });
    assert.equal(r.status, 201); num1 = r.body.order.num; assert.match(num1, /^AW-\d{4}-00001$/);
    assert.equal(r.body.order.totals.disc, 13982); assert.equal(r.body.order.totals.kind, 'first'); assert.equal(r.body.order.totals.parts.length, 2); assert.equal(r.body.order.payStatus, 'offen');
    assert.ok(r.body.key && r.body.redirect === null);
    assert.ok((await OUT()).at(-1).html.includes('Widerrufsbelehrung') && (await OUT()).at(-1).html.includes('Première commande de granulés ou briquettes −15 %'));
    assert.ok((await OUT()).at(-1).html.includes('DE00 1234 TEST') && (await OUT()).at(-1).html.includes(num1));
    const me = (await A.get('/api/auth/me')).body.me;
    assert.ok(me.voucher.redeemed); assert.equal(me.addresses.length, 1); // Gutschein auf der Heizdecke eingelöst
    assert.ok((await OUT()).find(m => m.html && m.html.includes(num1) && m.html.includes('Bon de bienvenue −10 %')));
    const r2 = (await A.post('/api/orders/quote', { items })).body.totals;
    assert.equal(r2.disc, 0); // zweite Granulat-Bestellung: keine 15 % mehr, Gutschein verbraucht
  });
  await step('Ohne Konto bestellen; Rabatt nur einmal je E-Mail und je Adresse; Bestand unbegrenzt', async () => {
    assert.deepEqual((await G.get('/api/catalog')).body.settings.paymentMethods, ['Vorkasse per Überweisung']); // ohne Schlüssel nur Überweisung
    const gadr = { vorname: 'Gina', nachname: 'Gast', strasse: 'Lindenweg 5', plz: '20095', ort: 'Hamburg', telefon: '0401234' };
    // Rabatt nur mit einer ganzen Palette: ohne Palette oder mit halber Palette nichts
    const noPal = (await G.post('/api/orders/quote', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'gast@test.de', adr: gadr })).body;
    assert.equal(noPal.totals.disc, 0); assert.equal(noPal.totals.needsPallet, true);
    assert.equal((await G.post('/api/orders/quote', { items: [{ slug: 'hoyer-pellets-990', v: '495', qty: 2 }], email: 'gast@test.de', adr: gadr })).body.totals.disc, 0);
    const one = [{ slug: 'olimp-premium-975', v: '975', qty: 1 }, { slug: 'dreo-atom-316', v: 'c1', qty: 1 }];
    const q1 = (await G.post('/api/orders/quote', { items: one, email: 'gast@test.de', adr: gadr })).body;
    const sub = q1.totals.sub, pel = sub - 4489, disc = Math.round(pel * 0.15);
    assert.equal(q1.first, true); assert.equal(q1.totals.disc, disc); assert.equal(q1.totals.needsPallet, false);
    // 15 % nur auf das Granulat (7 %); der Heizlüfter (19 %) behält seinen Preis
    assert.equal(q1.totals.vat[19], Math.round(4489 * 19 / 119)); assert.equal(q1.totals.vat[7], Math.round((pel - disc) * 7 / 107));
    const g = await G.post('/api/orders', { items: one, email: 'gast@test.de', adr: gadr, pay: 'Vorkasse per Überweisung', expectedTotal: sub - disc });
    assert.equal(g.status, 201); assert.equal(g.body.order.totals.disc, disc); assert.equal(g.body.order.totals.kind, 'first');
    const gnum = g.body.order.num, gkey = g.body.key;
    // gleiche E-Mail-Adresse, andere Schreibweise: kein zweiter Rabatt
    assert.equal((await G.post('/api/orders/quote', { items: one, email: 'GAST@test.de', adr: { ...gadr, strasse: 'Anderswo 1' } })).body.first, false);
    // gleiche Adresse anders geschrieben, neue E-Mail: kein zweiter Rabatt
    const q3 = (await X.post('/api/orders/quote', { items: one, email: 'zweit@test.de', adr: { ...gadr, strasse: 'lindenweg  5' } })).body;
    assert.equal(q3.first, false); assert.equal(q3.totals.disc, 0); assert.equal(q3.totals.needsPallet, false);
    const x = await X.post('/api/orders', { items: one, email: 'zweit@test.de', adr: { ...gadr, strasse: 'Lindenweg 5' }, pay: 'Vorkasse per Überweisung' });
    assert.equal(x.status, 201); assert.equal(x.body.order.totals.disc, 0);
    // Gast sieht seine Bestellung nur mit dem Schlüssel
    assert.equal((await X.post('/api/orders/view', { nr: gnum, k: 'falsch' })).status, 404);
    const v = await X.post('/api/orders/view', { nr: gnum, k: gkey }); assert.equal(v.status, 200); assert.equal(v.body.order.num, gnum);
    // Online-Zahlung ohne Schlüssel nicht wählbar
    assert.equal((await X.post('/api/orders/pay', { nr: gnum, k: gkey, pay: 'PayPal' })).status, 404); // Zahlungsart wechseln gibt es nicht mehr (nur Vorkasse)
    assert.equal((await G.post('/api/orders/quote', { items })).status, 200);
    const big = await A.post('/api/orders', { items: [{ slug: 'koenighaus-p-serie-600-w', v: 'c1', qty: 99 }], email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung' });
    assert.equal(big.status, 201); // unbegrenzter Bestand: 99 Stück gehen immer
    assert.equal((await A.get('/api/catalog')).body.products[0].variants[0].stock, undefined);
    const r = await A.post('/api/orders', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'eva@test.de', adr, pay: 'Vorkasse per Überweisung' });
    assert.equal(r.status, 201); num2 = r.body.order.num; assert.match(num2, /-00005$/);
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
    const p2 = await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva2@test.de', pw: 'geheim12345' });
    assert.equal(p2.status, 200); assert.equal(p2.body.reverify, true);
    assert.equal((await A.patch('/api/account', { anrede: 'Divers', vorname: 'Eva', nachname: 'Muster', email: 'eva@test.de', pw: 'geheim12345' })).status, 200);
    assert.equal((await A.post('/api/account/password', { old: 'falsch', neu: 'neues-passwort' })).status, 403);
    assert.equal((await A.post('/api/account/password', { old: 'geheim12345', neu: 'neues-passwort' })).status, 200);
  });
  await step('Passwort vergessen: gleiche Antwort, Einmal-Link', async () => {
    const a = await X.post('/api/auth/forgot', { email: 'eva@test.de' }); const b = await X.post('/api/auth/forgot', { email: 'keiner@test.de' });
    assert.deepEqual(a.body, b.body);
    const tok = (await OUT()).filter(m => /reset=/.test(m.html)).at(-1).html.match(/reset=([\w-]+)/)[1];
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
    if (REMOTE) assert.ok((await q("SELECT password_hash FROM admins WHERE email='admin@test.de'")).rows[0].password_hash.startsWith('pbkdf2-sha256$'));
    assert.equal((await B.get('/api/admin/orders')).body.orders.length, 5);
    const c1 = await B.patch('/api/admin/orders/' + num1, { status: 'bestaetigt' }); assert.match(c1.body.order.invoice, /^RE-\d{4}-00001$/);
    await B.patch('/api/admin/orders/' + num1, { status: 'versendet' });
    assert.ok(/unterwegs|en route|on its way|camino/.test((await OUT()).at(-1).subject));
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
    assert.equal((await N.post('/api/auth/register', { anrede: 'Frau', vorname: 'Eva', nachname: 'Neu', email: 'eva@test.de', pw: 'geheim12345', ok: true })).status, 201);
    const link = (await OUT()).at(-1).html.match(/verify=([\w-]+)/)[1];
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
  await step('Nur Vorkasse: keine Karte, kein PayPal, auch mit Schlüsseln', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_x'; process.env.PAYPAL_CLIENT_ID = 'x'; process.env.PAYPAL_CLIENT_SECRET = 'y';
    const C = client(base);
    assert.deepEqual((await C.get('/api/catalog')).body.settings.paymentMethods, ['Vorkasse per Überweisung']);
    const cadr = { vorname: 'Kai', nachname: 'Karte', strasse: 'Weg 9', plz: '50667', ort: 'Köln', telefon: '' };
    for (const pay of ['Kreditkarte', 'PayPal']) assert.equal((await C.post('/api/orders', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'kai@test.de', adr: cadr, pay })).body.error, 'payment_method');
    assert.equal((await C.post('/api/pay/stripe/webhook', {})).status, 404);
    const o = await C.post('/api/orders', { items: [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }], email: 'kai@test.de', adr: cadr, pay: 'Vorkasse per Überweisung' });
    assert.equal(o.status, 201); assert.equal(o.body.redirect, null); assert.ok((await OUT()).at(-1).html.includes('DE00 1234 TEST'));
    delete process.env.STRIPE_SECRET_KEY; delete process.env.PAYPAL_CLIENT_ID; delete process.env.PAYPAL_CLIENT_SECRET;
  });
  await step('Bewertungen nur von Kunden mit Bestellung; Gastbestellungen kommen ins neue Konto', async () => {
    const B = client(base); await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' });
    const R = client(base);
    assert.deepEqual((await R.get('/api/reviews')).body, { count: 0, avg: null, items: [] });
    const gnum = (await q(`SELECT order_number FROM orders WHERE email='gast@test.de' ORDER BY created_at LIMIT 1`)).rows[0].order_number;
    assert.equal((await R.post('/api/reviews', { token: 'erfunden', rating: 5 })).status, 404);
    await B.patch('/api/admin/orders/' + gnum, { status: 'geliefert' });
    const tok = (await OUT()).at(-1).html.match(/review=([\w-]+)/)[1];
    assert.equal((await R.post('/api/reviews/check', { token: tok })).body.name, 'Gina G.');
    assert.equal((await R.post('/api/reviews', { token: tok, rating: 9 })).body.error, 'rating');
    assert.equal((await R.post('/api/reviews', { token: tok, rating: 4, text: 'Schnell geliefert.', lang: 'de' })).status, 201);
    assert.equal((await R.post('/api/reviews', { token: tok, rating: 5 })).status, 409); // nur eine je Bestellung
    await B.patch('/api/admin/orders/' + gnum, { status: 'geliefert' }); // kein zweiter Link
    const list = (await R.get('/api/reviews')).body; assert.equal(list.count, 1); assert.equal(list.avg, 4); assert.equal(list.items[0].name, 'Gina G.');
    const id = (await B.get('/api/admin/reviews')).body.reviews[0].id;
    await B.patch('/api/admin/reviews/' + id, { hidden: true }); assert.equal((await R.get('/api/reviews')).body.count, 0);
    await B.patch('/api/admin/reviews/' + id, { hidden: false });
    assert.equal((await B.patch('/api/admin/orders/' + gnum + '/payment', { payment_status: 'bezahlt' })).body.order.payStatus, 'bezahlt');
    // Gast legt danach ein Konto an: nach der Bestätigung der E-Mail stehen seine Bestellungen im Konto
    const N = client(base);
    assert.equal((await N.post('/api/auth/register', { anrede: 'Frau', vorname: 'Gina', nachname: 'Gast', email: 'gast@test.de', pw: 'geheim12345', ok: true })).status, 201);
    assert.equal((await N.get('/api/account/orders')).body.orders.length, 0); // vor der Bestätigung nichts
    await N.post('/api/auth/verify', { token: (await OUT()).filter(m => /verify=/.test(m.html)).at(-1).html.match(/verify=([\w-]+)/)[1] });
    assert.equal((await N.get('/api/account/orders')).body.orders.length, 1);
  });
  await step('10 % für 12 Stunden ab dem ersten Besuch (signiertes Cookie), nicht kombinierbar', async () => {
    await q(`UPDATE shop_settings SET value='10' WHERE key='visitPercent'`);
    const V = client(base); const dreo = [{ slug: 'dreo-atom-316', v: 'c1', qty: 1 }];
    const c = (await V.get('/api/catalog')).body; assert.ok(Math.abs(c.visitStart - Date.now()) < 5000); assert.equal(c.settings.visitHours, 12);
    const t1 = (await V.post('/api/orders/quote', { items: dreo })).body.totals;
    assert.equal(t1.disc, 449); assert.equal(t1.kind, 'visit'); assert.equal(t1.vat[19], Math.round(4040 * 19 / 119));
    const first = V.jar.aw_fv; assert.ok(first);
    await V.get('/api/catalog'); assert.equal(V.jar.aw_fv, first); // zweiter Besuch: Frist läuft weiter, kein Neustart
    // Palette Granulat bei der ersten Bestellung: 15 % statt 10 %
    const pal = (await V.post('/api/orders/quote', { items: [{ slug: 'heizfuxx-pellets-blue', v: '975', qty: 1 }], email: 'neu@test.de' })).body.totals;
    assert.equal(pal.kind, 'first'); assert.equal(pal.disc, Math.round(53090 * 0.15));
    // gemischt: 15 % auf das Granulat, 10 % auf den Heizlüfter, je Artikel nur einer
    const mix = (await V.post('/api/orders/quote', { items: [{ slug: 'heizfuxx-pellets-blue', v: '975', qty: 1 }, ...dreo], email: 'neu@test.de' })).body.totals;
    assert.deepEqual(mix.parts, [{ kind: 'first', percent: 15, cents: Math.round(53090 * 0.15) }, { kind: 'visit', percent: 10, cents: 449 }]);
    assert.equal(mix.vat[19], Math.round(4040 * 19 / 119)); assert.equal(mix.vat[7], Math.round((53090 - Math.round(53090 * 0.15)) * 7 / 107));
    // nach 12 Stunden: kein Besuchsrabatt mehr
    const k = await S.fvSecret(); const old = Date.now() - 13 * 3600e3;
    V.jar.aw_fv = old + '.' + S.fvSign(old, k);
    assert.equal((await V.post('/api/orders/quote', { items: dreo })).body.totals.disc, 0);
    // verlängern durch Fälschen geht nicht: falsche Signatur wird nicht angenommen
    V.jar.aw_fv = Date.now() + '.' + 'x'.repeat(32);
    await V.get('/api/catalog'); assert.notEqual(V.jar.aw_fv.split('.')[1], 'x'.repeat(32));
    const o = await V.post('/api/orders', { items: dreo, email: 'besuch@test.de', adr: { vorname: 'B', nachname: 'B', strasse: 'Weg 1', plz: '01067', ort: 'Dresden', telefon: '' }, pay: 'Vorkasse per Überweisung' });
    assert.equal(o.status, 201); assert.equal(o.body.order.totals.kind, 'visit');
    assert.ok((await OUT()).at(-1).html.includes('Willkommensrabatt −10 %'));
  });
  await step('15 % auch auf Holzbriketts: Palette Briketts genügt, Rabatt auf Granulat und Briketts', async () => {
    await q(`UPDATE shop_settings SET value='0' WHERE key='visitPercent'`);
    const B = client(base); const bad = { vorname: 'Bri', nachname: 'Kett', strasse: 'Am Ofen 3', plz: '80331', ort: 'München', telefon: '089123' };
    const ruf = { slug: 'heizfuxx-ruf-blue-960', v: '960', qty: 1 }, small = { slug: 'heizfuxx-pellets-blue', v: '300', qty: 1 }, dev = { slug: 'dreo-atom-316', v: 'c1', qty: 1 };
    const t = (await B.post('/api/orders/quote', { items: [ruf, small, dev], email: 'brikett@test.de', adr: bad })).body.totals;
    // Palette Briketts genügt; 15 % auf Briketts und auch auf die kleine Granulat-Menge, nicht auf das Gerät
    assert.deepEqual(t.parts, [{ kind: 'first', percent: 15, cents: Math.round(57990 * 0.15) + Math.round(25990 * 0.15) }]);
    assert.equal(t.needsPallet, false);
    const o = await B.post('/api/orders', { items: [ruf], email: 'brikett@test.de', adr: bad, pay: 'Vorkasse per Überweisung' });
    assert.equal(o.status, 201); assert.equal(o.body.order.totals.kind, 'first');
    assert.ok((await OUT()).at(-1).html.includes('Erste Bestellung von Granulat oder Briketts'));
    // danach: auch eine Granulat-Palette bekommt keine 15 % mehr (erste Brennstoff-Bestellung war schon)
    assert.equal((await B.post('/api/orders/quote', { items: [{ slug: 'heizfuxx-pellets-blue', v: '975', qty: 1 }], email: 'brikett@test.de', adr: bad })).body.totals.disc, 0);
  });
  await step('Neue Preise vom 30.12.2026 auch in einer bestehenden Datenbank', async () => {
    await q(`UPDATE product_variants SET price_cents=4200 WHERE product_id=(SELECT id FROM products WHERE slug='dreo-atom-316')`);
    await q(require('fs').readFileSync(require('path').join(__dirname, '../migrations/006_prices_20261230.sql'), 'utf8'));
    await seed();
    const pr = (await q(`SELECT p.slug, array_agg(DISTINCT v.price_cents) AS c FROM products p JOIN product_variants v ON v.product_id=p.id WHERE p.slug IN ('dreo-atom-316','beurer-fw-20-cosy','delonghi-radia-s-trrs0920') GROUP BY p.slug ORDER BY p.slug`)).rows;
    assert.deepEqual(pr.map(r => [r.slug, r.c]), [['beurer-fw-20-cosy', [4299]], ['delonghi-radia-s-trrs0920', [9289]], ['dreo-atom-316', [4489]]]);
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
  await step('Tableau de bord: Besucher anonym je Tag, Kasse, Bestellungen, Zahlungen, Konten', async () => {
    const B = client(base); assert.equal((await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' })).status, 200);
    const st0 = (await B.get('/api/admin/stats')).body;
    const UA = 'Mozilla/5.0 (Testbrowser) Gecko/20100101 Firefox/130.0';
    for (const p of ['/', '/produkt/dreo-atom-316']) assert.equal((await fetch(base + p, { headers: { 'user-agent': UA, accept: 'text/html' } })).status, 200);
    await fetch(base + '/', { headers: { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' } });
    await fetch(base + '/', { headers: { 'user-agent': UA, 'sec-purpose': 'prefetch' } });
    await new Promise(r => setTimeout(r, 800)); // gezählt wird nach der Antwort
    const C = client(base, { 'user-agent': UA });
    assert.equal((await C.post('/api/stats/checkout')).status, 204); assert.equal((await C.post('/api/stats/checkout')).status, 204);
    const st1 = (await B.get('/api/admin/stats')).body;
    assert.equal(st1.totals.visitors - st0.totals.visitors, 1);   // ein Besucher, Bot und Vorabladen nicht gezählt
    assert.equal(st1.totals.views - st0.totals.views, 2);
    assert.equal(st1.totals.checkouts - st0.totals.checkouts, 1); // einmal je Besucher und Tag
    assert.ok(st1.totals.orders >= 6 && st1.totals.signups >= 1 && st1.accounts >= 1);
    // keine IP-Adresse gespeichert: nur Hashwerte und Zahlen
    const cols = (await q(`SELECT string_agg(column_name, ',') AS c FROM information_schema.columns WHERE table_name IN ('stat_daily', 'stat_seen', 'stat_salts')`)).rows[0].c;
    assert.ok(!/ip|agent/i.test(cols), cols);
    // bezahlt erst, wenn der Inhaber den Zahlungseingang bestätigt
    const paid0 = st1.totals.paid;
    assert.equal((await B.patch('/api/admin/orders/' + num2 + '/payment', { payment_status: 'bezahlt' })).status, 200);
    assert.equal((await B.get('/api/admin/stats')).body.totals.paid, paid0 + 1);
    assert.equal((await B.get('/api/admin/stats?from=2026-01-01&to=2028-01-01')).status, 400); // höchstens 366 Tage
    assert.equal((await client(base).get('/api/admin/stats')).status, 401);
    const td = (await B.get('/api/admin/todo')).body; // Accueil: Liste „À faire“
    assert.ok(['messages', 'toPay', 'toShip', 'withdrawals', 'contact', 'carts'].every(k => Number.isInteger(td[k])) && td.toPay >= 1);
    assert.equal((await client(base).get('/api/admin/todo')).status, 401);
    // Hashwerte und Zufallswerte vergangener Tage werden gelöscht
    await q(`INSERT INTO stat_seen (day, kind, h) VALUES (current_date - 3, 'visit', '\\x00')`);
    await require('../src/jobs').purge();
    assert.equal((await q(`SELECT count(*)::int n FROM stat_seen WHERE day < current_date - 1`)).rows[0].n, 0);
  });
  await step('Clients: Kartei, Karte, Export, Protokoll der Einsichten', async () => {
    const B = client(base); await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' });
    const l = (await B.get('/api/admin/customers')).body.customers;
    const g = l.find(c => c.email === 'gast@test.de'); assert.ok(g && g.orders >= 1 && g.name);
    assert.ok((await B.get('/api/admin/customers?q=gast')).body.customers.every(c => /gast/i.test(c.email + c.name + c.city + c.phone)));
    const d = await B.get('/api/admin/customers/detail?email=gast@test.de');
    assert.equal(d.status, 200); assert.ok(d.body.orders.length >= 1 && d.body.orders[0].items.length >= 1);
    const csv = await fetch(base + '/api/admin/customers.csv', { headers: { cookie: Object.entries(B.jar).map(([k, v]) => `${k}=${v}`).join('; ') } });
    assert.equal(csv.status, 200); assert.ok((await csv.text()).includes('gast@test.de'));
    const log = (await B.get('/api/admin/access-log')).body.log;
    assert.ok(log.some(x => x.action === 'view_customer' && x.target === 'gast@test.de') && log.some(x => x.action === 'export_customers'));
    assert.equal((await client(base).get('/api/admin/customers')).status, 401);
  });
  await step('Paniers: Warenkorb an der Kasse, Erinnerung nur mit Einwilligung, einmal, mit Abmeldung', async () => {
    const K = client(base); const B = client(base); await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' });
    const items = [{ slug: 'dreo-atom-316', v: 'c1', qty: 2 }];
    assert.equal((await K.post('/api/carts', { items, email: 'korb@test.de', vorname: 'Kai', nachname: 'Korb', telefon: '0151 1234567', ort: 'Köln', lang: 'de', consent: false })).status, 204);
    assert.equal((await K.post('/api/carts', { items: [{ slug: 'x', v: 'y', qty: 1 }], email: 'korb@test.de' })).status, 400);
    await q(`UPDATE carts SET updated_at = now() - interval '2 hours' WHERE email = 'korb@test.de'`);
    let c = (await B.get('/api/admin/carts')).body.carts.find(x => x.email === 'korb@test.de');
    assert.ok(c && c.items[0].qty === 2 && c.total_cents === c.items[0].price_cents * 2 && c.phone && !c.consent);
    assert.equal((await B.post(`/api/admin/carts/${c.id}/remind`)).status, 409); // ohne Einwilligung keine Erinnerung
    // Einwilligung an der Kasse (Kästchen), dann genau eine Erinnerung
    await K.post('/api/carts', { items, email: 'korb@test.de', vorname: 'Kai', nachname: 'Korb', ort: 'Köln', lang: 'fr', consent: true });
    await q(`UPDATE carts SET updated_at = now() - interval '2 hours' WHERE email = 'korb@test.de'`);
    c = (await B.get('/api/admin/carts')).body.carts.find(x => x.email === 'korb@test.de');
    assert.ok(c.consent && c.consent_at);
    assert.equal((await B.post(`/api/admin/carts/${c.id}/remind`)).status, 200);
    const mail = (await OUT()).filter(m => m.to === 'korb@test.de').at(-1);
    assert.ok(mail && mail.subject.includes('panier') && /unsubscribe\?t=/.test(mail.html) && mail.html.includes('Dreo'));
    assert.equal((await B.post(`/api/admin/carts/${c.id}/remind`)).status, 409); // höchstens einmal
    const tok = mail.html.match(/unsubscribe\?t=([\w-]+)/)[1];
    const un = await fetch(base + '/api/carts/unsubscribe?t=' + tok); assert.equal(un.status, 200); assert.ok((await un.text()).includes('rappels'));
    assert.equal((await q(`SELECT count(*)::int n FROM reminder_optout WHERE email = 'korb@test.de'`)).rows[0].n, 1);
    assert.ok((await B.get('/api/admin/access-log')).body.log.some(x => x.action === 'cart_reminder'));
    // automatische Erinnerung: aus, bis der Inhaber sie einschaltet; nur Einwilligung, nicht abgemeldet
    const A2 = client(base);
    await A2.post('/api/carts', { items, email: 'auto@test.de', vorname: 'Ada', lang: 'de', consent: true });
    await A2.post('/api/carts', { items, email: 'ohne@test.de', vorname: 'Olaf', lang: 'de', consent: false });
    await q(`UPDATE carts SET updated_at = now() - interval '25 hours' WHERE email IN ('auto@test.de', 'ohne@test.de')`);
    const J = require('../src/jobs');
    assert.equal((await J.purge()).reminders, 0);
    assert.equal((await B.patch('/api/admin/carts/auto', { auto: true })).body.auto, true);
    assert.equal((await J.purge()).reminders, 1);
    assert.ok((await OUT()).some(m => m.to === 'auto@test.de') && !(await OUT()).some(m => m.to === 'ohne@test.de'));
    await B.patch('/api/admin/carts/auto', { auto: false });
    // Bestellung schließt den Warenkorb ab
    await K.post('/api/carts', { items, email: 'bestellt@test.de', vorname: 'Bea', lang: 'de', consent: true });
    const o = await K.post('/api/orders', { items, email: 'bestellt@test.de', adr: { vorname: 'Bea', nachname: 'Best', strasse: 'Weg 1', plz: '50667', ort: 'Köln', land: 'Deutschland' }, pay: 'Vorkasse per Überweisung', lang: 'de' });
    assert.equal(o.status, 201);
    assert.ok((await q(`SELECT ordered_at FROM carts WHERE email = 'bestellt@test.de'`)).rows[0].ordered_at);
  });
  await step('Conversations: Nachrichten zur Bestellung, Beleg als Anhang, Antwort per E-Mail', async () => {
    const tok = (await q('SELECT msg_token FROM orders WHERE order_number = $1', [num2])).rows[0].msg_token;
    assert.ok(tok && tok.length >= 32);
    const conf = (await OUT()).find(m => m.html.includes(num2) && m.html.includes('t=' + tok));
    assert.ok(conf, 'Link in der Bestellbestätigung');
    const K = client(base);
    assert.equal((await K.post('/api/orders/messages/list', { nr: num2, k: 'falsch' })).status, 404);
    assert.equal((await K.post('/api/orders/view', { nr: num2, k: tok })).status, 200);
    const m1 = await K.post('/api/orders/messages', { nr: num2, k: tok, body: 'Wann kommt die Lieferung? <script>alert(1)</script>' });
    assert.equal(m1.status, 201); assert.equal(m1.body.messages.length, 1);
    const csrf = (await K.get('/api/csrf')).body.token;
    const cookie = Object.entries(K.jar).map(([k, v]) => `${k}=${v}`).join('; ');
    const up = (buf, type, name) => fetch(`${base}/api/orders/messages/file?nr=${num2}&k=${tok}&name=${encodeURIComponent(name)}&note=Beleg`, { method: 'POST', headers: { 'content-type': type, cookie, 'x-csrf-token': csrf }, body: buf });
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(200, 1)]);
    const u1 = await up(png, 'image/png', '../../beleg<1>.png'); assert.equal(u1.status, 201);
    const f = (await u1.json()).messages.at(-1).file; assert.ok(f && f.mime === 'image/png' && !/[/<>]/.test(f.name));
    assert.equal((await up(Buffer.from('<html><script>alert(1)</script></html>'), 'image/png', 'x.png')).status, 415); // Inhalt zählt, nicht die Angabe
    assert.equal((await up(Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(3 * 1024 * 1024 + 10)]), 'application/pdf', 'gross.pdf')).status, 413);
    const dl = await fetch(`${base}/api/orders/messages/file/${f.id}?nr=${num2}&k=${tok}`); assert.equal(dl.status, 200);
    assert.match(dl.headers.get('content-disposition'), /^attachment/); assert.ok(/sandbox/.test(dl.headers.get('content-security-policy')));
    assert.equal((await fetch(`${base}/api/orders/messages/file/${f.id}?nr=${num2}&k=falsch`)).status, 404);
    assert.ok((await OUT()).some(m => m.to === 'inhaber@test.de' && m.subject.includes(num2)), 'Inhaber wird benachrichtigt');
    // Back-Office: ungelesen, lesen, antworten
    const B = client(base); await B.post('/api/admin/login', { email: 'admin@test.de', pw: 'admin-passwort-123' });
    const cv = (await B.get('/api/admin/conversations')).body; const row = cv.conversations.find(x => x.num === num2);
    assert.ok(row && row.unread === 2 && row.files);
    const th = (await B.get('/api/admin/conversations/' + num2)).body; assert.equal(th.messages.length, 2);
    assert.equal((await B.get('/api/admin/conversations')).body.conversations.find(x => x.num === num2).unread, 0);
    const att = await fetch(`${base}/api/admin/attachments/${f.id}`, { headers: { cookie: Object.entries(B.jar).map(([k, v]) => `${k}=${v}`).join('; ') } });
    assert.equal(att.status, 200); assert.equal(Buffer.from(await att.arrayBuffer()).length, png.length);
    assert.equal((await fetch(`${base}/api/admin/attachments/${f.id}`)).status, 401);
    assert.equal((await B.post('/api/admin/conversations/' + num2, { body: 'Lieferung am 05.01. zwischen 8 und 12 Uhr.' })).status, 201);
    const reply = (await OUT()).filter(m => m.subject.includes(num2) && m.html.includes('05.01.')).at(-1);
    assert.ok(reply && reply.html.includes('t=' + tok) && !reply.html.includes('<script>'));
    const l2 = (await K.post('/api/orders/messages/list', { nr: num2, k: tok })).body.messages;
    assert.equal(l2.at(-1).from, 'admin'); assert.equal(l2[0].body.includes('<script>'), true); // Text wird beim Anzeigen maskiert
    // Ein Anhang markiert die Bestellung nicht als bezahlt
    const n3 = (await q(`SELECT order_number FROM orders WHERE payment_status <> 'bezahlt' ORDER BY created_at DESC LIMIT 1`)).rows[0].order_number;
    const t3 = (await q('SELECT msg_token FROM orders WHERE order_number = $1', [n3])).rows[0].msg_token;
    assert.equal((await fetch(`${base}/api/orders/messages/file?nr=${n3}&k=${t3}&name=b.pdf`, { method: 'POST', headers: { 'content-type': 'application/pdf', cookie, 'x-csrf-token': csrf }, body: Buffer.from('%PDF-1.7\n%%EOF') })).status, 201);
    assert.equal((await q('SELECT payment_status FROM orders WHERE order_number = $1', [n3])).rows[0].payment_status, 'offen');
  });
  srv.close(); await end(); console.log('Alle Prüfungen bestanden.');
})().catch(async e => { console.error('FEHLER:', e); await end().catch(() => {}); process.exit(1); });
