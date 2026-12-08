-- Standardize all product names to be consistent across all sections
USE mithi_v2;

-- Update product names to consistent legitimate names (only if slug doesn't already match)
UPDATE products SET 
    name = 'Safeguard White Soap 125g',
    slug = 'safeguard-white-soap-125g',
    description = 'Classic white germ protection soap for daily bathing. Trusted protection for the whole family.',
    base_price = 23.00,
    sale_price = NULL,
    brand = 'Safeguard'
WHERE name LIKE '%Safeguard%' AND name NOT LIKE '%Dove%' AND slug != 'safeguard-white-soap-125g';

UPDATE products SET 
    name = 'Dove Beauty Bar Fresh Moisture 90g',
    slug = 'dove-beauty-bar-fresh-moisture-90g',
    description = 'Beauty bar with 1/4 moisturizing cream for soft, smooth skin. Gentle cleansing with moisturizing benefits.',
    base_price = 75.00,
    sale_price = NULL,
    brand = 'Dove'
WHERE name LIKE '%Dove%' AND slug != 'dove-beauty-bar-fresh-moisture-90g';

UPDATE products SET 
    name = 'Acer Aspire Go 15 AI AG15-43P-R19X',
    slug = 'acer-aspire-go-15-ai-ag15-43p-r19x',
    description = '15.6" Full HD IPS display, AMD Ryzen 5 7640HS, 16GB DDR5 RAM, 512GB NVMe SSD, AMD Radeon 680M Graphics, Windows 11 Home. Perfect for work and entertainment.',
    base_price = 53199.00,
    sale_price = 45999.00,
    brand = 'Acer'
WHERE (name LIKE '%Acer%' OR name LIKE '%Aspire%') AND slug != 'acer-aspire-go-15-ai-ag15-43p-r19x';

UPDATE products SET 
    name = 'Evil Eye Bracelet',
    slug = 'evil-eye-bracelet',
    description = 'Stylish evil eye protection bracelet. Adjustable fit for comfortable wear. Perfect for everyday use and gift-giving.',
    base_price = 1299.00,
    sale_price = NULL,
    brand = 'Trinkets'
WHERE (name LIKE '%Evil Eye%' OR (name LIKE '%Bracelet%' AND name NOT LIKE '%Friendship%')) AND slug != 'evil-eye-bracelet';

UPDATE products SET 
    name = 'Trinkets Friendship Bracelet',
    slug = 'trinkets-friendship-bracelet',
    description = 'Classic friendship bracelet design. Available in various colors. Adjustable and lightweight for daily wear.',
    base_price = 100.00,
    sale_price = NULL,
    brand = 'Trinkets'
WHERE name LIKE '%Friendship%' AND slug != 'trinkets-friendship-bracelet';

UPDATE products SET 
    name = 'ASUS ROG Astral GeForce RTX 5080 OC Edition 16GB',
    slug = 'asus-rog-astral-rtx-5080-oc-16gb',
    description = 'High-performance graphics card with 16GB GDDR7 memory, 256-bit interface. Ray tracing, DLSS 3, and AI-powered graphics for gaming and content creation.',
    base_price = 159000.00,
    sale_price = NULL,
    brand = 'ASUS'
WHERE (name LIKE '%RTX%' OR name LIKE '%Graphics%') AND slug != 'asus-rog-astral-rtx-5080-oc-16gb';

UPDATE products SET 
    name = 'Selection by Landers Alcohol Based Markers 48s',
    slug = 'landers-alcohol-markers-48s',
    description = 'Professional alcohol-based markers set with 48 colors. Dual-ended chisel and bullet nibs for versatile art techniques. Quick-drying ink ideal for illustrations and designs.',
    base_price = 579.95,
    sale_price = NULL,
    brand = 'Landers'
WHERE (name LIKE '%Landers%' OR name LIKE '%Marker%' OR name LIKE '%marker%') AND slug != 'landers-alcohol-markers-48s';

UPDATE products SET 
    name = 'Chotune Graphic Marker 24 Colors Water Based',
    slug = 'chotune-graphic-marker-24-colors',
    description = 'Water-based graphic markers with 24 vibrant colors. Great quality coloring materials for kids, students, and artists. Perfect for school and creative projects.',
    base_price = 325.00,
    sale_price = NULL,
    brand = 'Chotune'
WHERE (name LIKE '%Chotune%' OR name LIKE '%Graphic%') AND slug != 'chotune-graphic-marker-24-colors';
