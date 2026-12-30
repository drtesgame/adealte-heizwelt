'use strict';
/* Auf Cloudflare Workers nicht vorhanden und nicht nötig: die Daten des Fronts kommen dort fertig aus worker/gen/bundle.mjs. */
module.exports = { createContext() { throw new Error('vm ist auf Cloudflare nicht verfügbar'); }, runInContext() { throw new Error('vm ist auf Cloudflare nicht verfügbar'); } };
