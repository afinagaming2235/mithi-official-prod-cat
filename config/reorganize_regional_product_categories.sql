-- Align the database category labels with the product catalog and storefront.
-- This preserves category IDs, keeps empty categories, and only deactivates
-- Test Category if it has no remaining products.
-- Store region values are intentionally left unchanged.

USE mithi_v2;

START TRANSACTION;

UPDATE categories SET name = 'Fashion & Accessories', slug = 'fashion-accessories'
WHERE id = 5 AND name IN ('Fashion', 'Fashion & Accessories');

UPDATE categories SET name = 'Arts, Crafts & Home', slug = 'arts-crafts-home'
WHERE id = 4 AND name IN ('Home & Living', 'Arts, Crafts & Home');

UPDATE categories SET name = 'Beauty & Personal Care', slug = 'beauty-personal-care'
WHERE id = 7 AND name IN ('Beauty', 'Beauty & Personal Care');

UPDATE categories SET name = 'Health & Wellness', slug = 'health-wellness'
WHERE id = 3 AND name IN ('Wellness', 'Health & Wellness');

UPDATE categories SET name = 'Jewelry & Accessories', slug = 'jewelry-accessories'
WHERE id = 2 AND name IN ('Jewelry', 'Jewelry & Accessories');

-- Product 55 is a bag/accessory, not a home-living item.
UPDATE products
SET category_id = 5
WHERE id = 55
  AND category_id IN (4, 5)
  AND EXISTS (
      SELECT 1 FROM categories
      WHERE id = 5 AND name = 'Fashion & Accessories'
  );

-- Products 49-52 are durian food products currently under Test Category.
UPDATE products
SET category_id = 12
WHERE id IN (49, 50, 51, 52)
  AND category_id = 9
  AND EXISTS (
      SELECT 1 FROM categories
      WHERE id = 12 AND name = 'Food & Beverages'
  );

-- Keep Test Category in the database, but hide it if now unused.
UPDATE categories
SET is_active = 0
WHERE id = 9
  AND name = 'Test Category'
  AND NOT EXISTS (
      SELECT 1 FROM products WHERE category_id = 9
  );

COMMIT;

-- Verify the affected products and category status:
-- SELECT p.id, p.name, c.name AS category
-- FROM products p
-- LEFT JOIN categories c ON c.id = p.category_id
-- WHERE p.id IN (43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56)
-- ORDER BY p.id;
--
-- SELECT id, name, is_active FROM categories WHERE id = 9;
