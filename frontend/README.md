# ShopKart Pakistan — Online Shopping / E-Commerce Platform — Frontend

React 18 + Vite, plain CSS, recharts, react-router-dom, axios.

## Run

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api → http://localhost:5000
npm run build    # production build (verified: succeeds)
```

## Demo Mode

No backend needed: log in with **customer@demo.pk / Demo1234!** or **admin@demo.pk / Demo1234!** (one-click fill on the login screen). Seed data (20 PKR products, 6 categories, 12 orders, 3 coupons) is stored in localStorage under `shopkart_demo`; cart/wishlist/checkout/orders/admin figures are computed from that seed, never hardcoded. A "Demo Mode" banner shows in the top bar. If the API is unreachable, the app falls back to Demo Mode automatically. Real API is primary whenever it responds.

Payment in Demo Mode (and in the checkout UI generally) is **simulated only** — clearly labelled "Simulated payment (demo only — no real payment processed)". No real payment is processed.

## Structure

- `src/api/client.js` — axios instance, Bearer token (`shopkart_token`), 401 → /login
- `src/context/AuthContext.jsx` — auth + demo-mode flag; `src/context/ShopContext.jsx` — cart/wishlist state
- `src/services/dataService.js` — API-first data layer, demo fallback per call
- `src/services/demoService.js` + `src/data/demoData.js` — demo seed & logic (same order/coupon math as the backend)
- `src/pages/` — Home, Shop, ProductDetail, Cart, Checkout, Orders, OrderDetail, Wishlist, Addresses, Login, Register
- `src/pages/admin/` — Dashboard, Products, Orders, Customers, Coupons, Reports
- `src/components/` — Topbar (cart/wishlist counts), Sidebar (admin), ProductCard, OrderTimeline
- `src/styles.css` — warm storefront theme (deep teal #0F766E, amber #F59E0B, responsive)
