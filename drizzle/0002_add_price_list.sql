-- The shop's own pre-owned price list and opening stock (10 of each), added once to a store whose categories exist.
-- A product that is already in the shop is left exactly as it is. Prices are in ngwee.
UPDATE "categories" SET "description" = 'Earlier models, from iPhone X to iPhone 13.'
WHERE "slug" = 'other-iphones' AND "description" = 'Earlier models, from iPhone 11 to iPhone 13.';
--> statement-breakpoint
WITH added AS (
  INSERT INTO "products" ("slug", "name", "kind", "category_id", "art_key", "description", "specs", "status", "is_featured", "published_at")
  SELECT p.slug, p.name, 'iphone', c.id, p.art, p.description, p.specs, 'active', p.featured, now()
  FROM (VALUES
  ('iphone-16-pro-max', 'iPhone 16 Pro Max', 'iphone-16-series', 'pro-square', 'Pre-owned iPhone 16 Pro Max. Message us on WhatsApp before you order to confirm the storage, colour and battery health of the phones we have.', '[{"label":"Display","value":"6.9-inch Super Retina XDR OLED, ProMotion up to 120Hz"},{"label":"Chip","value":"A18 Pro"},{"label":"Rear camera","value":"48MP Fusion Main, 48MP Ultra Wide, 12MP 5x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"USB-C"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-16', 'iPhone 16', 'iphone-16-series', 'dual-vertical', 'Pre-owned iPhone 16. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.1-inch Super Retina XDR OLED"},{"label":"Chip","value":"A18"},{"label":"Rear camera","value":"48MP Fusion Main, 12MP Ultra Wide"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"USB-C"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-15-pro-max', 'iPhone 15 Pro Max', 'iphone-15-series', 'pro-square', 'Pre-owned iPhone 15 Pro Max. Message us on WhatsApp before you order to confirm the storage, colour and battery health of the phones we have.', '[{"label":"Display","value":"6.7-inch Super Retina XDR OLED, ProMotion up to 120Hz"},{"label":"Chip","value":"A17 Pro"},{"label":"Rear camera","value":"48MP Main, 12MP Ultra Wide, 12MP 5x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"USB-C"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-14-pro-max', 'iPhone 14 Pro Max', 'iphone-14-series', 'pro-square', 'Pre-owned iPhone 14 Pro Max. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.7-inch Super Retina XDR OLED, ProMotion up to 120Hz"},{"label":"Chip","value":"A16 Bionic"},{"label":"Rear camera","value":"48MP Main, 12MP Ultra Wide, 12MP 3x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-13-pro-max', 'iPhone 13 Pro Max', 'other-iphones', 'pro-square', 'Pre-owned iPhone 13 Pro Max. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.7-inch Super Retina XDR OLED, ProMotion up to 120Hz"},{"label":"Chip","value":"A15 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide, 12MP 3x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-13', 'iPhone 13', 'other-iphones', 'dual-diagonal', 'Pre-owned iPhone 13. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.1-inch Super Retina XDR OLED"},{"label":"Chip","value":"A15 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-12-pro-max', 'iPhone 12 Pro Max', 'other-iphones', 'pro-square', 'Pre-owned iPhone 12 Pro Max. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.7-inch Super Retina XDR OLED"},{"label":"Chip","value":"A14 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide, 12MP 2.5x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-12', 'iPhone 12', 'other-iphones', 'dual-square', 'Pre-owned iPhone 12. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.1-inch Super Retina XDR OLED"},{"label":"Chip","value":"A14 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, false),
  ('iphone-11-pro-max', 'iPhone 11 Pro Max', 'other-iphones', 'pro-square', 'Pre-owned iPhone 11 Pro Max. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.5-inch Super Retina XDR OLED"},{"label":"Chip","value":"A13 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide, 12MP 2x Telephoto"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, false),
  ('iphone-11', 'iPhone 11', 'other-iphones', 'dual-square', 'Pre-owned iPhone 11. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.1-inch Liquid Retina HD LCD"},{"label":"Chip","value":"A13 Bionic"},{"label":"Rear camera","value":"12MP Main, 12MP Ultra Wide"},{"label":"Front camera","value":"12MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP68"},{"label":"Security","value":"Face ID"}]'::jsonb, true),
  ('iphone-xr', 'iPhone XR', 'other-iphones', 'single', 'Pre-owned iPhone XR. Message us on WhatsApp before you order to confirm the colour and battery health of the phones we have.', '[{"label":"Display","value":"6.1-inch Liquid Retina HD LCD"},{"label":"Chip","value":"A12 Bionic"},{"label":"Rear camera","value":"12MP Wide"},{"label":"Front camera","value":"7MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP67"},{"label":"Security","value":"Face ID"}]'::jsonb, false),
  ('iphone-x', 'iPhone X', 'other-iphones', 'dual-pill', 'Pre-owned iPhone X. Message us on WhatsApp before you order to confirm the storage, colour and battery health of the phones we have.', '[{"label":"Display","value":"5.8-inch Super Retina HD OLED"},{"label":"Chip","value":"A11 Bionic"},{"label":"Rear camera","value":"12MP Wide, 12MP 2x Telephoto"},{"label":"Front camera","value":"7MP TrueDepth"},{"label":"Connector","value":"Lightning"},{"label":"Water and dust resistance","value":"IP67"},{"label":"Security","value":"Face ID"}]'::jsonb, false)
  ) AS p(slug, name, category, art, description, specs, featured)
  JOIN "categories" c ON c.slug = p.category
  ON CONFLICT ("slug") DO NOTHING
  RETURNING "id", "slug"
), options AS (
  INSERT INTO "product_variants" ("product_id", "storage", "condition", "price", "stock", "sort")
  SELECT added.id, v.storage, 'used', v.price, 10, v.sort
  FROM (VALUES
  ('iphone-16-pro-max', NULL, 1850000, 0),
  ('iphone-16', '128GB', 1400000, 0),
  ('iphone-15-pro-max', NULL, 1450000, 0),
  ('iphone-14-pro-max', '128GB', 1050000, 0),
  ('iphone-13-pro-max', '128GB', 880000, 0),
  ('iphone-13', '128GB', 600000, 0),
  ('iphone-13', '256GB', 630000, 1),
  ('iphone-12-pro-max', '128GB', 580000, 0),
  ('iphone-12-pro-max', '256GB', 630000, 1),
  ('iphone-12', '128GB', 480000, 0),
  ('iphone-11-pro-max', '256GB', 480000, 0),
  ('iphone-11', '128GB', 350000, 0),
  ('iphone-xr', '64GB', 235000, 0),
  ('iphone-xr', '128GB', 280000, 1),
  ('iphone-x', NULL, 200000, 0)
  ) AS v(slug, storage, price, sort)
  JOIN added ON added.slug = v.slug
  RETURNING "id", "stock"
)
INSERT INTO "inventory_movements" ("variant_id", "delta", "reason") SELECT "id", "stock", 'opening_stock' FROM options;
