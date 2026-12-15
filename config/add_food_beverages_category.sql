-- Add one top-level Food & Beverages category to mithi_v2.
-- Safe to rerun: skips insertion if the category name or slug already exists.
-- This does not create food subcategories or modify existing categories.

USE mithi_v2;

INSERT INTO categories (
    id,
    parent_id,
    name,
    slug,
    description,
    image_url,
    sort_order,
    is_active,
    is_featured,
    featured_sort_order
)
SELECT
    (SELECT COALESCE(MAX(id), 0) + 1 FROM categories),
    NULL,
    'Food & Beverages',
    'food-beverages',
    'Food and drink products from local sellers.',
    NULL,
    COALESCE(
        (SELECT MAX(sort_order) + 1 FROM categories WHERE parent_id IS NULL),
        0
    ),
    1,
    0,
    0
WHERE NOT EXISTS (
    SELECT 1
    FROM categories
    WHERE slug = 'food-beverages'
       OR LOWER(name) = LOWER('Food & Beverages')
);

-- Confirm the parent category exists:
-- SELECT id, parent_id, name, slug, is_active
-- FROM categories
-- WHERE slug = 'food-beverages';
