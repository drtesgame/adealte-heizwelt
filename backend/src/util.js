'use strict';
const LANGS = ['de', 'fr', 'en', 'es'];
const lang = v => LANGS.includes(v) ? v : 'de';
const str = (v, max = 200) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const mailOk = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254;
const zipOk = s => /^\d{5}$/.test(s);
const SAL = ['Frau', 'Herr', 'Divers', 'Keine Angabe'];
const ah = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, error, code = 400) => res.status(code).json({ error });

function adrIn(a) {
  a = a || {};
  const o = { first_name: str(a.vorname, 100), last_name: str(a.nachname, 100), street: str(a.strasse, 200), zip: str(a.plz, 5), city: str(a.ort, 100), phone: str(a.telefon, 40) || null };
  if (!o.first_name || !o.last_name || !o.street || !o.city) return { error: 'address' };
  if (!zipOk(o.zip)) return { error: 'zip' };
  return o;
}
const adrOut = a => ({ id: a.id, vorname: a.first_name, nachname: a.last_name, strasse: a.street, plz: a.zip, ort: a.city, land: 'Deutschland', telefon: a.phone || '' });

module.exports = { LANGS, lang, str, mailOk, zipOk, SAL, ah, bad, adrIn, adrOut };
