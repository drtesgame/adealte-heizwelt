-- Audit 28.12.2026
-- Begrenzung der Versuche auch je E-Mail-Adresse (verteilte Angriffe auf ein Konto)
CREATE INDEX IF NOT EXISTS auth_attempts_email_idx ON auth_attempts (kind, email, created_at) WHERE email IS NOT NULL;
-- Willkommensgutschein nur einmal je E-Mail-Adresse, auch nach Löschen und Neuanlegen des Kontos.
-- Gespeichert wird nur ein SHA-256-Hash der Adresse in Kleinbuchstaben, keine Klartext-Adresse.
CREATE TABLE IF NOT EXISTS welcome_claims (
  email_hash bytea PRIMARY KEY,
  claimed_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO welcome_claims (email_hash)
  SELECT sha256(convert_to(lower(c.email), 'UTF8')) FROM coupons k JOIN customers c ON c.id = k.customer_id
  ON CONFLICT DO NOTHING;
