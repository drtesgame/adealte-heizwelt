/* Adressen und Suchmaschinen-Angaben je Seite. Läuft im Browser und auf dem Server (backend/src/seo.js),
   damit Titel, Beschreibung, kanonische Adresse, Sprachversionen und Produktdaten überall gleich sind.
   Adressen: Deutsch ohne Präfix (/produkt/dreo-atom-316), die anderen Sprachen mit /fr, /en, /es davor. */
window.AW = window.AW || {};
(function () {
  const LANGS = ['de', 'fr', 'en', 'es'];
  const SITE = 'Adealte Heizwelt';
  const PAGES = ['rechner', 'kontakt', 'warenkorb', 'kasse', 'bestellt', 'konto', 'passwort-vergessen', 'passwort-neu', 'vertrag-widerrufen', 'bewerten'];
  const INDEXABLE = ['rechner', 'kontakt'];  // dazu Start, Kategorien, Produkte und Rechtstexte
  const li = l => Math.max(0, LANGS.indexOf(l));
  const pick = (v, l) => Array.isArray(v) ? (v[li(l)] ?? v[0]) : v;
  const I = (k, l) => pick((AW.I || {})[k] || k, l);
  const TX = (k, l, fb) => (AW.TX && AW.TX[k]) ? pick(AW.TX[k], l) : fb;
  const LOC = { de: 'de-DE', fr: 'fr-FR', en: 'en-IE', es: 'es-ES' };
  const OGLOC = { de: 'de_DE', fr: 'fr_FR', en: 'en_IE', es: 'es_ES' };
  const eur = (c, l) => (c / 100).toLocaleString(LOC[l] || 'de-DE', { style: 'currency', currency: 'EUR' });
  const prod = s => (AW.PRODUCTS || []).find(p => p.slug === s);
  const cat = c => (AW.CATS || []).some(x => x.id === c);

  /* Texte nur für Suchmaschinen (Titel und Beschreibung) */
  const T = {
    homeT: ['Heizgeräte, Heizdecken und Holzpellets online kaufen', 'Appareils de chauffage, couvertures chauffantes et granulés de bois en ligne', 'Heaters, heated blankets and wood pellets online', 'Calefactores, mantas eléctricas y pellets de madera online'],
    homeD: ['Heizdecken, Heizlüfter, Infrarotheizung, Ölradiator, Luftentfeuchter und Holzpellets auf der Palette. Alle Preise inklusive Mehrwertsteuer, Standardversand kostenlos.', 'Couvertures chauffantes, radiateurs soufflants, panneau infrarouge, radiateur à bain d\'huile, déshumidificateur et granulés de bois en palette. Prix TTC, livraison standard gratuite.', 'Heated blankets, fan heaters, infrared heater, oil-filled radiator, dehumidifier and wood pellets by the pallet. All prices include VAT, free standard delivery.', 'Mantas eléctricas, calefactores, panel de infrarrojos, radiador de aceite, deshumidificador y pellets de madera en palé. Precios con IVA, envío estándar gratis.'],
    catD: ['{0} Alle Preise inklusive Mehrwertsteuer, Standardversand kostenlos.', '{0} Prix TTC, livraison standard gratuite.', '{0} All prices include VAT, free standard delivery.', '{0} Precios con IVA, envío estándar gratis.'],
    prodT: ['{0} kaufen', '{0} : {1}', '{0}: {1}', '{0}: {1}'],
    priceD: ['{0} inkl. MwSt., Standardversand kostenlos.', '{0} TTC, livraison standard gratuite.', '{0} incl. VAT, free standard delivery.', '{0} con IVA, envío estándar gratis.'],
    from: ['Ab {0}', 'À partir de {0}', 'From {0}', 'Desde {0}'],
    calcD: ['Wie viele Holzpellets brauchst du im Jahr, und was kosten sie? Verbrauch und Preis je Palette oder halber Palette berechnen.', 'Combien de granulés de bois vous faut-il par an, et à quel prix ? Calculez la consommation et le prix par palette ou demi-palette.', 'How many wood pellets do you need per year, and what do they cost? Work out consumption and the price per pallet or half pallet.', '¿Cuántos pellets de madera necesitas al año y cuánto cuestan? Calcula el consumo y el precio por palé o medio palé.'],
    contactD: ['So erreichst du Adealte Heizwelt: E-Mail und Anschrift für Fragen zu Bestellung, Lieferung und Produkten.', 'Contacter Adealte Heizwelt : e-mail et adresse pour vos questions sur une commande, la livraison ou les produits.', 'How to reach Adealte Heizwelt: email and address for questions about orders, delivery and products.', 'Cómo contactar con Adealte Heizwelt: correo y dirección para dudas sobre pedidos, envíos y productos.'],
    legalD: ['{0} von Adealte Heizwelt.', '{0} d\'Adealte Heizwelt.', '{0} of Adealte Heizwelt.', '{0} de Adealte Heizwelt.']
  };
  const tt = (k, l, ...a) => pick(T[k], l).replace(/\{(\d)\}/g, (m, i) => a[i] ?? '');
  const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const c = s.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[,;:]$/, '') + ' …'; };

  /* Seiten-Kennung (wie früher hinter dem #) <-> Adresse */
  function toPath(r, l) {
    const pre = l && l !== 'de' ? '/' + l : '';
    let p;
    if (!r || r === 'start') p = '/';
    else if (r.startsWith('produkt-')) p = '/produkt/' + r.slice(8);
    else if (r.startsWith('kategorie-')) p = '/kategorie/' + r.slice(10);
    else p = '/' + r;
    return pre + p;
  }
  function fromPath(path) {
    let p = String(path || '/').split(/[?#]/)[0];
    try { p = decodeURIComponent(p); } catch (e) {}
    p = p.replace(/\/{2,}/g, '/');
    let lang = 'de';
    const m = p.match(/^\/(fr|en|es)(\/|$)/);
    if (m) { lang = m[1]; p = p.slice(3) || '/'; }
    if (p.length > 1) p = p.replace(/\/$/, '');
    let route;
    if (p === '/' || p === '' || p === '/index.html') route = 'start';
    else if (/^\/produkt\/[a-z0-9-]+$/.test(p)) route = 'produkt-' + p.slice(9);
    else if (/^\/kategorie\/[a-z0-9-]+$/.test(p)) route = 'kategorie-' + p.slice(11);
    else if (/^\/[a-z0-9-]+$/.test(p)) route = p.slice(1);
    else route = '';
    return { lang, route };
  }
  const legalIds = () => AW.LEGAL_IDS || [];
  function known(r) {
    if (r === 'start' || r === 'sortiment') return true;
    if (r.startsWith('produkt-')) return !!prod(r.slice(8));
    if (r.startsWith('kategorie-')) return cat(r.slice(10));
    return legalIds().includes(r) || PAGES.includes(r);
  }
  /* Darf in den Index: Start, Kategorien, Produkte, Rechner, Kontakt, Rechtstexte. Konto, Warenkorb, Kasse nie. */
  const indexable = r => known(r) && (r === 'start' || r.startsWith('produkt-') || r.startsWith('kategorie-') || INDEXABLE.includes(r) || legalIds().includes(r));

  const abs = (origin, p) => (origin || '') + p;
  const photos = p => { const out = []; (p.variants || []).forEach(v => (v.photos || []).forEach(f => out.push(`img/${p.slug}/${f}`))); (p.photos || []).forEach(f => out.push(`img/${p.slug}/${f}`)); return [...new Set(out)]; };
  const vName = (p, v, l) => v.kg ? `${v.kg.toLocaleString(LOC[l])} kg` : TX('v_' + v.label, l, v.label);
  const minPrice = p => Math.min(...p.variants.map(v => v.price));
  const priceText = (p, l) => { const many = p.from || new Set(p.variants.map(v => v.price)).size > 1; const e = eur(minPrice(p), l); return many ? tt('from', l, e) : e; };

  function productLd(p, l, origin) {
    const url = abs(origin, toPath('produkt-' + p.slug, l));
    const org = { '@type': 'Organization', name: SITE };
    const offer = v => ({
      '@type': 'Offer', url, sku: `${p.slug}-${v.id}`, name: vName(p, v, l),
      price: (v.price / 100).toFixed(2), priceCurrency: 'EUR',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: (v.price / 100).toFixed(2), priceCurrency: 'EUR', valueAddedTaxIncluded: true },
      availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', seller: org
    });
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name: pick(p.name, l),
      description: cut(pick(p.desc, l), 500), image: photos(p).slice(0, 8).map(f => abs(origin, '/' + f)),
      sku: p.slug, category: TX('kind_' + p.kind, l, p.kind), url
    };
    if (p.brand) ld.brand = { '@type': 'Brand', name: p.brand };
    if (p.model) ld.model = p.model;
    ld.offers = p.variants.length > 1 ? p.variants.map(offer) : offer(p.variants[0]);
    if (!ld.image.length) delete ld.image;
    return ld;
  }
  function crumbsLd(items, origin) {
    return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(origin, path) })) };
  }

  /* Alles für den <head> einer Seite. fallback: Titel der Ansicht, wenn die Seite keinen eigenen hat. */
  function head(r, l, origin, fallback) {
    l = LANGS.includes(l) ? l : 'de';
    r = r || 'start';
    const ok = known(r);
    const out = { lang: l, route: r, status: ok ? 200 : 404, index: ok && indexable(r), jsonld: [], ogType: 'website', image: null };
    const home = [I('home', l), toPath('start', l)];
    let title, desc;
    if (!ok) { title = I('nfTitle', l); desc = tt('homeD', l); }
    else if (r === 'start' || r === 'sortiment') {
      title = `${SITE}: ${tt('homeT', l)}`; desc = tt('homeD', l);
      out.jsonld.push({ '@context': 'https://schema.org', '@type': 'OnlineStore', name: SITE, url: abs(origin, toPath('start', l)), logo: abs(origin, '/img/brand/logo-heizwelt.png'), ...(AW.OWNER && AW.OWNER.mail ? { email: AW.OWNER.mail } : {}) });
      out.jsonld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE, url: abs(origin, toPath('start', l)), inLanguage: LOC[l] });
      out.image = '/img/cover/holzofen.webp';
    } else if (r.startsWith('kategorie-')) {
      const c = r.slice(10), name = TX('cat_' + c, l, c);
      title = `${name} | ${SITE}`; desc = tt('catD', l, TX('intro_' + c, l, ''));
      out.jsonld.push(crumbsLd([home, [name, toPath(r, l)]], origin));
      const p0 = (AW.PRODUCTS || []).find(p => p.cat === c && photos(p).length); if (p0) out.image = '/' + photos(p0)[0];
    } else if (r.startsWith('produkt-')) {
      const p = prod(r.slice(8)), name = pick(p.name, l), kind = TX('kind_' + p.kind, l, p.kind);
      title = `${tt('prodT', l, name, kind)} | ${SITE}`;
      desc = `${cut(pick(p.desc, l), 105)} ${tt('priceD', l, priceText(p, l))}`;
      out.ogType = 'product';
      out.jsonld.push(productLd(p, l, origin));
      out.jsonld.push(crumbsLd([home, [TX('cat_' + p.cat, l, p.cat), toPath('kategorie-' + p.cat, l)], [name, toPath(r, l)]], origin));
      const f = photos(p)[0]; if (f) out.image = '/' + f;
      out.price = { amount: (minPrice(p) / 100).toFixed(2), currency: 'EUR' };
    } else if (legalIds().includes(r)) {
      const L = AW.legal ? AW.legal(l)[r] : null; const lt = L ? L.title : r;
      title = `${lt} | ${SITE}`; desc = tt('legalD', l, lt);
    } else if (r === 'rechner') { title = `${I('calcTitle', l)} | ${SITE}`; desc = tt('calcD', l); }
    else if (r === 'kontakt') { title = `${I('contactH', l)} | ${SITE}`; desc = tt('contactD', l); }
    else {
      const k = { warenkorb: 'cart', kasse: 'checkout', konto: 'account', bestellt: 'thanks', 'passwort-vergessen': 'forgotH', 'passwort-neu': 'newPwH', 'vertrag-widerrufen': 'fWithdraw', bewerten: 'revFormH' }[r];
      title = `${fallback || I(k, l)} | ${SITE}`; desc = tt('homeD', l);
    }
    out.title = title; out.description = cut(desc, 165);
    const canonRoute = r === 'sortiment' ? 'start' : r;
    out.path = toPath(r, l);
    out.canonical = ok ? abs(origin, toPath(canonRoute, l)) : null;
    out.alternates = ok && out.index ? LANGS.map(x => ({ lang: x, href: abs(origin, toPath(canonRoute, x)) })).concat([{ lang: 'x-default', href: abs(origin, toPath(canonRoute, 'de')) }]) : [];
    out.robots = out.index ? 'index, follow' : 'noindex, follow';
    out.ogLocale = OGLOC[l];
    return out;
  }

  /* Alle Adressen, die in die Sitemap gehören */
  function routes() {
    return ['start', ...(AW.CATS || []).map(c => 'kategorie-' + c.id), ...(AW.PRODUCTS || []).map(p => 'produkt-' + p.slug), ...INDEXABLE, ...legalIds()];
  }
  function sitemap(origin) {
    const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const urls = [];
    routes().forEach(r => LANGS.forEach(l => {
      const alt = LANGS.map(a => `    <xhtml:link rel="alternate" hreflang="${a}" href="${x(abs(origin, toPath(r, a)))}"/>`).join('\n') + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${x(abs(origin, toPath(r, 'de')))}"/>`;
      urls.push(`  <url>\n    <loc>${x(abs(origin, toPath(r, l)))}</loc>\n${alt}\n  </url>`);
    }));
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  }
  function robots(origin, allow) {
    if (!allow) return 'User-agent: *\nDisallow: /\n';
    const priv = ['/api/', '/admin', '/warenkorb', '/kasse', '/konto', '/bestellt', '/passwort-vergessen', '/passwort-neu'];
    const lines = ['User-agent: *', ...priv.map(p => 'Disallow: ' + p), ...['fr', 'en', 'es'].flatMap(l => priv.filter(p => !/^\/(api|admin)/.test(p)).map(p => `Disallow: /${l}${p}`)), 'Allow: /', '', `Sitemap: ${origin}/sitemap.xml`];
    return lines.join('\n') + '\n';
  }

  AW.seo = { LANGS, toPath, fromPath, known, indexable, head, routes, sitemap, robots, photos };
})();
