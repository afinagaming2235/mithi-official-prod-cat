# Product Images Download Guide

This guide provides direct links to download legitimate product images from the actual retailers.

## Image Download Instructions

### 1. Create the images directory
Create this folder if it doesn't exist:
```
public/images/products/
```

### 2. Download the images from the sources below

---

## Product 1: Safeguard White Soap 125g
**Source:** Watsons Philippines
**Product URL:** https://www.watsons.com.ph/safeguard-safeguard-bar-soap-pure-white-125g-x-1/p/BP_10040813

**Instructions:**
1. Visit the product page above
2. Right-click on the product image and "Save Image As..."
3. Save as: `safeguard-white-soap-125g.jpg`
4. Place in: `public/images/products/`

---

## Product 2: Dove Beauty Bar Fresh Moisture 90g
**Source:** Dove Official Website
**Product URL:** https://www.dove.com/my/washing-and-bathing/beauty-bar.html

**Instructions:**
1. Visit the product page above
2. Right-click on the White Beauty Bar or Fresh Moisture image
3. Save as: `dove-beauty-bar-fresh-moisture.jpg`
4. Place in: `public/images/products/`

---

## Product 3: Acer Aspire Go 15 AI AG15-43P-R19X
**Source:** Acer Philippines Official Store
**Product URL:** https://store.acer.com/en-ph/aspire-go-15-ai-ag15-43p-r19x-opi-pure-silver

**Instructions:**
1. Visit the product page above
2. Right-click on the laptop image and "Save Image As..."
3. Save as: `acer-aspire-go-15-ai.jpg`
4. Place in: `public/images/products/`

---

## Product 4: Evil Eye Bracelet
**Source:** Trinkets Jewelry (Philippines)
**Product URL:** https://www.weartrinkets.com/collections/bracelets

**Instructions:**
1. Visit the product page above
2. Find the "Evil Eye Bracelet" (₱1,299.00)
3. Right-click on the bracelet image
4. Save as: `evil-eye-bracelet.jpg`
5. Place in: `public/images/products/`

**Alternative Source:** The Mala Tree Philippines
**Product URL:** https://www.themalatree.com/scam-protection-bracelet/
- This has an evil eye bracelet design suitable for the product

---

## Product 5: ASUS ROG Astral RTX 5080
**Source:** ASUS ROG Official Website
**Product URL:** https://rog.asus.com/graphics-cards/graphics-cards/rog-astral/rog-astral-rtx5080-16g-gaming/gallery/

**Instructions:**
1. Visit the gallery page above
2. Right-click on the graphics card image
3. Save as: `asus-rog-rtx-5080.jpg`
4. Place in: `public/images/products/`

---

## Product 6: Selection by Landers Alcohol Based Markers 48s
**Source:** Landers.ph
**Product URL:** https://www.landers.ph/home-outdoor/selection-by-landers-alcohol-based-markers-48s-156079-68610

**Direct Image URL:** https://www.landers.ph/media/catalog/product/cache/3320e3ebd7b6299c5e4769432b892068/1/5/156079_1.jpg

**Instructions:**
1. Visit the product page above OR use the direct image URL
2. Right-click and "Save Image As..."
3. Save as: `landers-markers-48s.jpg`
4. Place in: `public/images/products/`

---

## Alternative: Use Unsplash/Pexels Stock Photos

If you can't access the retailer websites, you can use free stock photos that are similar:

1. **Safeguard Soap:** Search "white bar soap" on Unsplash.com
2. **Dove Soap:** Search "beauty bar soap" on Unsplash.com
3. **Acer Laptop:** Search "silver laptop" on Unsplash.com
4. **Evil Eye Bracelet:** Search "blue bracelet" or "evil eye jewelry" on Unsplash.com
5. **ASUS Graphics Card:** Search "graphics card" or "GPU" on Unsplash.com
6. **Markers Set:** Search "art markers" or "alcohol markers" on Unsplash.com

---

## After Downloading

Once you have all the images in `public/images/products/`:

1. Refresh your browser
2. The product cards should now display the actual product images
3. If images still don't show, check your browser console for 404 errors
4. Verify the file names match exactly what's in the database

---

## Troubleshooting

**Images not loading?**
- Check that the `public/images/products/` directory exists
- Verify file names match exactly (case-sensitive)
- Check browser DevTools Network tab for 404 errors
- Ensure your web server is serving files from the `public/` directory

**Fallback icons still showing?**
- The frontend uses fallback icons when images fail to load
- Check the browser console for image loading errors
- Verify the image paths in the database match your file structure
