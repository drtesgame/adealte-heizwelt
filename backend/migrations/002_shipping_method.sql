-- Versandart je Bestellung (Standard oder Express), seit 23.12.2026
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_method text NOT NULL DEFAULT 'standard' CHECK (shipping_method IN ('standard', 'express'));
