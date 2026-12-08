-- Delete the old RTX 5090 product (the legitimate RTX 5080 already exists from seed file)
USE mithi_v2;

-- Delete the old RTX 5090 product
DELETE FROM product_images WHERE product_id IN (SELECT id FROM products WHERE name LIKE '%5090%');
DELETE FROM inventory WHERE product_id IN (SELECT id FROM products WHERE name LIKE '%5090%');
DELETE FROM products WHERE name LIKE '%5090%';
