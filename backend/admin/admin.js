/* Back-office Adealte Heizwelt (C7) : commandes, statuts, export, prix, frais de port, rétractations, messages. */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = c => (c / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
const dt = t => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Berlin' });
const STATUS = { eingegangen: 'Reçue', bestaetigt: 'Confirmée', versendet: 'Expédiée', geliefert: 'Livrée', storniert: 'Annulée', erstattet: 'Remboursée', widerrufen: 'Rétractée' };
let csrf = null, tab = 'orders', filter = '';
async function api(method, path, body) {
  if (method !== 'GET' && !csrf) csrf = (await api('GET', '/csrf')).body.token;
  const r = await fetch('/api' + path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-Token': csrf } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let b = {}; try { b = await r.json(); } catch (e) {}
  return { status: r.status, body: b };
}
const app = $('#app');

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

const TABS = { orders: 'Commandes', products: 'Prix', settings: 'Réglages', withdrawals: 'Rétractations', messages: 'Messages' };
async function main() {
  $('#logout').hidden = false;
  const nav = `<nav>${Object.entries(TABS).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</nav>`;
  app.innerHTML = nav + '<div id="view"><p>Chargement …</p></div>';
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; main(); });
  const v = $('#view');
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
