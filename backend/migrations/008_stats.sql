-- Statistiken für das Back-Office (Tableau de bord), nur zusammengefasst je Tag:
-- keine IP-Adresse, kein Cookie, kein Dienst Dritter. Ein Besucher je Tag wird über einen Hashwert aus
-- IP-Adresse, Browserkennung und einem täglich neuen Zufallswert (stat_salts) erkannt. Zufallswerte und Hashwerte
-- werden nach zwei Tagen gelöscht (jobs.js); danach lässt sich kein Hashwert mehr einer Person zuordnen.
CREATE TABLE IF NOT EXISTS stat_salts (
  day  date PRIMARY KEY,
  salt bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS stat_seen (
  day  date NOT NULL,
  kind text NOT NULL,
  h    bytea NOT NULL,
  PRIMARY KEY (day, kind, h)
);
-- metric: view (Seitenaufruf), visitor (Besucher), checkout (Kasse geöffnet, je Besucher), signup (Konto eröffnet)
CREATE TABLE IF NOT EXISTS stat_daily (
  day     date NOT NULL,
  metric  text NOT NULL CHECK (metric IN ('view', 'visitor', 'checkout', 'signup')),
  country text NOT NULL DEFAULT '',
  region  text NOT NULL DEFAULT '',
  n       integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric, country, region)
);
CREATE INDEX IF NOT EXISTS orders_paid_at_idx ON orders (paid_at) WHERE paid_at IS NOT NULL;
