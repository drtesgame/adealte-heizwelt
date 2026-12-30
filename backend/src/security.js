'use strict';
const crypto = require('crypto');
const { promisify } = require('util');
const { q } = require('./db');
const scrypt = promisify(crypto.scrypt);

const PROD = process.env.NODE_ENV === 'production';
const SESSION_DAYS = 30, ADMIN_HOURS = 8;

/* ---------- Passwörter (scrypt) ---------- */
const N = 16384, R = 8, P = 1, LEN = 64;
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = await scrypt(pw, salt, LEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${h.toString('base64')}`;
}
const DUMMY = 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$' + Buffer.alloc(64).toString('base64');
/* Gleiche Laufzeit, ob es das Konto gibt oder nicht */
async function verifyPassword(pw, stored) {
  const [alg, n, r, p, salt, hash] = (stored || DUMMY).split('$');
  if (alg !== 'scrypt') return false;
  const h = await scrypt(String(pw || ''), Buffer.from(salt, 'base64'), LEN, { N: +n, r: +r, p: +p });
  return crypto.timingSafeEqual(h, Buffer.from(hash, 'base64')) && !!stored;
}

/* ---------- Tokens ---------- */
const newToken = () => crypto.randomBytes(32).toString('base64url');
const sha = t => crypto.createHash('sha256').update(String(t)).digest();
const code8 = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...crypto.randomBytes(8)].map(b => a[b % a.length]).join(''); };

/* ---------- Cookies ---------- */
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
function setCookie(res, name, value, { maxAge, httpOnly = true, sameSite = 'Lax' } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `SameSite=${sameSite}`];
  if (httpOnly) parts.push('HttpOnly');
  if (PROD) parts.push('Secure');
  if (maxAge != null) parts.push(`Max-Age=${maxAge}`);
  const prev = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [...(Array.isArray(prev) ? prev : prev ? [prev] : []), parts.join('; ')]);
}

/* ---------- Sitzungen ---------- */
async function createSession(res, { customerId = null, adminId = null }) {
  const token = newToken();
  const admin = !!adminId;
  const ms = admin ? ADMIN_HOURS * 3600e3 : SESSION_DAYS * 86400e3;
  await q('INSERT INTO sessions (token_hash, customer_id, admin_id, expires_at) VALUES ($1,$2,$3,$4)', [sha(token), customerId, adminId, new Date(Date.now() + ms)]);
  setCookie(res, admin ? 'aw_admin' : 'aw_sid', token, { maxAge: Math.floor(ms / 1000), sameSite: admin ? 'Strict' : 'Lax' });
}
async function destroySession(req, res, admin) {
  const name = admin ? 'aw_admin' : 'aw_sid';
  const tok = parseCookies(req)[name];
  if (tok) await q('DELETE FROM sessions WHERE token_hash = $1', [sha(tok)]);
  setCookie(res, name, '', { maxAge: 0 });
}
/* Liest Kunden- und Admin-Sitzung, setzt req.customerId / req.adminId */
async function sessionMiddleware(req, res, next) {
  try {
    const c = parseCookies(req);
    req.cookies = c;
    if (c.aw_sid) {
      const r = await q('SELECT customer_id FROM sessions WHERE token_hash=$1 AND customer_id IS NOT NULL AND expires_at > now()', [sha(c.aw_sid)]);
      req.customerId = r.rows[0]?.customer_id || null;
    }
    if (c.aw_admin) {
      const r = await q('SELECT admin_id FROM sessions WHERE token_hash=$1 AND admin_id IS NOT NULL AND expires_at > now()', [sha(c.aw_admin)]);
      req.adminId = r.rows[0]?.admin_id || null;
    }
    next();
  } catch (e) { next(e); }
}
const requireCustomer = (req, res, next) => req.customerId ? next() : res.status(401).json({ error: 'not_logged_in' });
const requireAdmin = (req, res, next) => req.adminId ? next() : res.status(401).json({ error: 'admin_login_required' });

/* ---------- Erster Besuch (für 10 % während 12 Stunden, Inhaber 30.12.2026) ----------
   Zeitpunkt des ersten Besuchs in einem signierten Cookie: der Kunde kann ihn nicht verlängern, und die Frist läuft
   ehrlich ab dem ersten Besuch (kein Neustart bei jedem Besuch). Schlüssel dauerhaft in shop_settings. */
let fvKey = null;
async function fvSecret() {
  if (fvKey) return fvKey;
  const r = await q(`INSERT INTO shop_settings (key, value) VALUES ('visitSecret', to_jsonb($1::text)) ON CONFLICT (key) DO UPDATE SET key=EXCLUDED.key RETURNING value`, [newToken()]);
  fvKey = String(r.rows[0].value); return fvKey;
}
const fvSign = (ts, k) => crypto.createHmac('sha256', k).update('fv:' + ts).digest('base64url').slice(0, 32);
async function firstVisit(req, res, next) {
  try {
    const k = await fvSecret(); const raw = (req.cookies || {}).aw_fv || '';
    const [ts, sig] = raw.split('.'); const n = Number(ts);
    const ok = n > 1.7e12 && n <= Date.now() + 60e3 && sig && sig.length === 32 && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(fvSign(n, k)));
    if (ok) req.visitStart = n;
    else { req.visitStart = Date.now(); setCookie(res, 'aw_fv', req.visitStart + '.' + fvSign(req.visitStart, k), { maxAge: 400 * 86400 }); }
    next();
  } catch (e) { next(e); }
}

/* ---------- CSRF (Double-Submit-Cookie) + Herkunftsprüfung ---------- */
function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (origin) {
    let ok = false;
    try { ok = new URL(origin).host === req.headers.host; } catch (e) { ok = false; }
    if (!ok) return res.status(403).json({ error: 'bad_origin' });
  }
  const c = req.cookies || parseCookies(req);
  const h = req.headers['x-csrf-token'];
  if (!c.aw_csrf || !h || c.aw_csrf.length !== h.length || !crypto.timingSafeEqual(Buffer.from(c.aw_csrf), Buffer.from(h))) return res.status(403).json({ error: 'csrf' });
  next();
}
function issueCsrf(req, res) {
  let t = (req.cookies || {}).aw_csrf;
  if (!t) { t = newToken(); setCookie(res, 'aw_csrf', t, { httpOnly: false, sameSite: 'Strict' }); }
  return t;
}

/* ---------- Begrenzung der Versuche (in der Datenbank) ---------- */
/* [max je IP, Minuten, max je E-Mail-Adresse (verteilte Angriffe auf ein Konto)] */
const LIMITS = { login: [10, 15, 10], register: [5, 60], forgot: [5, 60, 3], admin_login: [5, 15, 5], withdraw: [10, 60, 5], contact: [5, 60], verify_resend: [3, 60], order: [30, 60, 10], email_change: [5, 60] };
/* req.ip beachtet „trust proxy“ (1 Proxy bei Render): der Kunde kann die Adresse nicht über X-Forwarded-For fälschen */
const ipOf = req => req.ip || req.socket.remoteAddress || '?';
async function limited(req, kind, email) {
  const [max, min, maxMail] = LIMITS[kind];
  const ip = ipOf(req); const mail = email ? String(email).toLowerCase().slice(0, 200) : null;
  const r = await q(`SELECT count(*) FILTER (WHERE ip=$2)::int n, count(*) FILTER (WHERE $4::text IS NOT NULL AND email=$4)::int m
    FROM auth_attempts WHERE kind=$1 AND created_at > now() - ($3 || ' minutes')::interval AND (ip=$2 OR ($4::text IS NOT NULL AND email=$4))`, [kind, ip, String(min), mail]);
  if (r.rows[0].n >= max || (maxMail && mail && r.rows[0].m >= maxMail)) return true;
  await q('INSERT INTO auth_attempts (kind, ip, email) VALUES ($1,$2,$3)', [kind, ip, mail]);
  return false;
}

/* ---------- Sicherheits-Header (Q2) ---------- */
function headers(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  // Kein Inline-Skript mehr im Front: script-src ohne 'unsafe-inline' (XSS-Schutz). Inline-Stile bleiben erlaubt.
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  if (PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
}

module.exports = { firstVisit, fvSign, fvSecret, ipOf, hashPassword, verifyPassword, newToken, sha, code8, parseCookies, setCookie, createSession, destroySession, sessionMiddleware, requireCustomer, requireAdmin, csrf, issueCsrf, limited, headers, PROD };
