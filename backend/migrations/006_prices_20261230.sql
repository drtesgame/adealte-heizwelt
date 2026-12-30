-- Neue Preise des Inhabers vom 30.12.2026 (inkl. MwSt., alle Farben). Einmalig; spätere Änderungen im Back-Office bleiben erhalten.
UPDATE product_variants v SET price_cents = x.c
FROM (VALUES ('delonghi-radia-s-trrs0920', 9289), ('beurer-fw-20-cosy', 4299), ('dreo-atom-316', 4489)) AS x(slug, c), products p
WHERE p.id = v.product_id AND p.slug = x.slug;
