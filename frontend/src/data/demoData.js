// ShopKart demo seed — mirrors database/seed.sql (same 20 PKR products,
// 6 categories, 3 coupons, 12 orders). Demo numbers are computed from this
// seed by demoService, never hardcoded.
export const DEMO_CUSTOMER = { id: 2, name: 'Ayesha Khan', email: 'customer@demo.pk', role: 'customer', phone: '0301-2222222' }
export const DEMO_ADMIN = { id: 1, name: 'ShopKart Admin', email: 'admin@demo.pk', role: 'admin', phone: '0300-1111111' }
export const DEMO_CREDENTIALS = [
  { email: 'customer@demo.pk', password: 'Demo1234!', user: DEMO_CUSTOMER },
  { email: 'admin@demo.pk', password: 'Demo1234!', user: DEMO_ADMIN },
]

export const CATEGORIES = [
  { id: 1, name: 'Electronics', slug: 'electronics', description: 'Phones, audio, wearables and gadgets.', image_url: 'https://placehold.co/600x400/0F766E/ffffff?text=Electronics' },
  { id: 2, name: 'Fashion', slug: 'fashion', description: 'Clothing, footwear and accessories for men and women.', image_url: 'https://placehold.co/600x400/F59E0B/ffffff?text=Fashion' },
  { id: 3, name: 'Home & Living', slug: 'home-living', description: 'Bedding, lighting and everyday home essentials.', image_url: 'https://placehold.co/600x400/0F766E/ffffff?text=Home+%26+Living' },
  { id: 4, name: 'Beauty & Care', slug: 'beauty-care', description: 'Skincare, fragrance and personal care.', image_url: 'https://placehold.co/600x400/EC4899/ffffff?text=Beauty+%26+Care' },
  { id: 5, name: 'Sports & Fitness', slug: 'sports-fitness', description: 'Cricket, gym and fitness gear.', image_url: 'https://placehold.co/600x400/0F766E/ffffff?text=Sports+%26+Fitness' },
  { id: 6, name: 'Kitchen & Dining', slug: 'kitchen-dining', description: 'Cookware, dinner sets and kitchen essentials.', image_url: 'https://placehold.co/600x400/F59E0B/ffffff?text=Kitchen+%26+Dining' },
]

const P = (id, name, slug, price, compare_price, stock, category_id, brand, rating_avg, rating_count, is_featured, description, specs) => ({
  id, sku: `SKU-${id}`, name, slug, description, price, compare_price, stock, category_id, brand,
  image_url: `https://placehold.co/600x600/0F766E/ffffff?text=${encodeURIComponent(name)}`,
  specs, rating_avg, rating_count, is_featured, is_active: true,
  category_name: CATEGORIES.find((c) => c.id === category_id)?.name || '',
  category_slug: CATEGORIES.find((c) => c.id === category_id)?.slug || '',
  created_at: '2026-06-01',
})

export const PRODUCTS = [
  P(1, 'Wireless Bluetooth Earbuds', 'wireless-bluetooth-earbuds', 4999, 6999, 45, 1, 'SoundPro', 4.5, 2, true, 'True wireless earbuds with Bluetooth 5.3, 24-hour total playtime, touch controls and a compact charging case.', { Bluetooth: '5.3', Battery: '24 hours with case', Charging: 'USB-C', 'Water resistance': 'IPX4' }),
  P(2, 'Smart Watch Fit Pro', 'smart-watch-fit-pro', 7499, 9999, 30, 1, 'FitPro', 4.5, 2, true, 'Fitness smartwatch with heart-rate and sleep tracking, 1.4-inch display, 7-day battery and 20+ sports modes.', { Display: '1.4 inch', Battery: '7 days', Sensors: 'Heart rate, SpO2, sleep' }),
  P(3, '10000mAh Power Bank', '10000mah-power-bank', 2999, 3999, 60, 1, 'VoltMax', 4, 1, false, 'Slim 10000mAh power bank with 22.5W fast charging, dual USB output and LED battery indicator.', { Capacity: '10000mAh', Output: '22.5W fast charging' }),
  P(4, 'Wireless Optical Mouse', 'wireless-optical-mouse', 1499, 1999, 80, 1, 'ClickPro', 0, 0, false, 'Silent-click wireless mouse with adjustable DPI, 12-month battery life and a plug-and-play USB receiver.', { DPI: '800 / 1200 / 1600', Battery: '12 months' }),
  P(5, 'Portable Bluetooth Speaker', 'portable-bluetooth-speaker', 5499, 7499, 25, 1, 'SoundPro', 5, 1, true, 'Portable Bluetooth speaker with deep bass, 12-hour playtime and splash resistance.', { Output: '20W', Battery: '12 hours' }),
  P(6, "Men's Cotton Kurta", 'mens-cotton-kurta', 3499, 4999, 40, 2, 'Libaas', 4.5, 2, true, 'Breathable pure-cotton kurta in classic cut, perfect for daily wear and festive occasions.', { Fabric: '100% cotton', Fit: 'Regular', Sizes: 'S, M, L, XL' }),
  P(7, "Women's Lawn 3-Piece Suit", 'womens-lawn-3-piece-suit', 5999, 7999, 35, 2, 'Libaas', 4, 1, true, 'Premium lawn 3-piece suit with printed shirt, dyed trouser and chiffon dupatta. Unstitched.', { Fabric: 'Premium lawn', Pieces: 'Shirt, trouser, dupatta' }),
  P(8, 'Running Shoes', 'running-shoes', 8999, 11999, 28, 2, 'Stride', 4.5, 2, true, 'Lightweight running shoes with breathable mesh upper, cushioned sole and strong grip.', { Upper: 'Breathable mesh', Sole: 'EVA cushioned', Sizes: 'UK 6-11' }),
  P(9, 'Leather Wallet for Men', 'leather-wallet-for-men', 1999, 2999, 70, 2, 'HideCraft', 0, 0, false, 'Genuine leather bifold wallet with 8 card slots, 2 currency compartments and RFID protection.', { Material: 'Genuine leather', 'Card slots': '8' }),
  P(10, 'UV Protection Sunglasses', 'uv-protection-sunglasses', 2499, 3499, 50, 2, 'Shadez', 4, 1, false, 'Polarized UV400 sunglasses with lightweight frame and scratch-resistant lenses.', { Lens: 'Polarized UV400' }),
  P(11, 'Cotton Bed Sheet — Double', 'cotton-bed-sheet-double', 2999, 3999, 55, 3, 'HomeTex', 4.5, 2, false, 'Soft 100% cotton double bed sheet with two pillow covers. Colour-fast, king size.', { Material: '100% cotton', Size: 'King (double)' }),
  P(12, 'LED Ceiling Light 24W', 'led-ceiling-light-24w', 1899, 2499, 40, 3, 'BrightLite', 0, 0, false, 'Energy-saving 24W LED ceiling light with warm white glow for bedrooms and lounges.', { Power: '24W', Colour: 'Warm white' }),
  P(13, 'Gentle Face Wash 100ml', 'gentle-face-wash-100ml', 899, 1199, 120, 4, 'GlowCare', 4.5, 2, false, 'Gentle daily face wash for all skin types. Removes dirt and excess oil without drying the skin.', { Size: '100ml', 'Skin type': 'All types' }),
  P(14, 'Eau de Parfum 50ml', 'eau-de-parfum-50ml', 4499, 5999, 32, 4, 'Aroma', 5, 1, true, 'Long-lasting eau de parfum with fresh citrus top notes and a warm woody base.', { Size: '50ml', Notes: 'Citrus, woody' }),
  P(15, 'Hair Dryer 2200W', 'hair-dryer-2200w', 3999, 4999, 26, 4, 'StylePro', 4, 1, false, '2200W hair dryer with 3 heat settings, cool-shot button and concentrator nozzle.', { Power: '2200W', Settings: '3 heat, 2 speed' }),
  P(16, 'English Willow Cricket Bat', 'english-willow-cricket-bat', 6499, 8499, 20, 5, 'SportStar', 4.5, 2, true, 'English willow cricket bat, full size, with rubber grip and protective cover. Ready to play.', { Willow: 'English willow', Size: 'Full size (SH)' }),
  P(17, 'Anti-Slip Yoga Mat 6mm', 'anti-slip-yoga-mat-6mm', 1799, 2499, 48, 5, 'FitPro', 0, 0, false, '6mm thick anti-slip yoga mat with carry strap. Comfortable cushioning for yoga and home workouts.', { Thickness: '6mm', Material: 'TPE' }),
  P(18, 'Adjustable Dumbbell Set 20kg', 'adjustable-dumbbell-set-20kg', 4999, 6999, 15, 5, 'FitPro', 4, 1, false, 'Adjustable dumbbell set (2 x 10kg) with steel plates, spin-lock collars and non-slip handles.', { Weight: '20kg total', Plates: 'Steel' }),
  P(19, 'Non-Stick Cookware Set (5-Piece)', 'non-stick-cookware-set-5-piece', 12999, 15999, 18, 6, 'KitchenPro', 4.67, 3, true, '5-piece non-stick cookware set: 2 saucepans, frying pan, wok and lid. Even heating, easy to clean.', { Pieces: '5', Coating: 'Non-stick' }),
  P(20, 'Ceramic Dinner Set (24-Piece)', 'ceramic-dinner-set-24-piece', 7999, 9999, 22, 6, 'KitchenPro', 4.5, 2, false, '24-piece ceramic dinner set for 6 people: plates, bowls and serving dishes in a classic white finish.', { Pieces: '24', Serves: '6 people' }),
]

export const COUPONS = [
  { id: 1, code: 'WELCOME10', discount_type: 'percent', discount_value: 10, min_order: 1000, max_uses: 100, used_count: 3, expires_at: '2027-06-30', is_active: true },
  { id: 2, code: 'SAVE500', discount_type: 'fixed', discount_value: 500, min_order: 5000, max_uses: 50, used_count: 1, expires_at: '2027-06-30', is_active: true },
  { id: 3, code: 'EID25', discount_type: 'percent', discount_value: 25, min_order: 10000, max_uses: 20, used_count: 0, expires_at: '2027-01-31', is_active: true },
]

export const ADDRESSES = [
  { id: 1, user_id: 2, name: 'Ayesha Khan', phone: '0301-2222222', address_line: 'House 12, Street 5, Gulberg III', city: 'Lahore', postal_code: '54660', is_default: true },
  { id: 2, user_id: 2, name: 'Ayesha Khan (Office)', phone: '0301-2222222', address_line: 'Office 4, Blue Area, F-6', city: 'Islamabad', postal_code: '44000', is_default: false },
]

const O = (id, order_number, user_id, customer_name, status, subtotal, discount, shipping, total, payment_method, coupon_id, created_at, items) => ({
  id, order_number, user_id, customer_name, customer_email: user_id === 2 ? 'customer@demo.pk' : user_id === 3 ? 'bilal@demo.pk' : 'sara@demo.pk',
  address_id: 1, address_name: 'Ayesha Khan', address_phone: '0301-2222222', address_line: 'House 12, Street 5, Gulberg III', city: 'Lahore', postal_code: '54660',
  status, subtotal, discount, shipping, total, payment_method, coupon_id, coupon_code: coupon_id ? COUPONS.find((c) => c.id === coupon_id)?.code : null,
  created_at, item_count: items.reduce((a, i) => a + i.quantity, 0),
  items: items.map(([product_id, quantity, unit_price]) => {
    const p = PRODUCTS.find((x) => x.id === product_id)
    return { product_id, quantity, unit_price, line_total: unit_price * quantity, product_name: p?.name, product_slug: p?.slug, image_url: p?.image_url }
  }),
})

export const ORDERS = [
  O(1, 'SK-20260601-001', 2, 'Ayesha Khan', 'delivered', 7998, 0, 200, 8198, 'simulated_card', null, '2026-06-05 10:15:00', [[1, 1, 4999], [3, 1, 2999]]),
  O(2, 'SK-20260712-002', 3, 'Bilal Ahmed', 'delivered', 8997, 900, 200, 8297, 'simulated_card', 1, '2026-07-12 14:30:00', [[6, 2, 3499], [9, 1, 1999]]),
  O(3, 'SK-20260803-003', 2, 'Ayesha Khan', 'shipped', 12998, 0, 0, 12998, 'cash_on_delivery', null, '2026-08-03 09:45:00', [[2, 1, 7499], [5, 1, 5499]]),
  O(4, 'SK-20260820-004', 4, 'Sara Malik', 'delivered', 8498, 0, 200, 8698, 'simulated_card', null, '2026-08-20 18:20:00', [[7, 1, 5999], [10, 1, 2499]]),
  O(5, 'SK-20260908-005', 2, 'Ayesha Khan', 'processing', 12999, 500, 0, 12499, 'simulated_card', 2, '2026-09-08 11:05:00', [[19, 1, 12999]]),
  O(6, 'SK-20260925-006', 3, 'Bilal Ahmed', 'pending', 10798, 0, 0, 10798, 'cash_on_delivery', null, '2026-09-25 16:40:00', [[8, 1, 8999], [17, 1, 1799]]),
  O(7, 'SK-20261002-007', 4, 'Sara Malik', 'delivered', 6297, 0, 200, 6497, 'simulated_card', null, '2026-10-02 12:10:00', [[14, 1, 4499], [13, 2, 899]]),
  O(8, 'SK-20261015-008', 2, 'Ayesha Khan', 'shipped', 11498, 0, 0, 11498, 'simulated_card', null, '2026-10-15 20:00:00', [[16, 1, 6499], [18, 1, 4999]]),
  O(9, 'SK-20261028-009', 3, 'Bilal Ahmed', 'confirmed', 7897, 0, 200, 8097, 'simulated_card', null, '2026-10-28 13:25:00', [[11, 2, 2999], [12, 1, 1899]]),
  O(10, 'SK-20261105-010', 2, 'Ayesha Khan', 'pending', 6997, 700, 200, 6497, 'simulated_card', 1, '2026-11-05 10:50:00', [[4, 2, 1499], [15, 1, 3999]]),
  O(11, 'SK-20261112-011', 4, 'Sara Malik', 'cancelled', 7999, 0, 200, 8199, 'simulated_card', null, '2026-11-12 15:15:00', [[20, 1, 7999]]),
  O(12, 'SK-20261120-012', 3, 'Bilal Ahmed', 'confirmed', 8897, 890, 200, 8207, 'simulated_card', 1, '2026-11-20 09:30:00', [[1, 1, 4999], [3, 1, 2999], [13, 1, 899]]),
]

export const REVIEWS = [
  { id: 1, product_id: 1, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Excellent sound quality and battery lasts all day. Highly recommended!', created_at: '2026-06-10' },
  { id: 2, product_id: 1, user_id: 3, user_name: 'Bilal Ahmed', rating: 4, comment: 'Good earbuds for the price. Case feels a bit light but sound is great.', created_at: '2026-11-22' },
  { id: 3, product_id: 2, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Best smartwatch I have used. Battery easily lasts a week.', created_at: '2026-08-10' },
  { id: 4, product_id: 5, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Loud, clear bass. Perfect for home use.', created_at: '2026-08-15' },
  { id: 5, product_id: 6, user_id: 3, user_name: 'Bilal Ahmed', rating: 5, comment: 'Soft cotton and perfect fitting. Will order again.', created_at: '2026-07-20' },
  { id: 6, product_id: 8, user_id: 3, user_name: 'Bilal Ahmed', rating: 5, comment: 'Very comfortable for running, great grip.', created_at: '2026-10-05' },
  { id: 7, product_id: 14, user_id: 4, user_name: 'Sara Malik', rating: 5, comment: 'Amazing fragrance, lasts the whole day.', created_at: '2026-10-12' },
  { id: 8, product_id: 19, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Food does not stick at all. Best cookware set I own.', created_at: '2026-09-15' },
  { id: 9, product_id: 19, user_id: 3, user_name: 'Bilal Ahmed', rating: 5, comment: 'Even heating and easy to clean.', created_at: '2026-10-01' },
  { id: 10, product_id: 19, user_id: 4, user_name: 'Sara Malik', rating: 4, comment: 'Good set, handles stay cool.', created_at: '2026-10-18' },
  { id: 11, product_id: 11, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Soft cotton, colour did not fade after washing.', created_at: '2026-11-02' },
  { id: 12, product_id: 13, user_id: 2, user_name: 'Ayesha Khan', rating: 5, comment: 'Gentle on skin, no dryness. My daily face wash now.', created_at: '2026-10-10' },
]

export const CUSTOMERS = [
  { id: 1, name: 'ShopKart Admin', email: 'admin@demo.pk', phone: '0300-1111111', role: 'admin', is_active: true, created_at: '2026-06-01', order_count: 0, total_spent: 0 },
  { id: 2, name: 'Ayesha Khan', email: 'customer@demo.pk', phone: '0301-2222222', role: 'customer', is_active: true, created_at: '2026-06-01', order_count: 4, total_spent: 40190 },
  { id: 3, name: 'Bilal Ahmed', email: 'bilal@demo.pk', phone: '0302-3333333', role: 'customer', is_active: true, created_at: '2026-06-02', order_count: 4, total_spent: 35399 },
  { id: 4, name: 'Sara Malik', email: 'sara@demo.pk', phone: '0303-4444444', role: 'customer', is_active: true, created_at: '2026-06-03', order_count: 3, total_spent: 15195 },
]

export function seedState() {
  return {
    products: PRODUCTS.map((p) => ({ ...p })),
    categories: CATEGORIES.map((c) => ({ ...c, product_count: PRODUCTS.filter((p) => p.category_id === c.id).length })),
    coupons: COUPONS.map((c) => ({ ...c })),
    addresses: ADDRESSES.map((a) => ({ ...a })),
    cart: [{ product_id: 1, quantity: 1 }, { product_id: 5, quantity: 1 }],
    wishlist: [2, 8],
    orders: ORDERS.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
    reviews: REVIEWS.map((r) => ({ ...r })),
    customers: CUSTOMERS.map((c) => ({ ...c })),
    seededAt: new Date().toISOString(),
  }
}
