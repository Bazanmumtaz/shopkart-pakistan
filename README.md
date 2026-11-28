# ShopKart Pakistan — Online Shopping / E-Commerce Platform (PKR)

A complete full-stack e-commerce platform for Pakistan, built with **React 18 + Vite**, **Node.js 20 + Express**, and **MySQL 8**. Project #3 in Bazan's internship portfolio (same stack as Finly, #7).

## Features

### Customer
- **Homepage** — hero banner, shop-by-category, featured products, new arrivals
- **Product listing** — search, filter by category / price range / rating, sort by price / rating / newest / featured, pagination
- **Product detail** — image, specs, stock, ratings & reviews (one review per user per product; product average rating updates)
- **Cart** — quantity management, persisted in DB `cart_items` for logged-in users (localStorage fallback in Demo Mode)
- **Wishlist** — DB-backed toggle, with counts in the top bar
- **Auth** — register / login (JWT + bcrypt, roles Customer / Admin)
- **Checkout** — multiple shipping addresses with a default, coupon codes, order placement in a DB transaction
- **Orders** — order history, order detail with tracking timeline (pending → confirmed → processing → shipped → delivered, cancelled), customer cancellation (pending/confirmed only, stock restored)
- **Simulated payment only** — checkout has a clearly-labelled *"Simulated payment (demo only — no real payment processed)"* step with a fake card form that always succeeds in demo. **No real payment is ever processed.**

### Admin
- **Dashboard** — revenue, orders, customers, revenue-by-month, orders-by-status, top products, top categories, low-stock alerts (recharts)
- **Product + category management** — CRUD, featured flag, image upload via multer (`/uploads`) or image URL
- **Order management** — list, filter, detail, status updates following the allowed flow
- **Customer management** — list with order count / total spent, toggle active (cannot deactivate yourself)
- **Inventory view** — stock levels, low-stock (≤ 5) filter
- **Discounts / coupons CRUD** — code, percent or fixed amount, minimum order, expiry, usage limit, active flag
- **Sales reports** — by date range and by category, plus CSV export

## Business rules (shared by backend + demo)
- Shipping: flat **PKR 200**, **FREE** when (subtotal − discount) ≥ PKR 10,000
- Checkout is a DB transaction: product rows are locked (`SELECT … FOR UPDATE`), the order is **rejected if any item has insufficient stock**, stock is decremented, coupon `used_count` increments, cart is cleared
- Coupons: percent or fixed, minimum order, expiry (inclusive), usage limit, active flag — all validated in `applyCoupon`

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, react-router-dom, axios, recharts, plain CSS (no Tailwind) |
| Backend | Node.js 20, Express, mysql2/promise, jsonwebtoken, bcryptjs, express-validator, helmet, cors, morgan, multer |
| Database | MySQL 8 — all money `DECIMAL(15,2)`, ratings `DECIMAL(3,2)`, no FLOAT |

## Project structure
```
03-ecommerce/
├── backend/               # Express API
│   ├── src/server.js      # app entry, /api/health with DB status
│   ├── src/config/db.js   # mysql2 pool (DECIMAL as exact strings)
│   ├── src/middleware/    # auth (JWT + requireAdmin), validate, errorHandler, upload (multer)
│   ├── src/routes/        # auth, categories, products, cart, wishlist, addresses,
│   │                      # coupons, orders, reviews, admin
│   └── src/utils/         # calculations.js (pure, unit-tested) + calculations.test.js
├── database/
│   ├── schema.sql         # 10 tables, FKs, CHECKs, UNIQUEs, indexes
│   └── seed.sql           # admin + 3 customers, 6 categories, 20 PKR products,
│                          # addresses, 12 orders, reviews, 3 coupons
├── frontend/              # React + Vite app
│   ├── src/pages/         # Home, Shop, ProductDetail, Cart, Checkout, Orders,
│   │                      # OrderDetail, Wishlist, Addresses, Login, Register
│   ├── src/pages/admin/   # Dashboard, Products, Orders, Customers, Coupons, Reports
│   ├── src/components/    # Topbar, Sidebar, ProductCard, OrderTimeline
│   ├── src/services/      # dataService (API-first, demo fallback), demoService
│   ├── src/data/demoData.js  # demo seed mirroring database/seed.sql
│   └── src/styles.css     # warm storefront theme: deep teal #0F766E + amber #F59E0B
├── docker-compose.yml     # MySQL 8 + backend + frontend
├── README.md
└── VERIFICATION.md        # what was tested, and what was NOT (honest log)
```

## Setup

### Option A — Docker (easiest)
```bash
docker compose up --build
# frontend http://localhost:5173 · backend http://localhost:5000 · MySQL :3306
# schema + seed load automatically on first MySQL start
```

### Option B — Local MySQL
```bash
# 1. Create the database and load schema + seed
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS shopkart_db CHARACTER SET utf8mb4;"
mysql -u root -p shopkart_db < database/schema.sql
mysql -u root -p shopkart_db < database/seed.sql

# 2. Backend
cd backend
cp .env.example .env   # set DB_PASSWORD / JWT_SECRET
npm install
npm start              # http://localhost:5000/api/health

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173, proxies /api → http://localhost:5000
```

## Demo logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@demo.pk | Demo1234! |
| Customer | customer@demo.pk | Demo1234! |

Also: bilal@demo.pk / sara@demo.pk (customers, same password).

## Demo Mode
No backend needed: log in with a demo account and the app switches to a clearly labelled **Demo Mode** using seed data stored in localStorage (`shopkart_demo`). Cart, wishlist, checkout (with simulated payment), orders, reviews, coupons and the admin dashboard all work in Demo Mode — totals are computed from the seed, stock is decremented on checkout, and cancelled orders restore stock. Real API is primary whenever it responds.

## API overview
All responses are `{ success, data, message }` (+ `pagination` on lists). Public: `GET /api/products`, `GET /api/products/:id`, `GET /api/categories`, `GET /api/coupons/validate`. JWT-protected: cart, wishlist, addresses, orders, reviews, admin. Admin-only: `POST/PUT/DELETE /api/products`, `/api/categories`, `/api/coupons`, `GET /api/admin/*`.

## Verification
See `VERIFICATION.md` for the honest test log, including what was **not** tested (no live MySQL/Docker on the build machine).
