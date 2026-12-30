-- Stand der Einrichtung (Cloudflare Workers): welche Fassung von Migrationen und Katalog schon eingespielt ist.
CREATE TABLE IF NOT EXISTS app_setup (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
