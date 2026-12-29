-- Adealtewarm – Grundschema (PostgreSQL 14+)
-- Preise in Cent, brutto (inkl. MwSt.). Texte mehrsprachig als jsonb {"de":…,"fr":…,"en":…,"es":…}.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Q5: updated_at automatisch pflegen
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$ LANGUAGE plpgsql;

CREATE TABLE shop_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id    text PRIMARY KEY,
  sort  int  NOT NULL DEFAULT 0,
  name  jsonb NOT NULL,
  intro jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE products (
  id            serial PRIMARY KEY,
  slug          text UNIQUE NOT NULL,
  category_id   text NOT NULL REFERENCES categories(id),
  sort          int  NOT NULL DEFAULT 0,
  type          text NOT NULL,              -- Illustrationstyp im Front
  brand         text,
  model         text,
  name          jsonb NOT NULL,
  kind          jsonb NOT NULL,
  description   jsonb NOT NULL DEFAULT '{}',
  owner_notes   jsonb NOT NULL DEFAULT '{}', -- Platzhalter / offene Punkte (im Front gelb)
  vat_rate      smallint NOT NULL CHECK (vat_rate IN (7, 19)),
  is_pellets    boolean NOT NULL DEFAULT false,
  is_generic    boolean NOT NULL DEFAULT false,
  price_from    boolean NOT NULL DEFAULT false,
  non_eu        text CHECK (non_eu IN ('yes', 'check')),
  variant_label text,                        -- 'Farbe' | 'Menge' | NULL
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE product_variants (
  id          serial PRIMARY KEY,
  product_id  int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  code        text NOT NULL,                 -- z. B. c1, std, 990
  sku         text UNIQUE NOT NULL,
  label       jsonb NOT NULL,
  hex         text,
  weight_kg   numeric(8,2),
  price_cents int NOT NULL CHECK (price_cents > 0),
  stock       int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort        int NOT NULL DEFAULT 0,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, code)
);
CREATE TRIGGER variants_updated BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE product_photos (
  id         serial PRIMARY KEY,
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id int REFERENCES product_variants(id) ON DELETE CASCADE,  -- NULL = gemeinsames Foto
  path       text NOT NULL,                  -- relativ zu img/<slug>/
  sort       int NOT NULL DEFAULT 0
);

CREATE TABLE customers (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salutation        text NOT NULL CHECK (salutation IN ('Frau', 'Herr', 'Divers', 'Keine Angabe')),
  first_name        text NOT NULL,
  last_name         text NOT NULL,
  email             text NOT NULL,
  password_hash     text NOT NULL,
  email_verified_at timestamptz,
  lang              text NOT NULL DEFAULT 'de',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX customers_email_uq ON customers (lower(email));
CREATE TRIGGER customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE admins (
  id            serial PRIMARY KEY,
  email         text NOT NULL,
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admins_email_uq ON admins (lower(email));

-- Sitzungen: nur der SHA-256 des Tokens wird gespeichert
CREATE TABLE sessions (
  id          bigserial PRIMARY KEY,
  token_hash  bytea UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE,
  admin_id    int  REFERENCES admins(id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK ((customer_id IS NULL) <> (admin_id IS NULL))
);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

-- Einmal-Links: E-Mail bestätigen (K2), Passwort zurücksetzen (K1)
CREATE TABLE email_tokens (
  id          bigserial PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  purpose     text NOT NULL CHECK (purpose IN ('verify', 'reset')),
  token_hash  bytea UNIQUE NOT NULL,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Begrenzung der Versuche
CREATE TABLE auth_attempts (
  id         bigserial PRIMARY KEY,
  kind       text NOT NULL,              -- login | register | forgot | admin_login | withdraw | contact
  ip         text NOT NULL,
  email      text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_attempts_idx ON auth_attempts (kind, ip, created_at);

CREATE TABLE addresses (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  first_name  text NOT NULL,
  last_name   text NOT NULL,
  street      text NOT NULL,
  zip         text NOT NULL CHECK (zip ~ '^[0-9]{5}$'),
  city        text NOT NULL,
  country     text NOT NULL DEFAULT 'DE',
  phone       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE order_number_seq START 1;
CREATE SEQUENCE invoice_number_seq START 1;

CREATE TABLE orders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number    text UNIQUE NOT NULL,
  invoice_number  text UNIQUE,
  customer_id     uuid REFERENCES customers(id) ON DELETE SET NULL,  -- K6: Bestellung bleibt
  email           text NOT NULL,
  lang            text NOT NULL DEFAULT 'de',
  status          text NOT NULL DEFAULT 'eingegangen'
                  CHECK (status IN ('eingegangen', 'bestaetigt', 'versendet', 'geliefert', 'storniert', 'erstattet', 'widerrufen')),
  ship_first_name text NOT NULL,
  ship_last_name  text NOT NULL,
  ship_street     text NOT NULL,
  ship_zip        text NOT NULL,
  ship_city       text NOT NULL,
  ship_country    text NOT NULL DEFAULT 'DE',
  ship_phone      text,
  payment_method  text NOT NULL,
  subtotal_cents  int NOT NULL,
  discount_cents  int NOT NULL DEFAULT 0,
  shipping_cents  int NOT NULL DEFAULT 0,
  total_cents     int NOT NULL,
  vat             jsonb NOT NULL,           -- {"19": 798, "7": 7195} enthaltene MwSt. in Cent
  coupon_id       int,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_customer_idx ON orders (customer_id, created_at DESC);
CREATE INDEX orders_status_idx ON orders (status, created_at DESC);
CREATE TRIGGER orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE order_items (
  id               serial PRIMARY KEY,
  order_id         uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       int REFERENCES products(id) ON DELETE SET NULL,
  variant_id       int REFERENCES product_variants(id) ON DELETE SET NULL,
  sku              text NOT NULL,
  name             text NOT NULL,          -- Momentaufnahme (Deutsch)
  variant_label    text,
  qty              int NOT NULL CHECK (qty BETWEEN 1 AND 99),
  unit_price_cents int NOT NULL,
  vat_rate         smallint NOT NULL
);

CREATE TABLE order_status_log (
  id         bigserial PRIMARY KEY,
  order_id   uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status     text NOT NULL,
  admin_id   int REFERENCES admins(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Willkommensgutschein (C2)
CREATE TABLE coupons (
  id               serial PRIMARY KEY,
  customer_id      uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  code             text UNIQUE NOT NULL,
  percent          smallint NOT NULL CHECK (percent BETWEEN 1 AND 100),
  expires_at       timestamptz NOT NULL,
  redeemed_at      timestamptz,
  redeemed_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX coupons_one_welcome ON coupons (customer_id);
ALTER TABLE orders ADD CONSTRAINT orders_coupon_fk FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE SET NULL;

-- Online-Widerruf („Vertrag hier widerrufen“)
CREATE TABLE withdrawals (
  id           bigserial PRIMARY KEY,
  order_id     uuid REFERENCES orders(id) ON DELETE SET NULL,
  order_number text NOT NULL,
  name         text NOT NULL,
  email        text NOT NULL,
  items        text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contact_messages (
  id           bigserial PRIMARY KEY,
  name         text NOT NULL,
  email        text NOT NULL,
  order_number text,
  message      text NOT NULL,
  handled_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
