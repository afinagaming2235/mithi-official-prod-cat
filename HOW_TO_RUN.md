# Mithi E-Commerce - How to Run

## Prerequisites

1. **PHP 8.0+** with the PDO MySQL extension
2. A reachable TiDB/MySQL-compatible database
3. **Node.js 18+** and npm
4. **Apache** (or any PHP web server) running on port 80

## Database Setup

Configure database credentials in `backend-php/.env` (copy `.env.example` and fill in the values). Keep `.env` local; it is ignored by Git.

The checked-in `config/e-commerce.sql` creates the older `mithi_db` schema. Do not import it into the configured `mithi_v2` database as-is: its schema does not match the current application tables.

## Backend Setup (PHP on Apache)

**Option 1: Using XAMPP/WAMP**
1. Place `C:\NewMithi\mithi-app\backend-php\` in Apache's document root
2. Access at: `http://localhost/NewMithi/mithi-app/backend-php/`
3. Test: `http://localhost/NewMithi/mithi-app/backend-php/product_listing.php`

**Option 2: Using PHP's Built-in Server** (for dev only)
```bash
cd C:\NewMithi\mithi-app\backend-php
php -S localhost:8000
```
The Vite proxy in `vite.config.js` already forwards API requests to this server.

## Frontend Setup (React on Vite)

1. Install dependencies:
   ```bash
   cd C:\NewMithi\mithi-app
   npm install
   ```

2. Start the dev server:
   ```bash
   npm run dev
   ```

3. Open: `http://localhost:5173`

## Vite Proxy Configuration

The React frontend calls `/api/<endpoint>.php` through `src/api/auth.js`. Vite removes the `/api` prefix and forwards the request to the PHP server at `http://localhost:8000`; the PHP server serves the corresponding file from `backend-php/`.

## Application Connectivity

### Frontend

`src/main.jsx` mounts React, `BrowserRouter`, `App`, and `index.css`. `src/App.jsx` defines the routes and imports shared components, page components, seller pages, and `seller.css`.

- Customer routes use `src/pages/`: Home, Login, Cart, Checkout, Profile/Wishlist, Delivery Status, Purchase History, Notifications, Last Viewed, Vouchers, and Regional Finds. Product details, shop details, and Terms are defined in `App.jsx`.
- Seller routes use `src/seller-pages/pages/`: Login, Signup, Shop Setup, Business Info, Dashboard, Store Settings, Inventory, Add Product, Orders, Notifications, and Reports.
- Shared customer UI is in `src/components/shared/`; seller UI is in `src/seller-pages/components/`. Page-specific assets are imported from `src/assets/` and `src/seller/images/`.
- `src/api/auth.js` is the frontend API client. Pages call its `authApi`, `catalogApi`, `cartApi`, `checkoutApi`, `ordersApi`, `deliveryApi`, `notificationsApi`, and `sellerApi` functions.

### Frontend-to-backend request map

The Vite server on port 5173 forwards `/api/*` to the PHP server on port 8000 and strips `/api`. The PHP built-in server serves files from `backend-php/`.

| Frontend client | PHP endpoint | Shared backend dependencies |
| --- | --- | --- |
| `authApi` | `login.php`, `mithi.php` | `Auth.php` → `database.php` |
| `catalogApi` | `product_listing.php` | `database.php` |
| `cartApi` | `shopping_cart.php` | `Auth.php`, `database.php` |
| `checkoutApi` | `checkout.php` | `Auth.php`, `database.php` |
| `ordersApi` | `order_page.php` | `Auth.php`, `database.php` |
| `deliveryApi` | `delivery_tracking.php` | `Auth.php`, `database.php` |
| `notificationsApi` | `notifications.php` | `Auth.php`, `database.php` |
| `sellerApi` | `Seller/seller_inventory.php` | `Auth.php`, `database.php` |

`seller_inventory.php` is the active Seller API used by the React pages; its action handlers cover store settings, inventory, orders, reports, and notifications.

### Database and PHP dependencies

`backend-php/database.php` loads the local `backend-php/.env` and creates the PDO connection. `backend-php/Auth.php` uses that connection for shared user/session operations. Customer and seller PHP endpoints include these shared files; Admin endpoints use `Admin/AdminAuth.php` and the shared database/auth code.

### Standalone or currently unused modules

These are not part of the current React request path; they are not silently substituted for the active endpoints:

- Admin endpoints under `backend-php/Admin/` are backend-only; the React app has no Admin routes or client, as intended. `Admin/seller_application.php` forwards to the shared seller-application controller, which enforces applicant/admin roles server-side.
- `Seller/seller_application.php` is a separate approval workflow. Its customer-only application rules and database contract do not match the current direct Seller signup/business form, so it is not called by that form.
- `Seller/inventory_api.php`, `Seller/seller_orders.php`, `Seller/seller_reports.php`, and `Seller/seller_notifcations.php` are separate endpoints; the active React Seller pages use `seller_inventory.php` instead.
- `search.php` and `account_settings.php` are not called by the current UI. Search uses `product_listing.php?q=...`; account actions use `login.php`.
- `Seller/seller_dashboard.php` and `test.php` are standalone PHP pages/utilities, not React routes.
- `src/seller-pages/hooks/useAuth.js`, `useShop.js`, and `useBusiness.js` are not imported by the active pages; those pages currently contain their own form flows.

## Production Build

```bash
cd C:\NewMithi\mithi-app
npm run build
```

The `dist/` folder contains static files. Serve them with:
- Apache (copy to htdocs)
- Nginx
- Any static host

Point the backend to the same domain to avoid CORS.

## Free Shared-Hosting Deployment

For a no-cost PHP/MySQL host, use a free subdomain from the host. A domain name is optional.
The package keeps the frontend and backend on the same origin, so it does not require CORS
configuration.

1. Build the deployment archive:
   ```powershell
   powershell.exe -ExecutionPolicy Bypass -File .\deploy-package.ps1
   ```
2. Upload `mithi-deploy.zip` to the host's web root and extract it.
3. Create a MySQL database in the host control panel.
4. Export a schema-only dump of the current `mithi_v2` database and import it into the
   hosting database. Do not use `config/e-commerce.sql`; it is an older schema.
5. In `backend-php/`, rename `.env.example` to `.env` and enter the host's database
   credentials.
6. Open the free subdomain and test `https://your-subdomain/api/product_listing.php`.

The archive intentionally excludes `.env` and `.env.local`, so credentials are never
included in the package.

## Troubleshooting

**"Database connection failed"**
- Check database access and the values in `backend-php/.env`

**"Non-JSON response"**
- Check PHP error log: `tail -f /path/to/php_error.log`
- Test backend directly: `http://localhost/NewMithi/mithi-app/backend-php/product_listing.php`

**"Cannot connect to the PHP backend"**
- Start the PHP server from `backend-php/` on port 8000.
- Check the Vite proxy target in `vite.config.js`.

## File Structure

```
mithi-app/
├── backend-php/           ← PHP API endpoints and shared services
│   ├── login.php
│   ├── mithi.php
│   ├── product_listing.php
│   ├── shopping_cart.php
│   ├── Auth.php
│   └── database.php
├── src/                   ← React frontend
│   ├── pages/
│   ├── components/
│   ├── api/auth.js        ← Calls existing PHP files
│   └── main.jsx
├── vite.config.js         ← Proxy: /api and PHP requests → localhost:8000
└── package.json
```

## Default Login

If you have seed data:
- Email: `test@mithi.com`
- Password: `password123`

Otherwise, use the Sign Up form at `/login#signup`.
