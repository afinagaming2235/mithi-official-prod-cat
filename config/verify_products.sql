-- Verify all products have correct names, descriptions, and prices
USE mithi_v2;

-- Check all current products
SELECT 
    id,
    name,
    slug,
    description,
    base_price,
    sale_price,
    brand,
    status,
    created_at
FROM products
ORDER BY id DESC;

-- Check product images
SELECT 
    p.id,
    p.name,
    pi.url,
    pi.alt
FROM products p
LEFT JOIN product_images pi ON p.id = pi.product_id
ORDER BY p.id DESC;

-- Check inventory
SELECT 
    p.id,
    p.name,
    i.quantity
FROM products p
LEFT JOIN inventory i ON p.id = i.product_id
ORDER BY p.id DESC;
