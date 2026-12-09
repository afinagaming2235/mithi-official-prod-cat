-- Legitimate Product Seed Data for Mithi E-Commerce
-- Products sourced from legitimate Philippine market retailers:
-- - Daily Supermarket (personal care)
-- - Acer Philippines Official Store (electronics)
-- - Trinkets Jewelry (jewelry)
-- - PC Express (graphics cards)
-- - Landers.ph and National Bookstore (art supplies)

-- Select the database
USE mithi_v2;

-- Note: This script uses lowercase table names to match the actual backend schema.

-- First, create a demo user if not exists (password: 'password123' - bcrypt hash)
-- Backend schema uses: name, email, password_hash, phone, role
INSERT INTO users (name, email, password_hash, phone, role) VALUES
('Demo Seller', 'demo_seller@mithi.com', '$2y$12$ZnkZzfAQ6qqodvI3sR3cX..CYXdkZs6/QrQ.wgoPqlaWi2EBkD7a2', '09171234567', 'seller')
ON DUPLICATE KEY UPDATE
    name=VALUES(name),
    password_hash=VALUES(password_hash),
    phone=VALUES(phone),
    role=VALUES(role),
    status='active';

SET @user_id = (SELECT id FROM users WHERE email = 'demo_seller@mithi.com' LIMIT 1);

-- First, ensure categories exist
INSERT INTO categories (name, slug, description) VALUES
('Personal Care', 'personal-care', 'Body care, hygiene, and personal wellness products'),
('Electronics', 'electronics', 'Computers, laptops, and electronic devices'),
('Jewelry', 'jewelry', 'Bracelets, necklaces, and fashion accessories'),
('Computer Components', 'computer-components', 'Graphics cards, processors, and PC components'),
('Art Supplies', 'art-supplies', 'Markers, paints, and art materials')
ON DUPLICATE KEY UPDATE description=VALUES(description);

-- Get category IDs (these will be used in product inserts)
SET @personal_care_id = (SELECT id FROM categories WHERE slug = 'personal-care' LIMIT 1);
SET @electronics_id = (SELECT id FROM categories WHERE slug = 'electronics' LIMIT 1);
SET @jewelry_id = (SELECT id FROM categories WHERE slug = 'jewelry' LIMIT 1);
SET @components_id = (SELECT id FROM categories WHERE slug = 'computer-components' LIMIT 1);
SET @art_supplies_id = (SELECT id FROM categories WHERE slug = 'art-supplies' LIMIT 1);

-- Create a test store if not exists (requires owner_id)
-- Note: region and logo_url may not exist in your database schema yet
INSERT INTO stores (owner_id, name, slug, description, status) VALUES
(@user_id, 'Mithi Demo Store', 'mithi-demo-store', 'Demo store for legitimate product showcase', 'active')
ON DUPLICATE KEY UPDATE name='Mithi Demo Store';

SET @store_id = (SELECT id FROM stores WHERE slug = 'mithi-demo-store' LIMIT 1);

-- Insert legitimate products
-- Personal Care Products (from Daily Supermarket)
INSERT INTO products (name, slug, description, base_price, sale_price, category_id, store_id, brand, status, created_at) VALUES
('Safeguard White Soap 125g', 'safeguard-white-soap-125g', 'Classic white germ protection soap for daily bathing. Trusted protection for the whole family.', 23.00, NULL, @personal_care_id, @store_id, 'Safeguard', 'active', NOW()),
('Dove Beauty Bar Fresh Moisture 90g', 'dove-beauty-bar-fresh-moisture-90g', 'Beauty bar with 1/4 moisturizing cream for soft, smooth skin. Gentle cleansing with moisturizing benefits.', 75.00, NULL, @personal_care_id, @store_id, 'Dove', 'active', NOW())
ON DUPLICATE KEY UPDATE base_price=VALUES(base_price);

-- Electronics (from Acer Philippines Official Store)
INSERT INTO products (name, slug, description, base_price, sale_price, category_id, store_id, brand, status, created_at) VALUES
('Acer Aspire Go 15 AI AG15-43P-R19X', 'acer-aspire-go-15-ai-ag15-43p-r19x', '15.6" Full HD IPS display, AMD Ryzen 5 7640HS, 16GB DDR5 RAM, 512GB NVMe SSD, AMD Radeon 680M Graphics, Windows 11 Home. Perfect for work and entertainment.', 53199.00, 45999.00, @electronics_id, @store_id, 'Acer', 'active', NOW())
ON DUPLICATE KEY UPDATE base_price=VALUES(base_price);

-- Jewelry (from Trinkets Jewelry)
INSERT INTO products (name, slug, description, base_price, sale_price, category_id, store_id, brand, status, created_at) VALUES
('Evil Eye Bracelet', 'evil-eye-bracelet', 'Stylish evil eye protection bracelet. Adjustable fit for comfortable wear. Perfect for everyday use and gift-giving.', 1299.00, NULL, @jewelry_id, @store_id, 'Trinkets', 'active', NOW()),
('Trinkets Friendship Bracelet', 'trinkets-friendship-bracelet', 'Classic friendship bracelet design. Available in various colors. Adjustable and lightweight for daily wear.', 100.00, NULL, @jewelry_id, @store_id, 'Trinkets', 'active', NOW())
ON DUPLICATE KEY UPDATE base_price=VALUES(base_price);

-- Computer Components (from PC Express)
INSERT INTO products (name, slug, description, base_price, sale_price, category_id, store_id, brand, status, created_at) VALUES
('ASUS ROG Astral GeForce RTX 5080 OC Edition 16GB', 'asus-rog-astral-rtx-5080-oc-16gb', 'High-performance graphics card with 16GB GDDR7 memory, 256-bit interface. Ray tracing, DLSS 3, and AI-powered graphics for gaming and content creation.', 159000.00, NULL, @components_id, @store_id, 'ASUS', 'active', NOW())
ON DUPLICATE KEY UPDATE base_price=VALUES(base_price);

-- Art Supplies (from Landers.ph and National Bookstore)
INSERT INTO products (name, slug, description, base_price, sale_price, category_id, store_id, brand, status, created_at) VALUES
('Selection by Landers Alcohol Based Markers 48s', 'landers-alcohol-markers-48s', 'Professional alcohol-based markers set with 48 colors. Dual-ended chisel and bullet nibs for versatile art techniques. Quick-drying ink ideal for illustrations and designs.', 579.95, NULL, @art_supplies_id, @store_id, 'Landers', 'active', NOW()),
('Chotune Graphic Marker 24 Colors Water Based', 'chotune-graphic-marker-24-colors', 'Water-based graphic markers with 24 vibrant colors. Great quality coloring materials for kids, students, and artists. Perfect for school and creative projects.', 325.00, NULL, @art_supplies_id, @store_id, 'Chotune', 'active', NOW())
ON DUPLICATE KEY UPDATE base_price=VALUES(base_price);

-- Insert product images (placeholder URLs - replace with actual product images)
SET @prod1_id = (SELECT id FROM products WHERE slug = 'safeguard-white-soap-125g' LIMIT 1);
SET @prod2_id = (SELECT id FROM products WHERE slug = 'dove-beauty-bar-fresh-moisture-90g' LIMIT 1);
SET @prod3_id = (SELECT id FROM products WHERE slug = 'acer-aspire-go-15-ai-ag15-43p-r19x' LIMIT 1);
SET @prod4_id = (SELECT id FROM products WHERE slug = 'evil-eye-bracelet' LIMIT 1);
SET @prod5_id = (SELECT id FROM products WHERE slug = 'asus-rog-astral-rtx-5080-oc-16gb' LIMIT 1);
SET @prod6_id = (SELECT id FROM products WHERE slug = 'landers-alcohol-markers-48s' LIMIT 1);

INSERT INTO product_images (product_id, url, alt, sort_order) VALUES
(@prod1_id, '/images/products/safeguard-white-soap-125g.jpg', 'Safeguard White Soap 125g', 1),
(@prod2_id, '/images/products/dove-beauty-bar-fresh-moisture.jpg', 'Dove Beauty Bar Fresh Moisture 90g', 1),
(@prod3_id, '/images/products/acer-aspire-go-15-ai.jpg', 'Acer Aspire Go 15 AI Laptop', 1),
(@prod4_id, '/images/products/evil-eye-bracelet.jpg', 'Evil Eye Protection Bracelet', 1),
(@prod5_id, '/images/products/asus-rog-rtx-5080.jpg', 'ASUS ROG Astral RTX 5080 Graphics Card', 1),
(@prod6_id, '/images/products/landers-markers-48s.jpg', 'Landers Alcohol Based Markers 48 Colors', 1)
ON DUPLICATE KEY UPDATE url=VALUES(url);

-- Insert inventory records (backend schema: product_id, variant_id, quantity)
INSERT INTO inventory (product_id, variant_id, quantity) VALUES
(@prod1_id, NULL, 100),
(@prod2_id, NULL, 75),
(@prod3_id, NULL, 15),
(@prod4_id, NULL, 50),
(@prod5_id, NULL, 8),
(@prod6_id, NULL, 60)
ON DUPLICATE KEY UPDATE quantity=VALUES(quantity);
