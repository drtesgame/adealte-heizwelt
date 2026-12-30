/* Adealte Heizwelt auf Cloudflare Workers.
   Derselbe Express-Server wie unter Node (src/server.js), mit drei Anpassungen:
   - Datenbank: je Anfrage eigene Verbindungen (über Hyperdrive, wenn eingerichtet, sonst DATABASE_URL), danach geschlossen.
   - Dateien: Bilder, Skripte und Stile kommen aus den statischen Assets (dist/), Seiten mit eigenem <head> aus dem Server.
   - Einrichtung: Migrationen und Katalog werden bei der ersten API-Anfrage nach einer neuen Fassung eingespielt;
     der Zeitplan (Cron) bereinigt alle 6 Stunden alte Daten. */
import { httpServerHandler } from 'cloudflare:node';
import bundle from './gen/bundle.mjs';
import SEC from './gen/headers.json';
import siteData from '../src/siteData.js';
import migrateMod from '../src/migrate.js';
import db from '../src/db.js';
import jobs from '../src/jobs.js';
import seedMod from '../src/seed.js';
import server from '../src/server.js';
import stats from '../src/stats.js';

siteData.setBundle(bundle);
migrateMod.setFiles(bundle.migrations);

server.createApp().listen(3000);
const handler = httpServerHandler({ port: 3000 });

function dbOf(env) {
  if (env.HYPERDRIVE && env.HYPERDRIVE.connectionString) return { url: env.HYPERDRIVE.connectionString, ssl: false };
  return { url: env.DATABASE_URL, ssl: db.sslOf() };
}

/* Migrationen und Katalog: nur wenn sich Daten oder Migrationen seit dem letzten Einspielen geändert haben */
let ready = null;
async function setup() {
  let cur = null;
  try { cur = (await db.q("SELECT value FROM app_setup WHERE key='build'")).rows[0]?.value; }
  catch (e) { if (e.code !== '42P01') throw e; } // Tabelle fehlt: leere Datenbank
  if (cur === bundle.build) return;
  await migrateMod.migrate();
  await seedMod.seed();
  await db.q("INSERT INTO app_setup (key, value) VALUES ('build', $1) ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()", [bundle.build]);
  console.log('Einrichtung eingespielt, Stand', bundle.build);
}
const ensureReady = () => (ready || (ready = setup().catch(e => { ready = null; throw e; })));

async function adminPage(request, env) {
  const r = await env.ASSETS.fetch(new Request(new URL('/admin/index.html', request.url)));
  const h = new Headers(r.headers);
  for (const [k, v] of SEC) h.set(k, v);
  h.set('X-Robots-Tag', 'noindex, nofollow'); h.set('Cache-Control', 'no-store');
  return new Response(r.body, { status: r.status, headers: h });
}

function missingDb() {
  return new Response(JSON.stringify({ error: 'server_error' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
}

/* Land und Region aus request.cf an den Express-Server weitergeben; vom Kunden gesendete Werte zählen nicht */
function withGeo(request) {
  const h = new Headers(request.headers);
  h.delete('x-aw-country'); h.delete('x-aw-region');
  const cf = request.cf || {};
  if (cf.country) h.set('x-aw-country', String(cf.country));
  if (cf.region) h.set('x-aw-region', encodeURIComponent(String(cf.region)));
  return new Request(request, { headers: h });
}
const whoOf = request => ({ ip: request.headers.get('cf-connecting-ip') || '', ua: request.headers.get('user-agent') || '', country: request.cf?.country || '', region: request.cf?.region || '' });

/* Seitenaufruf zählen, nachdem die Antwort raus ist (keine Wartezeit für den Besucher) */
function countVisit(request, response, env, ctx) {
  if (request.method !== 'GET' || response.status !== 200 || !/text\/html/.test(response.headers.get('content-type') || '')) return;
  if (/prefetch|prerender/i.test(request.headers.get('sec-purpose') || request.headers.get('purpose') || '')) return;
  const who = whoOf(request);
  if (stats.isBot(who.ua)) return;
  const { url: dbUrl, ssl } = dbOf(env);
  if (!dbUrl) return;
  const scope = db.requestScope(dbUrl, ssl, async () => { await ensureReady(); await stats.visit(who); });
  ctx.waitUntil(scope.run().catch(e => console.error('stats', e.message)).finally(() => scope.close()));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    request = withGeo(request);
    if (url.pathname === '/admin') return Response.redirect(new URL('/admin/', request.url).toString(), 301);
    if (url.pathname === '/admin/' || url.pathname === '/admin/index.html') return adminPage(request, env);
    const { url: dbUrl, ssl } = dbOf(env);
    const api = url.pathname.startsWith('/api/');
    if (api && !dbUrl) { console.error('DATABASE_URL fehlt (Secret bei Cloudflare).'); return missingDb(); }
    if (!api) { // Seiten: keine Datenbank nötig; der Besuch wird danach gezählt
      const res = await handler.fetch(request, env, ctx);
      countVisit(request, res, env, ctx);
      return res;
    }
    const scope = db.requestScope(dbUrl, ssl, async () => { await ensureReady(); return handler.fetch(request, env, ctx); });
    try { return await scope.run(); }
    finally { ctx.waitUntil(scope.close()); }
  },

  async scheduled(event, env, ctx) {
    const { url: dbUrl, ssl } = dbOf(env);
    if (!dbUrl) return;
    const scope = db.requestScope(dbUrl, ssl, async () => { await ensureReady(); console.log('Bereinigt:', await jobs.purge()); });
    try { await scope.run(); } finally { ctx.waitUntil(scope.close()); }
  }
};
