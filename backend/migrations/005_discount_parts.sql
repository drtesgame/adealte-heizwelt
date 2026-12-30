-- Rabatt je Art (seit 30.12.2026 gelten 15 % nur auf Granulat, andere Artikel ggf. 10 %): Aufteilung speichern
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_parts jsonb;
