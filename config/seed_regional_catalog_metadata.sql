-- Add Admin catalog metadata for the confirmed regional products:
-- products 49-52 (durian foods) and product 55 (rattan bag).
-- Brand rows are created only when the existing brand value is also present
-- in that product's name. No brand is inferred from a region or category.
--
-- Run after catalog_module_schema.sql. Review the product/category IDs below
-- before applying this script to the shared database. Pause category creation
-- in Admin while running it so the explicit category IDs cannot collide.

USE mithi_v2;

-- Read-only preflight:
-- SELECT id, name, category_id, brand FROM products
-- WHERE id BETWEEN 43 AND 56 ORDER BY id;
-- SELECT id, name, parent_id FROM categories ORDER BY id;

START TRANSACTION;

-- Add only the subcategories supported by the confirmed product data.
-- TiDB does not support SELECT ... INTO @variable. Allocate IDs from the
-- current maximum; avoid concurrent category creation while this runs.
SET @last_category_id = (
    SELECT id
    FROM categories
    ORDER BY id DESC
    LIMIT 1
);
SET @next_category_id = @last_category_id + 1;

INSERT INTO categories (
    id, parent_id, name, slug, description, image_url, sort_order,
    is_active, is_featured, featured_sort_order
)
SELECT
    @next_category_id, 5, 'Rattan Bags', 'rattan-bags',
    'Bags made with rattan.', NULL, 1,
    1, 0, 0
FROM DUAL
WHERE EXISTS (SELECT 1 FROM categories WHERE id = 5)
  AND NOT EXISTS (
      SELECT 1 FROM categories
      WHERE parent_id = 5 AND slug = 'rattan-bags'
  );

SET @last_category_id = (
    SELECT id
    FROM categories
    ORDER BY id DESC
    LIMIT 1
);
SET @next_category_id = @last_category_id + 1;

INSERT INTO categories (
    id, parent_id, name, slug, description, image_url, sort_order,
    is_active, is_featured, featured_sort_order
)
SELECT
    @next_category_id, 12, 'Durian Products', 'durian-products',
    'Food products made with durian.', NULL, 1,
    1, 0, 0
FROM DUAL
WHERE EXISTS (SELECT 1 FROM categories WHERE id = 12)
  AND NOT EXISTS (
      SELECT 1 FROM categories
      WHERE parent_id = 12 AND slug = 'durian-products'
  );

-- Put the confirmed products in their specific subcategories. The old parent
-- IDs are included so this also works if the category-reorganization script
-- has not been applied yet.
UPDATE products p
INNER JOIN categories c ON c.parent_id = 12 AND c.slug = 'durian-products'
SET p.category_id = c.id
WHERE p.id BETWEEN 49 AND 52
  AND p.category_id IN (9, 12);

UPDATE products p
INNER JOIN categories c ON c.parent_id = 5 AND c.slug = 'rattan-bags'
SET p.category_id = c.id
WHERE p.id = 55
  AND p.category_id IN (4, 5);

-- Add verified product brands from the current product batch only.
INSERT IGNORE INTO brands (name, slug)
SELECT DISTINCT
    TRIM(p.brand),
    TRIM(BOTH '-' FROM LOWER(REPLACE(TRIM(p.brand), ' ', '-')))
FROM products p
WHERE p.id BETWEEN 43 AND 56
  AND p.brand IS NOT NULL
  AND TRIM(p.brand) <> ''
  AND p.name LIKE CONCAT('%', TRIM(p.brand), '%');

UPDATE products p
INNER JOIN brands b ON b.name = TRIM(p.brand)
SET p.brand_id = b.id
WHERE p.id BETWEEN 43 AND 56
  AND p.brand IS NOT NULL
  AND TRIM(p.brand) <> ''
  AND p.name LIKE CONCAT('%', TRIM(p.brand), '%');

-- Add only terms that directly describe the confirmed products.
INSERT INTO terms (term, slug, term_type) VALUES
    ('Durian', 'durian', 'tag'),
    ('Rattan bag', 'rattan-bag', 'tag'),
    ('Regional product', 'regional-product', 'tag'),
    ('Durian products', 'durian-products', 'keyword'),
    ('Rattan bag', 'rattan-bag', 'keyword')
ON DUPLICATE KEY UPDATE term = VALUES(term);

INSERT IGNORE INTO product_terms (product_id, term_id)
SELECT p.id, t.id
FROM products p
INNER JOIN terms t ON t.term_type = 'tag'
WHERE p.id BETWEEN 49 AND 52
  AND t.slug IN ('durian', 'regional-product');

INSERT IGNORE INTO product_terms (product_id, term_id)
SELECT p.id, t.id
FROM products p
INNER JOIN terms t ON t.term_type = 'keyword' AND t.slug = 'durian-products'
WHERE p.id BETWEEN 49 AND 52;

INSERT IGNORE INTO product_terms (product_id, term_id)
SELECT p.id, t.id
FROM products p
INNER JOIN terms t ON t.term_type = 'tag'
WHERE p.id = 55
  AND t.slug IN ('rattan-bag', 'regional-product');

INSERT IGNORE INTO product_terms (product_id, term_id)
SELECT p.id, t.id
FROM products p
INNER JOIN terms t ON t.term_type = 'keyword' AND t.slug = 'rattan-bag'
WHERE p.id = 55;

-- Create category attributes for sellers/admins to fill in on each product.
-- This does not invent attribute values for existing products.
INSERT INTO attributes (name, slug, value_type, is_filterable) VALUES
    ('Flavor', 'flavor', 'text', 1),
    ('Ingredients', 'ingredients', 'text', 1),
    ('Net weight', 'net-weight', 'text', 1),
    ('Shelf life', 'shelf-life', 'text', 1),
    ('Material', 'material', 'text', 1),
    ('Color', 'color', 'text', 1),
    ('Size', 'size', 'text', 1),
    ('Bag style', 'bag-style', 'text', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT IGNORE INTO category_attributes (category_id, attribute_id)
SELECT c.id, a.id
FROM categories c
INNER JOIN attributes a ON a.slug IN ('flavor', 'ingredients', 'net-weight', 'shelf-life')
WHERE c.id = 12
   OR (c.parent_id = 12 AND c.slug = 'durian-products');

INSERT IGNORE INTO category_attributes (category_id, attribute_id)
SELECT c.id, a.id
FROM categories c
INNER JOIN attributes a ON a.slug IN ('material', 'color', 'size', 'bag-style')
WHERE c.id = 5
   OR (c.parent_id = 5 AND c.slug = 'rattan-bags');

COMMIT;

-- Read-only verification:
-- SELECT id, name, parent_id FROM categories WHERE parent_id IN (5, 12) ORDER BY parent_id, name;
-- SELECT b.name, COUNT(p.id) AS linked_products
-- FROM brands b LEFT JOIN products p ON p.brand_id = b.id
-- WHERE p.id BETWEEN 43 AND 56 GROUP BY b.id, b.name ORDER BY b.name;
-- SELECT p.id, p.name, GROUP_CONCAT(CONCAT(t.term_type, ': ', t.term) ORDER BY t.term_type, t.term SEPARATOR ', ') AS terms
-- FROM products p LEFT JOIN product_terms pt ON pt.product_id = p.id
-- LEFT JOIN terms t ON t.id = pt.term_id
-- WHERE p.id IN (49, 50, 51, 52, 55) GROUP BY p.id, p.name ORDER BY p.id;
-- SELECT c.name AS category, a.name AS attribute
-- FROM category_attributes ca
-- JOIN categories c ON c.id = ca.category_id
-- JOIN attributes a ON a.id = ca.attribute_id
-- WHERE c.id IN (5, 12) ORDER BY c.name, a.name;
