# ShopKart Pakistan — Verification Log

Date: 2026-11-28 (build machine, Asia/Karachi)
Project: #3 Online Shopping / E-Commerce Platform (portfolio)

## What was verified — PASSED

| Check | Result |
|---|---|
| Backend `npm install` | 123 packages, OK (multer 1.4.5-lts deprecation warning only) |
| Frontend `npm install` | 129 packages, OK |
| `node --check` on all backend `src/**/*.js` (19 files) | OK, 0 errors |
| Calculations unit tests `node src/utils/calculations.test.js` | **11/11 pass** — order totals (incl. free shipping ≥ PKR 10,000, flat PKR 200 below), percent coupon WELCOME10, fixed coupon SAVE500 (capped at subtotal), coupon rejection (below min order / expired / used-up / inactive), string DECIMAL inputs, empty cart / bad quantity throws, insufficient-stock detection (3 shortfalls listed), order status flow + cancel rules, rating recompute (new + update), money rounding |
| Frontend `npm run build` | **Succeeds, 0 errors** — 715 modules, built in ~4s. Only warning: Vite chunk-size (>500 kB, recharts) |
| Server starts without MySQL | Starts, logs clear `[db] WARNING`, `/api/health` → `{"success":true,"db":"unavailable","status":"ok"}` (200) |
| JWT protects routes | `GET /api/orders` → **401**, `POST /api/cart` → **401**, `GET /api/wishlist` → **401** — all `{"success":false,"message":"Authentication required: missing token"}` |
| Graceful DB-down behaviour | `POST /api/auth/register` and `POST /api/auth/login` with MySQL down → **500** `{"success":false,"message":"Internal server error"}` (no DB internals leaked); public `GET /api/products` → graceful 500; server stays up — later `/api/health` still 200 |
| Unknown route | `GET /api/nope` → **404** consistent JSON |
| DB-down safety (code review) | Every `pool.getConnection()` is inside a try with `let conn` + guarded `rollback`/`release` (addresses, orders, reviews); `pool.on('error')` in `src/config/db.js`; `process.on('unhandledRejection')` safety net in `src/server.js` |
| Seed bcrypt hash | `bcrypt.compareSync('Demo1234!', <hash in seed.sql>)` → **true** (verified at build time) |
| Seed order arithmetic (script-checked) | All **12 orders**: sum of `order_items.line_total` == `orders.subtotal` and `subtotal − discount + shipping == total` — **0 mismatches** |
| DECIMAL everywhere | Schema has **11× `DECIMAL(15,2)`** money columns + `DECIMAL(3,2)` ratings; no FLOAT/DOUBLE column for money |
| Theme | `src/styles.css`: deep teal `#0F766E`, amber `#F59E0B`, clean product cards, responsive (<768px hamburger admin sidebar) |
| No TODOs / fake buttons | `grep TODO` in backend + frontend `src/` → none; every listed button wires to a real handler |
| Simulated payment labelling | Checkout shows "Simulated payment (demo only — no real payment processed)" and the README / VERIFICATION state it; no real payment processing anywhere |

## What was NOT tested (honest gaps)

- **MySQL is NOT available on this build machine.** No `mysql`/`mysqld`/`mariadbd` binaries, nothing listening on `:3306` (confirmed: `ECONNREFUSED ::1:3306` and `127.0.0.1:3306` in the server log). Therefore:
  - `database/schema.sql` and `database/seed.sql` were **never executed**; no live register/login/CRUD/cart/checkout flow was run against a real database. SQL was reviewed by reading, and seed order arithmetic was checked by script (above), not by execution.
  - The transactional checkout logic (`SELECT … FOR UPDATE`, stock decrement, coupon `used_count`, cart clear, cancel restores stock) is implemented as specified but **unproven against live MySQL**.
  - `docker compose up` was **not run** — Docker is not installed on this machine (`which docker` → not found), so `docker-compose.yml` + both Dockerfiles are unvalidated beyond a syntax read-through. They are the recommended first-run path on a machine with Docker.
  - No live browser test was run (no browser tasks in this pipeline); pages were verified by code review + successful production build. Demo Mode logic (localStorage cart/wishlist/checkout/orders) was verified by code review only, not by clicking through in a browser.
- Multer image upload (`POST /api/products` with an image file) was not exercised live (needs a running server + MySQL); the upload middleware, 5 MB limit and image-type filter were reviewed by reading.

## To complete verification on a machine with MySQL/Docker

```bash
docker compose up --build        # or local MySQL steps in README.md
curl http://localhost:5000/api/health            # expect db: connected
# login as admin@demo.pk / Demo1234! and customer@demo.pk / Demo1234!
# as customer: add a product to cart, apply WELCOME10 at checkout, place an
# order with the simulated card, confirm stock decreased and the order
# appears in /orders with status pending; as admin: move it to shipped in
# /admin/orders and check the dashboard revenue chart updates; export
# GET /api/admin/reports/export?from=2026-06-01&to=2026-11-30
```
