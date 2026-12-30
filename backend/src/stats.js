'use strict';
/* Statistiken für das Back-Office, nur zusammengefasst je Tag (Tabelle stat_daily).
   Gespeichert werden keine IP-Adressen und keine Cookies; es gibt keinen Dienst Dritter.
   Einen Besucher je Tag erkennt ein Hashwert aus IP-Adresse, Browserkennung und einem täglich neuen Zufallswert.
   Zufallswert und Hashwerte löscht jobs.js nach dem Tag; danach ist keine Zuordnung mehr möglich.
   Land und Region liefert Cloudflare zu jeder Anfrage (request.cf); unter Node bleiben sie leer. */
const crypto = require('crypto');
const { q } = require('./db');

const TZ = 'Europe/Berlin';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|httpclient|okhttp|java\/|go-http|axios|node-fetch|scan/i;
const isBot = ua => !ua || BOT.test(ua);

let saltCache = { day: null, salt: null };
async function saltOf(day) {
  if (saltCache.day === day) return saltCache.salt;
  const r = await q('INSERT INTO stat_salts (day, salt) VALUES ($1, $2) ON CONFLICT (day) DO UPDATE SET day = EXCLUDED.day RETURNING salt', [day, crypto.randomBytes(32)]);
  saltCache = { day, salt: r.rows[0].salt };
  return saltCache.salt;
}
const clip = (v, n) => String(v || '').replace(/[^\p{L}\p{N} .,'()-]/gu, '').slice(0, n);

/* Zählt einmal je Besucher und Tag (kind: visit, checkout) und optional jeden Aufruf (view).
   who: { ip, ua, country, region } */
async function count(kind, who) {
  if (isBot(who.ua)) return false;
  const day = today();
  const salt = await saltOf(day);
  const h = crypto.createHash('sha256').update(salt).update('\0' + kind + '\0' + (who.ip || '') + '\0' + (who.ua || '')).digest();
  const country = clip(who.country, 2).toUpperCase(), region = clip(who.region, 60);
  const metric = kind === 'visit' ? 'visitor' : kind;
  await q(`WITH s AS (INSERT INTO stat_seen (day, kind, h) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING 1)
    INSERT INTO stat_daily (day, metric, country, region, n)
      SELECT $1::date, m, $4, $5, 1 FROM (SELECT $6::text AS m WHERE $7::boolean) v
      UNION ALL SELECT $1::date, $8::text, $4, $5, 1 FROM s
    ON CONFLICT (day, metric, country, region) DO UPDATE SET n = stat_daily.n + 1`,
  [day, kind, h, country, region, 'view', kind === 'visit', metric]);
  return true;
}
const visit = who => count('visit', who);
const checkout = who => count('checkout', who);
/* Konto eröffnet: nur die Zahl je Tag, Land und Region, ohne Bezug zum Konto */
async function signup(who) {
  await q(`INSERT INTO stat_daily (day, metric, country, region, n) VALUES ($1, 'signup', $2, $3, 1)
    ON CONFLICT (day, metric, country, region) DO UPDATE SET n = stat_daily.n + 1`, [today(), clip(who.country, 2).toUpperCase(), clip(who.region, 60)]);
}

/* Herkunft einer Anfrage im Express-Server: worker/index.mjs setzt x-aw-country / x-aw-region aus request.cf
   (vom Kunden gesendete Werte werden vorher entfernt). */
function whoOf(req) {
  return { ip: require('./security').ipOf(req), ua: req.headers['user-agent'] || '', country: req.headers['x-aw-country'] || '', region: req.headers['x-aw-region'] || '' };
}

/* Zahlen für den Tableau de bord: from/to als JJJJ-MM-TT (Berliner Zeit), beide eingeschlossen */
async function report(from, to) {
  const days = (await q(`SELECT to_char(d, 'YYYY-MM-DD') AS d FROM generate_series($1::date, $2::date, interval '1 day') d`, [from, to])).rows.map(r => r.d);
  const blank = () => Object.fromEntries(days.map(d => [d, 0]));
  const series = { visitors: blank(), views: blank(), checkouts: blank(), orders: blank(), ordersCents: blank(), paid: blank(), paidCents: blank(), signups: blank() };
  const daily = await q(`SELECT to_char(day, 'YYYY-MM-DD') AS d, metric, sum(n)::int AS n FROM stat_daily WHERE day BETWEEN $1 AND $2 GROUP BY 1, 2`, [from, to]);
  const key = { visitor: 'visitors', view: 'views', checkout: 'checkouts', signup: 'signups' };
  for (const r of daily.rows) series[key[r.metric]][r.d] = r.n;
  const o = await q(`SELECT to_char((created_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS d, count(*)::int AS n, coalesce(sum(total_cents), 0)::bigint AS c
    FROM orders WHERE (created_at AT TIME ZONE '${TZ}')::date BETWEEN $1 AND $2 GROUP BY 1`, [from, to]);
  for (const r of o.rows) { series.orders[r.d] = r.n; series.ordersCents[r.d] = Number(r.c); }
  const p = await q(`SELECT to_char((paid_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS d, count(*)::int AS n, coalesce(sum(total_cents), 0)::bigint AS c
    FROM orders WHERE payment_status = 'bezahlt' AND paid_at IS NOT NULL AND (paid_at AT TIME ZONE '${TZ}')::date BETWEEN $1 AND $2 GROUP BY 1`, [from, to]);
  for (const r of p.rows) { series.paid[r.d] = r.n; series.paidCents[r.d] = Number(r.c); }
  const geo = async metric => (await q(`SELECT country, region, sum(n)::int AS n FROM stat_daily WHERE metric = $3 AND day BETWEEN $1 AND $2
    GROUP BY 1, 2 ORDER BY 3 DESC, 1, 2 LIMIT 30`, [from, to, metric])).rows;
  // Städte der Lieferadressen von Konten, die im Zeitraum eröffnet wurden (nur Anzahl je Stadt)
  const cities = (await q(`SELECT initcap(lower(trim(a.city))) AS city, a.country, count(DISTINCT c.id)::int AS n
    FROM customers c JOIN addresses a ON a.customer_id = c.id
    WHERE (c.created_at AT TIME ZONE '${TZ}')::date BETWEEN $1 AND $2 GROUP BY 1, 2 ORDER BY 3 DESC, 1 LIMIT 20`, [from, to])).rows;
  const accounts = (await q('SELECT count(*)::int AS n FROM customers')).rows[0].n;
  const list = k => days.map(d => series[k][d]);
  const sum = k => list(k).reduce((a, b) => a + b, 0);
  const totals = Object.fromEntries(Object.keys(series).map(k => [k, sum(k)]));
  const rate = (a, b) => (b ? Math.round(a / b * 1000) / 10 : null);
  return {
    from, to, days,
    series: Object.fromEntries(Object.keys(series).map(k => [k, list(k)])),
    totals, accounts,
    rates: { checkoutPerVisitor: rate(totals.checkouts, totals.visitors), orderPerCheckout: rate(totals.orders, totals.checkouts), paidPerOrder: rate(totals.paid, totals.orders), orderPerVisitor: rate(totals.orders, totals.visitors) },
    visitorsFrom: await geo('visitor'), signupsFrom: await geo('signup'), cities
  };
}

module.exports = { visit, checkout, signup, whoOf, report, today, isBot };
