-- Nachrichten zu einer Bestellung (Kunde und Inhaber) mit Anhängen, z. B. einem Überweisungsbeleg.
-- Anhänge liegen in der Datenbank (Neon), weil Cloudflare R2 eine hinterlegte Zahlungskarte verlangt.
-- msg_token: Zugang des Kunden zu seinen Nachrichten über den Link in der E-Mail (auch ohne Konto).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS msg_token text;
UPDATE orders SET msg_token = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') WHERE msg_token IS NULL;
ALTER TABLE orders ALTER COLUMN msg_token SET DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
ALTER TABLE orders ALTER COLUMN msg_token SET NOT NULL;

CREATE TABLE IF NOT EXISTS order_attachments (
  id         bigserial PRIMARY KEY,
  order_id   uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  mime       text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/heic', 'application/pdf')),
  name       text NOT NULL,
  size       int NOT NULL,
  data       bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS order_messages (
  id            bigserial PRIMARY KEY,
  order_id      uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  sender        text NOT NULL CHECK (sender IN ('customer', 'admin')),
  body          text NOT NULL DEFAULT '',
  attachment_id bigint REFERENCES order_attachments(id) ON DELETE SET NULL,
  read_at       timestamptz,          -- gelesen von der Gegenseite
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_messages_order_idx ON order_messages (order_id, id);
CREATE INDEX IF NOT EXISTS order_messages_unread_idx ON order_messages (sender, read_at) WHERE read_at IS NULL;
