-- Remove old placeholder products
USE mithi_v2;

-- Delete old placeholder products by name (using LIKE to catch variations)
DELETE FROM product_images WHERE product_id IN (
    SELECT id FROM products WHERE 
    name LIKE '%Dawn%' OR
    name LIKE '%Safeguard Soap%' OR
    name LIKE '%Kulay Tubig%' OR
    name LIKE '%Acrylic Paint%' OR
    name LIKE '%Drawing Set%' OR
    name LIKE '%Drawing Kit%' OR
    name LIKE '%Premium Marker%' OR
    name LIKE '%VS1%' OR
    name LIKE '%Sabon%' OR
    name LIKE '%5090%'
);

DELETE FROM inventory WHERE product_id IN (
    SELECT id FROM products WHERE 
    name LIKE '%Dawn%' OR
    name LIKE '%Safeguard Soap%' OR
    name LIKE '%Kulay Tubig%' OR
    name LIKE '%Acrylic Paint%' OR
    name LIKE '%Drawing Set%' OR
    name LIKE '%Drawing Kit%' OR
    name LIKE '%Premium Marker%' OR
    name LIKE '%VS1%' OR
    name LIKE '%Sabon%' OR
    name LIKE '%5090%'
);

DELETE FROM products WHERE 
name LIKE '%Dawn%' OR
name LIKE '%Safeguard Soap%' OR
name LIKE '%Kulay Tubig%' OR
name LIKE '%Acrylic Paint%' OR
name LIKE '%Drawing Set%' OR
name LIKE '%Drawing Kit%' OR
name LIKE '%Premium Marker%' OR
name LIKE '%VS1%' OR
name LIKE '%Sabon%' OR
name LIKE '%5090%';
