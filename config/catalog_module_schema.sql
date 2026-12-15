-- Catalog module upgrade for the existing mithi_v2 schema.
-- The project owner reported applying this migration successfully in Navicat.
-- The assistant did not execute it or independently verify the live database.
--
-- This is an upgrade, not a standalone database setup. It assumes the
-- existing categories and products tables shown in Navicat are present.
-- Before re-running it, have the team back up mithi_v2 and verify the current
-- schema; conditional DDL does not repair pre-existing incompatible objects.
--
-- This migration is rerunnable. It uses conditional SQL to avoid adding
-- columns, indexes, or constraints that already exist. It is also designed
-- to keep existing category and product data.

USE mithi_v2;

-- -------------------------------------------------------------------------
-- Read-only preflight checks
-- -------------------------------------------------------------------------
-- Run these first and keep the results for the migration review:
--   SHOW COLUMNS FROM categories;
--   SHOW COLUMNS FROM products;
--   SHOW TABLES LIKE 'brands';
--   SHOW TABLES LIKE 'portal_catalog_terms';
--   SHOW TABLES LIKE 'terms';
--   SHOW TABLES LIKE 'product_terms';
--   SHOW TABLES LIKE 'attributes';
--   SHOW TABLES LIKE 'category_attributes';
--   SHOW TABLES LIKE 'product_attribute_values';
--   SHOW TABLES LIKE 'catalog_%';
--   SHOW TABLES LIKE 'category_catalog_%';

-- -------------------------------------------------------------------------
-- Featured category support
-- -------------------------------------------------------------------------
SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE categories ADD COLUMN is_featured TINYINT(1) NOT NULL DEFAULT 0',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'categories'
      AND COLUMN_NAME = 'is_featured'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE categories ADD COLUMN featured_sort_order INT NOT NULL DEFAULT 0',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'categories'
      AND COLUMN_NAME = 'featured_sort_order'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE categories ADD KEY idx_categories_featured (is_featured, featured_sort_order)',
        'SELECT 1'
    )
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'categories'
      AND INDEX_NAME = 'idx_categories_featured'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

-- -------------------------------------------------------------------------
-- Normalized brand support
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS brands (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_brands_name (name),
    KEY idx_brands_slug (slug),
    KEY idx_brands_active_name (is_active, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE products ADD COLUMN brand_id BIGINT UNSIGNED NULL',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'products'
      AND COLUMN_NAME = 'brand_id'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE products ADD KEY idx_products_brand_id (brand_id)',
        'SELECT 1'
    )
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'products'
      AND INDEX_NAME = 'idx_products_brand_id'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

SET @sql = (
    SELECT IF(
        COUNT(*) = 0,
        'ALTER TABLE products ADD CONSTRAINT fk_products_brand FOREIGN KEY (brand_id) REFERENCES brands (id) ON UPDATE CASCADE ON DELETE SET NULL',
        'SELECT 1'
    )
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'products'
      AND CONSTRAINT_NAME = 'fk_products_brand'
);
PREPARE statement FROM @sql;
EXECUTE statement;
DEALLOCATE PREPARE statement;

-- Retain products.brand for compatibility and backfill brand_id.
-- INSERT IGNORE is safer when rerun, but duplicate names still require a
-- unique normalized name to exist in the brands table.
INSERT IGNORE INTO brands (name, slug)
SELECT DISTINCT
    TRIM(p.brand),
    TRIM(BOTH '-' FROM LOWER(REPLACE(TRIM(p.brand), ' ', '-')))
FROM products p
WHERE p.brand IS NOT NULL AND TRIM(p.brand) <> '';

UPDATE products p
INNER JOIN brands b ON b.name = TRIM(p.brand)
SET p.brand_id = b.id
WHERE p.brand IS NOT NULL
  AND TRIM(p.brand) <> ''
  AND p.brand_id IS NULL;

-- -------------------------------------------------------------------------
-- Product tags and search keywords
-- -------------------------------------------------------------------------
-- `portal_catalog_terms` has a separate schema and is not the term dictionary.
-- Use the existing `terms` and `product_terms` tables for product tags/keywords.
CREATE TABLE IF NOT EXISTS terms (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    term VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    term_type ENUM('tag', 'keyword') NOT NULL DEFAULT 'tag',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_terms_type_slug (term_type, slug),
    KEY idx_terms_term (term)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS product_terms (
    product_id BIGINT UNSIGNED NOT NULL,
    term_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (product_id, term_id),
    KEY idx_product_terms_term (term_id),
    CONSTRAINT fk_product_terms_product
        FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_product_terms_term
        FOREIGN KEY (term_id) REFERENCES terms (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------------------
-- Flexible product attributes. The existing attributes tables are used here;
-- `portal_catalog_terms` is a separate portal table and is not modified.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attributes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    value_type ENUM('text', 'number', 'boolean') NOT NULL DEFAULT 'text',
    is_filterable TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_attributes_slug (slug),
    UNIQUE KEY uq_attributes_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS category_attributes (
    category_id BIGINT UNSIGNED NOT NULL,
    attribute_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (category_id, attribute_id),
    KEY idx_category_attributes_attribute (attribute_id),
    CONSTRAINT fk_category_attributes_category
        FOREIGN KEY (category_id) REFERENCES categories (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_category_attributes_attribute
        FOREIGN KEY (attribute_id) REFERENCES attributes (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS product_attribute_values (
    product_id BIGINT UNSIGNED NOT NULL,
    attribute_id BIGINT UNSIGNED NOT NULL,
    attribute_value VARCHAR(500) NOT NULL,
    PRIMARY KEY (product_id, attribute_id),
    KEY idx_product_attribute_values_attribute (attribute_id),
    CONSTRAINT fk_product_attribute_values_product
        FOREIGN KEY (product_id) REFERENCES products (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_product_attribute_values_attribute
        FOREIGN KEY (attribute_id) REFERENCES attributes (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------------------
-- Post-migration read-only checks
-- -------------------------------------------------------------------------
-- SELECT COUNT(*) AS products_without_brand_link
-- FROM products
-- WHERE brand IS NOT NULL
--   AND TRIM(brand) <> ''
--   AND brand_id IS NULL;
--
-- SELECT COUNT(*) AS featured_categories
-- FROM categories
-- WHERE is_featured = 1;
