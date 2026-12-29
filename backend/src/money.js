'use strict';
/* Summen und Mehrwertsteuer je Steuersatz. Gleiche Regeln wie im Front (site/app.js → totals). */
function totals(lines, { voucherPercent = 0, shipCents = 0, method = 'standard' } = {}) {
  const by = {}; let sub = 0; let hasDev = false;
  for (const l of lines) {
    const g = l.unit_price_cents * l.qty;
    by[l.vat_rate] = (by[l.vat_rate] || 0) + g; sub += g;
    if (!l.is_pellets) hasDev = true;
  }
  const disc = voucherPercent ? Math.round(sub * voucherPercent / 100) : 0;
  const rates = Object.keys(by).map(Number).sort((a, b) => b - a);
  const vat = {}; const net = {}; let rest = disc;
  rates.forEach((r, i) => {
    const d = i === rates.length - 1 ? rest : Math.round(disc * by[r] / sub);
    rest -= d; net[r] = by[r] - d;
    vat[r] = Math.round(net[r] * r / (100 + r));
  });
  /* Versand: eine Pauschale je Bestellung, MwSt. anteilig nach den Steuersätzen der Waren */
  const ship = lines.length ? (shipCents || 0) : 0;
  if (ship) {
    const base = sub - disc; let left = ship;
    rates.forEach((r, i) => { const part = i === rates.length - 1 ? left : (base ? Math.round(ship * net[r] / base) : 0); left -= part; vat[r] += Math.round(part * r / (100 + r)); });
  }
  return { sub, disc, ship, method, shipKnown: true, hasDev, hasPel: lines.some(l => l.is_pellets), total: sub - disc + ship, vat };
}
module.exports = { totals };
