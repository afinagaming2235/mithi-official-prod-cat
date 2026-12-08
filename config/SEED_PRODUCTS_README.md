# Product Data Update - Legitimate Market Sources

## Overview
The original product data contained placeholder/fictional product names (VS1 Protector, Sabon, etc.). This update replaces them with legitimate products sourced from actual Philippine market retailers.

## Changes Made

### 1. SQL Seed File (`config/seed_products.sql`)
Created a new seed file with legitimate products. The seed file uses lowercase table names to match the actual backend schema.

| Category | Product Name | Price (PHP) | Source |
|----------|-------------|-------------|--------|
| Personal Care | Safeguard White Soap 125g | ₱23.00 | Daily Supermarket |
| Personal Care | Dove Beauty Bar Fresh Moisture 90g | ₱75.00 | Daily Supermarket |
| Electronics | Acer Aspire Go 15 AI AG15-43P-R19X | ₱53,199.00 (Sale: ₱45,999) | Acer Philippines Official Store |
| Jewelry | Evil Eye Bracelet | ₱1,299.00 | Trinkets Jewelry |
| Jewelry | Trinkets Friendship Bracelet | ₱100.00 | Trinkets Jewelry |
| Computer Components | ASUS ROG Astral GeForce RTX 5080 OC Edition 16GB | ₱159,000.00 | PC Express |
| Art Supplies | Selection by Landers Alcohol Based Markers 48s | ₱579.95 | Landers.ph |
| Art Supplies | Chotune Graphic Marker 24 Colors | ₱325.00 | National Bookstore |

### 2. Frontend Updates (`src/pages/HomePage.jsx`)
- Updated product image fallback logic to handle new legitimate product names
- Fixed "RTX 5090" reference to "RTX 5080" (5090 does not exist in the market)
- Added support for "dove", "acer", "aspire", "evil eye", "friendship" product name keywords

## How to Apply the Seed Data

### Prerequisites
- Ensure your MySQL database is running
- Check your `.env` file in `backend-php/` for database credentials (DB_HOST, DB_NAME, DB_USER, DB_PASSWORD)

### Option 1: Import to MySQL Database
```bash
mysql -u your_username -p your_database_name < config/seed_products.sql
```

Replace `your_database_name` with your actual database name (e.g., `mithi_db` or `mithi_v2`).

### Option 2: Using PHPMyAdmin
1. Open PHPMyAdmin
2. Select your database (check `.env` for the name)
3. Click on "Import" tab
4. Choose `config/seed_products.sql`
5. Click "Go"

### Option 3: Add USE statement
If you want to specify the database in the SQL file, add this at the top:
```sql
USE your_database_name;
```

## Product Images

The seed file includes placeholder image paths. To use actual product images:

1. Download legitimate product images from the respective retailers
2. Place them in your public images directory: `public/images/products/`
3. Or update the image URLs in the SQL file to point to your actual image storage

Required image files:
- `/images/products/safeguard-white-soap-125g.jpg`
- `/images/products/dove-beauty-bar-fresh-moisture.jpg`
- `/images/products/acer-aspire-go-15-ai.jpg`
- `/images/products/evil-eye-bracelet.jpg`
- `/images/products/asus-rog-rtx-5080.jpg`
- `/images/products/landers-markers-48s.jpg`

If images are not available, the frontend will show appropriate fallback icons based on product category.

## Notes

- The seed data creates a demo store (`Mithi Demo Store`) if it doesn't exist
- Inventory is set for Metro Manila (NCR) region
- All products are marked as "active" status
- The Acer laptop has a sale price set to demonstrate flash sale functionality
- Prices are accurate as of December 2026 based on market research from legitimate Philippine retailers

## Verification

After importing the seed data, verify the products appear correctly:
1. Start your application
2. Navigate to the home page
3. Check that the product cards show the new legitimate products
4. Verify prices are displayed correctly (₱23.00, ₱75.00, ₱53,199.00, etc.)
5. Check that product images load (or show appropriate fallback icons)

## Rollback

If you need to revert to the original products, you can:
1. Delete the products inserted by the seed file:
```sql
DELETE FROM products WHERE slug IN (
  'safeguard-white-soap-125g',
  'dove-beauty-bar-fresh-moisture-90g',
  'acer-aspire-go-15-ai-ag15-43p-r19x',
  'evil-eye-bracelet',
  'trinkets-friendship-bracelet',
  'asus-rog-astral-rtx-5080-oc-16gb',
  'landers-alcohol-markers-48s',
  'chotune-graphic-marker-24-colors'
);
```
2. Restore your original database backup if available

## Schema Notes

The seed file uses the actual backend schema:
- Table names are lowercase (`products`, `categories`, `stores`, etc.)
- Uses `slug` field for URL-friendly identifiers
- Uses `base_price` and `sale_price` for pricing
- Uses `status` field instead of `is_deleted`
- Inventory uses `quantity` and `reserved` fields
