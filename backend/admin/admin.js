/* Back-office Adealte Heizwelt (C7) : tableau de bord, clients, paniers, conversations, commandes, statuts, export, prix, frais de port, rétractations, messages, journal. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const dt = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Berlin' });
const STATUS = { eingegangen: 'Reçue', bestaetigt: 'Confirmée', versendet: 'Expédiée', geliefert: 'Livrée', storniert: 'Annulée', erstattet: 'Remboursée', widerrufen: 'Rétractée' };
let csrf = null, tab = 'dash', filter = '';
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
const PERIODS = { today: "Aujourd'hui", d7: '7 jours', d30: '30 jours', custom: 'Personnalisé' };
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
    <p class="small">${esc(o.email)} · ${STATUS[o.status] || esc(o.status)} · paiement : ${esc(o.payment || 'offen')} · ${eur(o.total)} · livraison ${o.ship === 'express' ? 'express' : 'standard'}</p>
    ${r.body.messages.map(m => `<div class="panel" style="${m.from === 'admin' ? 'background:var(--soft);margin-left:24px' : ''}"><p class="small"><b>${m.from === 'admin' ? 'Vous' : 'Client'}</b> · ${dt(m.date)}</p>
      ${m.body ? `<p style="white-space:pre-wrap;margin:4px 0">${esc(m.body)}</p>` : ''}
      ${m.file ? `<p><a class="btn" href="/api/admin/attachments/${m.file.id}">Ouvrir ${esc(m.file.name)}</a> <span class="small">${Math.max(1, Math.round(m.file.size / 1024))} Ko</span></p>
        <p class="small err">Une pièce jointe ne prouve pas le paiement : marquez la commande payée seulement quand l'argent est sur votre compte bancaire.</p>` : ''}</div>`).join('') || '<p>Aucun message.</p>'}
    <form id="rf"><label for="rb">Votre réponse (le client la reçoit aussi par e-mail)</label>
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
  app.innerHTML = `<form class="panel" id="lf" style="max-width:420px"><h1>Connexion</h1>
    <label for="e">E-mail</label><input id="e" type="email" required style="width:100%"><label for="p">Mot de passe</label><input id="p" type="password" required style="width:100%">
    <p><button type="submit">Se connecter</button></p><p class="err" id="m" role="alert"></p></form>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const r = await api('POST', '/admin/login', { email: $('#e').value, pw: $('#p').value });
    if (r.status === 200) main(); else $('#m').textContent = r.status === 429 ? 'Trop de tentatives, réessayez plus tard.' : 'E-mail ou mot de passe incorrect.';
  };
}

const TABS = { dash: 'Tableau de bord', customers: 'Clients', carts: 'Paniers', conv: 'Conversations', orders: 'Commandes', products: 'Prix', settings: 'Réglages', withdrawals: 'Rétractations', messages: 'Contact', log: 'Journal' };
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
    const pct = x => (x == null ? '–' : x.toLocaleString('fr-FR') + ' %');
    const kpi = (n, l) => `<div class="kpi"><b>${n}</b><span>${l}</span></div>`;
    v.innerHTML = `${DEMO ? '<p class="demo">Données de démonstration : ces chiffres sont inventés pour montrer l\'écran.</p>' : ''}
      <div class="row" style="margin-bottom:12px" role="group" aria-label="Période">
        ${Object.entries(PERIODS).map(([k, n]) => `<button class="${per === k ? '' : 'ghost2'}" data-per="${k}" aria-pressed="${per === k}">${n}</button>`).join('')}
        ${per === 'custom' ? `<label for="pf" style="margin:0">Du</label><input type="date" id="pf" value="${p.from}"><label for="pt" style="margin:0">au</label><input type="date" id="pt" value="${p.to}"><button id="pgo">Afficher</button>` : ''}
        <span class="small">${fmtDay(p.from)}${p.from !== p.to ? ' – ' + fmtDay(p.to) : ''} (heure de Berlin)</span></div>
      <div class="kpis">
        ${kpi(num(T.visitors), 'visiteurs')}${kpi(num(T.views), 'pages vues')}${kpi(num(T.checkouts), 'commandes initiées (caisse ouverte)')}
        ${kpi(num(T.orders), 'commandes validées · ' + eur(T.ordersCents))}${kpi(num(T.paid), 'commandes payées · ' + eur(T.paidCents))}
        ${kpi(num(T.signups), 'comptes créés')}${kpi(num(d.accounts), 'comptes clients au total')}
      </div>
      <div class="kpis">
        ${kpi(pct(R.checkoutPerVisitor), 'des visiteurs ouvrent la caisse')}${kpi(pct(R.orderPerCheckout), 'des caisses ouvertes finissent en commande')}
        ${kpi(pct(R.paidPerOrder), 'des commandes sont payées')}${kpi(pct(R.orderPerVisitor), 'des visiteurs commandent')}
      </div>
      <div class="panel"><h2 style="margin-top:0">Visiteurs par jour</h2>${bars(d.days, [{ name: 'Visiteurs', color: 'var(--s1)', values: d.series.visitors }])}</div>
      <div class="panel"><h2 style="margin-top:0">Commandes par jour</h2>${bars(d.days, [
        { name: 'Initiées', color: 'var(--s1)', values: d.series.checkouts },
        { name: 'Validées', color: 'var(--s2)', values: d.series.orders },
        { name: 'Payées', color: 'var(--s3)', values: d.series.paid }])}</div>
      <div class="panel"><h2 style="margin-top:0">Comptes créés par jour</h2>${bars(d.days, [{ name: 'Comptes créés', color: 'var(--s1)', values: d.series.signups }])}</div>
      <div class="grid2">
        <div class="panel"><h2 style="margin-top:0">D'où viennent les visiteurs</h2>${geoTable(d.visitorsFrom, 'visiteurs')}</div>
        <div class="panel"><h2 style="margin-top:0">D'où les comptes ont été créés</h2>${geoTable(d.signupsFrom, 'comptes')}
          <h3>Villes de livraison des nouveaux comptes</h3>${d.cities.length ? `<table><tr><th>Ville</th><th>Comptes</th></tr>${d.cities.map(c => `<tr><td>${esc(c.city)}</td><td>${c.n}</td></tr>`).join('')}</table>` : '<p class="small">Aucune adresse enregistrée sur la période.</p>'}</div>
      </div>
      <details class="panel"><summary><b>Tableau jour par jour</b></summary><div class="scroll"><table><tr><th>Jour</th><th>Visiteurs</th><th>Pages vues</th><th>Initiées</th><th>Validées</th><th>Payées</th><th>Montant payé</th><th>Comptes</th></tr>
        ${d.days.map((day, i) => `<tr><td>${fmtDay(day)}</td><td>${d.series.visitors[i]}</td><td>${d.series.views[i]}</td><td>${d.series.checkouts[i]}</td><td>${d.series.orders[i]}</td><td>${d.series.paid[i]}</td><td>${eur(d.series.paidCents[i])}</td><td>${d.series.signups[i]}</td></tr>`).join('')}</table></div></details>
      <p class="small">Comptage anonyme : aucune adresse IP ni cookie de suivi n'est enregistré ; un visiteur compte une fois par jour. Pays et région viennent de Cloudflare (inconnus en local). « Initiées » = caisse ouverte, « validées » = commande envoyée, « payées » = virement marqué reçu.</p>`;
    v.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { per = b.dataset.per; main(); });
    if ($('#pgo')) $('#pgo').onclick = () => { custom = { from: $('#pf').value, to: $('#pt').value }; main(); };
    wireTips(v);
  }
  if (tab === 'customers') {
    const r = await api('GET', '/admin/customers' + (search ? '?q=' + encodeURIComponent(search) : '')); if (r.status === 401) return login();
    v.innerHTML = `<form class="row" id="cs" style="margin-bottom:12px"><label for="cq" style="margin:0">Rechercher</label><input id="cq" type="search" value="${esc(search)}" placeholder="Nom, e-mail, téléphone ou ville" style="flex:1;min-width:220px"><button type="submit">Chercher</button>
        <a class="btn" href="/api/admin/customers.csv">Exporter en CSV</a></form>
      <p class="small">${r.body.customers.length} client(s). Chaque fiche ouverte et chaque export sont notés dans le journal.</p>
      <div class="scroll"><table><tr><th>Client</th><th>Téléphone</th><th>Ville</th><th>Commandes</th><th>Compte</th><th></th></tr>
      ${r.body.customers.map(c => `<tr><td><b>${esc(c.name || '–')}</b><br><span class="small">${esc(c.email)}</span></td><td>${esc(c.phone || '–')}</td><td>${esc(c.city || '–')}</td>
        <td>${c.orders}${c.orders ? '<br><span class="small">' + eur(c.spent) + '</span>' : ''}${c.open_carts ? '<br><span class="pill">panier sans commande</span>' : ''}</td>
        <td>${c.account ? '<span class="pill ok">oui</span><br><span class="small">depuis ' + dt(c.account_since) + '</span>' : '<span class="pill">invité</span>'}</td>
        <td><button data-mail="${esc(c.email)}">Voir la fiche</button></td></tr>`).join('') || '<tr><td colspan="6">Aucun client.</td></tr>'}</table></div><div id="card"></div>`;
    $('#cs').onsubmit = e => { e.preventDefault(); search = $('#cq').value.trim(); main(); };
    v.querySelectorAll('[data-mail]').forEach(b => b.onclick = () => customerCard(b.dataset.mail));
  }
  if (tab === 'carts') {
    const r = await api('GET', '/admin/carts'); if (r.status === 401) return login();
    v.innerHTML = `<div class="panel"><label class="row" style="font-weight:400;margin:0"><input type="checkbox" id="auto" ${r.body.auto ? 'checked' : ''}> Envoyer la relance automatiquement environ 24 h après l'abandon</label>
        <p class="small">Désactivé par défaut. Une relance part au plus une fois, et seulement aux clients qui ont coché « Erinnerung per E-Mail erlauben » à la caisse et ne se sont pas désinscrits (UWG § 7). Pas de relance par téléphone ni par SMS sans accord exprès. <span id="am" role="status"></span></p></div>
      <p class="small">${r.body.carts.length} panier(s) sans commande, quittés depuis plus de 30 minutes. Supprimés automatiquement après 90 jours.</p>
      ${r.body.carts.map(c => `<div class="panel"><p><b>${esc([c.first_name, c.last_name].filter(Boolean).join(' ') || '–')}</b> · ${esc(c.email)}${c.phone ? ' · tél. ' + esc(c.phone) : ''}${c.city ? ' · ' + esc(c.city) : ''} · ${c.account ? 'compte client' : 'invité'}</p>
        <p class="small">Dernière activité ${dt(c.updated_at)} · ${eur(c.total_cents)} d'articles</p>
        <ul>${(c.items || []).map(i => `<li>${i.qty} × ${esc(i.name)}${i.label && i.label !== 'Standard' ? ', ' + esc(i.label) : ''} · ${eur(i.price_cents * i.qty)}</li>`).join('')}</ul>
        <div class="row">${c.optout ? '<span class="pill">désinscrit des relances</span>' : c.reminded_at ? `<span class="pill ok">relancé le ${dt(c.reminded_at)}</span>` : c.consent ? `<button data-cart="${c.id}">Envoyer la relance</button>` : '<span class="pill">pas d\'accord pour une relance</span>'}<span class="small" id="cr-${c.id}" role="status"></span>
        <button class="ghost2" data-mail="${esc(c.email)}">Voir la fiche</button></div></div>`).join('') || '<p>Aucun panier abandonné.</p>'}<div id="card"></div>`;
    $('#auto').onchange = async e => { const r2 = await api('PATCH', '/admin/carts/auto', { auto: e.target.checked }); $('#am').textContent = r2.status === 200 ? (r2.body.auto ? 'Relance automatique activée.' : 'Relance automatique désactivée.') : 'Erreur.'; };
    v.querySelectorAll('[data-cart]').forEach(b => b.onclick = async () => {
      if (!confirm('Envoyer une seule relance par e-mail à ce client ?')) return;
      const r2 = await api('POST', '/admin/carts/' + b.dataset.cart + '/remind');
      document.getElementById('cr-' + b.dataset.cart).textContent = r2.status === 200 ? 'Relance envoyée.' : 'Relance impossible (pas d\'accord, désinscrit ou déjà commandé).';
      if (r2.status === 200) b.remove();
    });
    v.querySelectorAll('[data-mail]').forEach(b => b.onclick = () => customerCard(b.dataset.mail));
  }
  if (tab === 'log') {
    const r = await api('GET', '/admin/access-log'); if (r.status === 401) return login();
    const A = { view_customer: 'Fiche client ouverte', export_customers: 'Export des clients', export_orders: 'Export des commandes', cart_reminder: 'Relance envoyée', cart_reminder_auto_on: 'Relance automatique activée', cart_reminder_auto_off: 'Relance automatique désactivée' };
    v.innerHTML = `<p class="small">Qui a consulté des données clients, et quand (200 dernières entrées, conservées 2 ans).</p><div class="scroll"><table><tr><th>Date</th><th>Admin</th><th>Action</th><th>Objet</th></tr>
      ${r.body.log.map(l => `<tr><td>${dt(l.created_at)}</td><td>${esc(l.admin || '–')}</td><td>${esc(A[l.action] || l.action)}</td><td>${esc(l.target || '')}</td></tr>`).join('') || '<tr><td colspan="4">Aucune entrée.</td></tr>'}</table></div>`;
  }
  if (tab === 'conv') {
    const list = cv.body.conversations;
    v.innerHTML = `<p class="small">Messages des clients sur leurs commandes, avec les justificatifs de virement. Le client reçoit un e-mail à chaque réponse.</p>
      <div class="scroll"><table><tr><th>Commande</th><th>Client</th><th>Dernier message</th><th></th></tr>
      ${list.map(c => `<tr><td><b>${esc(c.num)}</b>${c.unread ? ` <span class="pill ok">${c.unread} non lu(s)</span>` : ''}${c.files ? '<br><span class="small">pièce jointe</span>' : ''}</td>
        <td>${esc(c.name)}<br><span class="small">${esc(c.email)}</span></td><td>${dt(c.last)}<br><span class="small">${esc(String(c.preview || '').slice(0, 80))}</span></td>
        <td><button data-conv="${esc(c.num)}">Ouvrir</button></td></tr>`).join('') || '<tr><td colspan="4">Aucune conversation.</td></tr>'}</table></div><div id="conv"></div>`;
    v.querySelectorAll('[data-conv]').forEach(b => b.onclick = () => conversation(b.dataset.conv));
  }
  if (tab === 'orders') {
    const r = await api('GET', '/admin/orders' + (filter ? '?status=' + filter : ''));
    if (r.status === 401) return login();
    v.innerHTML = `<div class="row" style="margin-bottom:12px"><label for="f" style="margin:0">Statut</label><select id="f"><option value="">Tous</option>${Object.entries(STATUS).map(([k, n]) => `<option value="${k}" ${filter === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <a class="btn" href="/api/admin/orders.csv${filter ? '?status=' + filter : ''}">Exporter en CSV</a><span class="small">${r.body.orders.length} commande(s)</span></div>
      ${r.body.orders.map(o => `<details class="panel"><summary><b>${esc(o.num)}</b> · ${dt(o.date)} · ${esc(o.adr.vorname)} ${esc(o.adr.nachname)} · ${eur(o.totals.total)} · <b>${STATUS[o.status] || esc(o.status)}</b>${o.invoice ? ' · facture ' + esc(o.invoice) : ''}</summary>
        <div class="scroll"><table><tr><th>Article</th><th>Variante</th><th>Qté</th><th>Prix</th><th>TVA</th></tr>${o.items.map(i => `<tr><td>${esc(i.name)}<br><span class="small">${esc(i.sku)}</span></td><td>${esc(i.label)}</td><td>${i.qty}</td><td>${eur(i.price * i.qty)}</td><td>${i.vat} %</td></tr>`).join('')}</table></div>
        <p>Sous-total ${eur(o.totals.sub)}${o.totals.disc ? ` · bon ${esc(o.totals.code)} −${eur(o.totals.disc)}` : ''} · port ${eur(o.totals.ship)} · <b>total ${eur(o.totals.total)}</b> · TVA ${Object.entries(o.totals.vat).map(([k, c]) => `${k} % : ${eur(c)}`).join(', ')}</p>
        <p>${esc(o.adr.strasse)}, ${esc(o.adr.plz)} ${esc(o.adr.ort)} · ${esc(o.email)}${o.adr.telefon ? ' · tél. ' + esc(o.adr.telefon) : ''} · paiement : ${esc(o.pay)}</p>
        <div class="row"><label style="margin:0" for="s-${esc(o.num)}">Nouveau statut</label><select id="s-${esc(o.num)}">${Object.entries(STATUS).map(([k, n]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button data-num="${esc(o.num)}">Enregistrer</button><span class="small" id="r-${esc(o.num)}" role="status"></span></div>
        <p class="small">« Confirmée » attribue le numéro de facture. « Expédiée » envoie l'avis d'expédition.</p></details>`).join('') || '<p>Aucune commande.</p>'}`;
    $('#f').onchange = e => { filter = e.target.value; main(); };
    v.querySelectorAll('button[data-num]').forEach(b => b.onclick = async () => {
      const n = b.dataset.num; const r2 = await api('PATCH', '/admin/orders/' + encodeURIComponent(n), { status: document.getElementById('s-' + n).value });
      document.getElementById('r-' + n).textContent = r2.status === 200 ? 'Enregistré.' : 'Erreur.';
      if (r2.status === 200) setTimeout(main, 600);
    });
  }
  if (tab === 'products') {
    const r = await api('GET', '/admin/variants'); if (r.status === 401) return login();
    v.innerHTML = `<div class="scroll"><table><tr><th>Produit</th><th>Variante</th><th>Prix TTC (€)</th><th>Actif</th><th></th></tr>
      ${r.body.variants.map(x => `<tr><td>${esc(x.product)}<br><span class="small">${esc(x.sku)} · TVA ${x.vat_rate} %</span></td><td>${esc(x.label)}</td>
        <td><input type="number" step="0.01" min="0.01" id="p${x.id}" value="${(x.price_cents / 100).toFixed(2)}"></td>
        <td><input type="checkbox" id="a${x.id}" ${x.active ? 'checked' : ''}></td><td><button data-id="${x.id}">Enregistrer</button> <span class="small" id="m${x.id}" role="status"></span></td></tr>`).join('')}</table></div>
      <p class="small">Le stock est illimité : aucun article ne s'affiche épuisé. Décocher « Actif » retire une variante de la boutique. Les prix sont TTC.</p>`;
    v.querySelectorAll('button[data-id]').forEach(b => b.onclick = async () => {
      const id = b.dataset.id;
      const r2 = await api('PATCH', '/admin/variants/' + id, { price_cents: Math.round(parseFloat(document.getElementById('p' + id).value.replace(',', '.')) * 100), active: document.getElementById('a' + id).checked });
      document.getElementById('m' + id).textContent = r2.status === 200 ? 'Enregistré.' : 'Valeur invalide.';
    });
  }
  if (tab === 'settings') {
    const r = await api('GET', '/admin/settings'); if (r.status === 401) return login();
    const S0 = r.body.settings; const cents = (k, d) => ((S0[k] ?? d) / 100).toFixed(2);
    v.innerHTML = `<form class="panel" id="sf" style="max-width:520px"><h2>Frais de livraison</h2>
      <p class="small">Montants TTC, un seul par commande (appareils et granulés). Délais affichés : standard 5 à 7 jours ouvrables, express 2 à 3 jours ouvrables. Les délais se changent dans site/i18n.js et site/legal.js.</p>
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
    v.innerHTML = `<div class="scroll"><table><tr><th>Reçue le</th><th>Commande</th><th>Nom</th><th>E-mail</th><th>Articles</th><th>Rattachée</th></tr>
      ${r.body.withdrawals.map(w => `<tr><td>${dt(w.created_at)}</td><td>${esc(w.order_number)}</td><td>${esc(w.name)}</td><td>${esc(w.email)}</td><td>${esc(w.items || 'toute la commande')}</td><td>${w.order_id ? 'oui (' + (STATUS[w.order_status] || '') + ')' : '<span class="err">non : numéro ou e-mail ne correspondent pas</span>'}</td></tr>`).join('') || '<tr><td colspan="6">Aucune rétractation.</td></tr>'}</table></div>
      <p class="small">Passez la commande au statut « Rétractée » une fois le retour traité.</p>`;
  }
  if (tab === 'messages') {
    const r = await api('GET', '/admin/messages'); if (r.status === 401) return login();
    v.innerHTML = r.body.messages.map(m => `<div class="panel"><p><b>${esc(m.name)}</b> · ${esc(m.email)} · ${dt(m.created_at)}${m.order_number ? ' · commande ' + esc(m.order_number) : ''}</p><p style="white-space:pre-wrap">${esc(m.message)}</p>
      <label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-mid="${m.id}" ${m.handled_at ? 'checked' : ''}> Traité</label></div>`).join('') || '<p>Aucun message.</p>';
    v.querySelectorAll('[data-mid]').forEach(c => c.onchange = () => api('PATCH', '/admin/messages/' + c.dataset.mid, { handled: c.checked }));
  }
}
$('#logout').onclick = async () => { await api('POST', '/admin/logout'); login(); };
api('GET', '/admin/me').then(r => r.body.admin ? main() : login());
}
