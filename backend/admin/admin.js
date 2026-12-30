/* Back-office Adealte Heizwelt (C7) : tableau de bord, clients, paniers, conversations, commandes, statuts, export, prix, frais de port, rétractations, messages, journal. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const dt = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Berlin', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const intro = t => `<p class="intro">${t}</p>`;
const STATUS = { eingegangen: 'Reçue', bestaetigt: 'Confirmée', versendet: 'Expédiée', geliefert: 'Livrée', storniert: 'Annulée', erstattet: 'Remboursée', widerrufen: 'Rétractée' };
let csrf = null, tab = 'dash', filter = '', quick = 'all', openConv = null;
async function api(method, path, body) {
  if (DEMO) return DEMO(method, path, body);
  if (method !== 'GET' && !csrf) csrf = (await api('GET', '/csrf')).body.token;
  const r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let b = {}; try { b = await r.json(); } catch (e) {}
  return { status: r.status, body: b };
}
const app = $('#app');
/* ---------- Tableau de bord : période, graphiques, provenance ---------- */
const DEMO = window.AW_ADMIN_DEMO || null; // seulement pour l'aperçu avec données de démonstration
const PERIODS = { today: "Aujourd'hui", d7: '7 derniers jours', d30: '30 derniers jours', custom: 'Choisir les dates' };
let per = 'd7', custom = null, search = '';
const num = n => Number(n || 0).toLocaleString('fr-FR');
const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const fmtDay = s => new Date(s + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
function period() {
  const to = ymd(new Date());
  if (per === 'today') return { from: to, to };
  if (per === 'custom' && custom && custom.from && custom.to) return custom.from <= custom.to ? custom : { from: custom.to, to: custom.from };
  const n = per === 'd30' ? 29 : 6;
  return { from: ymd(new Date(Date.now() - n * 864e5)), to };
}
const country = c => { if (!c) return 'Inconnu'; try { return new Intl.DisplayNames(['fr'], { type: 'region' }).of(c) || c; } catch (e) { return c; } };
function geoTable(rows, unit) {
  if (!rows.length) return '<p class="small">Pas encore de données sur la période.</p>';
  const max = Math.max(...rows.map(r => r.n));
  return `<table><tr><th>Pays</th><th>Région</th><th>${unit}</th></tr>${rows.map(r => `<tr><td>${esc(country(r.country))}</td><td>${esc(decodeURIComponent(r.region || '') || '–')}</td>
    <td style="min-width:120px">${num(r.n)}<div class="bar" style="width:${Math.max(4, Math.round(r.n / max * 100))}%"></div></td></tr>`).join('')}</table>`;
}
/* Barres verticales par jour, une couleur par série (3 au plus), info-bulle au survol */
function bars(days, series) {
  const narrow = innerWidth < 600; // téléphone : moins de largeur, textes lisibles
  const W = narrow ? 380 : 720, H = narrow ? 200 : 220, L = 34, B = 26, T = 10;
  const max = Math.max(1, ...series.flatMap(s => s.values));
  const step = niceStep(max); const top = Math.ceil(max / step) * step;
  const cw = (W - L - 4) / days.length, gap = Math.min(6, cw * 0.2), bw = Math.max(2, (cw - gap) / series.length - 2);
  const y = v => T + (H - T - B) * (1 - v / top);
  let g = '';
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#e7ddcf"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#5d5850">${num(v)}</text>`;
  const every = Math.ceil(days.length / (narrow ? 4 : 8));
  days.forEach((d, i) => {
    const x0 = L + i * cw + gap / 2;
    series.forEach((s, j) => {
      const v = s.values[i], x = x0 + j * (bw + 2), h = Math.max(0, y(0) - y(v));
      const tip = `${fmtDay(d)} · ${s.name} : ${num(v)}`;
      g += `<rect x="${x}" y="${y(0) - h}" width="${bw}" height="${h}" rx="${Math.min(4, bw / 2)}" fill="${s.color}"><title>${esc(tip)}</title></rect>`;
      g += `<rect x="${x - 1}" y="${T}" width="${bw + 2}" height="${H - T - B}" fill="transparent" data-tip="${esc(tip)}"/>`;
    });
    if (i % every === 0) g += `<text x="${x0 + (cw - gap) / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#5d5850">${esc(fmtDay(d))}</text>`;
  });
  const legend = series.length > 1 ? `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
  return `${legend}<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.name).join(', '))} par jour">${g}</svg><div class="tip" hidden></div></div>`;
}
function niceStep(max) { const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 5, 10].map(m => m * p).find(s => s >= raw) || p * 10; }
function wireTips(root) {
  root.querySelectorAll('.chart').forEach(c => {
    const tip = c.querySelector('.tip');
    c.addEventListener('pointermove', e => {
      const t = e.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; }
      const r = c.getBoundingClientRect(); tip.textContent = t.dataset.tip; tip.hidden = false;
      tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px';
    });
    c.addEventListener('pointerleave', () => { tip.hidden = true; });
  });
}

/* ---------- Fiche client ---------- */
async function customerCard(email) {
  const box = $('#card'); if (!box) return;
  box.innerHTML = '<p>Chargement …</p>';
  const r = await api('GET', '/admin/customers/detail?email=' + encodeURIComponent(email));
  if (r.status === 401) return login();
  if (r.status !== 200) { box.innerHTML = '<p class="err">Fiche introuvable.</p>'; return; }
  const d = r.body, a = d.account;
  box.innerHTML = `<div class="panel" id="cardp" tabindex="-1"><h2 style="margin-top:0">${esc(a ? a.first_name + ' ' + a.last_name : (d.orders[0] ? d.orders[0].adr.vorname + ' ' + d.orders[0].adr.nachname : d.email))}</h2>
    <p>${esc(d.email)}${a ? ` · compte depuis ${dt(a.created_at)} · ${a.email_verified_at ? 'e-mail confirmé' : 'e-mail non confirmé'} · langue ${esc(a.lang)}` : ' · sans compte (invité)'}${d.optout ? ' · <span class="pill">désinscrit des relances</span>' : ''}</p>
    ${d.addresses.length ? `<h3>Adresses</h3><ul>${d.addresses.map(x => `<li>${esc(x.first_name)} ${esc(x.last_name)}, ${esc(x.street)}, ${esc(x.zip)} ${esc(x.city)}${x.phone ? ' · tél. ' + esc(x.phone) : ''}</li>`).join('')}</ul>` : ''}
    <h3>Commandes (${d.orders.length})</h3>${d.orders.map(o => `<details class="panel"><summary><b>${esc(o.num)}</b> · ${dt(o.date)} · ${eur(o.totals.total)} · ${STATUS[o.status] || esc(o.status)}</summary>
      <p>${esc(o.adr.strasse)}, ${esc(o.adr.plz)} ${esc(o.adr.ort)}${o.adr.telefon ? ' · tél. ' + esc(o.adr.telefon) : ''}</p>
      <ul>${o.items.map(i => `<li>${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''} · ${eur(i.price * i.qty)}</li>`).join('')}</ul></details>`).join('') || '<p class="small">Aucune commande.</p>'}
    ${d.carts.length ? `<h3>Paniers enregistrés à la caisse</h3>${d.carts.map(c => `<p class="small">${dt(c.updated_at)} · ${c.ordered_at ? 'commandé' : 'sans commande'} · ${eur(c.total_cents)} · ${c.consent ? 'accord pour une relance' : 'pas d\'accord pour une relance'}</p>
      <ul>${(c.items || []).map(i => `<li>${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''}</li>`).join('')}</ul>`).join('')}` : ''}
    <p class="small">Consultation notée dans le journal. Pas de démarchage par téléphone ou SMS sans accord exprès du client.</p></div>`;
  $('#cardp').focus(); $('#cardp').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Conversations ---------- */
const SHIP_TPL = [
  ['Date de livraison', 'Hallo, deine Lieferung ist für den TT.MM.JJJJ geplant, zwischen HH und HH Uhr. Bei Paletten rufen wir dich vorher an.'],
  ['Expédié', 'Hallo, deine Bestellung ist heute losgefahren. Wir liefern mit unserem eigenen Lieferdienst; Ankunft voraussichtlich am TT.MM.JJJJ.'],
  ['Virement reçu', 'Hallo, deine Überweisung ist auf unserem Konto eingegangen. Danke! Wir bereiten die Lieferung vor.'],
  ['Virement pas encore reçu', 'Hallo, danke für den Beleg. Die Überweisung ist bei uns noch nicht eingegangen; das kann 1 bis 2 Werktage dauern. Wir melden uns, sobald das Geld da ist.']
];
async function conversation(numr) {
  const box = $('#conv'); if (!box) return;
  const r = await api('GET', '/admin/conversations/' + encodeURIComponent(numr)); if (r.status === 401) return login();
  if (r.status !== 200) { box.innerHTML = '<p class="err">Conversation introuvable.</p>'; return; }
  const o = r.body.order;
  box.innerHTML = `<div class="panel" id="convp" tabindex="-1"><h2 style="margin-top:0">Commande ${esc(o.num)} · ${esc(o.name)}</h2>
    <p class="small">${esc(o.email)} · ${STATUS[o.status] || esc(o.status)} · ${o.payment === 'bezahlt' ? 'payée' : 'virement attendu'} · ${eur(o.total)} · livraison ${o.ship === 'express' ? 'express' : 'standard'}</p>
    ${r.body.messages.map(m => `<div class="panel" style="${m.from === 'admin' ? 'background:var(--soft);margin-left:24px' : ''}"><p class="small"><b>${m.from === 'admin' ? 'Toi' : 'Client'}</b> · ${dt(m.date)}</p>
      ${m.body ? `<p style="white-space:pre-wrap;margin:4px 0">${esc(m.body)}</p>` : ''}
      ${m.file ? `<p><a class="btn" href="/api/admin/attachments/${m.file.id}">Ouvrir ${esc(m.file.name)}</a> <span class="small">${Math.max(1, Math.round(m.file.size / 1024))} Ko</span></p>
        <p class="small err">Une pièce jointe ne prouve pas le paiement : marquez la commande payée seulement quand l'argent est sur votre compte bancaire.</p>` : ''}</div>`).join('') || '<p>Aucun message.</p>'}
    <form id="rf"><label for="rb">Ta réponse (le client la reçoit aussi par e-mail). Les boutons remplissent un modèle en allemand, à compléter.</label>
      <div class="row" style="margin-bottom:8px">${SHIP_TPL.map(([n], i) => `<button type="button" class="ghost2" data-tpl="${i}">${esc(n)}</button>`).join('')}</div>
      <textarea id="rb" rows="4" maxlength="2000" style="width:100%;font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:10px"></textarea>
      <p><button type="submit">Envoyer</button> <span class="small" id="rm" role="status"></span></p></form></div>`;
  box.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => { $('#rb').value = SHIP_TPL[+b.dataset.tpl][1]; $('#rb').focus(); });
  $('#rf').onsubmit = async e => {
    e.preventDefault(); const body = $('#rb').value.trim(); if (!body) return;
    const r2 = await api('POST', '/admin/conversations/' + encodeURIComponent(o.num), { body });
    if (r2.status === 201) conversation(o.num); else $('#rm').textContent = 'Erreur.';
  };
  $('#convp').focus();
}


function login() {
  $('#logout').hidden = true;
  app.innerHTML = `<form class="panel" id="lf" style="max-width:420px"><h1>Connexion</h1><p class="small">Espace réservé au gérant de la boutique.</p>
    <label for="e">E-mail</label><input id="e" type="email" required style="width:100%"><label for="p">Mot de passe</label><input id="p" type="password" required style="width:100%">
    <p><button type="submit">Se connecter</button></p><p class="err" id="m" role="alert"></p></form>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const r = await api('POST', '/admin/login', { email: $('#e').value, pw: $('#p').value });
    if (r.status === 200) main(); else $('#m').textContent = r.status === 429 ? 'Trop d\'essais. Réessaie dans 15 minutes.' : 'E-mail ou mot de passe incorrect.';
  };
}

const TABS = { dash: 'Accueil', orders: 'Commandes', conv: 'Messages des clients', customers: 'Clients', carts: 'Paniers abandonnés', products: 'Prix', settings: 'Livraison', withdrawals: 'Rétractations', messages: 'Formulaire de contact', log: 'Historique des accès' };
async function main() {
  $('#logout').hidden = false;
  const cv = await api('GET', '/admin/conversations'); if (cv.status === 401) return login();
  const unread = cv.body.unread || 0;
  const nav = `<nav>${Object.entries(TABS).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}${k === 'conv' && unread ? ` <span class="pill ok" aria-label="${unread} non lu(s)">${unread}</span>` : ''}</button>`).join('')}</nav>`;
  app.innerHTML = nav + '<div id="view"><p>Chargement …</p></div>';
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; main(); });
  const v = $('#view');
  if (tab === 'dash') {
    const p = period();
    const r = await api('GET', `/admin/stats?from=${p.from}&to=${p.to}`); if (r.status === 401) return login();
    const d = r.body;
    if (r.status !== 200) { v.innerHTML = '<p class="err">Période invalide.</p>'; return; }
    const T = d.totals, R = d.rates;
        const kpi = (n, l) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`;
    const td = (await api('GET', '/admin/todo')).body || {};
    const TODO = [[td.messages, 'message(s) de clients pas encore lu(s)', 'conv'], [td.toPay, 'commande(s) en attente de virement : regarde ton compte bancaire', 'orders', 'pay'],
      [td.toShip, 'commande(s) payée(s) à préparer et expédier', 'orders', 'ship'], [td.withdrawals, 'rétractation(s) à traiter', 'withdrawals'],
      [td.contact, 'message(s) du formulaire de contact à traiter', 'messages'], [td.carts, 'panier(s) abandonné(s) dont le client accepte un rappel', 'carts']].filter(x => x[0] > 0);
    const per100 = (a, b) => (b ? Math.round(a / b * 100) : 0);
    v.innerHTML = `<div class="panel"><h2 style="margin-top:0">À faire</h2>${TODO.length ? `<ul class="todo">${TODO.map(([n, l, t, qk]) => `<li><span><b>${num(n)}</b> ${l}</span> <button class="ghost2" data-go="${t}" data-q="${qk || ''}">Ouvrir</button></li>`).join('')}</ul>` : '<p>Rien à faire pour l\'instant.</p>'}</div>
      <h2>Chiffres de la boutique</h2>
      <div class="row" style="margin-bottom:12px" role="group" aria-label="Période">
        ${Object.entries(PERIODS).map(([k, n]) => `<button class="${per === k ? '' : 'ghost2'}" data-per="${k}" aria-pressed="${per === k}">${n}</button>`).join('')}
        ${per === 'custom' ? `<label for="pf" style="margin:0">Du</label><input type="date" id="pf" value="${p.from}"><label for="pt" style="margin:0">au</label><input type="date" id="pt" value="${p.to}"><button id="pgo">Afficher</button>` : ''}
        <span class="small">${fmtDay(p.from)}${p.from !== p.to ? ' – ' + fmtDay(p.to) : ''}</span></div>
      <p class="intro">Sur cette période, sur 100 visiteurs, ${per100(T.checkouts, T.visitors)} sont arrivés à la caisse et ${per100(T.orders, T.visitors)} ont passé commande. Sur 10 commandes, ${Math.round(per100(T.paid, T.orders) / 10)} ont été payées.</p>
      <div class="kpis">
        ${kpi(num(T.visitors), 'visiteurs (une personne compte une fois par jour)')}${kpi(num(T.views), 'pages ouvertes au total')}${kpi(num(T.checkouts), 'visiteurs arrivés à la caisse')}
        ${kpi(num(T.orders), 'commandes passées, ' + eur(T.ordersCents))}${kpi(num(T.paid), 'virements reçus, ' + eur(T.paidCents))}
        ${kpi(num(T.signups), 'comptes clients créés')}${kpi(num(d.accounts), 'comptes clients en tout')}
      </div>
      <div class="panel"><h2 style="margin-top:0">Visiteurs par jour</h2>${bars(d.days, [{ name: 'Visiteurs', color: 'var(--s1)', values: d.series.visitors }])}</div>
      <div class="panel"><h2 style="margin-top:0">Ventes par jour</h2>${bars(d.days, [
        { name: 'Arrivés à la caisse', color: 'var(--s1)', values: d.series.checkouts },
        { name: 'Commandes passées', color: 'var(--s2)', values: d.series.orders },
        { name: 'Virements reçus', color: 'var(--s3)', values: d.series.paid }])}</div>
      <div class="panel"><h2 style="margin-top:0">Comptes clients créés par jour</h2>${bars(d.days, [{ name: 'Comptes créés', color: 'var(--s1)', values: d.series.signups }])}</div>
      <div class="grid2">
        <div class="panel"><h2 style="margin-top:0">D'où viennent les visiteurs</h2>${geoTable(d.visitorsFrom, 'visiteurs')}</div>
        <div class="panel"><h2 style="margin-top:0">D'où les nouveaux clients ont créé leur compte</h2>${geoTable(d.signupsFrom, 'comptes')}
          <h3>Leurs villes de livraison</h3>${d.cities.length ? `<table><tr><th>Ville</th><th>Comptes</th></tr>${d.cities.map(c => `<tr><td>${esc(c.city)}</td><td>${c.n}</td></tr>`).join('')}</table>` : '<p class="small">Aucune adresse enregistrée sur la période.</p>'}</div>
      </div>
      <details class="panel"><summary><b>Tableau jour par jour</b></summary><div class="scroll"><table><tr><th>Jour</th><th>Visiteurs</th><th>Pages</th><th>Caisse</th><th>Commandes</th><th>Virements reçus</th><th>Montant reçu</th><th>Comptes</th></tr>
        ${d.days.map((day, i) => `<tr><td>${fmtDay(day)}</td><td>${d.series.visitors[i]}</td><td>${d.series.views[i]}</td><td>${d.series.checkouts[i]}</td><td>${d.series.orders[i]}</td><td>${d.series.paid[i]}</td><td>${eur(d.series.paidCents[i])}</td><td>${d.series.signups[i]}</td></tr>`).join('')}</table></div></details>
      <p class="small">Comptage anonyme : aucune adresse IP ni cookie de suivi n'est gardé. Pays et région sont donnés par Cloudflare. « Virements reçus » = commandes que tu as marquées payées.</p>`;
    v.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; if (b.dataset.q) quick = b.dataset.q; main(); });
    v.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { per = b.dataset.per; main(); });
    if ($('#pgo')) $('#pgo').onclick = () => { custom = { from: $('#pf').value, to: $('#pt').value }; main(); };
    wireTips(v);
  }
  if (tab === 'customers') {
    const r = await api('GET', '/admin/customers' + (search ? '?q=' + encodeURIComponent(search) : '')); if (r.status === 401) return login();
    v.innerHTML = `${intro('Toutes les personnes qui ont commandé ou ouvert un compte. « Voir la fiche » montre leurs coordonnées, leurs commandes avec les articles et leurs paniers. Pour relancer quelqu\'un, passe par « Paniers abandonnés » : un e-mail de rappel n\'est permis que si le client l\'a accepté.')}
      <form class="row" id="cs" style="margin-bottom:12px"><label for="cq" style="margin:0">Rechercher</label><input id="cq" type="search" value="${esc(search)}" placeholder="Nom, e-mail, téléphone ou ville" style="flex:1;min-width:220px"><button type="submit">Chercher</button>
        <a class="btn ghost2" href="/api/admin/customers.csv">Télécharger la liste (CSV)</a></form>
      <p class="small">${r.body.customers.length} client(s). Chaque fiche ouverte et chaque téléchargement sont notés dans l'historique des accès.</p>
      <div class="scroll"><table><tr><th>Client</th><th>Téléphone</th><th>Ville</th><th>Commandes</th><th>Compte client</th><th></th></tr>
      ${r.body.customers.map(c => `<tr><td><b>${esc(c.name || '–')}</b><br><span class="small">${esc(c.email)}</span></td><td>${esc(c.phone || '–')}</td><td>${esc(c.city || '–')}</td>
        <td>${c.orders}${c.orders ? '<br><span class="small">' + eur(c.spent) + '</span>' : ''}${c.open_carts ? '<br><span class="pill">panier sans commande</span>' : ''}</td>
        <td>${c.account ? '<span class="pill ok">oui</span><br><span class="small">depuis ' + dt(c.account_since) + '</span>' : '<span class="pill">sans compte</span>'}</td>
        <td><button data-mail="${esc(c.email)}">Voir la fiche</button></td></tr>`).join('') || '<tr><td colspan="6">Aucun client.</td></tr>'}</table></div><div id="card"></div>`;
    $('#cs').onsubmit = e => { e.preventDefault(); search = $('#cq').value.trim(); main(); };
    v.querySelectorAll('[data-mail]').forEach(b => b.onclick = () => customerCard(b.dataset.mail));
  }
  if (tab === 'carts') {
    const r = await api('GET', '/admin/carts'); if (r.status === 401) return login();
    v.innerHTML = `${intro('Des personnes sont arrivées à la caisse avec leur e-mail, puis sont parties sans commander. Tu peux envoyer à chacune un seul e-mail de rappel, et seulement si elle a coché « me rappeler par e-mail » à la caisse (règle allemande UWG § 7). Pas d\'appel ni de SMS sans son accord.')}
      <div class="panel"><label class="row" style="font-weight:400;margin:0"><input type="checkbox" id="auto" ${r.body.auto ? 'checked' : ''}> Envoyer ce rappel tout seul, environ 24 h après le départ du client</label>
        <p class="small">Désactivé tant que tu ne le coches pas. <span id="am" role="status"></span></p></div>
      <p class="small">${r.body.carts.length} panier(s), effacés automatiquement après 90 jours.</p>
      ${r.body.carts.map(c => `<div class="panel"><p><b>${esc([c.first_name, c.last_name].filter(Boolean).join(' ') || '–')}</b> · ${esc(c.email)}${c.phone ? ' · tél. ' + esc(c.phone) : ''}${c.city ? ' · ' + esc(c.city) : ''} · ${c.account ? 'a un compte' : 'sans compte'}</p>
        <p class="small">Parti de la caisse le ${dt(c.updated_at)} · ${eur(c.total_cents)} d'articles</p>
        <ul>${(c.items || []).map(i => `<li>${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''} · ${eur(i.price_cents * i.qty)}</li>`).join('')}</ul>
        <div class="row">${c.optout ? '<span class="pill">ne veut plus de rappel</span>' : c.reminded_at ? `<span class="pill ok">rappel envoyé le ${dt(c.reminded_at)}</span>` : c.consent ? `<button data-cart="${c.id}">Envoyer le rappel</button>` : '<span class="pill">rappel non accepté</span>'}<span class="small" id="cr-${c.id}" role="status"></span>
        <button class="ghost2" data-mail="${esc(c.email)}">Voir la fiche</button></div></div>`).join('') || '<p>Aucun panier abandonné.</p>'}<div id="card"></div>`;
    $('#auto').onchange = async e => { const r2 = await api('PATCH', '/admin/carts/auto', { auto: e.target.checked }); $('#am').textContent = r2.status === 200 ? (r2.body.auto ? 'Rappel automatique activé.' : 'Rappel automatique désactivé.') : 'Erreur.'; };
    v.querySelectorAll('[data-cart]').forEach(b => b.onclick = async () => {
      if (!confirm('Envoyer maintenant l\'unique e-mail de rappel à ce client ?')) return;
      const r2 = await api('POST', '/admin/carts/' + b.dataset.cart + '/remind');
      document.getElementById('cr-' + b.dataset.cart).textContent = r2.status === 200 ? 'Rappel envoyé.' : 'Rappel impossible : pas d\'accord, plus de rappel voulu, ou déjà commandé.';
      if (r2.status === 200) b.remove();
    });
    v.querySelectorAll('[data-mail]').forEach(b => b.onclick = () => customerCard(b.dataset.mail));
  }
  if (tab === 'log') {
    const r = await api('GET', '/admin/access-log'); if (r.status === 401) return login();
    const A = { view_customer: 'Fiche client ouverte', view_messages: 'Messages lus', view_attachment: 'Justificatif ouvert', export_customers: 'Export des clients', export_orders: 'Export des commandes', cart_reminder: 'Relance envoyée', cart_reminder_auto_on: 'Relance automatique activée', cart_reminder_auto_off: 'Relance automatique désactivée' };
    v.innerHTML = `${intro('La loi sur la protection des données demande de savoir qui a consulté les données des clients. Chaque fiche ouverte, téléchargement ou rappel est noté ici et gardé 2 ans.')}<div class="scroll"><table><tr><th>Date</th><th>Admin</th><th>Action</th><th>Objet</th></tr>
      ${r.body.log.map(l => `<tr><td>${dt(l.created_at)}</td><td>${esc(l.admin || '–')}</td><td>${esc(A[l.action] || l.action)}</td><td>${esc(l.target || '')}</td></tr>`).join('') || '<tr><td colspan="4">Aucune entrée.</td></tr>'}</table></div>`;
  }
  if (tab === 'conv') {
    const list = cv.body.conversations;
    v.innerHTML = `${intro('Les clients t\'écrivent depuis leur commande (questions de livraison, justificatif de virement). Ouvre un message pour répondre : le client reçoit ta réponse par e-mail.')}
      <div class="scroll"><table><tr><th>Commande</th><th>Client</th><th>Dernier message</th><th></th></tr>
      ${list.map(c => `<tr><td><b>${esc(c.num)}</b>${c.unread ? ` <span class="pill ok">${c.unread} non lu(s)</span>` : ''}${c.files ? '<br><span class="small">pièce jointe</span>' : ''}</td>
        <td>${esc(c.name)}<br><span class="small">${esc(c.email)}</span></td><td>${dt(c.last)}<br><span class="small">${esc(String(c.preview || '').slice(0, 80))}</span></td>
        <td><button data-conv="${esc(c.num)}">Ouvrir</button></td></tr>`).join('') || '<tr><td colspan="4">Aucun message pour l\'instant.</td></tr>'}</table></div><div id="conv"></div>`;
    v.querySelectorAll('[data-conv]').forEach(b => b.onclick = () => conversation(b.dataset.conv));
    if (openConv) { const n = openConv; openConv = null; conversation(n); }
  }
  if (tab === 'orders') {
    const r = await api('GET', '/admin/orders' + (filter ? '?status=' + filter : ''));
    if (r.status === 401) return login();
    const all = r.body.orders;
    const isOpen = o => !['storniert', 'erstattet', 'widerrufen'].includes(o.status);
    const QUICK = { all: ['Toutes', () => true], pay: ['Virement attendu', o => o.payStatus !== 'bezahlt' && isOpen(o)], ship: ['À expédier', o => o.payStatus === 'bezahlt' && ['eingegangen', 'bestaetigt'].includes(o.status)], done: ['Expédiées ou livrées', o => ['versendet', 'geliefert'].includes(o.status)] };
    const list = all.filter(QUICK[quick] ? QUICK[quick][1] : () => true);
    v.innerHTML = `${intro('Chaque commande passe par 4 étapes : le virement arrive, tu confirmes la commande (la facture est créée), tu l\'expédies (le client reçoit un e-mail), puis elle est livrée. Le bouton vert de chaque commande montre l\'étape suivante.')}
      <div class="row" style="margin-bottom:12px" role="group" aria-label="Filtrer">${Object.entries(QUICK).map(([k, [n, fn]]) => `<button class="${quick === k ? '' : 'ghost2'}" data-quick="${k}" aria-pressed="${quick === k}">${n} (${all.filter(fn).length})</button>`).join('')}
        <a class="btn ghost2" href="/api/admin/orders.csv">Télécharger le tableau (CSV)</a></div>
      ${list.map(o => {
        const paid = o.payStatus === 'bezahlt';
        const steps = [['Virement reçu', paid], ['Confirmée, facture créée', ['bestaetigt', 'versendet', 'geliefert'].includes(o.status)], ['Expédiée', ['versendet', 'geliefert'].includes(o.status)], ['Livrée', o.status === 'geliefert']];
        const next = !isOpen(o) ? null : !paid ? ['pay', 'J\'ai reçu le virement'] : o.status === 'eingegangen' ? ['bestaetigt', 'Confirmer la commande'] : o.status === 'bestaetigt' ? ['versendet', 'Marquer comme expédiée'] : o.status === 'versendet' ? ['geliefert', 'Marquer comme livrée'] : null;
        return `<details class="panel"${list.length === 1 ? ' open' : ''}><summary><b>${esc(o.num)}</b> · ${esc(o.adr.vorname)} ${esc(o.adr.nachname)} · ${eur(o.totals.total)} · ${dt(o.date)}
          <br><span class="pill ${paid ? 'ok' : ''}">${paid ? 'Payée' : isOpen(o) ? 'Virement attendu' : 'Close'}</span> <span class="pill">${STATUS[o.status] || esc(o.status)}</span>${o.invoice ? ' <span class="small">facture ' + esc(o.invoice) + '</span>' : ''}</summary>
          <ol class="steps">${steps.map(([n, ok], i) => `<li class="${ok ? 'ok' : ''}">${i + 1}. ${n}<span class="sr"> (${ok ? 'fait' : 'à faire'})</span></li>`).join('')}</ol>
          ${next ? `<p><button class="go" data-next="${next[0]}" data-num="${esc(o.num)}">${next[1]}</button> <span class="small" id="r-${esc(o.num)}" role="status"></span></p>
            ${next[0] === 'pay' ? '<p class="small">Clique seulement quand l\'argent apparaît sur ton compte bancaire. Un justificatif envoyé par le client ne suffit pas.</p>' : next[0] === 'versendet' ? '<p class="small">Le client reçoit un e-mail « commande en route ».</p>' : next[0] === 'bestaetigt' ? '<p class="small">Le numéro de facture est attribué à ce moment.</p>' : ''}` : ''}
          <h3>Articles</h3><ul>${o.items.map(i => `<li>${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''} · ${eur(i.price * i.qty)} <span class="small">(TVA ${i.vat} %)</span></li>`).join('')}</ul>
          <p>Articles ${eur(o.totals.sub)}${o.totals.disc ? ` · remise −${eur(o.totals.disc)}` : ''} · livraison ${eur(o.totals.ship)} (${o.totals.method === 'express' ? 'express' : 'standard'}) · <b>à payer ${eur(o.totals.total)}</b></p>
          <h3>Livrer à</h3><p>${esc(o.adr.vorname)} ${esc(o.adr.nachname)}, ${esc(o.adr.strasse)}, ${esc(o.adr.plz)} ${esc(o.adr.ort)}<br>${esc(o.email)}${o.adr.telefon ? ' · tél. ' + esc(o.adr.telefon) : ''}</p>
          <p><button class="ghost2" data-write="${esc(o.num)}">Écrire au client</button></p>
          <details><summary class="small">Autre changement (annuler, rembourser, rétractation)</summary>
            <div class="row" style="margin-top:8px"><label style="margin:0" for="s-${esc(o.num)}">Statut</label><select id="s-${esc(o.num)}">${Object.entries(STATUS).map(([k, n]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="ghost2" data-num="${esc(o.num)}" data-set="1">Enregistrer</button></div>
            ${paid ? `<p><button class="ghost2" data-unpay="${esc(o.num)}">Le virement n'est finalement pas arrivé</button></p>` : ''}</details></details>`;
      }).join('') || '<p>Aucune commande dans cette liste.</p>'}`;
    v.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => { quick = b.dataset.quick; main(); });
    const done = (n, r2) => { const m = document.getElementById('r-' + n); if (m) m.textContent = r2.status === 200 ? 'Enregistré.' : 'Erreur, réessaie.'; if (r2.status === 200) setTimeout(main, 500); };
    v.querySelectorAll('[data-next]').forEach(b => b.onclick = async () => {
      const n = b.dataset.num, nx = b.dataset.next;
      if (nx === 'pay') { if (!confirm('Le virement de cette commande est-il bien arrivé sur ton compte bancaire ?')) return; return done(n, await api('PATCH', '/admin/orders/' + encodeURIComponent(n) + '/payment', { payment_status: 'bezahlt' })); }
      done(n, await api('PATCH', '/admin/orders/' + encodeURIComponent(n), { status: nx }));
    });
    v.querySelectorAll('[data-set]').forEach(b => b.onclick = async () => { const n = b.dataset.num; const r2 = await api('PATCH', '/admin/orders/' + encodeURIComponent(n), { status: document.getElementById('s-' + n).value }); if (r2.status === 200) main(); else alert('Erreur, réessaie.'); });
    v.querySelectorAll('[data-unpay]').forEach(b => b.onclick = async () => { if (!confirm('Remettre cette commande en « virement attendu » ?')) return; await api('PATCH', '/admin/orders/' + encodeURIComponent(b.dataset.unpay) + '/payment', { payment_status: 'offen' }); main(); });
    v.querySelectorAll('[data-write]').forEach(b => b.onclick = () => { tab = 'conv'; openConv = b.dataset.write; main(); });
  }
  if (tab === 'products') {
    const r = await api('GET', '/admin/variants'); if (r.status === 401) return login();
    v.innerHTML = `${intro('Change un prix (TVA comprise) puis clique sur « Enregistrer » sur la même ligne. Décoche « En vente » pour retirer une variante de la boutique.')}<div class="scroll"><table><tr><th>Produit</th><th>Variante</th><th>Prix TTC (€)</th><th>En vente</th><th></th></tr>
      ${r.body.variants.map(x => `<tr><td>${esc(x.product)}<br><span class="small">${esc(x.sku)} · TVA ${x.vat_rate} %</span></td><td>${esc(x.label)}</td>
        <td><input type="number" step="0.01" min="0.01" id="p${x.id}" value="${(x.price_cents / 100).toFixed(2)}"></td>
        <td><input type="checkbox" id="a${x.id}" ${x.active ? 'checked' : ''}></td><td><button data-id="${x.id}">Enregistrer</button> <span class="small" id="m${x.id}" role="status"></span></td></tr>`).join('')}</table></div>
      <p class="small">Le stock est illimité : aucun article ne s'affiche épuisé.</p>`;
    v.querySelectorAll('button[data-id]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id;
      const r2 = await api('PATCH', '/admin/variants/' + id, { price_cents: Math.round(parseFloat(document.getElementById('p' + id).value.replace(',', '.')) * 100), active: document.getElementById('a' + id).checked });
      document.getElementById('m' + id).textContent = r2.status === 200 ? 'Enregistré.' : 'Valeur invalide.';
    });
  }
  if (tab === 'settings') {
    const r = await api('GET', '/admin/settings'); if (r.status === 401) return login();
    const S0 = r.body.settings; const cents = (k, d) => ((S0[k] ?? d) / 100).toFixed(2);
    v.innerHTML = `<form class="panel" id="sf" style="max-width:520px"><h2>Frais de livraison</h2>${intro('Montants TVA comprise, un seul par commande. Les délais affichés sont 5 à 7 jours ouvrables (standard) et 2 à 3 jours ouvrables (express) ; pour les changer, demande-le-moi.')}
            <label for="fs">Livraison standard (€)</label><input id="fs" type="number" step="0.01" min="0" value="${cents('versandStandard', 0)}">
      <label for="fe">Livraison express (€)</label><input id="fe" type="number" step="0.01" min="0" value="${cents('versandExpress', 1000)}">
      <p><button type="submit">Enregistrer</button> <span id="sm" class="small" role="status"></span></p></form>`;
    $('#sf').onsubmit = async e => {
      e.preventDefault(); const c = id => Math.round(parseFloat($(id).value.replace(',', '.')) * 100);
      const r2 = await api('PATCH', '/admin/settings', { versandStandard: c('#fs'), versandExpress: c('#fe') });
      $('#sm').textContent = r2.status === 200 ? 'Enregistré.' : 'Valeur invalide.';
    };
  }
  if (tab === 'withdrawals') {
    const r = await api('GET', '/admin/withdrawals'); if (r.status === 401) return login();
    v.innerHTML = `${intro('Les clients qui annulent leur achat avec le formulaire du site. Une fois le retour traité, ouvre la commande et choisis le statut « Rétractée ».')}<div class="scroll"><table><tr><th>Reçue le</th><th>Commande</th><th>Nom</th><th>E-mail</th><th>Articles</th><th>Commande trouvée</th></tr>
      ${r.body.withdrawals.map(w => `<tr><td>${dt(w.created_at)}</td><td>${esc(w.order_number)}</td><td>${esc(w.name)}</td><td>${esc(w.email)}</td><td>${esc(w.items || 'toute la commande')}</td><td>${w.order_id ? 'oui (' + (STATUS[w.order_status] || '') + ')' : '<span class="err">non : numéro ou e-mail ne correspondent pas</span>'}</td></tr>`).join('') || '<tr><td colspan="6">Aucune rétractation.</td></tr>'}</table></div>
      `;
  }
  if (tab === 'messages') {
    const r = await api('GET', '/admin/messages'); if (r.status === 401) return login();
    v.innerHTML = intro('Les messages envoyés avec le formulaire « Contact » du site. Réponds par e-mail, puis coche « Traité ».') + r.body.messages.map(m => `<div class="panel"><p><b>${esc(m.name)}</b> · ${esc(m.email)} · ${dt(m.created_at)}${m.order_number ? ' · commande ' + esc(m.order_number) : ''}</p><p style="white-space:pre-wrap">${esc(m.message)}</p>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-mid="${m.id}" ${m.handled_at ? 'checked' : ''}> Traité</label></div>`).join('') || '<p>Aucun message.</p>';
    v.querySelectorAll('[data-mid]').forEach(c => c.onchange = () => api('PATCH', '/admin/messages/' + c.dataset.mid, { handled: c.checked }));
  }
}
$('#logout').onclick = async () => { await api('POST', '/admin/logout'); login(); };
api('GET', '/admin/me').then(r => r.body.admin ? main() : login());
}
