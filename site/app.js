/* Adealte Heizwelt – Shop. Router auf echten Adressen (/produkt/…, /kategorie/…) mit <base href="/">, sonst auf location.hash (Vorschau).
   Sprachen: de (Standard), fr, en, es – Texte in i18n.js, Rechtstexte in legal.js.
   Zwei Modi: ohne Server (Vorschau, Daten nur im Browser) oder mit Back end, wenn config.js AW_API setzt.
   Im Server-Modus kommen Katalog, Preise, Bestand, Konto und Bestellungen von der API; der Warenkorb bleibt im Browser. */
{
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = AW.PH;
const mem = {};
const S = {
  get(k, d) { try { const v = localStorage.getItem('aw_' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('aw_' + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { delete mem[k]; try { localStorage.removeItem('aw_' + k); } catch (e) {} }
};

/* ---------- Back end (optional) ---------- */
const API = window.AW_API || null;
/* Echte Adressen nur, wenn die Seite mit <base href="/"> ausgeliefert wird (Server oder statischer Build). Die Vorschau ohne Server bleibt beim #-Router. */
const PATHS = !!document.querySelector('base[href="/"]') && !!(window.history && history.pushState);
const CAN_INDEX = PATHS && document.documentElement.dataset.index === '1';
const SV = { me: null, orders: null, csrf: null, pay: null, lastOrder: null, exp: null, resetToken: null };
async function api(method, path, body) {
  if (method !== 'GET' && !SV.csrf) SV.csrf = (await api('GET', '/csrf')).body.token;
  let r;
  try {
    r = await fetch(API + path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(SV.csrf ? { 'X-CSRF-Token': SV.csrf } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch (e) { return { status: 0, body: { error: 'network' } }; }
  let b = {}; try { b = await r.json(); } catch (e) {}
  return { status: r.status, body: b };
}
const ERR = { review_link: 'revLink', review_done: 'revDone', rating: 'revBad', not_found: 'eServer', invalid_login: 'eLogin', exists: 'eExists', email: 'eEmail', name: 'eName', password: 'ePw', terms: 'eOk', rate_limited: 'eRate', phone: 'ePhone', zip: 'eZip', address: 'eAdr', price_changed: 'ePriceChanged', shipping_not_set: 'shipUnset', payment_method: 'ePay', item_unavailable: 'removed', old_password: 'eOldPw', email_taken: 'eMailUsed', invalid_token: 'eToken', items: 'eCartEmpty' };

/* ---------- Sprache ---------- */
const IDS = AW.LANGS.map(l => l.id);
let LANG = IDS.includes(S.get('lang', 'de')) ? S.get('lang', 'de') : 'de';
if (PATHS) {  // Die Sprache steht in der Adresse (/fr/…); nur die nackte Startseite folgt der gespeicherten Wahl
  const u = AW.seo.fromPath(location.pathname);
  if (location.pathname === '/' && !location.hash && LANG !== 'de') history.replaceState(null, '', AW.seo.toPath('start', LANG) + location.search);
  else LANG = u.lang;
}
const LI = () => IDS.indexOf(LANG);
const LOC = () => AW.LANGS[LI()].locale;
const fill = (s, a) => s.replace(/\{(\d)\}/g, (m, i) => a[i] ?? '');
const t = (k, ...a) => { const v = AW.I[k]; return v ? fill(v[LI()] ?? v[0], a) : k; };
const tx = (k, fb) => { const v = AW.TX[k]; return v ? (v[LI()] ?? v[0]) : fb; };
const txt = v => Array.isArray(v) ? (v[LI()] ?? v[0]) : v;

const eur = c => (c / 100).toLocaleString(LOC(), { style: 'currency', currency: 'EUR' });
const when = ts => new Intl.DateTimeFormat(LOC(), { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts)) + (LANG === 'de' ? ' Uhr' : '');
const kgLabel = kg => kg.toLocaleString(LOC()) + ' kg';
const perKg = v => v.kg ? `${eur(v.price / v.kg)} / kg` : '';
let BYSLUG = {};
const reindex = () => { BYSLUG = Object.fromEntries(AW.PRODUCTS.map(p => [p.slug, p])); };
reindex();
const CATIDS = AW.CATS.map(c => c.id);
const catName = id => tx('cat_' + id, id);
const pName = p => txt(p.name);
const kindOf = p => tx('kind_' + p.kind, p.kind);
const vLabel = (p, v) => v.kg ? kgLabel(v.kg) : tx('v_' + v.label, v.label);
const varLabel = p => p.variantLabel === 'Farbe' ? t('colour') : t('quantity');
const pelletHex = '#c9a46a';
const hexOf = (p, v) => v.hex || (p.pellets ? pelletHex : '#0094c6');
const isDevice = p => !p.pellets && !p.consumable;  // Elektrogeräte (WEEE, Sicherheitsangaben)
const isFreight = p => !!(p.pellets || p.freight);
const isFuel = p => !!(p.pellets || (p.kind && (p.kind.de || p.kind)) === 'Holzbriketts');  // 15 % auf die erste Bestellung von Granulat oder Holzbriketts (Inhaber, 30.12.2026)  // Palettenware bis zur Bordsteinkante
/* Mengenangabe unter der Auswahl: „20 Säcke à 15 kg“ oder eigene Packungsangabe */
/* v36: veröffentlichte Bewertung eines Dritten mit Quelle, Datum und Hinweis (§ 5b Abs. 3 UWG); keine eigene Shop-Bewertung */
const nfmt = (n, d = 0) => new Intl.NumberFormat(LOC(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
const dLong = iso => new Intl.DateTimeFormat(LOC(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
/* v39: Sterne (SVG, keine Emojis) für veröffentlichte Bewertungen Dritter, auf Karten und Produktseite */
const STAR = 'M12 2.4l2.95 6.1 6.65.85-4.9 4.6 1.3 6.6L12 17.25l-6 3.3 1.3-6.6-4.9-4.6 6.65-.85z';
const starRow = cls => `<svg class="${cls}" viewBox="0 0 120 24" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path transform="translate(${i * 24} 0)" d="${STAR}"/>`).join('')}</svg>`;
const stars = v => `<span class="stars" aria-hidden="true">${starRow('s0')}<span class="sfill" style="width:${Math.round(v / 5 * 1000) / 10}%">${starRow('s1')}</span></span>`;
function cardRating(p) {
  const r = (AW.RATINGS || {})[p.slug];
  if (!r) return '<div class="crate crate-none" aria-hidden="true"></div>';
  return `<div class="crate">${stars(r.value)}<b>${nfmt(r.value, 1)}</b><span class="ccount">(${nfmt(r.count)})</span><span class="csrc">${esc(r.source)}</span><span class="sr">${t('rateOf', nfmt(r.value, 1))}, ${r.count === 1 ? t('rateN1') : t('rateN', nfmt(r.count))}, ${esc(r.source)}</span></div>`;
}
function rating(p) {
  // nur Noten mit mindestens 10 Bewertungen zeigen (30.12.2026): wenige Bewertungen sagen zu wenig
  const r = (AW.RATINGS || {})[p.slug]; if (!r || r.count < 10) return '';
  const from = t(r.maker ? 'rateFromMaker' : 'rateFrom', esc(r.source), dLong(r.date)) + (r.note ? ` (${esc(txt(r.note))})` : '');
  return `<div class="rating">${stars(r.value)}<b>${t('rateOf', nfmt(r.value, 1))}</b><span class="rcount">${r.count === 1 ? t('rateN1') : t('rateN', nfmt(r.count))}</span>
    <span class="rsrc">${from}. ${t('rateNote')}</span></div>`;
}
const packText = (p, v) => v.bags ? t(v.packWord === 'Pakete' ? 'packsOf' : 'bagsOf', v.bags, v.bagKg) : v.pack ? txt(v.pack) : '';

/* ---------- Voraussichtliches Lieferdatum (v35) ----------
   Werktage Mo–Fr ohne bundesweite Feiertage, gezählt ab dem nächsten Werktag. */
const holidays = (() => { const memo = {}; return y => memo[y] || (memo[y] = (() => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1, E = Date.UTC(y, mo - 1, da);
  const D = n => new Date(E + n * 864e5).toISOString().slice(0, 10);
  return new Set([`${y}-01-01`, D(-2), D(1), `${y}-05-01`, D(39), D(50), `${y}-10-03`, `${y}-12-25`, `${y}-12-26`]);
})()); })();
function addWorkdays(n, from) {
  const now = from || new Date(); let d = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()); let k = 0;
  while (k < n) { d += 864e5; const x = new Date(d), wd = x.getUTCDay(); if (wd > 0 && wd < 6 && !holidays(x.getUTCFullYear()).has(x.toISOString().slice(0, 10))) k++; }
  return new Date(d);
}
const dShort = d => new Intl.DateTimeFormat(LOC(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(d);
const eta = m => { const [a, b] = m === 'express' ? [2, 3] : [5, 7]; return t('etaL', `${dShort(addWorkdays(a))} – ${dShort(addWorkdays(b))}`); };
/* Fotos: Variante zuerst, dann gemeinsame Fotos des Produkts (p.photos). Ohne Fotos: Illustration. */
const photosOf = (p, v) => [...((v && v.photos) || []), ...(p.photos || [])].map(f => `img/${p.slug}/${f}`);
const firstPhotoVariant = p => p.variants.find(x => x.photos && x.photos.length) || p.variants[0];
const isCover = (p, src) => (p.cover || []).some(f => src.endsWith('/' + f));
/* Einheitliche „Studio-Bühne“: Freisteller mittig mit Bodenschatten, Szenenfotos randlos */
const stage = (p, src, alt, extra = '') => `<span class="stage${isCover(p, src) ? ' cover' : ''}"><img src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async"${extra}></span>`;
const noPic = (p, cls = '') => `<span class="stage np ${cls}${p.pellets ? ' pel' : ''}"><span class="npb">${esc(p.brand || (p.pellets ? 'Pellets' : kindOf(p)))}</span><span class="npm">${esc(p.pellets ? (p.variants.length > 1 ? `${vLabel(p, p.variants[0])} – ${vLabel(p, p.variants[p.variants.length - 1])}` : vLabel(p, p.variants[0])) : (p.model || kindOf(p)))}</span><span class="nps">${t('photoSoon2')}</span></span>`;
const dots = p => p.variantLabel === 'Farbe' && p.variants.length > 1 ? `<span class="dots" aria-hidden="true">${p.variants.map(x => `<i style="background:${x.hex}"></i>`).join('')}</span>` : '';
function pic(p, v, label, opts) {
  const ph = photosOf(p, v);
  return ph.length ? `<img src="${ph[0]}" alt="${esc(label || pName(p))}" loading="lazy" decoding="async">` : noPic(p, 'mini');
}

/* ---------- Bestand: unbegrenzt (Entscheidung des Inhabers, 25.12.2026) ----------
   Kein Artikel ist je ausverkauft; nur die Menge pro Bestellposition ist auf 99 begrenzt. */
const MAXQ = 99;
const stockOf = () => MAXQ;
S.del('stock');

/* ---------- Konten ---------- */
const users = () => S.get('users', []);
const saveUsers = u => S.set('users', u);
const me = () => { if (API) return SV.me; const id = S.get('session', null); return users().find(u => u.id === id) || null; };
function updateMe(fn) { const all = users(); const u = all.find(x => x.id === S.get('session', null)); if (u) { fn(u); saveUsers(all); } return u; }
async function hash(pw, salt) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 0; for (const ch of salt + pw) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h; }
}
const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; const r = new Uint32Array(n); try { crypto.getRandomValues(r); } catch (e) { r.forEach((_, i) => r[i] = Math.random() * 1e9); } r.forEach(x => s += a[x % a.length]); return s; };
const voucherActive = u => !!(u && u.voucher && !u.voucher.redeemed && Date.now() < u.voucher.expires);
function left(ts) { const m = Math.max(0, Math.round((ts - Date.now()) / 60000)); return t('left', Math.floor(m / 60), m % 60); }
const SAL = ['Frau', 'Herr', 'Divers', 'Keine Angabe'];

/* ---------- Warenkorb ---------- */
const cart = () => S.get('cart', []);
const saveCart = c => { S.set('cart', c); badge(); };
function badge() { const n = cart().reduce((a, l) => a + l.qty, 0); $('#cartCount').textContent = n; $('#cartCount').hidden = !n; }
function findLine(l) { const p = BYSLUG[l.slug]; const v = p && p.variants.find(x => x.id === l.v); return p && v ? { p, v } : null; }

const shipFee = m => m === 'express' ? AW.SHOP.versandExpress : AW.SHOP.versandStandard;
const shipName = m => t(m === 'express' ? 'shipExp' : 'shipStd');
const shipDays = m => t(m === 'express' ? 'dExp' : 'dStd');
/* v44 (30.12.2026): 15 % auf die erste Bestellung, nur mit mindestens einer ganzen Palette (ab 900 kg), nicht mit dem Gutschein kombinierbar.
   first: true/false = vom Server (bzw. in der Vorschau lokal) geprüft, undefined = noch nicht geprüft (Warenkorb) */
const hasPallet = lines => lines.some(l => l.fuel && (l.kg || 0) >= (AW.SHOP.firstOrderPalletKg || 900));
/* 10 % auf alle Artikel, 12 Stunden ab dem ersten Besuch: im Live-Shop vom Server (signiertes Cookie), in der Vorschau im Browser */
let VISIT = null;
if (!API) { VISIT = S.get('fv', 0) || Date.now(); S.set('fv', VISIT); }
const visitEnds = () => VISIT && AW.SHOP.visitPercent ? VISIT + (AW.SHOP.visitHours || 12) * 3600e3 : 0;
const visitActive = () => Date.now() < visitEnds();
/* Rabatt je Artikel, nie kombiniert, der höchste gilt: 15 % nur auf Granulat (erste Granulat-Bestellung mit ganzer Palette, Inhaber 30.12.2026),
   10 % in den ersten 12 Stunden und Gutschein auf alles. Gleiche Regel wie im Backend (money.js, orders.js). */
function discountOf(lines, u, first) {
  const pal = first !== false && hasPallet(lines), vis = visitActive() ? AW.SHOP.visitPercent || 0 : 0, vou = voucherActive(u) ? AW.SHOP.voucherPercent : 0;
  return l => { const c = [[pal && l.fuel ? AW.SHOP.firstOrderPercent || 0 : 0, 'first'], [vis, 'visit'], [vou, 'voucher']].sort((a, b) => b[0] - a[0])[0]; return c[0] ? c : [0, null]; };
}
/* Rabattzeilen: je Art eine Zeile (ältere Bestellungen ohne Aufteilung: eine Zeile) */
const discRows = T => T.parts && T.parts.length ? T.parts : T.disc ? [{ kind: T.kind || (T.code ? 'voucher' : null), percent: T.percent || 0, cents: T.disc }] : [];
function discName(x, T, live) {
  if (x.kind === 'first') return (x.percent ? t('firstDisc', x.percent) : t('firstDiscShort')) + (live && T.firstPending ? `<br><span class="small">${t('firstPending')}</span>` : '');
  if (x.kind === 'visit') return (x.percent ? t('visitDisc', x.percent) : t('visitDiscShort')) + (live ? `<br><span class="small" data-countdown="${visitEnds()}">${left(visitEnds())}</span>` : '');
  return `${t('voucher')} ${esc(T.code || '')}${x.percent ? ` (−${x.percent} %)` : ''}`;
}
const normStreet = s => String(s || '').toLowerCase().replace(/ß/g, 'ss').replace(/strasse|str\./g, 'str').replace(/[^a-z0-9äöü]/g, '');
function totals(lines, u, method = 'standard', first) {
  const by = {}, dby = {}, P = {}; let sub = 0, disc = 0, hasDev = false; const pf = discountOf(lines, u, first);
  lines.forEach(l => { const g = l.price * l.qty, [pc, k] = pf(l), d = pc ? Math.round(g * pc / 100) : 0; by[l.vat] = (by[l.vat] || 0) + g; dby[l.vat] = (dby[l.vat] || 0) + d; sub += g; disc += d; if (d) { P[k] = P[k] || { kind: k, percent: pc, cents: 0 }; P[k].cents += d; } if (l.device) hasDev = true; });
  const parts = Object.values(P).sort((a, b) => b.cents - a.cents), D = parts[0] || { kind: null, percent: 0 };
  const rates = Object.keys(by).map(Number).sort((a, b) => b - a);
  const vat = {}, net = {};
  rates.forEach(r => { net[r] = by[r] - dby[r]; vat[r] = Math.round(net[r] * r / (100 + r)); });
  /* Versand: eine Pauschale je Bestellung; MwSt. anteilig nach den Steuersätzen der Waren */
  const m = method === 'express' ? 'express' : 'standard', ship = lines.length ? (shipFee(m) || 0) : 0;
  if (ship) { const base = sub - disc; let left = ship; rates.forEach((r, i) => { const part = i === rates.length - 1 ? left : (base ? Math.round(ship * net[r] / base) : 0); left -= part; vat[r] += Math.round(part * r / (100 + r)); }); }
  return { sub, disc, ship, method: m, shipKnown: true, hasDev, hasPel: lines.some(l => !l.device), total: sub - disc + ship, vat, parts, code: P.voucher ? u.voucher.code : null, kind: disc ? D.kind : null, percent: D.percent,
    needsPallet: first !== false && !hasPallet(lines) && !!AW.SHOP.firstOrderPercent, firstPending: first === undefined || first === null };
}
function cartLines() {
  return cart().map(l => { const f = findLine(l); return f ? { ...l, price: f.v.price, name: pName(f.p), label: vLabel(f.p, f.v), multi: f.p.variants.length > 1, vat: f.p.vat, device: isDevice(f.p), kg: f.v.kg || 0, pellets: !!f.p.pellets, fuel: isFuel(f.p) } : null; }).filter(Boolean);
}
/* Q4: Preise beim Öffnen mit dem Katalog abgleichen */
function refreshCart() {
  const msgs = []; const out = [];
  cart().forEach(l => {
    const f = findLine(l);
    if (!f) { msgs.push(t('removed')); return; }
    if (f.v.price !== l.price) { msgs.push(t('priceChg', pName(f.p), eur(f.v.price))); l.price = f.v.price; }
    out.push(l);
  });
  saveCart(out); return msgs;
}

/* ---------- Bausteine ---------- */
function priceBlock(p, v, big) {
  const base = v.kg ? ` <span class="small">(${perKg(v)})</span>` : '';
  const ship = isFreight(p) ? t('shipPel') : t('shipDev');
  return `<div class="price"${big ? ' style="font-size:30px"' : ''}>${p.from && !big ? t('from') : ''}${eur(v.price)}${base}</div>
    <div class="small">${t('vatIncl', p.vat)}, ${ship}</div>${big ? discLine(p, v) : ''}`;
}
/* Hinweis auf die Rabatte an der Kasse (Preis selbst bleibt der normale Preis) */
function discLine(p, v) {
  const pal = isFuel(p) && (v.kg || 0) >= (AW.SHOP.firstOrderPalletKg || 900) && AW.SHOP.firstOrderPercent;
  const vis = visitActive();
  if (!pal && !vis) return '';
  const best = pal && AW.SHOP.firstOrderPercent >= (vis ? AW.SHOP.visitPercent : 0);
  return `<p class="discline">${best ? t('discPal', AW.SHOP.firstOrderPercent, eur(Math.round(v.price * (100 - AW.SHOP.firstOrderPercent) / 100))) : t('discVisit', AW.SHOP.visitPercent, eur(Math.round(v.price * (100 - AW.SHOP.visitPercent) / 100)), `<span data-countdown="${visitEnds()}">${left(visitEnds())}</span>`)}</p>`;
}
function card(p) {
  const v = p.variants.reduce((a, b) => (b.price < a.price ? b : a));
  const out = p.variants.every(x => stockOf(p, x) <= 0);
  const fv = firstPhotoVariant(p), ph = photosOf(p, fv), all = [...new Set(p.variants.flatMap(x => photosOf(p, x)))];
  const alt2 = all.find(f => f !== ph[0]);
  const visual = ph.length ? `${stage(p, ph[0], pName(p))}${alt2 ? `<span class="alt2">${stage(p, alt2, '')}</span>` : ''}` : noPic(p);
  return `<article class="card">
    <div class="pic">${visual}${p.brand ? `<span class="brandpill">${esc(p.brand)}</span>` : ''}${isFuel(p) && AW.SHOP.firstOrderPercent ? `<span class="pdeal">${t('ptag', AW.SHOP.firstOrderPercent)}</span>` : ''}${dots(p)}</div>
    <div class="body"><span class="kind">${esc(kindOf(p))}${p.variants.length > 1 && p.variantLabel === 'Farbe' ? ` · ${t('nColors', p.variants.length)}` : ''}</span>
    <a class="name" href="#produkt-${p.slug}">${esc(pName(p))}</a>${cardRating(p)}${priceBlock(p, v)}${out ? `<span class="out">${t('soldOut')}</span>` : ''}
    <span class="cardfoot">${!out && p.variants.length === 1 ? `<button class="qadd" data-act="qadd" data-slug="${p.slug}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><path d="M14 2v6M11 5h6"/></svg>${t('addCart')}</button>` : `<span class="more">${p.variants.length > 1 ? (p.variantLabel === 'Farbe' ? t('chooseColor') : t('chooseOpt')) : t('view')}</span>`}</span></div>${p.pellets ? `<span class="badge">${t('delivIncl')}</span>` : ''}</article>`;
}
const nProd = n => n === 1 ? t('nProduct1') : t('nProducts', n);
const grid = list => `<div class="grid">${list.map(card).join('')}</div>`;
const lead = (h, small) => `<h1>${h}</h1>${small ? `<p class="small">${small}</p>` : ''}`;
const crumbs = (...parts) => `<nav class="crumbs" aria-label="${t('crumbs')}"><a href="#start">${t('home')}</a> › ${parts.join(' › ')}</nav>`;

/* ---------- Seiten ---------- */
let filter = 'alle';
const V = {};
const SCENE = { koerper: 'bedroom', raumheizung: 'office', raumklima: 'damp', brennstoffe: 'stove', winterdienst: 'stove' };
/* Fällt ein Stimmungsfoto aus (offline, blockiert), wieder die Zeichnung zeigen */
const photoFail = img => { const w = img.parentNode; if (!w || w.classList.contains('nophoto')) return; w.classList.add('nophoto'); const svg = w.querySelector('svg'); if (svg) { svg.removeAttribute('aria-hidden'); svg.setAttribute('role', 'img'); } };
const wirePhotos = root => root.querySelectorAll('.sphoto>img').forEach(img => { if (img.complete && !img.naturalWidth && img.currentSrc) photoFail(img); else img.addEventListener('error', () => photoFail(img), { once: true }); });
const UTM = '?utm_source=adealte-heizwelt&utm_medium=referral';
const usrc = (u, w) => `${u}&w=${w}&q=80&fm=jpg&fit=max`;
/* Foto mit gezeichneter Szene als Rückfall; links=false in Kacheln (kein Link im Link) */
const scenePic = (key, kind, label, links = true) => {
  const svg = AW.scene(kind, label), p = (AW.SCENE_PHOTOS || {})[key];
  if (!p) return svg;
  const by = links ? `<a href="${esc(p.profile + UTM)}" target="_blank" rel="noopener">${esc(p.by)}</a> / <a href="https://unsplash.com/${UTM}" target="_blank" rel="noopener">Unsplash</a>` : `${esc(p.by)} / Unsplash`;
  return `<span class="sphoto">${svg.replace('role="img"', 'aria-hidden="true"')}<img src="${esc(usrc(p.src, 1200))}" srcset="${[600, 900, 1200, 1600].map(w => `${esc(usrc(p.src, w))} ${w}w`).join(', ')}" sizes="(max-width: 860px) 100vw, 50vw" alt="${esc(txt(p.alt) || label || '')}" loading="lazy" decoding="async"><small class="credit">${t('photoBy')} ${by}</small></span>`;
};

const catPhoto = c => { const p = AW.PRODUCTS.find(x => x.cat === c && photosOf(x, firstPhotoVariant(x)).length); return p ? [p, photosOf(p, firstPhotoVariant(p))[0]] : null; };
const CATCOVER = { brennstoffe: ['img/cover/pellets.webp', null] };
/* v32: echtes Titelfoto (Unsplash-Lizenz, kommerziell frei), als eigene Datei im Shop */
const coverImg = (key, load) => { const p = AW.SCENE_PHOTOS[key]; return `<img class="unsp" src="${esc(p.file)}" alt="${esc(txt(p.alt))}"${load === 'eager' ? ' fetchpriority="high"' : ' loading="lazy"'}><span class="ucred">${esc(t('photoBy'))} <a href="${esc(p.page + UTM)}" target="_blank" rel="noopener">${esc(p.by)}</a> / <a href="https://unsplash.com/${UTM}" target="_blank" rel="noopener">Unsplash</a></span>`; };
function catCover(id) {
  const c = CATCOVER[id];
  if (c) return `<img class="bcov" src="${c[0]}" alt="${c[1] ? t(c[1]) : catName(id)}">`;
  const ps = AW.PRODUCTS.filter(p => p.cat === id && photosOf(p, firstPhotoVariant(p)).length).slice(0, 3);
  return `<span class="bcol n${ps.length}">${ps.map(p => stage(p, photosOf(p, firstPhotoVariant(p))[0], pName(p))).join('')}</span>`;
}
const minPrice = p => p.variants.reduce((a, b) => (b.price < a.price ? b : a)).price;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const calcTeaser = () => `<div class="calcteaser"><div><h2>${t('calcTeaserH')}</h2><p>${t('calcTeaserP')}</p></div><a class="btn big" href="#rechner">${t('calcTeaserB')} ${ARROW}</a></div>`;
V.home = () => {
  const u = me();
  const promo = voucherActive(u) ? `<div class="promo"><div class="wrap">${t('promo', AW.SHOP.voucherPercent, `<code>${esc(u.voucher.code)}</code>`, `<span data-countdown="${u.voucher.expires}">${left(u.voucher.expires)}</span>`)}</div></div>`
    : pBand();  // DA v45: 10 % steht jetzt in der Kopfzeile (hdrDeal), hier das Granulat-Angebot
  const list = AW.PRODUCTS.filter(p => filter === 'alle' || p.cat === filter);
  const heroPicks = ['beurer-hd-75-cosy', 'beurer-fw-20-cosy', 'delonghi-radia-s-trrs0920', 'comfee-mddf-20den7-wf'].map(s => BYSLUG[s]).filter(Boolean);
  const hp = p => { const v = firstPhotoVariant(p), f = photosOf(p, v)[0]; return `<a class="hp" href="#produkt-${p.slug}"><span class="hpimg">${f ? stage(p, f, pName(p)) : noPic(p)}</span><span class="hpcap"><span class="small">${esc(kindOf(p))}</span><b>${esc(pName(p))}</b><span class="hpp">${p.from || new Set(p.variants.map(x => x.price)).size > 1 ? t('from') : ''}${eur(minPrice(p))}</span></span></a>`; };
  const rooms = [['r1t', 'r1d', 'beurer-hd-75-cosy'], ['r2t', 'r2d', 'medisana-hu-665'], ['r3t', 'r3d', 'beurer-fw-20-cosy']];
  const icon = () => '';
  const I1 = '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', I2 = '<path d="M1 16V5h13v11M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>', I3 = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>';
  const brands = [...new Set(AW.PRODUCTS.map(p => p.brand).filter(Boolean))];
  return { title: t('homeTitle'), html: `${promo}
  <section class="herocov"><div class="cvimg">${coverImg('cover', 'eager')}</div>
    <div class="wrap cvwrap"><div class="htext"><span class="eyebrow">${t('eyebrow')}</span><h1 class="hrot" aria-label="${esc(t('heroH'))}"><span class="rw" aria-hidden="true">${t('heroH')}</span></h1>
      <p>${t('heroP')}</p>
      <div class="buy"><a class="btn big" href="#sortiment">${t('heroB1')} ${ARROW}</a><a class="btn ghost big" href="#kategorie-brennstoffe">${t('heroB2')}</a></div>
      <ul class="heroticks">${['pRet', 'p2t', 'p3t'].map(k => `<li>${ICK}${t(k)}</li>`).join('')}</ul></div></div>
  </section>
  <section class="picks"><div class="wrap"><div class="pickbar"><h2>${t('picksH')}</h2><div class="prail">${heroPicks.map(hp).join('')}</div></div></div></section>
  ${trustStrip()}
  <section class="cats2"><div class="wrap">
    <div class="shead"><h2>${t('byCat')}</h2></div>
    <div class="ctiles">${CATIDS.map((c, k) => { const cp = catPhoto(c); return `<a class="ctile c${k + 1}" href="#kategorie-${c}"><span class="ctext"><b>${catName(c)}</b><span>${nProd(AW.PRODUCTS.filter(p => p.cat === c).length)}</span><span class="go">${t('catAll')} ${ARROW}</span></span><span class="cimg">${cp ? stage(cp[0], cp[1], '') : ''}</span></a>`; }).join('')}</div>
  </div></section>
  <section class="deliv"><div class="wrap"><div class="shead"><h2>${t('delivH2')}</h2><a class="more2" href="#versand">${t('dvAll')} ${ARROW}</a></div>${delivCards()}</div></section>
  <section style="padding-top:0"><div class="wrap">${calcTeaser()}</div></section>
  <section class="soft"><div class="wrap">
    <div class="shead"><h2 id="sortiment">${t('range')}</h2><span class="small">${nProd(list.length)}</span></div>
    <div class="chips" role="group" aria-label="${t('filterAria')}">
      <button class="chip" data-act="filter" data-v="alle" aria-pressed="${filter === 'alle'}">${t('all')}</button>
      ${CATIDS.map(c => `<button class="chip" data-act="filter" data-v="${c}" aria-pressed="${filter === c}">${catName(c)}</button>`).join('')}
    </div>
    <div id="homeGrid">${grid(list)}</div>
  </div></section>
  <section class="brands"><div class="wrap"><h2>${t('brandsH')}</h2><ul>${brands.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div></section>
  <section class="mood"><div class="wrap split">
    <div class="collage">${['beurer-hd-75-cosy', 'beurer-fw-20-cosy', 'medisana-hu-665'].map((s, i) => { const p = BYSLUG[s], f = photosOf(p, firstPhotoVariant(p))[i === 2 ? 0 : 0]; return `<a class="cl${i + 1}" href="#produkt-${s}">${f ? stage(p, f, pName(p)) : noPic(p)}</a>`; }).join('')}</div>
    <div><h2>${t('moodH')}</h2><p>${t('moodP')}</p>
      <div class="rooms">${rooms.map(([a, b, s]) => `<a href="#produkt-${s}"><span class="rpic">${(() => { const p = BYSLUG[s], f = photosOf(p, firstPhotoVariant(p))[0]; return f ? stage(p, f, '') : ''; })()}</span><span class="rtxt"><b>${t(a)}</b><span>${t(b)}</span><span class="go">${t('seeX', esc(pName(BYSLUG[s])))}</span></span></a>`).join('')}</div></div>
  </div></section>
  <section><div class="wrap">
    <div class="shead"><h2>${t('howH')}</h2></div>
    <ol class="steps">
      ${[['<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>', 's1t', 's1d'], ['<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>', 's2t', 's2d'], [I2, 's3t', 's3d']].map(([i, a, b], n) => `<li><span class="si">${icon(i)}</span><span class="sn">${n + 1}</span><h3>${t(a)}</h3><p>${t(b)}</p></li>`).join('')}
    </ol></div></section>
  ${u || !AW.SHOP.voucherPercent ? '' : `<section style="padding-top:0"><div class="wrap"><div class="cta2"><div><span class="ctabig">−${AW.SHOP.voucherPercent} %</span></div><div class="ctxt"><h2>${t('ctaH', AW.SHOP.voucherPercent)}</h2><p>${t('ctaP', AW.SHOP.voucherHours)}</p><a class="btn light" href="#konto">${t('createAcc')} ${ARROW}</a></div></div></div></section>`}` };
};

V.kategorie = id => {
  if (!CATIDS.includes(id)) return V.notfound();
  return { title: catName(id), html: `<div class="wrap">${crumbs(catName(id))}
    <div class="banner2 c${CATIDS.indexOf(id) + 1}"><div class="btxt"><h1>${catName(id)}</h1><p>${tx('intro_' + id, '')}</p><span class="bcount">${nProd(AW.PRODUCTS.filter(p => p.cat === id).length)}</span></div><div class="bimg">${catCover(id)}</div></div>
    ${id === 'brennstoffe' ? pBand(true) : ''}<div class="chips">${CATIDS.map(x => `<a class="chip" href="#kategorie-${x}"${x === id ? ' aria-current="page"' : ''}>${catName(x)}</a>`).join('')}</div>
    ${grid(AW.PRODUCTS.filter(p => p.cat === id))}${id === 'brennstoffe' ? `<div style="margin-top:28px">${calcTeaser()}</div>` : ''}</div>` };
};


const IC = {
  bank: '<path d="M3 10l9-6 9 6M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  truck: '<path d="M1 16V5h13v11M14 9h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  back: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  recycle: '<path d="M7 19H4l3-5M17 19h3l-3-5M9 5l3-3 3 3M12 2v7M8 14l-4 5h16l-4-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const ico = () => ''; /* v32: keine Piktogramme (Wunsch des Inhabers, 28.12.2026) */
const delivCards = () => `<div class="dcards">
  <div class="dcard"><span class="dic">${ico('box')}</span><h3>${t('dvStdT')}</h3><p>${t('dvStdD')}</p><dl><dt>${t('dvFee')}</dt><dd><b>${t('free')}</b></dd><dt>${t('dvTime')}</dt><dd>${t('dStd')}</dd></dl></div>
  <div class="dcard hot"><span class="dic">${ico('clock')}</span><h3>${t('dvExpT')}</h3><p>${t('dvExpD')}</p><dl><dt>${t('dvFee')}</dt><dd><b>${eur(AW.SHOP.versandExpress)}</b></dd><dt>${t('dvTime')}</dt><dd>${t('dExp')}</dd></dl></div>
  <div class="dcard"><span class="dic">${ico('truck')}</span><h3>${t('dv2t')}</h3><p>${t('dv2d')}</p><dl><dt>${t('dvCarrierL')}</dt><dd>${t('dvOwn')}</dd><dt>${t('dvZoneL')}</dt><dd>${t('dvZone')}</dd></dl></div>
  <div class="dcard"><span class="dic">${ico('bank')}</span><h3>${payT()}</h3><p>${payD()}</p></div>
  <div class="dcard"><span class="dic">${ico('back')}</span><h3>${t('dvRetT')}</h3><p>${t('p1t')}. ${t('dvRetFree')}</p><p><a href="#vertrag-widerrufen">${t('fWithdraw')}</a><br><a href="#altgeraete">${t('fWeee')}</a></p></div>
</div>`;
const INFO_KEYS = [['use', 'infoUse'], ['box', 'infoBox'], ['energy', 'infoEnergy'], ['care', 'infoCare'], ['safe', 'infoSafe'], ['warr', 'infoWarr']];
function infoBlock(slug) {
  const I = AW.INFO && AW.INFO[slug]; if (!I) return '';
  const li = x => `<li>${ICK}<span>${x == null ? P(t('phSupplier')) : Array.isArray(x) && x.ph ? P(txt(x)) : esc(txt(x))}</span></li>`;
  return `<section class="pinfo" aria-labelledby="pinfoH"><h2 id="pinfoH">${t('infoH')}</h2><div class="pgrid">${INFO_KEYS.filter(([k]) => I[k] && I[k].length).map(([k, h]) => `<div class="pcard"><h3>${t(h)}</h3><ul>${I[k].map(li).join('')}</ul></div>`).join('')}</div><p class="small">${t('infoSrc')}</p></section>`;
}
const payNote = () => `<p class="note paynote"><span class="dic">${ico('bank')}</span><span><b>${payT()}</b><br>${payD()}</span></p>`;
const delivBox = p => `<div class="dbox">
  <div><span class="dic">${ico('bank')}</span><span><b>${t('dvPay')}</b>${t('payOnlyS')}</span></div>
  <div><span class="dic">${ico('box')}</span><span><b>${t('dvStdT')}</b>${t('free')}, ${t('dStd')}<span class="eta" title="${esc(t('etaNote'))}">${eta('standard')}</span></span></div>
  <div><span class="dic">${ico('clock')}</span><span><b>${t('dvExpT')}</b>${eur(AW.SHOP.versandExpress)}, ${t('dExp')}<span class="eta" title="${esc(t('etaNote'))}">${eta('express')}</span></span></div>
  <div><span class="dic">${ico('truck')}</span><span><b>${t('dvWay')}</b>${isFreight(p) ? t('dvFreight') : isDevice(p) ? t('dvParcel') : t('dvParcelBox')}</span></div>
  <div><span class="dic">${ico('back')}</span><span><b>${t('dvRet')}</b>${t('p1t')}, ${t('dvRetFreeS')}</span></div>
</div>`;
const ICK = '';
function glance(p, v) {
  const facts = [...(AW.HL[p.slug] || []).map(txt)];
  if (p.variantLabel === 'Farbe' && p.variants.length > 1) facts.push(`${kindOf(p)} ${t('allColors', p.variants.length)}`);
  if (v.kg) facts.push(`${kgLabel(v.kg)} · ${perKg(v)}`);
  const trust = [t('pRet'), p.pellets ? t('p2t') : null, t('p3t')].filter(Boolean);
  return `<div class="glance"><h2>${t('glance')}</h2><ul>${facts.map(f => `<li>${ICK}<span>${esc(f)}</span></li>`).join('')}</ul>
    <div class="trust">${trust.map(x => `<span>${ICK}${x}</span>`).join('')}</div></div>`;
}
const sel = {}; const gal = {};
function gallery(p, v) {
  const ph = photosOf(p, v); const lbl = `${pName(p)}, ${vLabel(p, v)}`;
  if (!ph.length) return `<div class="gallery"><div class="pic stagebox">${noPic(p, 'big')}</div></div>`;
  const i = Math.min(gal[p.slug] || 0, ph.length - 1), n = ph.length;
  const arrow = (d, k) => `<button class="garrow ${d < 0 ? 'l' : 'r'}" data-act="galstep" data-slug="${p.slug}" data-d="${d}" aria-label="${t(k)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
  return `<div class="gallery"><div class="pic stagebox">
      <button class="zoomhit" data-act="zoom" data-slug="${p.slug}" aria-label="${t('zoomPic')}">${stage(p, ph[i], `${lbl}, ${t('picOf', i + 1, n)}`, ' id="galMain"')}</button>
      ${n > 1 ? `${arrow(-1, 'prevPic')}${arrow(1, 'nextPic')}<span class="gcount">${i + 1} / ${n}</span>` : ''}
      <span class="gzoom" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/></svg></span>
      ${p.brand ? `<span class="brandpill">${esc(p.brand)}</span>` : ''}</div>
    ${p.photoCap && p.photoCap[ph[i].split('/').pop()] ? `<p class="gcap">${esc(txt(p.photoCap[ph[i].split('/').pop()]))}</p>` : ''}
    ${n > 1 ? `<div class="thumbs" role="group" aria-label="${t('morePics')}">${ph.map((f, k) => `<button class="thumb" data-act="gal" data-slug="${p.slug}" data-i="${k}" aria-pressed="${k === i}" aria-label="${t('picOf', k + 1, n)}">${stage(p, f, '')}</button>`).join('')}</div>` : ''}</div>`;
}
V.produkt = slug => {
  const p = BYSLUG[slug]; if (!p) return V.notfound();
  const v = p.variants.find(x => x.id === sel[slug]) || p.variants.find(x => stockOf(p, x) > 0 && x.photos && x.photos.length) || p.variants.find(x => stockOf(p, x) > 0) || p.variants[0];
  sel[slug] = v.id;
  const st = stockOf(p, v);
  const nonEU = p.nonEU ? `<tr><th>${t('euPerson')}</th><td>${P(t('phEu'))}</td></tr>` : p.nonEUcheck ? `<tr><th>${t('euPerson')}</th><td>${P(t('phEuCheck'))}</td></tr>` : '';
  const choose = p.variants.length < 2 ? '' : p.variantLabel === 'Farbe'
    ? `<p style="margin:16px 0 0"><b>${t('colour')}:</b> ${esc(vLabel(p, v))} ${p.colorNamesPh ? P(t('phColors')) : ''}</p>
       <div class="swatches${p.variants.some(x => x.photos) ? ' photo' : ''}" role="radiogroup" aria-label="${t('colour')}">${p.variants.map(x => { const f = (x.photos || [])[0]; return `<button class="sw${f ? ' swp' : ''}${stockOf(p, x) <= 0 ? ' soldx' : ''}" role="radio" aria-checked="${x.id === v.id}" aria-label="${esc(vLabel(p, x))}${stockOf(p, x) <= 0 ? t('soldOutSuffix') : ''}" style="--c:${x.hex};${f ? '' : `background:${x.hex}`}" data-act="variant" data-slug="${slug}" data-v="${x.id}">${f ? `<img src="img/${p.slug}/${f}" alt="" loading="lazy"><i style="background:${x.hex}"></i>` : ''}</button>`; }).join('')}</div>`
    : `<p style="margin:16px 0 0"><b>${varLabel(p)}:</b></p><div class="opts" role="radiogroup" aria-label="${varLabel(p)}">${p.variants.map(x => `<button class="opt" role="radio" aria-checked="${x.id === v.id}" data-act="variant" data-slug="${slug}" data-v="${x.id}"><b class="ol">${vLabel(p, x)}</b>${packText(p, x) ? `<span class="small op">${esc(packText(p, x))}</span>` : ''}<span class="opp">${eur(x.price)}</span>${x.kg ? `<span class="small opk">${perKg(x)}</span>` : ''}</button>`).join('')}</div>`;
  const nl = Object.values(p.ph || {}); const notes = nl.length && !API ? `<details class="ownernotes"><summary>${nl.length === 1 ? t('ownerNote1') : t('ownerNotes', nl.length)}</summary>${nl.map(n => `<p>${P(txt(n))}</p>`).join('')}</details>` : '';
  const SP = (AW.SPECS || {})[slug], miss = p.pellets ? t('phSupplier') : t('phSpec');
  const specRows = SP ? [...(v.kg ? [[t('weight'), kgLabel(v.kg) + (packText(p, v) ? ` (${esc(packText(p, v))})` : '')]] : p.model ? [[t('model'), esc(p.model)]] : []), ...SP.map(([k, val]) => [tx('spec_' + k, k), val == null ? P(miss) : esc(txt(val))])]
    : p.pellets ? [[t('weight'), kgLabel(v.kg)], ...AW.SPEC_ROWS_PELLETS.map(r => [tx('spec_' + r, r), P(t('phSupplier'))])]
    : [[t('model'), esc(p.model)], ...AW.SPEC_ROWS.map(r => [tx('spec_' + r, r), P(t('phSpec'))])];
  return { title: pName(p), html: `<div class="wrap">
    ${crumbs(`<a href="#kategorie-${p.cat}">${catName(p.cat)}</a>`, esc(pName(p)))}
    <div class="pdp">
      ${gallery(p, v)}
      <div>
        <span class="small">${esc(kindOf(p))}${p.brand ? ' · ' + esc(p.brand) : ''}</span>
        <h1 style="font-size:clamp(28px,4vw,40px)">${esc(pName(p))}</h1>
        ${rating(p)}${isFuel(p) ? pBand(true) : ''}
        ${priceBlock(p, v, true)}${p.pellets ? `<a class="calclink" href="#rechner">${t('calcTeaserH')} ${ARROW}</a>` : ''}
        ${choose}
        <div class="buy">${st > 0 ? `<div class="qty"><button data-act="qminus" aria-label="${t('qMinus')}">−</button><input id="qty" type="number" inputmode="numeric" min="1" max="${Math.min(99, st)}" value="1" aria-label="${t('quantity')}"><button data-act="qplus" aria-label="${t('qPlus')}">+</button></div>
          <button class="btn" data-act="add" data-slug="${slug}">${t('addCart')}</button>` : `<span class="out">${t('soldOut')}</span>`}</div>
        ${delivBox(p)}${notes}
        ${glance(p, v)}
        <div class="longdesc"><h2>${t('descH')}</h2><p>${esc(txt(p.desc))}</p>${(AW.LONG && AW.LONG[slug] || []).map(x => `<p>${esc(txt(x))}</p>`).join('')}</div>
        ${infoBlock(slug)}
        <div class="facts">
          <details open><summary>${t('specs')}</summary><table>${specRows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></details>
          <details><summary>${t('safetyH')}</summary><table>
            <tr><th>${t('maker')}</th><td>${p.brand ? esc(p.brand) + ': ' : ''}${P(p.generic ? t('phPelMaker') : t('phMaker'))}</td></tr>
            <tr><th>${t('address')}</th><td>${P(t('phAddr'))}</td></tr>
            <tr><th>${t('contactRow')}</th><td>${P(t('phMail'))}</td></tr>${nonEU}
            <tr><th>${t('prodId')}</th><td>${p.model ? t('model') + ' ' + esc(p.model) + ', ' : ''}${t('sku')} AW-${esc(slug)}-${esc(v.id)}, ${P(t('phEan'))}</td></tr>
            <tr><th>${t('safety')}</th><td>${P(isDevice(p) ? t('phSafety') : t('phPelSafety'))}</td></tr>
          </table></details>
          <details><summary>${t('delivH')}</summary><p>${isFreight(p) ? t('dPel') : isDevice(p) ? t('dDev') : t('dParcel')} ${t('dMore')}</p>
          <p class="small">${t('etaNote')}</p>
          ${isDevice(p) ? `<p>${t('dWeee')}</p>` : ''}</details>
        </div>
      </div></div></div>
    ${st > 0 ? `<div class="buybar" aria-hidden="true"><div class="bbwrap"><span class="bbpic">${photosOf(p, v)[0] ? stage(p, photosOf(p, v)[0], '') : ''}</span><span class="bbtxt"><b>${esc(pName(p))}</b><span>${eur(v.price)}${v.kg ? ` · ${perKg(v)}` : ''}</span></span><button class="btn" tabindex="-1" data-act="add" data-slug="${slug}">${t('addCart')}</button></div></div>` : ''}` };
};

V.warenkorb = () => {
  const msgs = refreshCart();
  const u = me(); const lines = cartLines();
  if (!lines.length) return { title: t('cart'), html: `<div class="wrap empty">${lead(t('cartEmpty'))}${msgs.map(m => `<p class="note warn">${m}</p>`).join('')}<p><a class="btn" href="#start">${t('keepShop')}</a></p></div>` };
  const T = totals(lines, u);
  return { title: t('cart'), html: `<div class="wrap">${lead(t('cart'))}
    ${msgs.map(m => `<p class="note warn" role="status">${m}</p>`).join('')}
    <div class="two"><div>${lines.map((l, i) => { const f = findLine(l); return `<div class="cartrow">
      <a class="pic" href="#produkt-${l.slug}" aria-label="${esc(l.name)}">${pic(f.p, f.v, l.name, { tag: false })}</a>
      <div><a href="#produkt-${l.slug}" style="color:inherit;font-weight:650;text-decoration:none">${esc(l.name)}</a>
        <div class="small">${l.multi ? varLabel(f.p) + ': ' + esc(l.label) + ' · ' : ''}${eur(l.price)} ${t('each')}${f.v.kg ? ' · ' + perKg(f.v) : ''} · ${t('vatShort', l.vat)}</div>
        <div class="qty" style="margin-top:8px"><button data-act="cqty" data-i="${i}" data-d="-1" aria-label="${t('qMinus')}">−</button><input value="${l.qty}" aria-label="${t('quantity')}" readonly><button data-act="cqty" data-i="${i}" data-d="1" aria-label="${t('qPlus')}">+</button></div></div>
      <div class="r"><b>${eur(l.price * l.qty)}</b><button class="link" data-act="cdel" data-i="${i}">${t('remove')}</button></div></div>`; }).join('')}
      ${lines.some(l => l.fuel) && AW.SHOP.firstOrderPercent ? (discRows(T).some(x => x.kind === 'first') ? `<p class="note ok pbok">${t('pbandOk', AW.SHOP.firstOrderPercent)}</p>` : T.needsPallet ? pBand(true) : '') : ''}
      <p class="note" style="margin-top:20px">${t('expHint', eur(AW.SHOP.versandExpress), t('dExp'))}</p>
      ${u || !AW.SHOP.voucherPercent ? '' : `<p class="note" style="margin-top:20px">${t('newHere', AW.SHOP.voucherPercent, AW.SHOP.voucherHours)}</p>`}
    </div>${summary(T)}</div></div>` };
};
function vatRows(T, cls) { return Object.keys(T.vat).sort((a, b) => b - a).map(r => `<dt class="${cls}">${t('vatRow', r)}</dt><dd class="${cls}">${eur(T.vat[r])}</dd>`).join(''); }
function summary(T, btn = true) {
  return `<aside class="sum" aria-label="${t('summary')}"><h2 style="font-size:20px">${t('summary')}</h2><dl>
    <dt>${t('subtotal')}</dt><dd>${eur(T.sub)}</dd>
    ${discRows(T).map(x => `<dt>${discName(x, T, true)}</dt><dd>−${eur(x.cents)}</dd>`).join('')}
    <dt>${t('shipRow', shipName(T.method))}</dt><dd>${T.ship ? eur(T.ship) : t('free')}</dd>
    <dt class="tot">${t('total')}</dt><dd class="tot">${eur(T.total)}</dd>${vatRows(T, 'vat')}</dl>
    ${T.needsPallet ? `<p class="note firsthint">${t('firstNeedPal', AW.SHOP.firstOrderPercent)}</p>` : ''}
    <p class="small sumpay">${ico('bank')}<span><b>${payT()}.</b> ${payD()}</span></p>
    <ul class="sumtrust"><li>${t('trStdT')}</li><li>${t('trRetT')}</li><li>${t('trVatT')}</li></ul>
    ${btn ? `<a class="btn wide" href="#kasse">${t('toCheckout')}</a>` : ''}</aside>`;
}

let mode = null; let step = 'adresse';
const DEMO_PAYS = [['Vorkasse per Überweisung', 'payPre']]; // Inhaber: nur Überweisung (23.12.2026)
let PAYS = DEMO_PAYS;
/* Zahlung nur per Vorkasse (Überweisung), Entscheidung des Inhabers vom 30.12.2026 */
const PAY_KEYS = { 'Vorkasse per Überweisung': 'payPre' };
const payLabel = v => PAY_KEYS[v] ? t(PAY_KEYS[v]) : v;
const payT = () => t('payOnlyT');
const payD = () => t('payOnlyD');
V.kasse = () => {
  const lines = cartLines(); const u = me();
  if (!lines.length) return { title: t('checkout'), html: `<div class="wrap empty">${lead(t('cartEmpty'))}<p><a class="btn" href="#start">${t('keepShop')}</a></p></div>` };
  // Statistik für das Back-Office: Kasse geöffnet (einmal je Seitenaufruf, anonym, ohne Cookie)
  if (API && !SV.ckSent) { SV.ckSent = true; api('POST', '/stats/checkout').catch(() => {}); }
  const pel = lines.some(l => !l.device);
  const ck = S.get('checkout', {}); const a = ck.adr || {};
  const T = totals(lines, u, ck.ship, ck.first);
  const saved = u ? (u.addresses || []) : [];
  const f = (id, label, req = true, extra = '') => `<div><label for="k_${id}">${label}${req ? '' : ` <span class="small">${t('optional')}</span>`}</label><input id="k_${id}" name="${id}" value="${esc(a[id] || '')}" ${req ? 'required' : ''} ${extra}></div>`;
  if (step === 'pruefen' && ck.adr) return { title: t('review'), html: `<div class="wrap">${lead(t('review'))}<div class="two"><div>
    <div class="panel" style="margin-bottom:16px"><div class="order-head"><h3>${t('shipAdr')}</h3><button class="link" data-act="step" data-s="adresse">${t('change')}</button></div>
      <p>${esc(a.vorname)} ${esc(a.nachname)}<br>${esc(a.strasse)}<br>${esc(a.plz)} ${esc(a.ort)}<br>${t('germany')}<br>${esc(ck.email)}${a.telefon ? `<br>${t('tel')} ${esc(a.telefon)}` : ''}</p></div>
    <div class="panel" style="margin-bottom:16px"><div class="order-head"><h3>${t('shipChoose')}</h3><button class="link" data-act="step" data-s="adresse">${t('change')}</button></div><p>${t(T.method === 'express' ? 'shipOptExp' : 'shipOptStd', ...(T.method === 'express' ? [eur(T.ship), t('dExp')] : [t('dStd')]))}${pel ? `<br><span class="small">${t('shipPelNote')}</span>` : ''}</p></div>
    <div class="panel" style="margin-bottom:16px"><div class="order-head"><h3>${t('payment')}</h3><button class="link" data-act="step" data-s="adresse">${t('change')}</button></div><p>${esc(payLabel(ck.pay))} ${API ? '' : P(t('phDemo'))}</p></div>
    <div class="panel"><div class="order-head"><h3>${t('items')}</h3><a href="#warenkorb">${t('change')}</a></div>
      ${lines.map(l => `<p style="display:flex;justify-content:space-between;gap:12px"><span>${l.qty} × ${esc(l.name)}${l.multi ? ', ' + esc(l.label) : ''}<br><span class="small">${t('delivTime')} ${shipDays(T.method)}</span></span><b>${eur(l.price * l.qty)}</b></p>`).join('')}</div>
    <form data-form="order" style="margin-top:20px"><p class="small">${t('legalLine')}</p>
      <button class="btn wide" type="submit">${t('placeOrder')}</button><div class="err" role="alert"></div></form>
    </div>${summary(T, false)}</div></div>` };
  const curPay = PAYS.some(x => x[0] === ck.pay) ? ck.pay : PAYS[0][0];
  return { title: t('checkout'), html: `<div class="wrap">${lead(t('checkout'), u ? t('loggedAs', esc(u.email)) : t('guestLead'))}
    ${u ? '' : `<p class="note guesthint">${t('guestHint')} <button class="link" data-act="loginFor" data-to="kasse">${t('login')}</button></p>`}
    <div class="two"><form data-form="adresse" novalidate>
    ${saved.length ? `<fieldset><legend>${t('savedAdr')}</legend>${saved.map((s, i) => `<label class="radio"><input type="radio" name="saved" value="${i}" data-act="useAdr" data-i="${i}"> ${esc(s.vorname)} ${esc(s.nachname)}, ${esc(s.strasse)}, ${esc(s.plz)} ${esc(s.ort)}</label>`).join('')}</fieldset>` : ''}
    <fieldset><legend>${t('contactRow')}</legend><div><label for="k_email">${t('email')}</label><input id="k_email" name="email" type="email" autocomplete="email" value="${esc(ck.email || (u ? u.email : ''))}" required></div>
      <p class="small" style="margin-top:6px">${t('emailNote')}</p>
      ${API ? `<label class="check"><input type="checkbox" name="erinnerung" id="k_erinnerung" ${ck.erinnerung ? 'checked' : ''}> ${t('ckRemind')}</label><p class="small" style="margin-top:4px">${t('ckRemindNote')}</p>` : ''}</fieldset>
    <fieldset><legend>${t('shipAdr')}</legend>
      <div class="row">${f('vorname', t('first'), true, 'autocomplete="given-name"')}${f('nachname', t('last'), true, 'autocomplete="family-name"')}</div>
      ${f('strasse', t('street'), true, 'autocomplete="street-address"')}
      <div class="row">${f('plz', t('zip'), true, 'inputmode="numeric" autocomplete="postal-code" maxlength="5"')}${f('ort', t('city'), true, 'autocomplete="address-level2"')}</div>
      <div><label for="k_land">${t('country')}</label><select id="k_land" name="land"><option value="Deutschland">${t('germany')}</option></select><p class="small" style="margin-top:6px">${t('phZone')}</p></div>
      ${pel ? f('telefon', t('phonePel'), true, 'type="tel" autocomplete="tel"') : ''}
      ${u ? `<label class="check"><input type="checkbox" name="merken" id="k_merken"> ${t('saveAdr')}</label>` : ''}
    </fieldset>
    <fieldset><legend>${t('shipChoose')}</legend>
      <label class="radio"><input type="radio" name="ship" value="standard" data-act="shipPick" ${T.method === 'standard' ? 'checked' : ''}> ${t('shipOptStd', t('dStd'))} <span class="small eta">${eta('standard')}</span></label>
      <label class="radio"><input type="radio" name="ship" value="express" data-act="shipPick" ${T.method === 'express' ? 'checked' : ''}> ${t('shipOptExp', eur(AW.SHOP.versandExpress), t('dExp'))} <span class="small eta">${eta('express')}</span></label>
      ${pel ? `<p class="small">${t('shipPelNote')}</p>` : ''}
    </fieldset>
    <fieldset><legend>${t('payment')}</legend>
      ${API ? '' : `<p class="small">${P(t('phPay'))}</p>`}
      ${PAYS.map(([val, k], i) => `<label class="radio"><input type="radio" name="pay" value="${esc(val)}" ${curPay === val ? 'checked' : ''}> ${API ? esc(payLabel(val)) : i ? P(t(k)) : t(k)}</label>`).join('')}
      ${payNote()}
    </fieldset>
    <button class="btn wide" type="submit">${t('toReview')}</button><div class="err" role="alert"></div></form>
    ${summary(T, false)}</div></div>` };
};

/* ---------- Bewertungen des Shops (v44): nur Kunden mit Bestellung, per Einmal-Link nach der Lieferung ---------- */
async function loadReviews() { if (SV.loadingRev) return; SV.loadingRev = true; try { const r = await api('GET', '/reviews'); SV.reviews = r.status === 200 ? r.body : { count: 0, avg: null, items: [] }; } finally { SV.loadingRev = false; } if (curRoute() === 'start') rerender(); }
const revBar = v => `<span class="rbar" aria-hidden="true"><span style="width:${Math.round(v / 5 * 100)}%"></span></span>`;
function reviewsSection() {
  if (API && !SV.reviews) loadReviews();
  const R = (API && SV.reviews) || { count: 0, avg: null, items: [] };
  const head = R.count ? `<p class="revsum">${revBar(R.avg)}<b>${t('rateOf', nfmt(R.avg, 1))}</b> <span class="small">${R.count === 1 ? t('rateN1') : t('rateN', nfmt(R.count))}</span></p>` : `<p>${t('revEmpty')}</p>`;
  const list = R.items.slice(0, 6).map(x => `<li class="panel"><p class="revsum">${revBar(x.rating)}<b>${t('rateOf', x.rating)}</b></p>${x.text ? `<p>${esc(x.text)}</p>` : ''}<p class="small">${esc(x.name)} · ${when(x.date)}</p></li>`).join('');
  return `<section class="wrap shoprev" aria-labelledby="revh"><h2 id="revh">${t('revH')}</h2>${head}${list ? `<ul class="revlist">${list}</ul>` : ''}<p class="small">${t('revHow')}</p></section>`;
}
V.bewerten = () => {
  const ctx = SV.review || {};
  if (!API) return { title: t('revFormH'), html: `<div class="wrap" style="max-width:640px">${lead(t('revFormH'))}<p class="note">${t('revPreview')}</p></div>` };
  if (!SV.reviewToken) return { title: t('revFormH'), html: `<div class="wrap" style="max-width:640px">${lead(t('revFormH'))}<p class="note warn">${t('revLink')}</p></div>` };
  if (!ctx.checked) { checkReview(); return { title: t('revFormH'), html: `<div class="wrap empty"><p>${t('loading')}</p></div>` }; }
  if (ctx.done) return { title: t('revFormH'), html: `<div class="wrap" style="max-width:640px">${lead(t('revThanksH'))}<p class="note ok">${t('revThanks')}</p><p><a class="btn" href="#start">${t('keepShop')}</a></p></div>` };
  if (ctx.error) return { title: t('revFormH'), html: `<div class="wrap" style="max-width:640px">${lead(t('revFormH'))}<p class="note warn">${t(ERR[ctx.error] || 'revLink')}</p></div>` };
  return { title: t('revFormH'), html: `<div class="wrap" style="max-width:640px">${lead(t('revFormH'), t('revFor', esc(ctx.order)))}
    <form class="panel" data-form="review" novalidate><fieldset><legend>${t('revRating')}</legend><div class="revpick">${[5, 4, 3, 2, 1].map(n => `<label class="radio"><input type="radio" name="rating" value="${n}" required> ${t('rateOf', n)}</label>`).join('')}</div></fieldset>
      <label for="rv_t">${t('revText')} <span class="small">${t('optional')}</span></label><textarea id="rv_t" name="text" maxlength="1000" rows="5"></textarea>
      <p class="small">${t('revShownAs', esc(ctx.name))}</p>
      <button class="btn wide" type="submit">${t('revSend')}</button><div class="err" role="alert"></div></form></div>` };
};
async function checkReview() {
  if (SV.checkingRev) return; SV.checkingRev = true;
  const r = await api('POST', '/reviews/check', { token: SV.reviewToken }); SV.checkingRev = false;
  SV.review = r.status === 200 ? { checked: true, order: r.body.order, name: r.body.name } : { checked: true, error: r.body.error || 'review_link' };
  if (curRoute() === 'bewerten') rerender();
}

async function loadLastOrder() {
  if (SV.loadingLast) return; SV.loadingLast = true;
  const qp = new URLSearchParams(location.search), ref = S.get('lastRef', null) || {};
  const nr = qp.get('nr') || ref.num;
  // t: Link aus der E-Mail (Bestellbestätigung oder Antwort im Nachrichtenbereich)
  const k = qp.get('t') || (ref.num === nr ? ref.key : '');
  try {
    const r = nr ? await api('POST', '/orders/view', { nr, k }) : { status: 404 };
    SV.lastOrder = r.status === 200 ? r.body.order : false;
    if (r.status === 200 && qp.get('t')) S.set('lastRef', { num: r.body.order.num, key: qp.get('t') });
  } finally { SV.loadingLast = false; }
  if (qp.get('nr')) history.replaceState(null, '', PATHS ? href('bestellt') : location.pathname + '#bestellt');
  if (curRoute() === 'bestellt') rerender();
}
const accAfter = o => me() ? '' : `<div class="panel" style="margin-top:16px"><h3 style="margin-top:0">${t('accAfterH')}</h3><p>${t('accAfterP', esc(o.email))}</p><button class="btn ghost" data-act="loginFor" data-to="konto" data-reg="1">${t('createAcc')}</button></div>`;
const homeBase = V.home;
V.home = () => { const r = homeBase(); return { ...r, html: r.html + reviewsSection() }; };
V.bestellt = () => {
  if (API && SV.lastOrder == null) { loadLastOrder(); return { title: t('thanks'), html: `<div class="wrap empty"><p>${t('loading')}</p></div>` }; }
  const o = API ? SV.lastOrder : S.get('orders', []).find(x => x.num === S.get('lastOrder', ''));
  if (!o) return V.notfound();
  return { title: t('thanks'), html: `<div class="wrap">${lead(t('thanks'), `${t('orderNo', esc(o.num))} · ${when(o.date)}`)}
    ${API ? '' : `<p class="note ok">${t('thanksNote')}</p>`}
    ${payBox(o)}${API ? msgBox(o) : ''}${orderView(o)}${accAfter(o)}<p style="margin-top:20px"><a class="btn" href="#start">${t('keepShop')}</a></p></div>` };
};
/* Nachrichten zur Bestellung: Fragen zur Lieferung, Überweisungsbeleg (JPG, PNG, HEIC, PDF bis 3 MB) */
const msgKey = o => { const ref = S.get('lastRef', null) || {}; return ref.num === o.num ? ref.key : ''; };
async function loadMsgs(o) {
  if (SV.msgLoading) return; SV.msgLoading = true;
  try { const r = await api('POST', '/orders/messages/list', { nr: o.num, k: msgKey(o) }); SV.msgs = { num: o.num, list: r.status === 200 ? r.body.messages : [] }; }
  finally { SV.msgLoading = false; }
  if (curRoute() === 'bestellt') rerender();
}
function msgBox(o) {
  if (!SV.msgs || SV.msgs.num !== o.num) { loadMsgs(o); return `<div class="panel" style="margin-bottom:16px"><h3 style="margin-top:0">${t('msgH')}</h3><p>${t('loading')}</p></div>`; }
  const fileUrl = f => `${API}/orders/messages/file/${f.id}?nr=${encodeURIComponent(o.num)}&k=${encodeURIComponent(msgKey(o))}`;
  const list = SV.msgs.list.map(m => `<div class="msg ${m.from === 'admin' ? 'shop' : 'me'}"><p class="small"><b>${m.from === 'admin' ? 'Adealte Heizwelt' : t('msgYou')}</b> · ${when(m.date)}</p>
    ${m.body ? `<p style="white-space:pre-wrap;margin:4px 0">${esc(m.body)}</p>` : ''}${m.file ? `<p style="margin:4px 0"><a href="${fileUrl(m.file)}" download>${esc(m.file.name)}</a> <span class="small">(${Math.max(1, Math.round(m.file.size / 1024))} KB)</span></p>` : ''}</div>`).join('');
  return `<div class="panel" style="margin-bottom:16px"><h3 style="margin-top:0">${t('msgH')}</h3><p class="small">${t('msgIntro')}</p>
    ${list || `<p class="small">${t('msgNone')}</p>`}
    <form data-form="msg" data-nr="${esc(o.num)}" novalidate><label for="m_body">${t('msgPh')}</label><textarea id="m_body" name="body" rows="3" maxlength="2000"></textarea>
      <label for="m_file">${t('msgFile')} <span class="small">${t('optional')}</span></label><input id="m_file" name="file" type="file" accept=".jpg,.jpeg,.png,.heic,.pdf,image/jpeg,image/png,image/heic,application/pdf">
      <p class="small">${t('msgPayNote')}</p><button class="btn" type="submit">${t('msgSend')}</button><div class="err" role="alert"></div></form></div>`;
}
async function sendMsg(f) {
  const o = SV.lastOrder; if (!o) return;
  const body = (f.elements.body.value || '').trim(); const file = f.elements.file.files[0];
  if (!body && !file) return err(f, t('msgEmpty'));
  if (file && file.size > 3 * 1024 * 1024) return err(f, t('eFileBig'));
  const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
  try {
    let r;
    if (file) {
      if (!SV.csrf) SV.csrf = (await api('GET', '/csrf')).body.token;
      const qs = new URLSearchParams({ nr: o.num, k: msgKey(o), name: file.name, note: body });
      const x = await fetch(`${API}/orders/messages/file?${qs}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': file.type || 'application/octet-stream', 'X-CSRF-Token': SV.csrf }, body: file });
      let b = {}; try { b = await x.json(); } catch (e) {}
      r = { status: x.status, body: b };
    } else r = await api('POST', '/orders/messages', { nr: o.num, k: msgKey(o), body });
    if (r.status !== 201) return err(f, t(r.status === 415 ? 'eFileType' : r.status === 413 ? 'eFileBig' : ERR[r.body.error] || 'eServer'));
    SV.msgs = { num: o.num, list: r.body.messages }; toast(t(file ? 'msgFileSent' : 'msgSent')); rerender();
  } finally { btn.disabled = false; }
};
function payBox(o) {
  if (!/Überweisung/.test(o.pay || '')) return '';
  const b = AW.OWNER.bank || {}, v = (x, k) => x ? esc(x) : P(t(k));
  return `<div class="panel" style="margin-bottom:16px"><h3 style="margin-top:0">${t('payNowH')}</h3><p>${t('payNowD', `<b>${eur(o.totals.total)}</b>`, `<b>${esc(o.num)}</b>`)}</p>
    <dl class="kv"><dt>${t('accHolder')}</dt><dd>${v(b.holder, 'phHolder')}</dd><dt>IBAN</dt><dd>${v(b.iban, 'phIban')}</dd><dt>BIC</dt><dd>${v(b.bic, 'phBic')}</dd></dl></div>`;
}
function itemName(l) {
  const p = BYSLUG[l.slug]; const v = p && p.variants.find(x => x.id === l.v);
  if (!p || !v) return esc(l.name) + (l.label && l.label !== 'Standard' ? ', ' + esc(l.label) : '');
  return esc(pName(p)) + (p.variants.length > 1 ? ', ' + esc(vLabel(p, v)) : '');
}
function orderView(o) {
  const T = o.totals;
  const dd = 'style="margin:0;text-align:right"';
  return `<div class="panel" style="margin-top:16px"><div class="order-head"><h3>${t('order', esc(o.num))}${o.invoice ? ` · ${t('invoiceNo', esc(o.invoice))}` : ''}</h3><span class="small">${when(o.date)} · ${t('status')}: ${esc(t('st_' + o.status) === 'st_' + o.status ? o.status : t('st_' + o.status))}</span></div>
    <table class="stack"><thead><tr><th>${t('thItem')}</th><th>${t('thQty')}</th><th>${t('thVat')}</th><th>${t('thAmt')}</th></tr></thead><tbody>
    ${o.items.map(l => `<tr><td>${itemName(l)}</td><td>${l.qty}</td><td>${l.vat} %</td><td>${eur(l.price * l.qty)}</td></tr>`).join('')}</tbody></table>
    <dl style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;margin-top:12px">
      <dt>${t('subtotal')}</dt><dd ${dd}>${eur(T.sub)}</dd>
      ${discRows(T).map(x => `<dt>${discName(x, T)}</dt><dd ${dd}>−${eur(x.cents)}</dd>`).join('')}
      <dt>${t('shipRow', shipName(T.method))}</dt><dd ${dd}>${T.ship ? eur(T.ship) : t('free')}</dd>
      <dt><b>${t('total')}</b></dt><dd ${dd}><b>${eur(T.total)}</b></dd>
      ${Object.keys(T.vat).sort((a, b) => b - a).map(r => `<dt class="small">${t('vatRow', r)}</dt><dd class="small" ${dd}>${eur(T.vat[r])}</dd>`).join('')}
    </dl><p class="small">${t('delivTo', `${esc(o.adr.vorname)} ${esc(o.adr.nachname)}, ${esc(o.adr.strasse)}, ${esc(o.adr.plz)} ${esc(o.adr.ort)}`)} · ${t('payWith', esc(payLabel(o.pay)))}</p>
    <p class="small">${API ? '' : t('invoiceNote')} <a href="#vertrag-widerrufen" data-act="wdOrder" data-num="${esc(o.num)}">${t('fWithdraw')}</a></p></div>`;
}

let tab = 'bestellungen'; let exportOpen = false; let delAsk = false;
V.konto = () => {
  const u = me();
  const salOpts = sel0 => SAL.map(x => `<option value="${x}" ${sel0 === x ? 'selected' : ''}>${t('sal_' + x)}</option>`).join('');
  if (!u) return { title: t('accountAria'), html: `<div class="wrap">${lead(t('accountAria'))}${S.get('after', null) === 'kasse' ? `<p class="note ckhint" role="status">${t('accForCk')} <a href="#kasse" data-act="guestBack">${t('guestLead')}</a></p>` : ''}<div class="panes">
    <form class="panel" data-form="login" novalidate><h2>${t('login')}</h2>
      <label for="l_email">${t('email')}</label><input id="l_email" name="email" type="email" autocomplete="email" required>
      <label for="l_pw">${t('password')}</label><input id="l_pw" name="pw" type="password" autocomplete="current-password" required>
      <p><a href="#passwort-vergessen">${t('forgotQ')}</a></p><button class="btn wide" type="submit">${t('login')}</button><div class="err" role="alert"></div></form>
    <form class="panel" data-form="register" novalidate><h2>${t('createAcc')}</h2>
      <label for="r_anrede">${t('salutation')}</label><select id="r_anrede" name="anrede" required><option value="">${t('choose')}</option>${salOpts('')}</select>
      <div class="row"><div><label for="r_vn">${t('first')}</label><input id="r_vn" name="vorname" autocomplete="given-name" required></div><div><label for="r_nn">${t('last')}</label><input id="r_nn" name="nachname" autocomplete="family-name" required></div></div>
      <label for="r_email">${t('email')}</label><input id="r_email" name="email" type="email" autocomplete="email" required>
      <label for="r_pw">${t('pwMin')}</label><input id="r_pw" name="pw" type="password" autocomplete="new-password" minlength="10" required>
      <label class="check"><input type="checkbox" id="r_ok" name="ok" required> <span>${t('readOk')}</span></label>
      <button class="btn wide" type="submit">${t('createAcc')}</button><div class="err" role="alert"></div></form></div></div>` };
  if (API && SV.orders === null && tab === 'bestellungen') { loadOrders(); }
  const orders = API ? (SV.orders || []) : S.get('orders', []).filter(o => o.userId === u.id).reverse();
  const TB = (id, n) => `<button class="chip" data-act="tab" data-v="${id}" aria-pressed="${tab === id}">${t(n)}</button>`;
  let body = '';
  if (tab === 'bestellungen') body = API && SV.orders === null ? `<p>${t('loadingShort')}</p>` : orders.length ? orders.map(orderView).join('') : `<p>${t('noOrders')}</p><p><a class="btn" href="#start">${t('toRange')}</a></p>`;
  if (tab === 'adressen') body = `${(u.addresses || []).map((a, i) => `<div class="panel" style="margin-bottom:12px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><p style="margin:0">${esc(a.vorname)} ${esc(a.nachname)}<br>${esc(a.strasse)}<br>${esc(a.plz)} ${esc(a.ort)}${a.telefon ? `<br>${t('tel')} ${esc(a.telefon)}` : ''}</p><button class="link" data-act="delAdr" data-i="${i}">${t('del')}</button></div>`).join('') || `<p>${t('noAdr')}</p>`}
    <form class="panel" data-form="addAdr" novalidate><h3>${t('newAdr')}</h3>
      <div class="row"><div><label for="a_vn">${t('first')}</label><input id="a_vn" name="vorname" required></div><div><label for="a_nn">${t('last')}</label><input id="a_nn" name="nachname" required></div></div>
      <label for="a_st">${t('street')}</label><input id="a_st" name="strasse" required>
      <div class="row"><div><label for="a_plz">${t('zip')}</label><input id="a_plz" name="plz" inputmode="numeric" maxlength="5" required></div><div><label for="a_ort">${t('city')}</label><input id="a_ort" name="ort" required></div></div>
      <label for="a_tel">${t('phoneOpt')}</label><input id="a_tel" name="telefon" type="tel">
      <button class="btn" type="submit" style="margin-top:14px">${t('saveAdrBtn')}</button><div class="err" role="alert"></div></form>`;
  if (tab === 'daten') body = `<div class="panes"><form class="panel" data-form="profile" novalidate><h3>${t('personal')}</h3>
      <label for="p_an">${t('salutation')}</label><select id="p_an" name="anrede">${salOpts(u.anrede)}</select>
      <label for="p_vn">${t('first')}</label><input id="p_vn" name="vorname" value="${esc(u.vorname)}" required>
      <label for="p_nn">${t('last')}</label><input id="p_nn" name="nachname" value="${esc(u.nachname)}" required>
      <label for="p_em">${t('email')}</label><input id="p_em" name="email" type="email" value="${esc(u.email)}" required>
      <p class="small">${t('newMailNote')}</p>
      <label for="p_pw">${t('pwForMail')}</label><input id="p_pw" name="pw" type="password" autocomplete="current-password">
      <button class="btn" type="submit">${t('save')}</button><div class="err" role="alert"></div></form>
    <form class="panel" data-form="password" novalidate><h3>${t('changePw')}</h3>
      <label for="pw_old">${t('curPw')}</label><input id="pw_old" name="old" type="password" autocomplete="current-password" required>
      <label for="pw_new">${t('newPw')}</label><input id="pw_new" name="neu" type="password" autocomplete="new-password" minlength="10" required>
      <button class="btn" type="submit" style="margin-top:14px">${t('changePw')}</button><div class="err" role="alert"></div></form></div>`;
  if (tab === 'datenschutz') body = `<div class="panes"><div class="panel"><h3>${t('exportH')}</h3><p>${t('exportP')}</p>
      <button class="btn ghost" data-act="export">${exportOpen ? t('exportHide') : t('exportShow')}</button>
      ${exportOpen ? `<textarea id="exportBox" readonly style="margin-top:12px;min-height:200px;font-family:ui-monospace,monospace;font-size:13px">${esc(JSON.stringify(API ? SV.exp : { konto: { anrede: u.anrede, vorname: u.vorname, nachname: u.nachname, email: u.email, erstellt: when(u.created), adressen: u.addresses || [] }, bestellungen: orders }, null, 2))}</textarea><button class="btn" data-act="copyExport" style="margin-top:10px">${t('copy')}</button>` : ''}</div>
    <div class="panel"><h3>${t('delAccH')}</h3><p>${t('delAccP')}</p>
      ${delAsk ? `<p>${t('delSure')}</p><div class="buy"><button class="btn" style="background:#b91c1c" data-act="delAcc">${t('delYes')}</button><button class="btn ghost" data-act="delCancel">${t('cancel')}</button></div>` : `<button class="btn ghost" data-act="delAskBtn">${t('delAccH')}</button>`}</div></div>`;
  const vbox = !u.verified ? `<div class="note warn" style="margin-bottom:20px">${t('verifyBox')} <button class="link" data-act="${API ? 'resend' : 'verify'}">${API ? t('resendVerify') : t('verifySim')}</button></div>`
    : voucherActive(u) ? `<div class="note ok" style="margin-bottom:20px">${t('voucherBox', `<code>${esc(u.voucher.code)}</code>`, AW.SHOP.voucherPercent, `<span data-countdown="${u.voucher.expires}">${left(u.voucher.expires)}</span>`)}</div>`
    : u.voucher && u.voucher.redeemed ? `<p class="small">${t('vRedeemed')}</p>` : u.voucher ? `<p class="small">${t('vExpired')}</p>` : '';
  return { title: t('accountAria'), html: `<div class="wrap"><div class="order-head">${lead(t('hello', esc(u.vorname)))}<button class="btn ghost" data-act="logout">${t('logout')}</button></div>
    ${vbox}<div class="tabs" role="group" aria-label="${t('areas')}">${TB('bestellungen', 'orders')}${TB('adressen', 'addresses')}${TB('daten', 'myData')}${TB('datenschutz', 'privacy')}</div>${body}</div>` };
};

V['passwort-vergessen'] = () => ({ title: t('forgotH'), html: `<div class="wrap" style="max-width:560px">${lead(t('forgotH'))}
  <form class="panel" data-form="forgot" novalidate><p>${t('forgotP')}</p>
  <label for="f_em">${t('email')}</label><input id="f_em" name="email" type="email" required><button class="btn wide" type="submit" style="margin-top:14px">${t('sendLink')}</button><div class="err" role="status"></div></form>
  <p style="margin-top:16px"><a href="#konto">${t('backLogin')}</a></p></div>` });

V['passwort-neu'] = () => ({ title: t('newPwH'), html: `<div class="wrap" style="max-width:560px">${lead(t('newPwH'))}
  <form class="panel" data-form="reset" novalidate><label for="n_pw">${t('pwMin')}</label><input id="n_pw" name="pw" type="password" autocomplete="new-password" minlength="10" required>
  <button class="btn wide" type="submit" style="margin-top:14px">${t('newPwBtn')}</button><div class="err" role="alert"></div></form></div>` });

V.kontakt = () => ({ title: t('contactH'), html: `<div class="wrap legal">${lead(t('contactH'))}
  <p>${esc(AW.OWNER.firm)}${AW.OWNER.owner ? ', ' + esc(AW.OWNER.owner) : ''}<br>${AW.OWNER.street ? esc(AW.OWNER.street + ', ' + AW.OWNER.city + ', ' + txt(AW.OWNER.country)) : P(t('phStreet')) + ', ' + P(t('phCity'))}<br>${t('phone')}: ${P(t('phPhone'))} (${P(t('phHours'))})<br>${t('email')}: <a href="mailto:${esc(AW.OWNER.mail)}">${esc(AW.OWNER.mail)}</a></p>
  <form class="panel" data-form="kontakt" novalidate><h2 style="margin-top:0">${t('writeUs')}</h2>
    <div class="row"><div><label for="c_name">${t('name')}</label><input id="c_name" name="name" autocomplete="name" required></div><div><label for="c_em">${t('email')}</label><input id="c_em" name="email" type="email" autocomplete="email" required></div></div>
    <label for="c_nr">${t('orderNum')} <span class="small">${t('optional')}</span></label><input id="c_nr" name="nr">
    <label for="c_msg">${t('message')}</label><textarea id="c_msg" name="msg" required></textarea>
    <p class="small">${t('contactPriv')}</p>
    <button class="btn" type="submit">${t('send')}</button><div class="err" role="status"></div></form></div>` });

let wdPrefill = '';
V['vertrag-widerrufen'] = () => {
  const u = me();
  return { title: t('wdTitle'), html: `<div class="wrap legal">${lead(t('wdH'))}
  <div class="draft">${t('wdDraft')}</div>
  <p>${t('wdP')}</p>
  <form class="panel" data-form="withdraw" novalidate>
    <div class="row"><div><label for="w_name">${t('name')}</label><input id="w_name" name="name" value="${u ? esc(u.vorname + ' ' + u.nachname) : ''}" required></div><div><label for="w_em">${t('wdMail')}</label><input id="w_em" name="email" type="email" value="${u ? esc(u.email) : ''}" required></div></div>
    <label for="w_nr">${t('orderNum')}</label><input id="w_nr" name="nr" value="${esc(wdPrefill)}" required>
    <label for="w_items">${t('wdItems')}</label><textarea id="w_items" name="items" style="min-height:80px"></textarea>
    <button class="btn" type="submit" style="margin-top:14px">${t('wdBtn')}</button><div class="err" role="alert"></div></form></div>` };
};

V.legal = id => { const L = AW.legal(LANG)[id]; return { title: L.title, html: id === 'versand' ? `<div class="wrap">${lead(L.title)}${delivCards()}<div class="legal" style="margin-top:28px">${L.html}</div></div>` : `<div class="wrap legal">${lead(L.title)}${L.html}</div>` }; };
V.notfound = () => ({ title: t('nfTitle'), html: `<div class="wrap empty">${lead(t('nfH'))}<p>${t('nfP')}</p><p><a class="btn" href="#start">${t('toHome')}</a></p></div>` });

/* ---------- Feste Texte im Seitenrahmen ---------- */
function staticTexts() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(n => { n.innerHTML = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach(n => n.setAttribute('aria-label', t(n.dataset.i18nAria)));
  document.querySelectorAll('[data-cat]').forEach(n => { n.textContent = catName(n.dataset.cat); });
  const s = $('#langSel'); if (s) s.value = LANG;
  buildTicker();
}

/* ---------- Router ---------- */
const hashRoute = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return location.hash.slice(1); } };
const curRoute = () => PATHS ? (AW.seo.fromPath(location.pathname).route || '\u0000') : (hashRoute() || 'start');
const isRoute = id => !!id && (AW.seo.known(id) || /^(produkt|kategorie)-[a-z0-9-]+$/.test(id));
const href = r => PATHS ? AW.seo.toPath(r, LANG) : '#' + r;
const linkRoute = a => a.dataset.r || (a.getAttribute('href') || '').replace(/^#/, '');
/* Im Pfad-Modus: #-Links der Vorlagen auf echte Adressen umschreiben (für Suchmaschinen, neue Tabs und Kopieren) */
function fixLinks(root) {
  if (!PATHS) return;
  root.querySelectorAll('a[href^="#"], a[data-r]').forEach(a => {
    const id = a.dataset.r || a.getAttribute('href').slice(1);
    if (isRoute(id)) { a.dataset.r = id; a.setAttribute('href', href(id)); }
    else if (id && !a.dataset.r) a.setAttribute('href', location.pathname + '#' + id);  // Sprungmarke auf derselben Seite
  });
}
/* Titel, Beschreibung, kanonische Adresse, Sprachversionen und Produktdaten im <head> */
function setMeta(sel, make) { let n = document.head.querySelector(sel); if (!n) { n = make(); document.head.append(n); } return n; }
function applyHead(h, r) {
  if (!PATHS) { document.title = `${r.title} – Adealte Heizwelt`; return; }
  const H = AW.seo.head(h, LANG, location.origin, r.title);
  document.title = H.title;
  const mk = (tag, at) => () => { const n = document.createElement(tag); Object.entries(at).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  setMeta('meta[name="description"]', mk('meta', { name: 'description' })).setAttribute('content', H.description);
  setMeta('meta[name="robots"]', mk('meta', { name: 'robots' })).setAttribute('content', CAN_INDEX ? H.robots : 'noindex');
  const can = setMeta('link[rel="canonical"]', mk('link', { rel: 'canonical' }));
  if (H.canonical) can.setAttribute('href', H.canonical); else can.remove();
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(n => n.remove());
  H.alternates.forEach(a => document.head.append(mk('link', { rel: 'alternate', hreflang: a.lang, href: a.href })()));
  [['og:title', H.title], ['og:description', H.description], ['og:type', H.ogType], ['og:url', H.canonical || location.href], ['og:locale', H.ogLocale], ['og:image', H.image ? location.origin + H.image : '']].forEach(([k, v]) => {
    const n = setMeta(`meta[property="${k}"]`, mk('meta', { property: k })); if (v) n.setAttribute('content', v); else n.remove();
  });
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach(n => n.remove());
  H.jsonld.forEach(j => { const n = document.createElement('script'); n.type = 'application/ld+json'; n.textContent = JSON.stringify(j).replace(/</g, '\\u003c'); document.head.append(n); });
}
let lastRoute = null;
function route(keep) {
  const h = curRoute();
  let r;
  if (h === 'start' || h === 'sortiment') r = V.home();
  else if (h.startsWith('kategorie-')) r = V.kategorie(h.slice(10));
  else if (h.startsWith('produkt-')) r = V.produkt(h.slice(8));
  else if (AW.LEGAL_IDS.includes(h)) r = V.legal(h);
  else if (V[h] && !['home', 'kategorie', 'produkt', 'legal', 'notfound'].includes(h)) r = V[h]();
  else r = V.notfound();
  const main = $('#main');
  main.innerHTML = r.html;
  wirePhotos(main); wireBuybar(main); if (h === 'rechner') calcDraw(false); animIn(main); if (lbBox && !keep) { lbBox.remove(); lbBox = null; document.body.style.overflow = ''; }
  fixLinks(document); applyHead(h, r);
  document.querySelectorAll('nav.cats a').forEach(a => a.toggleAttribute('aria-current', linkRoute(a) === h));
  $('nav.cats').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  if (!keep && lastRoute !== h) { window.scrollTo(0, h === 'sortiment' && $('#sortiment') ? $('#sortiment').offsetTop - 80 : 0); const hd = main.querySelector('h1'); if (hd && lastRoute !== null) { hd.tabIndex = -1; hd.focus({ preventScroll: true }); } }
  lastRoute = h; badge(); hdrDeal(); themeLabel();
}

/* Großansicht mit Zoom: Klick/Tippen zoomt 2,5x an der Stelle, Ziehen/Bewegen verschiebt, Pfeile und Esc */
let lbBox = null;
function lightbox(p, ph, start) {
  if (lbBox) lbBox.remove();
  let i = start, z = false; const back = document.activeElement;
  const box = document.createElement('div'); lbBox = box;
  box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', pName(p));
  const draw = () => { box.innerHTML = `<div class="lbtop"><span>${esc(pName(p))}${ph.length > 1 ? ` · ${i + 1} / ${ph.length}` : ''}</span><button class="lbx" data-lb="x" aria-label="${t('closeX')}"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="lbstage${z ? ' z' : ''}"><img src="${ph[i]}" alt="${esc(pName(p))}, ${t('picOf', i + 1, ph.length)}" draggable="false"></div>
    ${ph.length > 1 ? `<button class="garrow l" data-lb="-1" aria-label="${t('prevPic')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button class="garrow r" data-lb="1" aria-label="${t('nextPic')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : ''}
    <p class="lbhint">${t('zoomHint')}</p>`; };
  const go = d => { i = (i + d + ph.length) % ph.length; z = false; draw(); };
  const close = () => { box.remove(); lbBox = null; document.removeEventListener('keydown', key, true); document.body.style.overflow = ''; if (back && back.focus) back.focus(); };
  const pan = e => { if (!z) return; const st = box.querySelector('.lbstage'), im = st.querySelector('img'), r = st.getBoundingClientRect(); im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'ArrowLeft' && ph.length > 1) go(-1); else if (e.key === 'ArrowRight' && ph.length > 1) go(1); else if (e.key === 'Tab') { const f = [...box.querySelectorAll('button')]; if (!f.length) return; const a = f.indexOf(document.activeElement); if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
  // Touch (Handy): Ziehen verschiebt den Ausschnitt, Wischen ohne Zoom blättert; ein Ziehen löst kein Tippen aus
  let down = null, moved = false;
  box.addEventListener('pointerdown', e => { if (!e.target.closest('.lbstage')) return; down = { x: e.clientX, y: e.clientY }; moved = false; });
  let touchAt = 0;
  box.addEventListener('pointerup', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (e.pointerType === 'mouse') return;
    touchAt = Date.now();
    if (!z && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && ph.length > 1) { go(dx < 0 ? 1 : -1); return; }
    if (Math.hypot(dx, dy) <= 10) { const st = box.querySelector('.lbstage'); z = !z; st.classList.toggle('z', z); pan(e); } });
  box.addEventListener('pointercancel', () => { down = null; });
  box.addEventListener('click', e => { const b = e.target.closest('[data-lb]'); if (!b && (moved || Date.now() - touchAt < 700)) { moved = false; return; } if (b) { if (b.dataset.lb === 'x') close(); else go(+b.dataset.lb); box.querySelector(`[data-lb="${b.dataset.lb}"]`)?.focus(); return; } const st = e.target.closest('.lbstage'); if (st) { z = !z; st.classList.toggle('z', z); pan(e); } else if (e.target === box) close(); });
  box.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) moved = true; if (e.pointerType === 'mouse' || down) pan(e); });
  draw(); document.body.appendChild(box); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key, true); box.querySelector('.lbx').focus();
}
let bbObs = null;
function wireBuybar(main) {
  if (bbObs) { bbObs.disconnect(); bbObs = null; }
  const bar = main.querySelector('.buybar'), buy = main.querySelector('.pdp .buy');
  if (!bar || !buy || !('IntersectionObserver' in window)) return;
  bbObs = new IntersectionObserver(([e]) => { const show = !e.isIntersecting && e.boundingClientRect.top < 0; bar.classList.toggle('on', show); bar.setAttribute('aria-hidden', String(!show)); bar.querySelector('button').tabIndex = show ? 0 : -1; });
  bbObs.observe(buy);
}
const rerender = () => route(true);
const go = (h, replace) => {
  if (!PATHS) { if (location.hash === '#' + h) route(); else location.hash = h; return; }
  if (curRoute() !== h || location.hash) history[replace ? 'replaceState' : 'pushState'](null, '', href(h));
  route();
};
function setLang(l) {
  if (!IDS.includes(l) || l === LANG) return; LANG = l; S.set('lang', l);
  if (PATHS && isRoute(curRoute())) history.replaceState(null, '', href(curRoute()) + location.hash);
  staticTexts(); rerender(); toast(t('tLang'));
}

/* ---------- Aktionen ---------- */
function toast(m) { const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = m; document.body.append(d); setTimeout(() => d.remove(), 3200); }
const err = (f, m) => { const e = f.querySelector('.err'); if (e) { e.style.color = ''; e.textContent = m; } };
const data = f => Object.fromEntries(new FormData(f).entries());
const trimAll = o => { for (const k in o) if (typeof o[k] === 'string') o[k] = o[k].trim(); return o; };
const mailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');

const A = {
  lang(b) { setLang(b.dataset.v); },
  filter(b) { filter = b.dataset.v; $('#homeGrid').innerHTML = grid(AW.PRODUCTS.filter(p => filter === 'alle' || p.cat === filter)); document.querySelectorAll('[data-act=filter]').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === filter)); },
  qadd(b) {
    const p = BYSLUG[b.dataset.slug]; const v = p.variants[0]; if (stockOf(p, v) <= 0) return;
    const c = cart(); const l = c.find(x => x.slug === p.slug && x.v === v.id);
    if (l) l.qty = Math.min(99, stockOf(p, v), l.qty + 1); else c.push({ slug: p.slug, v: v.id, qty: 1, price: v.price });
    saveCart(c); toast(t('inCart', pName(p)));
  },
  galstep(b) { const p = BYSLUG[b.dataset.slug]; const n = photosOf(p, p.variants.find(x => x.id === sel[p.slug])).length; gal[p.slug] = ((gal[p.slug] || 0) + +b.dataset.d + n) % n; rerender(); const k = document.querySelector(`[data-act=galstep][data-d="${b.dataset.d}"]`); if (k) k.focus(); },
  zoom(b) { const p = BYSLUG[b.dataset.slug]; lightbox(p, photosOf(p, p.variants.find(x => x.id === sel[p.slug])), gal[p.slug] || 0); },
  gal(b) { gal[b.dataset.slug] = +b.dataset.i; rerender(); const n = document.querySelector(`[data-act=gal][data-i="${b.dataset.i}"]`); if (n) n.focus(); },
  variant(b) { sel[b.dataset.slug] = b.dataset.v; gal[b.dataset.slug] = 0; rerender(); const n = document.querySelector(`[data-act=variant][data-v="${b.dataset.v}"]`); if (n) n.focus(); },
  qminus() { const q = $('#qty'); q.value = Math.max(1, (+q.value || 1) - 1); },
  qplus() { const q = $('#qty'); q.value = Math.min(+q.max, (+q.value || 1) + 1); },
  add(b) {
    const p = BYSLUG[b.dataset.slug]; const v = p.variants.find(x => x.id === sel[p.slug]);
    const st = stockOf(p, v); const q = Math.max(1, Math.min(99, st, parseInt($('#qty').value, 10) || 1));
    const c = cart(); const l = c.find(x => x.slug === p.slug && x.v === v.id);
    if (l) l.qty = Math.min(99, st, l.qty + q); else c.push({ slug: p.slug, v: v.id, qty: q, price: v.price });
    saveCart(c); toast(t('inCart', pName(p)));
  },
  cqty(b) { const c = cart(); const l = c[+b.dataset.i]; if (!l) return; const f = findLine(l); const max = Math.min(99, f ? stockOf(f.p, f.v) : 99); l.qty = Math.max(1, Math.min(max, l.qty + +b.dataset.d)); saveCart(c); rerender(); },
  cdel(b) { const c = cart(); c.splice(+b.dataset.i, 1); saveCart(c); rerender(); },
  shipPick(b) { const ck = S.get('checkout', {}); ck.ship = b.value; S.set('checkout', ck); const sum = document.querySelector('.two .sum'); if (sum) sum.outerHTML = summary(totals(cartLines(), me(), b.value, ck.first), false); },
  guestBack() { S.del('after'); },
  loginFor(b) { S.set('after', b.dataset.to); S.set('wantReg', b.dataset.reg ? 1 : 0); go('konto'); },
  step(b) { step = b.dataset.s; rerender(); },
  useAdr(b) { const a = me().addresses[+b.dataset.i]; ['vorname', 'nachname', 'strasse', 'plz', 'ort', 'telefon'].forEach(k => { const i = $('#k_' + k); if (i) i.value = a[k] || ''; }); },
  tab(b) { tab = b.dataset.v; exportOpen = false; delAsk = false; rerender(); },
  async logout() { if (API) { await api('POST', '/auth/logout'); SV.me = null; SV.orders = null; } S.del('session'); mode = null; tab = 'bestellungen'; toast(t('tLoggedOut')); go('start'); },
  verify() { updateMe(u => { u.verified = true; u.voucher = { code: 'WARM-' + rid(8), expires: Date.now() + AW.SHOP.voucherHours * 3600e3, redeemed: false }; }); rerender(); },
  async delAdr(b) { if (API) { const a = SV.me.addresses[+b.dataset.i]; const r = await api('DELETE', '/account/addresses/' + encodeURIComponent(a.id)); if (r.body.me) SV.me = r.body.me; return rerender(); } updateMe(u => u.addresses.splice(+b.dataset.i, 1)); rerender(); },
  async export() { if (API && !exportOpen) { const r = await api('GET', '/account/export'); SV.exp = r.body; } exportOpen = !exportOpen; rerender(); },
  async resend() { const r = await api('POST', '/auth/resend-verification'); toast(r.status === 200 ? t('tResent') : t(ERR[r.body.error] || 'eServer')); },
  copyExport() { const x = $('#exportBox'); navigator.clipboard.writeText(x.value).then(() => toast(t('tCopied')), () => { x.select(); toast(t('tSelect')); }); },
  delAskBtn() { delAsk = true; rerender(); },
  delCancel() { delAsk = false; rerender(); },
  async delAcc() {
    if (API) { const r = await api('DELETE', '/account'); if (r.status !== 200) return toast(t('eServer')); SV.me = null; SV.orders = null; delAsk = false; tab = 'bestellungen'; toast(t('tDeleted')); return go('start'); }
    const u = me(); saveUsers(users().filter(x => x.id !== u.id));
    S.set('orders', S.get('orders', []).map(o => o.userId === u.id ? { ...o, userId: null } : o));
    S.del('session'); delAsk = false; tab = 'bestellungen'; toast(t('tDeleted')); go('start');
  },
  wdOrder(b) { wdPrefill = b.dataset.num; }
};

async function loadOrders() { if (SV.loadingOrders) return; SV.loadingOrders = true; try { const r = await api('GET', '/account/orders'); SV.orders = r.body.orders || []; } finally { SV.loadingOrders = false; } if (curRoute() === 'konto') rerender(); }
const LOCALP = Object.fromEntries(AW.PRODUCTS.map(p => [p.slug, p]));
async function refreshCatalog() { const r = await api('GET', '/catalog'); if (r.status === 200) { AW.PRODUCTS = r.body.products.map(p => { const L = LOCALP[p.slug] || {}; const keep = o => Object.fromEntries(['cover', 'photoCap', 'freight', 'consumable', 'colorNamesPh', 'bags', 'bagKg', 'packWord', 'pack'].filter(k => o && o[k] !== undefined).map(k => [k, o[k]]));
      return { ...keep(L), ...p, variants: p.variants.map(v => ({ ...keep((L.variants || []).find(x => x.id === v.id)), ...v })) }; }); AW.SHOP.versandStandard = r.body.settings.versandStandard; AW.SHOP.versandExpress = r.body.settings.versandExpress; AW.SHOP.voucherPercent = r.body.settings.voucherPercent; AW.SHOP.voucherHours = r.body.settings.voucherHours; ['visitPercent', 'visitHours', 'firstOrderPercent', 'firstOrderPalletKg'].forEach(k => { if (r.body.settings[k] != null) AW.SHOP[k] = r.body.settings[k]; }); if (r.body.visitStart) VISIT = r.body.visitStart + (Date.now() - r.body.now); PAYS = r.body.settings.paymentMethods.map(m => [m, '']); reindex(); } }
const sErr = (f, r, ...a) => err(f, t(ERR[r.body.error] || 'eServer', ...a));
/* Server-Varianten der Formulare */
const SF = {
  async review(f) {
    const d = data(f); if (!d.rating) return err(f, t('revBad'));
    const r = await api('POST', '/reviews', { token: SV.reviewToken, rating: Number(d.rating), text: (d.text || '').trim(), lang: LANG });
    if (r.status !== 201) return sErr(f, r);
    SV.review = { ...SV.review, done: true }; SV.reviews = null; rerender(); window.scrollTo(0, 0);
  },
  async login(f) {
    const d = trimAll(data(f)); const r = await api('POST', '/auth/login', { email: d.email, pw: d.pw });
    if (r.status !== 200) return sErr(f, r);
    SV.me = r.body.me; SV.orders = null; const to = S.get('after', null); S.del('after'); toast(t('tLoggedIn')); go(to || 'konto');
  },
  async register(f) {
    const d = trimAll(data(f));
    if (!d.ok) return err(f, t('eOk'));
    const r = await api('POST', '/auth/register', { anrede: d.anrede, vorname: d.vorname, nachname: d.nachname, email: d.email, pw: d.pw, ok: true, lang: LANG });
    if (r.status !== 201) return sErr(f, r);
    SV.me = r.body.me; SV.orders = []; const to = S.get('after', null); S.del('after'); toast(t('tCreated')); go(to || 'konto');
  },
  async forgot(f) { const d = trimAll(data(f)); await api('POST', '/auth/forgot', { email: d.email }); const e = f.querySelector('.err'); e.textContent = t('forgotDone').replace(/\s*\([^)]*\)\s*$/, ''); e.style.color = 'inherit'; f.reset(); },
  async reset(f) {
    const d = data(f); const r = await api('POST', '/auth/reset', { token: SV.resetToken, pw: d.pw });
    if (r.status !== 200) return sErr(f, r);
    SV.resetToken = null; toast(t('tPwReset')); go('konto');
  },
  async order(f) {
    const lines = cartLines(); const ck = S.get('checkout', null); const u = me();
    if (!lines.length || !ck) return err(f, t('eCartEmpty'));
    const T = totals(lines, u, ck.ship, ck.first);
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    const r = await api('POST', '/orders', { items: lines.map(l => ({ slug: l.slug, v: l.v, qty: l.qty })), email: ck.email, adr: ck.adr, pay: ck.pay, ship: T.method, lang: LANG, saveAddress: !!ck.merken, expectedTotal: T.total });
    btn.disabled = false;
    if (r.status !== 201) {
      await refreshCatalog();
      if (r.body.error === 'price_changed' || r.body.error === 'item_unavailable') {
        // neue Preise übernehmen und die Prüfseite mit den aktuellen Beträgen neu zeigen
        const msgs = refreshCart(); rerender(); window.scrollTo(0, 0);
        const g = document.querySelector('form[data-form=order]');
        if (!cart().length) return go('warenkorb');
        return g ? err(g, [t(ERR[r.body.error]), ...msgs].join(' ')) : toast(t(ERR[r.body.error]));
      }
      return sErr(f, r);
    }
    S.set('lastRef', { num: r.body.order.num, key: r.body.key });
    SV.lastOrder = r.body.order; SV.orders = null; saveCart([]); S.del('checkout'); mode = null; step = 'adresse';
    await Promise.all([refreshCatalog(), api('GET', '/auth/me').then(x => { SV.me = x.body.me; })]);
    go('bestellt');
  },
  async addAdr(f) { const r = await api('POST', '/account/addresses', trimAll(data(f))); if (r.status !== 201) return sErr(f, r); SV.me = r.body.me; toast(t('tAdr')); rerender(); },
  async profile(f) { const d = data(f); const pw = d.pw; delete d.pw; const r = await api('PATCH', '/account', { ...trimAll(d), pw }); if (r.status !== 200) return sErr(f, r); SV.me = r.body.me; toast(t('tSaved')); rerender(); },
  async password(f) { const d = data(f); const r = await api('POST', '/account/password', { old: d.old, neu: d.neu }); if (r.status !== 200) return sErr(f, r); f.reset(); toast(t('tPw')); },
  async kontakt(f) {
    const d = trimAll(data(f)); const r = await api('POST', '/contact', d);
    if (r.status !== 201) return err(f, t(r.body.error === 'rate_limited' ? 'eRate' : 'eContact'));
    f.reset(); const e = f.querySelector('.err'); e.style.color = 'inherit'; e.textContent = t('tSaved');
  },
  async withdraw(f) {
    const d = trimAll(data(f)); const r = await api('POST', '/withdrawals', { ...d, lang: LANG });
    if (r.status !== 201) return err(f, t(r.body.error === 'rate_limited' ? 'eRate' : 'eWithdraw'));
    wdPrefill = ''; SV.orders = null;
    f.outerHTML = `<div class="panel note ok" role="status"><h2 style="margin-top:0">${t('wdDoneH')}</h2><p>${t('wdAt', when(r.body.at))}<br>${t('wdOrder', esc(d.nr))}<br>${t('wdGoods', d.items ? esc(d.items) : t('wdAll'))}</p><p>${t('wdMailNote', esc(d.email)).replace(/\s*\([^)]*\)\s*$/, '')}</p></div>`;
  }
};

SF.msg = sendMsg; // Nachrichten zur Bestellung (nur mit Server)
const F = {
  async login(f) {
    const d = trimAll(data(f)); const u = users().find(x => x.email.toLowerCase() === (d.email || '').toLowerCase());
    const h = await hash(d.pw || '', (d.email || '').toLowerCase());
    if (!u || u.pw !== h) return err(f, t('eLogin'));
    S.set('session', u.id); const to = S.get('after', null); S.del('after'); toast(t('tLoggedIn')); go(to || 'konto');
  },
  async register(f) {
    const d = trimAll(data(f));
    if (!d.anrede || !d.vorname || !d.nachname) return err(f, t('eName'));
    if (!mailOk(d.email)) return err(f, t('eEmail'));
    if ((d.pw || '').length < 10) return err(f, t('ePw'));
    if (!d.ok) return err(f, t('eOk'));
    const all = users();
    if (all.some(x => x.email.toLowerCase() === d.email.toLowerCase())) return err(f, t('eExists'));
    const u = { id: rid(12), anrede: d.anrede, vorname: d.vorname, nachname: d.nachname, email: d.email, pw: await hash(d.pw, d.email.toLowerCase()), verified: false, created: Date.now(), addresses: [] };
    all.push(u); saveUsers(all); S.set('session', u.id);
    const to = S.get('after', null); S.del('after'); toast(t('tCreated')); go(to || 'konto');
  },
  forgot(f) { const e = f.querySelector('.err'); e.textContent = t('forgotDone'); e.style.color = 'inherit'; f.reset(); },
  async adresse(f) {
    const d = trimAll(data(f)); const pel = cartLines().some(l => !l.device);
    if (!mailOk(d.email)) return err(f, t('eEmail'));
    for (const k of ['vorname', 'nachname', 'strasse', 'ort']) if (!d[k]) return err(f, t('eAdr'));
    if (!/^\d{5}$/.test(d.plz || '')) return err(f, t('eZip'));
    if (pel && !d.telefon) return err(f, t('ePhone'));
    const adr = { vorname: d.vorname, nachname: d.nachname, strasse: d.strasse, plz: d.plz, ort: d.ort, land: 'Deutschland', telefon: pel ? d.telefon : '' };
    if (d.merken && !API) updateMe(u => { u.addresses = u.addresses || []; if (!u.addresses.some(a => a.strasse === adr.strasse && a.plz === adr.plz && a.nachname === adr.nachname)) u.addresses.push(adr); });
    // Erstbestellungsrabatt: einmal je E-Mail-Adresse und je Lieferadresse (Server prüft endgültig)
    let first;
    if (API) { const r = await api('POST', '/orders/quote', { items: cartLines().map(l => ({ slug: l.slug, v: l.v, qty: l.qty })), email: d.email, adr }); first = r.status === 200 ? !!r.body.first : undefined; }
    else first = !S.get('orders', []).some(o => o.items.some(i => isFuel(BYSLUG[i.slug] || {})) && (o.email.toLowerCase() === d.email.toLowerCase() || (o.adr.plz === adr.plz && normStreet(o.adr.strasse) === normStreet(adr.strasse))));
    // Warenkorb für den Inhaber festhalten (Back-Office); Erinnerung nur mit angekreuzter Einwilligung
    if (API) api('POST', '/carts', { items: cartLines().map(l => ({ slug: l.slug, v: l.v, qty: l.qty })), email: d.email, vorname: adr.vorname, nachname: adr.nachname, telefon: adr.telefon, ort: adr.ort, lang: LANG, consent: !!d.erinnerung }).catch(() => {});
    S.set('checkout', { email: d.email, adr, pay: d.pay || PAYS[0][0], ship: d.ship === 'express' ? 'express' : 'standard', merken: !!d.merken, erinnerung: !!d.erinnerung, first }); step = 'pruefen'; rerender(); window.scrollTo(0, 0);
  },
  order(f) {
    const lines = cartLines(); const u = me(); const ck = S.get('checkout', null);
    if (!lines.length || !ck) return err(f, t('eCartEmpty'));
    const T = totals(lines, u, ck.ship, ck.first);
    if ((T.parts || []).some(x => x.kind === 'voucher')) updateMe(x => { x.voucher.redeemed = Date.now(); });
    const seq = S.get('seq', 0) + 1; S.set('seq', seq);
    const num = `AW-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`;
    const o = { num, date: Date.now(), lang: LANG, userId: u ? u.id : null, email: ck.email, adr: ck.adr, pay: ck.pay, items: lines.map(l => ({ slug: l.slug, v: l.v, name: l.name, label: l.label, qty: l.qty, price: l.price, vat: l.vat })), totals: T, status: 'Eingegangen' };
    S.set('orders', [...S.get('orders', []), o]); S.set('lastOrder', num); saveCart([]); S.del('checkout'); mode = null; step = 'adresse'; go('bestellt');
  },
  addAdr(f) {
    const d = trimAll(data(f));
    if (!d.vorname || !d.nachname || !d.strasse || !d.ort) return err(f, t('eRequired'));
    if (!/^\d{5}$/.test(d.plz || '')) return err(f, t('eZip'));
    updateMe(u => { u.addresses = u.addresses || []; u.addresses.push({ ...d, land: 'Deutschland' }); }); toast(t('tAdr')); rerender();
  },
  async profile(f) {
    const d = trimAll(data(f));
    if (!d.vorname || !d.nachname) return err(f, t('eNames'));
    if (!mailOk(d.email)) return err(f, t('eEmail'));
    if (users().some(x => x.email.toLowerCase() === d.email.toLowerCase() && x.id !== me().id)) return err(f, t('eMailUsed'));
    const pw = d.pw; delete d.pw;
    if (d.email.toLowerCase() !== me().email.toLowerCase() && await hash(pw || '', me().email.toLowerCase()) !== me().pw) return err(f, t('eOldPw'));
    if (d.email.toLowerCase() !== me().email.toLowerCase()) { const h = await hash(pw, d.email.toLowerCase()); d.pw = h; }
    updateMe(u => Object.assign(u, d)); toast(t('tSaved')); rerender();
  },
  async password(f) {
    const d = data(f); const u = me();
    if (await hash(d.old, u.email.toLowerCase()) !== u.pw) return err(f, t('eOldPw'));
    if ((d.neu || '').length < 10) return err(f, t('eNewPw'));
    const h = await hash(d.neu, u.email.toLowerCase()); updateMe(x => { x.pw = h; }); f.reset(); toast(t('tPw'));
  },
  kontakt(f) {
    const d = trimAll(data(f));
    if (!d.name || !d.msg || !mailOk(d.email)) return err(f, t('eContact'));
    f.reset(); const e = f.querySelector('.err'); e.style.color = 'inherit'; e.textContent = t('contactDone');
  },
  withdraw(f) {
    const d = trimAll(data(f));
    if (!d.name || !d.nr || !mailOk(d.email)) return err(f, t('eWithdraw'));
    const ts = Date.now(); S.set('withdrawals', [...S.get('withdrawals', []), { ...d, at: ts }]);
    S.set('orders', S.get('orders', []).map(o => o.num === d.nr ? { ...o, status: 'Widerruf eingegangen' } : o));
    wdPrefill = '';
    f.outerHTML = `<div class="panel note ok" role="status"><h2 style="margin-top:0">${t('wdDoneH')}</h2><p>${t('wdAt', when(ts))}<br>${t('wdOrder', esc(d.nr))}<br>${t('wdGoods', d.items ? esc(d.items) : t('wdAll'))}</p><p>${t('wdMailNote', esc(d.email))}</p></div>`;
  }
};


/* ---------- Rechner (v30, 28.12.2026): Verbrauchsrechner (Statistik) und Preisrechner ----------
   Richtwerte, keine Energieberatung. Heizwärmebedarf je m² nach Gebäudezustand, Warmwasser 800 kWh je Person und Jahr,
   Pellets 4,8 kWh/kg bei 90 % Wirkungsgrad, Schüttdichte 650 kg/m³, 1 l Heizöl ≈ 10 kWh.
   Monatsanteile nach der üblichen Verteilung der Heizgradtage (VDI 2067), Warmwasser gleichmäßig. */
const CALC_BUILD = { alt: 200, teil: 140, neu: 80, kfw: 45, passiv: 15 };
const CALC_MONTH = [170, 150, 130, 80, 40, 13, 13, 13, 30, 80, 120, 160];
const PEL_KWH = 4.8, PEL_EFF = 0.9, PEL_RHO = 650;
const pelletProducts = () => AW.PRODUCTS.filter(p => p.pellets);
const bestPerKg = p => p.variants.reduce((m, v) => (v.price / v.kg < m.price / m.kg ? v : m));
const biggest = p => p.variants.reduce((m, v) => (v.kg > m.kg ? v : m));
const calcState = () => Object.assign({ area: 140, build: 'teil', ww: true, pers: 3, share: '100', brand: pelletProducts()[0]?.slug,
  prod: pelletProducts()[0]?.slug, v: null, qty: 1, ship: 'standard' }, S.get('calc', {}));
const mon = (i, f) => new Intl.DateTimeFormat(LOC(), { month: f }).format(new Date(2026, i, 15));
const nf = (n, d = 0) => n.toLocaleString(LOC(), { maximumFractionDigits: d, minimumFractionDigits: d });

function useCalc(c) {
  const area = Math.min(2000, Math.max(10, +c.area || 0)), pers = Math.min(12, Math.max(0, +c.pers || 0));
  const heat = area * (CALC_BUILD[c.build] || 140) * (+c.share || 100) / 100;
  const ww = c.ww ? pers * 800 * (+c.share === 100 ? 1 : 0) : 0;
  const need = heat + ww;
  const kg = Math.ceil(need / (PEL_KWH * PEL_EFF) / 10) * 10;
  const months = CALC_MONTH.map(m => heat * m / 999 / (PEL_KWH * PEL_EFF) + ww / 12 / (PEL_KWH * PEL_EFF));
  const costs = pelletProducts().map(p => { const v = bestPerKg(p); return { p, perKg: v.price / v.kg, year: kg * v.price / v.kg }; }).sort((a, b) => a.year - b.year);
  return { need, kg, bags: Math.ceil(kg / 15), pallets: kg / 990, vol: kg / PEL_RHO, oil: Math.round(kg * PEL_KWH / 10), months, costs };
}

function usePrice(c) {
  const p = BYSLUG[c.prod] || AW.PRODUCTS[0];
  const v = p.variants.find(x => x.id === c.v) || p.variants[0];
  const qty = Math.min(MAXQ, Math.max(1, parseInt(c.qty, 10) || 1));
  const goods = v.price * qty;
  const ship = c.ship === 'express' ? AW.SHOP.versandExpress : AW.SHOP.versandStandard;
  const total = goods + ship;
  const vat = Math.round(total * p.vat / (100 + p.vat));
  const kg = v.kg ? v.kg * qty : 0;
  return { p, v, qty, goods, ship, total, vat, kg, bags: kg ? Math.round(kg / 15) : 0, kwh: kg * PEL_KWH };
}

V.rechner = () => {
  const c = calcState();
  const opt = (val, label, cur) => `<option value="${val}"${String(cur) === String(val) ? ' selected' : ''}>${label}</option>`;
  const pp = BYSLUG[c.prod] || pelletProducts()[0];
  const prodOpts = CATIDS.map(cat => `<optgroup label="${esc(catName(cat))}">${AW.PRODUCTS.filter(p => p.cat === cat).map(p => opt(p.slug, esc(pName(p)), pp.slug)).join('')}</optgroup>`).join('');
  return { title: t('calcTitle'), html: `<div class="wrap">${crumbs(t('calcTitle'))}
  <div class="calchead"><h1>${t('calcTitle')}</h1><p>${t('calcLead')}</p></div>
  <div class="calcgrid">
    <section class="calcbox" aria-labelledby="cH1"><div class="cbtag">${t('calcTag1')}</div><h2 id="cH1">${t('statH')}</h2><p class="small">${t('statP')}</p>
      <div class="cform" data-calc="stat">
        <label>${t('cArea')}<span class="unit"><input id="c_area" type="number" inputmode="numeric" min="10" max="2000" step="5" value="${esc(String(c.area))}"><em>m²</em></span></label>
        <label>${t('cBuild')}<select id="c_build">${Object.keys(CALC_BUILD).map(k => opt(k, `${t('b_' + k)} (${CALC_BUILD[k]} kWh/m²)`, c.build)).join('')}</select></label>
        <label>${t('cShare')}<select id="c_share">${opt(100, t('sh100'), c.share)}${opt(50, t('sh50'), c.share)}${opt(25, t('sh25'), c.share)}</select></label>
        <div class="crow"><label class="chk"><input id="c_ww" type="checkbox"${c.ww ? ' checked' : ''}> ${t('cWw')}</label>
          <label>${t('cPers')}<input id="c_pers" type="number" inputmode="numeric" min="0" max="12" value="${esc(String(c.pers))}"></label></div>
        <label>${t('cBrand')}<select id="c_brand">${pelletProducts().map(p => opt(p.slug, esc(pName(p)), c.brand)).join('')}</select></label>
      </div>
      <div id="statOut" aria-live="polite"></div>
    </section>
    <section class="calcbox" id="preisrechner" aria-labelledby="cH2"><div class="cbtag">${t('calcTag2')}</div><h2 id="cH2">${t('priceH')}</h2><p class="small">${t('priceP')}</p>
      <div class="cform" data-calc="price">
        <label>${t('pProd')}<select id="p_prod">${prodOpts}</select></label>
        <label>${t('pVar')}<select id="p_var">${pp.variants.map(v => opt(v.id, `${esc(vLabel(pp, v))} · ${eur(v.price)}`, c.v || pp.variants[0].id)).join('')}</select></label>
        <label>${t('quantity')}<input id="p_qty" type="number" inputmode="numeric" min="1" max="${MAXQ}" value="${esc(String(c.qty))}"></label>
        <fieldset class="cship"><legend>${t('pShip')}</legend>
          <label class="chk"><input type="radio" name="p_ship" value="standard"${c.ship !== 'express' ? ' checked' : ''}> ${t('dvStdT')} · ${t('free')}</label>
          <label class="chk"><input type="radio" name="p_ship" value="express"${c.ship === 'express' ? ' checked' : ''}> ${t('dvExpT')} · ${eur(AW.SHOP.versandExpress)}</label></fieldset>
      </div>
      <div id="priceOut" aria-live="polite"></div>
    </section>
  </div>
  <p class="small calcnote">${t('calcNote')}</p></div>` };
};

function calcRead() {
  const g = id => document.getElementById(id);
  if (!g('c_area')) return null;
  const c = calcState();
  Object.assign(c, { area: g('c_area').value, build: g('c_build').value, share: g('c_share').value, ww: g('c_ww').checked, pers: g('c_pers').value, brand: g('c_brand').value,
    prod: g('p_prod').value, v: g('p_var').value, qty: g('p_qty').value, ship: (document.querySelector('input[name=p_ship]:checked') || {}).value || 'standard' });
  return c;
}

function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-to]').forEach(n => {
    const to = +n.dataset.to, d = +n.dataset.dec || 0, fmt = n.dataset.eur ? x => eur(Math.round(x)) : x => nf(x, d), t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 500), e = 1 - Math.pow(1 - k, 3); n.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

function calcDraw(anim) {
  const c = calcRead(); if (!c) return;
  S.set('calc', c);
  const s = useCalc(c), brand = BYSLUG[c.brand], bc = s.costs.find(x => x.p === brand) || s.costs[0];
  const big = biggest(brand), need = Math.max(1, Math.ceil(s.kg / big.kg));
  const num = (v, d = 0) => `<b data-to="${v}" data-dec="${d}">${nf(v, d)}</b>`;
  const money = v => `<b data-to="${v}" data-eur="1">${eur(Math.round(v))}</b>`;
  const mx = Math.max(...s.months), cmax = Math.max(...s.costs.map(x => x.year));
  $('#statOut').innerHTML = `<div class="kpis">
      <div class="kpi"><span>${t('kNeed')}</span>${num(Math.round(s.need))}<em>kWh / ${t('year')}</em></div>
      <div class="kpi hot"><span>${t('kPel')}</span>${num(s.kg)}<em>kg / ${t('year')}</em></div>
      <div class="kpi"><span>${t('kBags')}</span>${num(s.bags)}<em>${t('bags15')}</em></div>
      <div class="kpi"><span>${t('kPal')}</span>${num(s.pallets, 1)}<em>${t('palNote')}</em></div>
      <div class="kpi"><span>${t('kVol')}</span>${num(s.vol, 1)}<em>m³</em></div>
      <div class="kpi"><span>${t('kOil')}</span>${num(s.oil)}<em>${t('litres')}</em></div>
    </div>
    <h3>${t('mH')}</h3>
    <div class="mchart" role="img" aria-label="${esc(t('mAria'))}">${s.months.map((m, i) => `<div class="mbar" style="--h:${(m / mx * 100).toFixed(1)}%" title="${esc(mon(i, 'long'))}: ${nf(Math.round(m))} kg"><i></i><span>${esc(mon(i, 'short'))}</span></div>`).join('')}</div>
    <h3>${t('cH')}</h3>
    <ul class="cbars">${s.costs.map(x => `<li${x.p === brand ? ' class="me"' : ''}><span class="cbn">${esc(pName(x.p))}</span><span class="cbt"><i style="--w:${(x.year / cmax * 100).toFixed(1)}%"></i></span><b>${eur(Math.round(x.year))}</b><em>${eur(x.perKg)} / kg</em></li>`).join('')}</ul>
    <div class="cres"><p>${t('cRes', esc(pName(brand)), `${need} × ${esc(vLabel(brand, big))}`)}</p><p class="cbig">${money(bc.year)}<span> / ${t('year')}</span></p>
      <button class="btn" data-act="calcTake" type="button">${t('cTake')} ${ARROW}</button></div>`;
  const r = usePrice(c);
  const pv = $('#p_var'); if (pv && pv.dataset.for !== r.p.slug) { pv.dataset.for = r.p.slug; pv.innerHTML = r.p.variants.map(v => `<option value="${v.id}"${v.id === r.v.id ? ' selected' : ''}>${esc(vLabel(r.p, v))} · ${eur(v.price)}</option>`).join(''); }
  $('#priceOut').innerHTML = `<table class="ptab">
      <tr><th>${esc(pName(r.p))}<br><span class="small">${esc(vLabel(r.p, r.v))} × ${r.qty}</span></th><td>${eur(r.goods)}</td></tr>
      <tr><th>${t('shipping')} (${r.ship ? t('dvExpT') : t('dvStdT')})</th><td>${r.ship ? eur(r.ship) : t('free')}</td></tr>
      <tr class="tot"><th>${t('total')}</th><td>${money(r.total)}</td></tr>
      <tr><th class="small">${t('inclVat', r.p.vat)}</th><td class="small">${eur(r.vat)}</td></tr>
      ${r.kg ? `<tr><th class="small">${t('pKg')}</th><td class="small">${nf(r.kg)} kg · ${t('approxBags', r.bags)} · ${eur(r.goods / r.kg)} / kg</td></tr>
      <tr><th class="small">${t('pKwh')}</th><td class="small">${t('approx')} ${nf(Math.round(r.kwh))} kWh · ${nf(r.goods / r.kwh, 1)} ct / kWh</td></tr>` : ''}
    </table>
    <p class="small">${t('pNoVoucher')}</p>
    <button class="btn" data-act="calcCart" type="button">${t('addCart')}</button>`;
  if (anim) countUp($('#main'));
}

/* Belebung: Einblenden beim Scrollen, Seitenwechsel, Kopfzeile, Warenkorb-Zähler; respektiert „Bewegung reduzieren“ */
const MOTION = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let rvObs = null;
function animIn(main) {
  heroRotate(main);
  if (!MOTION) return;
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter');
  if (!('IntersectionObserver' in window)) return;
  if (!rvObs) rvObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  main.querySelectorAll('.shead, .card, .ctile, .steps li, .dcard, .hp, .cta2, .rooms a, .brands li, .calcbox, .pinfo, .banner2, .calcteaser, .collage > *').forEach(n => {
    if (n.getBoundingClientRect().top < innerHeight * 0.92) return;
    const sib = n.parentElement ? [...n.parentElement.children].indexOf(n) : 0;
    n.style.setProperty('--rd', `${Math.min(sib, 6) * 60}ms`); n.classList.add('rv'); rvObs.observe(n);
  });
}
addEventListener('scroll', () => { const h = $('header.top'); if (h) h.classList.toggle('scrolled', scrollY > 8); }, { passive: true });
const _badge = badge;
badge = function () { const before = $('#cartCount').textContent; _badge(); const n = $('#cartCount'); if (MOTION && before !== n.textContent && !n.hidden) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); } };

Object.assign(A, {
  calcTake() {
    const c = calcRead(); if (!c) return;
    const s = useCalc(c), p = BYSLUG[c.brand], big = biggest(p);
    c.prod = p.slug; c.v = big.id; c.qty = Math.min(MAXQ, Math.max(1, Math.ceil(s.kg / big.kg)));
    $('#p_prod').value = c.prod; const pv = $('#p_var'); pv.dataset.for = ''; S.set('calc', c);
    $('#p_qty').value = c.qty; calcDraw(true); $('#p_var').value = c.v; calcDraw(true);
    $('#preisrechner').scrollIntoView({ behavior: MOTION ? 'smooth' : 'auto', block: 'start' });
  },
  calcCart() {
    const r = usePrice(calcRead() || calcState());
    const cc = cart(); const l = cc.find(x => x.slug === r.p.slug && x.v === r.v.id);
    if (l) l.qty = Math.min(MAXQ, l.qty + r.qty); else cc.push({ slug: r.p.slug, v: r.v.id, qty: r.qty, price: r.v.price });
    saveCart(cc); toast(t('inCart', pName(r.p)));
  }
});
const calcEv = e => { if (e.target.closest && e.target.closest('[data-calc]')) { if (e.target.id === 'p_prod') { const pv = $('#p_var'); pv.dataset.for = ''; pv.value = ''; } calcDraw(e.type === 'change'); } };
document.addEventListener('input', calcEv);
document.addEventListener('change', calcEv);


/* v31 (28.12.2026): Belebung im Stil einer Winter-Startseite, eigener Code: Laufband oben, wechselnde Hero-Überschrift,
   Schneefall über dem Titelbild, laufender Vertrauensstreifen. Alles still bei „Bewegung reduzieren“. */
const minPelPrice = () => Math.min(...AW.PRODUCTS.filter(p => p.pellets).flatMap(p => p.variants.map(v => v.price)));
const TICK_IC = {
  ok: '<path d="M5 12.5l4.2 4.2L19 7"/>', truck: IC.truck, back: IC.back, bank: IC.bank, box: IC.box, clock: IC.clock,
  fire: '<path d="M12 3c1.5 4.5 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.8-4.8 3-6.6.6 2.4 1.8 3 3 3-1.2-3-1.2-5.4 0-8.4z"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h2M12 18h4"/>'
};
const tIco = () => '';
function buildTicker() {
  const box = $('.usp .wrap'); if (!box) return;
  const items = [...(visitActive() ? [['hl', t('tkVisit', AW.SHOP.visitPercent)]] : []), ['hl', t('tkFirst', AW.SHOP.firstOrderPercent)], ['', t('pRet')], ['hl', t('tkStd')], ['hl', t('tkExp')], ['hl', t('tkHalf', eur(minPelPrice()))], ['', t('p3t')], ['', `<a href="#rechner">${t('tkCalc')}</a>`], ['hl', t('p2t')]];
  const one = items.map(([k, s]) => `<span class="tqi${k ? ' ' + k : ''}"><span>${s}</span></span><span class="tqd" aria-hidden="true"></span>`).join('');
  box.classList.add('tqwrap');
  box.innerHTML = `<div class="tqtrack"><div class="tqset">${one}</div><div class="tqset" aria-hidden="true" inert>${one}</div></div>`;
}
const trustStrip = () => {
  const it = [['box', 'trStdT', 'trStdD'], ['clock', 'trExpT', 'trExpD'], ['back', 'trRetT', 'trRetD'], ['bank', 'trPayT', 'trPayD'], ['truck', 'trPelT', 'trPelD'], ['ok', 'trVatT', 'trVatD']];
  const one = it.map(([k, a, b]) => `<li><span><b>${t(a)}</b><small>${t(b)}</small></span></li>`).join('');
  return `<section class="trstrip" aria-label="${esc(t('trAria'))}"><div class="trtrack"><ul>${one}</ul><ul aria-hidden="true" inert>${one}</ul></div></section>`;
};
// v43 (30.12.2026): Schneefall auf Wunsch des Inhabers entfernt, Funktion wird nicht mehr aufgerufen
/* DA v45 (30.12.2026): 15 % auf Granulat sichtbar machen (Startseite, Brennstoffe, Granulat-Seiten, Warenkorb).
   Nur Anzeige, die Regel selbst steht in discountOf() und im Backend. */
const pBand = (box = false) => AW.SHOP.firstOrderPercent ? `<div class="pband${box ? ' box' : ''}"><div class="${box ? 'pbin' : 'wrap pbin'}"><b class="pbpct">−${AW.SHOP.firstOrderPercent} %</b><span><b>${t('pbandT')}</b> ${t('pbandS', AW.SHOP.firstOrderPalletKg || 900)}</span></div></div>` : '';
const snowLayer = () => MOTION ? `<div class="snow" aria-hidden="true">${Array.from({ length: 42 }, (_, i) => {
  const x = (i * 37.7) % 100, sz = 2 + (i * 7) % 5, d = 9 + (i % 7) * 1.6, dl = -((i * 1.37) % d), dr = ((i % 5) - 2) * 18, o = 0.45 + (i % 4) * 0.13;
  return `<i style="--x:${x.toFixed(1)}%;--s:${sz}px;--d:${d.toFixed(1)}s;--dl:${dl.toFixed(1)}s;--dr:${dr}px;--o:${o.toFixed(2)}"></i>`;
}).join('')}</div>` : '';
let rotT = null;
function heroRotate(main) {
  clearInterval(rotT); rotT = null;
  const w = main.querySelector('.hrot .rw'); if (!w || !MOTION) return;
  const ph = [t('heroH'), t('rot1'), t('rot2'), t('rot3')]; let i = 0;
  rotT = setInterval(() => {
    if (!document.body.contains(w)) { clearInterval(rotT); return; }
    w.classList.add('out');
    setTimeout(() => { i = (i + 1) % ph.length; w.textContent = ph[i]; w.classList.remove('out'); w.classList.add('in'); setTimeout(() => w.classList.remove('in'), 600); }, 380);
  }, 3600);
}

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) { if (b.tagName === 'BUTTON') e.preventDefault(); A[b.dataset.act](b, e); } });
document.addEventListener('submit', e => { const f = e.target; const k = f.dataset.form; const h = API && SF[k] ? SF[k] : F[k]; if (k && h) { e.preventDefault(); h(f); } });
$('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').focus(); });
$('#menuBtn').addEventListener('click', () => { const n = $('nav.cats'); const o = n.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); });
$('#langSel').addEventListener('change', e => setLang(e.target.value));
addEventListener('hashchange', () => { if (!PATHS) return route(); const id = hashRoute(); if (isRoute(id)) go(id, true); });
addEventListener('popstate', () => { if (PATHS) route(); });
/* Pfad-Modus: interne Links ohne Neuladen öffnen (Strg/Cmd-Klick und neue Tabs bleiben normal) */
document.addEventListener('click', e => {
  if (!PATHS || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]'); if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const raw = a.getAttribute('href');
  let id = null;
  if (raw.startsWith('#')) { id = raw.slice(1); if (!isRoute(id)) return; }
  else { const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.hash) return; const f = AW.seo.fromPath(u.pathname); if (!isRoute(f.route)) return; if (f.lang !== LANG) return; id = f.route; }
  e.preventDefault(); go(id);
});
setInterval(() => document.querySelectorAll('[data-countdown]').forEach(n => { const ts = +n.dataset.countdown; if (Date.now() > ts) rerender(); else n.textContent = left(ts); }), 30000);

/* Eingaben bei einer neuen Version der Vorschau wiederherstellen (ohne Passwörter) */
const hot = window.claude?.hot;
hot?.snapshot(() => ({ h: curRoute(), f: [...document.querySelectorAll('#main input[id],#main textarea[id],#main select[id]')].filter(i => i.type !== 'password').map(i => [i.id, /checkbox|radio/.test(i.type) ? i.checked : i.value]) }));
async function boot() {
  if (!API) return;
  $('#demoBar').hidden = true;
  $('#main').setAttribute('aria-busy', 'true');
  await Promise.all([refreshCatalog(), api('GET', '/auth/me').then(r => { SV.me = r.body.me || null; })]);
  const qp = new URLSearchParams(location.search);
  if (qp.get('verify')) { const r = await api('POST', '/auth/verify', { token: qp.get('verify') }); const x = await api('GET', '/auth/me'); SV.me = x.body.me || null; history.replaceState(null, '', PATHS ? href('konto') : location.pathname + '#konto'); setTimeout(() => toast(r.status === 200 ? t('tVerified') : t('eToken')), 300); }
  if (qp.get('review')) { SV.reviewToken = qp.get('review'); history.replaceState(null, '', PATHS ? href('bewerten') : location.pathname + '#bewerten'); }
  if (qp.get('reset')) { SV.resetToken = qp.get('reset'); history.replaceState(null, '', PATHS ? href('passwort-neu') : location.pathname + '#passwort-neu'); }
  $('#main').removeAttribute('aria-busy');
}
const start = async d => {
  const was = d && d.h ? String(d.h).replace(/^#/, '') : '';
  if (was && was !== curRoute() && isRoute(was)) history.replaceState(null, '', href(was));
  if (PATHS) { const id = hashRoute(); if (isRoute(id)) history.replaceState(null, '', href(id)); }  // alte #-Links weiterleiten
  staticTexts();
  await boot();
  route();
  (d && d.f || []).forEach(([id, val]) => { const i = document.getElementById(id); if (i) { if (typeof val === 'boolean') i.checked = val; else i.value = val; } });
};
/* DA v45 (30.12.2026): Willkommensrabatt in der Kopfzeile mit sekundengenauem Countdown, verschwindet nach Ablauf;
   Schalter Hell/Dunkel, Wahl wird gespeichert (theme.js setzt sie schon vor dem ersten Zeichnen). */
function hms(ms) { const x = Math.max(0, Math.floor(ms / 1000)), two = n => String(n).padStart(2, '0'); return `${two(Math.floor(x / 3600))}:${two(Math.floor(x / 60) % 60)}:${two(x % 60)}`; }
function hdrDeal() {
  const box = $('#hdeal'); if (!box) return;
  const on = visitActive(); box.hidden = !on;
  if (!on) { box.innerHTML = ''; delete box.dataset.end; return; }
  const end = visitEnds();
  if (box.dataset.end !== String(end) || box.dataset.lang !== LANG) {
    box.dataset.end = end; box.dataset.lang = LANG;
    box.innerHTML = `<div class="wrap hdin"><span class="hdtxt"><b>${t('dealH', AW.SHOP.visitPercent)}</b> <span>${t('dealS')}</span></span><span class="hdclock" role="timer" aria-label="${esc(t('dealLeft'))}">${hms(end - Date.now())}</span></div>`;
  } else box.querySelector('.hdclock').textContent = hms(end - Date.now());
}
setInterval(() => { const b = $('#hdeal'); if (!b) return; if (!b.hidden && !visitActive()) { hdrDeal(); rerender(); } else if (!b.hidden) hdrDeal(); }, 1000);
function isDark() { return document.documentElement.dataset.theme === 'dark'; }
function themeLabel() { const b = $('#themeBtn'); if (!b) return; const d = isDark(); b.setAttribute('aria-pressed', d); b.setAttribute('aria-label', t(d ? 'themeLight' : 'themeDark')); b.title = t(d ? 'themeLight' : 'themeDark'); }
function setTheme(d) {
  const r = document.documentElement; if (d) r.dataset.theme = 'dark'; else delete r.dataset.theme;
  try { localStorage.setItem('aw_theme', d ? 'dark' : 'light'); } catch (e) {}
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = d ? '#15171c' : '#fffdf9';
  themeLabel();
}
if ($('#themeBtn')) $('#themeBtn').addEventListener('click', () => setTheme(!isDark()));
hdrDeal(); themeLabel();
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
