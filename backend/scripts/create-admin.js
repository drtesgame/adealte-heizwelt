'use strict';
/* Admin-Konto anlegen oder Passwort ändern:
   ADMIN_EMAIL=chef@example.de ADMIN_PASSWORD='…' npm run create-admin
   Auf dem kostenlosen Render-Plan ohne Konsole: ADMIN_EMAIL und ADMIN_PASSWORD als Umgebungsvariablen setzen, der Server legt das Konto beim Start an. */
const { pool } = require('../src/db');
const { ensureAdmin } = require('../src/adminAccount');
ensureAdmin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD)
  .then(() => pool.end())
  .catch(e => { console.error(e.message || e); process.exit(1); });
