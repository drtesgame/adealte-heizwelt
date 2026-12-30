-- Warenkörbe an der Kasse (sobald die E-Mail-Adresse angegeben ist), Erinnerung nur mit Einwilligung (UWG § 7),
-- Abmeldeliste und Protokoll der Einsichten des Back-Office in Kundendaten.
CREATE TABLE IF NOT EXISTS carts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text NOT NULL,
  customer_id   uuid REFERENCES customers(id) ON DELETE SET NULL,
  first_name    text,
  last_name     text,
  phone         text,
  city          text,
  lang          text NOT NULL DEFAULT 'de',
  items         jsonb NOT NULL,            -- [{slug, code, name, label, qty, price_cents}]
  total_cents   int NOT NULL,              -- Summe der Artikel ohne Rabatt und Versand
  consent       boolean NOT NULL DEFAULT false, -- „Erinnerung per E-Mail erlauben“ angekreuzt
  consent_at    timestamptz,
  unsub_token   text UNIQUE NOT NULL,
  reminded_at   timestamptz,
  ordered_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS carts_open_email_uq ON carts (lower(email)) WHERE ordered_at IS NULL;
CREATE INDEX IF NOT EXISTS carts_updated_idx ON carts (updated_at DESC);

CREATE TABLE IF NOT EXISTS reminder_optout (
  email      text PRIMARY KEY,               -- klein geschrieben
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_access_log (
  id         bigserial PRIMARY KEY,
  admin_id   int,
  action     text NOT NULL,
  target     text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_access_log_created_idx ON admin_access_log (created_at DESC);

-- Automatische Erinnerung 24 h nach dem Verlassen der Kasse: standardmäßig AUS (Entscheidung des Inhabers im Back-Office)
INSERT INTO shop_settings (key, value) VALUES ('cartReminderAuto', 'false') ON CONFLICT (key) DO NOTHING;
