-- 30.12.2026: Bestellen ohne Konto, Online-Zahlung (Stripe, PayPal), Bewertungen der Kunden des Shops

-- Zahlungsstand je Bestellung. Überweisung bleibt „offen“, bis der Inhaber den Eingang im Back-Office bestätigt.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'offen'
  CHECK (payment_status IN ('offen', 'bezahlt', 'abgebrochen', 'fehlgeschlagen', 'erstattet'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_provider text CHECK (payment_provider IN ('stripe', 'paypal'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref text;          -- Stripe-Checkout-Sitzung bzw. PayPal-Bestellung
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE INDEX IF NOT EXISTS orders_payment_ref_idx ON orders (payment_ref) WHERE payment_ref IS NOT NULL;
-- Schlüssel, mit dem auch Gäste ihre Bestellung nach der Zahlung wieder sehen (nur Hash gespeichert)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS view_key_hash bytea;
-- Einmal-Link zum Bewerten (nur Hash), wird beim Status „geliefert“ verschickt
ALTER TABLE orders ADD COLUMN IF NOT EXISTS review_token_hash bytea UNIQUE;

-- Bewertungen: nur über den Link aus der eigenen Bestellung, eine je Bestellung
CREATE TABLE IF NOT EXISTS shop_reviews (
  id           serial PRIMARY KEY,
  order_id     uuid UNIQUE REFERENCES orders(id) ON DELETE SET NULL,
  rating       smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body         text NOT NULL DEFAULT '' CHECK (length(body) <= 1000),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 60),
  lang         text NOT NULL DEFAULT 'de',
  hidden       boolean NOT NULL DEFAULT false,  -- nur für rechtswidrige Inhalte, nicht für schlechte Noten
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shop_reviews_list_idx ON shop_reviews (created_at DESC) WHERE NOT hidden;

-- Neue Art für die Begrenzung der Versuche
-- (auth_attempts.kind ist freier Text; keine Änderung nötig)

-- Rabatt auf die erste Bestellung (15 %, Inhaber 30.12.2026): je E-Mail-Adresse und je Lieferadresse nur einmal.
-- Straße vereinheitlicht: Kleinbuchstaben, ß→ss, „straße/strasse/str.“→str, nur Buchstaben und Ziffern.
CREATE OR REPLACE FUNCTION norm_street(s text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(regexp_replace(replace(lower(coalesce(s, '')), 'ß', 'ss'), 'strasse|str\.', 'str', 'g'), '[^a-z0-9äöü]', '', 'g')
$$;
CREATE INDEX IF NOT EXISTS orders_email_idx ON orders (lower(email));
CREATE INDEX IF NOT EXISTS orders_adr_idx ON orders (ship_zip, norm_street(ship_street));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_kind text CHECK (discount_kind IN ('first', 'visit', 'voucher'));
