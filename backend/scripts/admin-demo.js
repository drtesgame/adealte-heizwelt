/* DONNÉES DE DÉMONSTRATION pour l'aperçu du back-office (jamais servies par la boutique : ce fichier n'est pas dans admin/).
   Tous les chiffres, noms et adresses sont inventés. scripts/build-admin-preview.js l'assemble avec admin/. */
(function () {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  const daysBetween = (a, b) => { const out = []; for (let t = Date.parse(a + 'T12:00:00Z'); t <= Date.parse(b + 'T12:00:00Z'); t += 864e5) out.push(new Date(t).toISOString().slice(0, 10)); return out; };
  const ALL = daysBetween(ymd(new Date(Date.now() - 400 * 864e5)), ymd(new Date()));
  const DAY = {};
  ALL.forEach((d, i) => {
    const wk = new Date(d + 'T12:00:00Z').getUTCDay(), base = 60 + Math.round(40 * Math.sin(i / 9)) + (wk === 0 || wk === 6 ? 25 : 0);
    const visitors = Math.max(12, Math.round(base + rnd() * 40)), checkouts = Math.round(visitors * (0.06 + rnd() * 0.05));
    const orders = Math.round(checkouts * (0.35 + rnd() * 0.3)), paid = Math.max(0, orders - Math.round(rnd() * 2));
    DAY[d] = { visitors, views: Math.round(visitors * (2.4 + rnd())), checkouts, orders, ordersCents: orders * Math.round(9000 + rnd() * 30000), paid, paidCents: paid * Math.round(9000 + rnd() * 30000), signups: Math.round(rnd() * 4) };
  });
  const GEO = [['DE', 'Bavaria', 31], ['DE', 'North Rhine-Westphalia', 24], ['DE', 'Baden-Württemberg', 17], ['DE', 'Berlin', 9], ['DE', 'Hesse', 7], ['AT', 'Vienna', 4], ['CH', 'Zurich', 3], ['FR', 'Grand Est', 2], ['', '', 3]];
  const PEOPLE = [
    ['Anna', 'Beispiel', 'anna.beispiel@example.de', '0151 0000001', '80331', 'München', true],
    ['Jonas', 'Muster', 'jonas.muster@example.de', '0160 0000002', '50667', 'Köln', false],
    ['Lea', 'Probe', 'lea.probe@example.de', '0171 0000003', '70173', 'Stuttgart', true],
    ['Paul', 'Demo', 'paul.demo@example.de', '', '10115', 'Berlin', true],
    ['Mia', 'Testfrau', 'mia.testfrau@example.de', '0152 0000005', '60311', 'Frankfurt am Main', false]
  ];
  const now = Date.now();
  const ITEMS = [['Olimp Premium Holzpellets, Palette', '975 kg', 26500, 1], ['Dreo Atom 316', 'Schwarz', 4489, 1], ['De\'Longhi Radia S', 'Standard', 9289, 2], ['Heizfuxx RUF Briketts, Palette', '960 kg', 57990, 1]];
  const ORDERS = PEOPLE.map((p, i) => ({ num: 'AW-2026-0' + (1040 + i), invoice: i < 3 ? 'RE-2026-0' + (900 + i) : null, date: now - (i + 1) * 9 * 3600e3, status: ['bestaetigt', 'versendet', 'eingegangen', 'geliefert', 'eingegangen'][i], email: p[2],
    adr: { vorname: p[0], nachname: p[1], strasse: 'Beispielweg ' + (i + 3), plz: p[4], ort: p[5], telefon: p[3] }, pay: 'Vorkasse per Überweisung', payStatus: [0, 1, 3].includes(i) ? 'bezahlt' : 'offen',
    items: [ITEMS[i % 4]].map(x => ({ name: x[0], label: x[1], qty: x[3], price: x[2], vat: /Pellets|Briketts/.test(x[0]) ? 7 : 19, sku: 'DEMO-' + i })),
    totals: { sub: ITEMS[i % 4][2] * ITEMS[i % 4][3], disc: 0, ship: 0, total: ITEMS[i % 4][2] * ITEMS[i % 4][3], vat: { 19: 1000 } } }));
  const MSGS = {
    'AW-2026-01040': [{ id: 1, from: 'customer', body: 'Guten Tag, anbei der Beleg meiner Überweisung. Wann kommt die Palette?', date: now - 5 * 3600e3, file: { id: 1, name: 'ueberweisung.pdf', mime: 'application/pdf', size: 84000 } }],
    'AW-2026-01042': [{ id: 2, from: 'customer', body: 'Kann die Lieferung auch am Samstag kommen?', date: now - 26 * 3600e3, file: null }, { id: 3, from: 'admin', body: 'Hallo, ja, Samstag zwischen 8 und 12 Uhr ist möglich.', date: now - 20 * 3600e3, file: null }]
  };
  const sum = (ds, k) => ds.reduce((a, d) => a + DAY[d][k], 0);
  const rate = (a, b) => (b ? Math.round(a / b * 1000) / 10 : null);
  const ok = body => Promise.resolve({ status: 200, body });
  window.AW_ADMIN_DEMO = function (method, path, body) {
    const [p, qs] = path.split('?'); const Q = new URLSearchParams(qs || '');
    if (p === '/csrf') return ok({ token: 'demo' });
    if (p === '/admin/me') return ok({ admin: true });
    if (p === '/admin/todo') return ok({ messages: 1, toPay: 2, toShip: 1, withdrawals: 0, contact: 1, carts: 1 });
    if (p === '/admin/stats') {
      const ds = daysBetween(Q.get('from'), Q.get('to')).filter(d => DAY[d]);
      const keys = ['visitors', 'views', 'checkouts', 'orders', 'ordersCents', 'paid', 'paidCents', 'signups'];
      const T = Object.fromEntries(keys.map(k => [k, sum(ds, k)]));
      const tot = T.visitors, sg = T.signups;
      return ok({ from: Q.get('from'), to: Q.get('to'), days: ds, series: Object.fromEntries(keys.map(k => [k, ds.map(d => DAY[d][k])])), totals: T, accounts: 412,
        rates: { checkoutPerVisitor: rate(T.checkouts, T.visitors), orderPerCheckout: rate(T.orders, T.checkouts), paidPerOrder: rate(T.paid, T.orders), orderPerVisitor: rate(T.orders, T.visitors) },
        visitorsFrom: GEO.map(([c, r, w]) => ({ country: c, region: r, n: Math.round(tot * w / 100) })).filter(x => x.n),
        signupsFrom: GEO.slice(0, 6).map(([c, r, w]) => ({ country: c, region: r, n: Math.max(0, Math.round(sg * w / 100)) })).filter(x => x.n),
        cities: [['München', 'DE', 9], ['Köln', 'DE', 7], ['Stuttgart', 'DE', 5], ['Berlin', 'DE', 4], ['Nürnberg', 'DE', 3]].map(([city, country, n]) => ({ city, country, n: Math.max(1, Math.round(n * ds.length / 30)) })) });
    }
    if (p === '/admin/conversations' && method === 'GET') return ok({ unread: 1, conversations: Object.entries(MSGS).map(([num, list]) => { const o = ORDERS.find(x => x.num === num); return { num, email: o.email, name: o.adr.vorname + ' ' + o.adr.nachname, last: list.at(-1).date, unread: list.filter(m => m.from === 'customer' && !m.read).length && num === 'AW-2026-01040' ? 1 : 0, preview: list.at(-1).body, files: list.some(m => m.file) }; }) });
    if (p.startsWith('/admin/conversations/')) {
      const num = decodeURIComponent(p.split('/').pop()); const o = ORDERS.find(x => x.num === num); const list = MSGS[num] || (MSGS[num] = []);
      if (method === 'POST') { list.push({ id: Date.now(), from: 'admin', body: body.body, date: Date.now(), file: null }); return Promise.resolve({ status: 201, body: { messages: list } }); }
      return ok({ order: { num, email: o.email, name: o.adr.vorname + ' ' + o.adr.nachname, status: o.status, payment: 'offen', ship: 'standard', total: o.totals.total }, messages: list });
    }
    if (p === '/admin/customers') { const s = (Q.get('q') || '').toLowerCase(); return ok({ customers: PEOPLE.map((x, i) => ({ email: x[2], name: x[0] + ' ' + x[1], phone: x[3] || null, city: x[4] + ' ' + x[5], orders: i === 3 ? 0 : 1 + (i % 2), spent: ORDERS[i].totals.total, last: ORDERS[i].date, account: x[6], account_since: now - (i + 2) * 40 * 864e5, open_carts: i === 3 ? 1 : 0 })).filter(c => !s || (c.email + c.name + c.city + (c.phone || '')).toLowerCase().includes(s)) }); }
    if (p === '/admin/customers/detail') { const e = Q.get('email'); const i = PEOPLE.findIndex(x => x[2] === e); const x = PEOPLE[i];
      return ok({ email: e, account: x[6] ? { first_name: x[0], last_name: x[1], email: e, lang: 'de', created_at: now - (i + 2) * 40 * 864e5, email_verified_at: now } : null,
        addresses: x[6] ? [{ first_name: x[0], last_name: x[1], street: 'Beispielweg ' + (i + 3), zip: x[4], city: x[5], phone: x[3] }] : [], orders: i === 3 ? [] : [ORDERS[i]],
        carts: i === 3 ? [{ items: [{ name: 'Dreo Atom 316', label: 'Weiß', qty: 2, price_cents: 4489 }], total_cents: 8978, consent: true, updated_at: now - 30 * 3600e3, ordered_at: null }] : [], optout: false }); }
    if (p === '/admin/carts') return ok({ auto: false, carts: [
      { id: 'demo-1', email: 'paul.demo@example.de', first_name: 'Paul', last_name: 'Demo', phone: null, city: 'Berlin', items: [{ name: 'Dreo Atom 316', label: 'Weiß', qty: 2, price_cents: 4489 }], total_cents: 8978, consent: true, reminded_at: null, updated_at: now - 30 * 3600e3, account: true, optout: false },
      { id: 'demo-2', email: 'gast.demo@example.de', first_name: 'Lukas', last_name: 'Gast', phone: '0157 0000009', city: 'Leipzig', items: [{ name: 'Hoyer Holzpellets, halbe Palette', label: '495 kg', qty: 1, price_cents: 23005 }], total_cents: 23005, consent: false, reminded_at: null, updated_at: now - 4 * 3600e3, account: false, optout: false },
      { id: 'demo-3', email: 'eva.demo@example.de', first_name: 'Eva', last_name: 'Demo', phone: null, city: 'Bremen', items: [{ name: 'K+S Auftausalz 25 kg', label: 'Standard', qty: 3, price_cents: 1624 }], total_cents: 4872, consent: true, reminded_at: now - 50 * 3600e3, updated_at: now - 80 * 3600e3, account: false, optout: false }] });
    if (p.startsWith('/admin/carts/') && p.endsWith('/remind')) return ok({ ok: true });
    if (p === '/admin/carts/auto') return ok({ auto: !!body.auto });
    if (p === '/admin/access-log') return ok({ log: [{ created_at: now - 3600e3, action: 'view_customer', target: 'anna.beispiel@example.de', admin: 'inhaber@example.de' }, { created_at: now - 7200e3, action: 'view_messages', target: 'AW-2026-01042', admin: 'inhaber@example.de' }, { created_at: now - 864e5, action: 'export_customers', target: '5 Zeilen', admin: 'inhaber@example.de' }] });
    if (p === '/admin/orders') return ok({ orders: ORDERS });
    if (p === '/admin/variants') return ok({ variants: [] });
    if (p === '/admin/settings') return ok({ settings: { versandStandard: 0, versandExpress: 1000 } });
    if (p === '/admin/withdrawals') return ok({ withdrawals: [] });
    if (p === '/admin/messages') return ok({ messages: [] });
    return ok({ ok: true });
  };
})();
