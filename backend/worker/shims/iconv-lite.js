'use strict';
/* Ersatz für iconv-lite auf Cloudflare Workers: nur UTF-8 (die API nimmt nur JSON in UTF-8 an).
   iconv-lite selbst lässt sich nicht für Workers bündeln. */
const dec = () => new TextDecoder('utf-8');
const ok = e => /^utf-?8$/i.test(String(e || ''));
module.exports = {
  encodingExists: ok,
  getDecoder: () => { const d = dec(); return { write: b => d.decode(b, { stream: true }), end: () => d.decode() }; },
  decode: b => dec().decode(b),
  encode: s => Buffer.from(String(s), 'utf8')
};
