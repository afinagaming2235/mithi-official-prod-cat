-- Add image for the drawing set product
USE mithi_v2;

-- Find the drawing set product and add an image
UPDATE product_images 
SET url = '/images/products/landers-markers-48s.jpg',
    alt = 'Art Supplies - Drawing Kit'
WHERE product_id IN (SELECT id FROM products WHERE name LIKE '%Drawing Set%' OR name LIKE '%Drawing Kit%');

-- If no image exists for this product, insert one
INSERT INTO product_images (product_id, url, alt, sort_order)
SELECT id, '/images/products/landers-markers-48s.jpg', 'Art Supplies - Drawing Kit', 1
FROM products 
WHERE name LIKE '%Drawing Set%' OR name LIKE '%Drawing Kit%'
AND id NOT IN (SELECT product_id FROM product_images);
