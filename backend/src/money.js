'use strict';
/* Summen und Mehrwertsteuer je Steuersatz. Gleiche Regeln wie im Front (site/app.js → totals). */
/* Rabatt je Zeile (pctOf: Zeile → [Prozent, Art]), seit 30.12.2026: 15 % gelten nur für das Granulat, andere Artikel bekommen ggf. die 10 %.
   voucherPercent (alt) = ein Prozentsatz für alle Zeilen. */
function totals(lines, { voucherPercent = 0, pctOf = null, shipCents = 0, method = 'standard' } = {}) {
  const pf = pctOf || (() => (voucherPercent ? [voucherPercent, 'voucher'] : [0, null]));
  const by = {}; const dby = {}; const parts = {}; let sub = 0; let disc = 0; let hasDev = false;
  for (const l of lines) {
    const g = l.unit_price_cents * l.qty;
    const [p, k] = pf(l); const d = p ? Math.round(g * p / 100) : 0;
    by[l.vat_rate] = (by[l.vat_rate] || 0) + g; dby[l.vat_rate] = (dby[l.vat_rate] || 0) + d; sub += g; disc += d;
    if (d) { parts[k] = parts[k] || { kind: k, percent: p, cents: 0 }; parts[k].cents += d; }
    if (!l.is_pellets) hasDev = true;
  }
  const rates = Object.keys(by).map(Number).sort((a, b) => b - a);
  const vat = {}; const net = {};
  rates.forEach(r => { net[r] = by[r] - dby[r]; vat[r] = Math.round(net[r] * r / (100 + r)); });
  /* Versand: eine Pauschale je Bestellung, MwSt. anteilig nach den Steuersätzen der Waren */
  const ship = lines.length ? (shipCents || 0) : 0;
  if (ship) {
    const base = sub - disc; let left = ship;
    rates.forEach((r, i) => { const part = i === rates.length - 1 ? left : (base ? Math.round(ship * net[r] / base) : 0); left -= part; vat[r] += Math.round(part * r / (100 + r)); });
  }
  const pl = Object.values(parts).sort((a, b) => b.cents - a.cents);
  return { sub, disc, ship, method, shipKnown: true, hasDev, hasPel: lines.some(l => l.is_pellets), total: sub - disc + ship, vat, parts: pl, kind: pl[0] ? pl[0].kind : null, percent: pl[0] ? pl[0].percent : 0 };
}
module.exports = { totals };
