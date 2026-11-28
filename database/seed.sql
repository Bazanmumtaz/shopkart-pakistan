-- ShopKart Pakistan — demo seed data (PKR)
-- Run after database/schema.sql on a fresh database:
--   mysql -u root -p shopkart_db < database/seed.sql
-- Demo logins (password Demo1234! for all):
--   admin@demo.pk (admin) / customer@demo.pk (customer)
--   bilal@demo.pk / sara@demo.pk (customers)
-- The password hash below is a real bcrypt hash (cost 10) of "Demo1234!",
-- generated with bcryptjs and verified with bcrypt.compare at build time.
-- Shipping rule: flat PKR 200, FREE on (subtotal - discount) >= PKR 10,000.
-- Order totals below follow that rule; coupon used_count matches the orders.

USE shopkart_db;

INSERT INTO users (id, name, email, password_hash, role, phone, is_active)
VALUES
  (1, 'ShopKart Admin', 'admin@demo.pk', '$2a$10$E7PxoxDjkjwZm6NTNm/zvubyaAWQL.5FqHgt3d1s7HqX3GlP8U9qa', 'admin', '0300-1111111', 1),
  (2, 'Ayesha Khan', 'customer@demo.pk', '$2a$10$E7PxoxDjkjwZm6NTNm/zvubyaAWQL.5FqHgt3d1s7HqX3GlP8U9qa', 'customer', '0301-2222222', 1),
  (3, 'Bilal Ahmed', 'bilal@demo.pk', '$2a$10$E7PxoxDjkjwZm6NTNm/zvubyaAWQL.5FqHgt3d1s7HqX3GlP8U9qa', 'customer', '0302-3333333', 1),
  (4, 'Sara Malik', 'sara@demo.pk', '$2a$10$E7PxoxDjkjwZm6NTNm/zvubyaAWQL.5FqHgt3d1s7HqX3GlP8U9qa', 'customer', '0303-4444444', 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), phone = VALUES(phone);

INSERT INTO categories (id, name, slug, description, image_url) VALUES
  (1, 'Electronics', 'electronics', 'Phones, audio, wearables and gadgets.', 'https://placehold.co/600x400/0F766E/ffffff?text=Electronics'),
  (2, 'Fashion', 'fashion', 'Clothing, footwear and accessories for men and women.', 'https://placehold.co/600x400/F59E0B/ffffff?text=Fashion'),
  (3, 'Home & Living', 'home-living', 'Bedding, lighting and everyday home essentials.', 'https://placehold.co/600x400/0F766E/ffffff?text=Home+%26+Living'),
  (4, 'Beauty & Care', 'beauty-care', 'Skincare, fragrance and personal care.', 'https://placehold.co/600x400/EC4899/ffffff?text=Beauty+%26+Care'),
  (5, 'Sports & Fitness', 'sports-fitness', 'Cricket, gym and fitness gear.', 'https://placehold.co/600x400/0F766E/ffffff?text=Sports+%26+Fitness'),
  (6, 'Kitchen & Dining', 'kitchen-dining', 'Cookware, dinner sets and kitchen essentials.', 'https://placehold.co/600x400/F59E0B/ffffff?text=Kitchen+%26+Dining')
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description);

-- 20 products. image_url uses placehold.co (stable, no auth). rating_avg /
-- rating_count match the reviews inserted below.
INSERT INTO products (id, sku, name, slug, description, price, compare_price, stock, category_id, brand, image_url, specs, rating_avg, rating_count, is_featured, is_active) VALUES
  (1, 'SKU-EARBUDS-01', 'Wireless Bluetooth Earbuds', 'wireless-bluetooth-earbuds', 'True wireless earbuds with Bluetooth 5.3, 24-hour total playtime, touch controls and a compact charging case. Ideal for calls, music and workouts.', 4999.00, 6999.00, 45, 1, 'SoundPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Earbuds', '{"Bluetooth":"5.3","Battery":"24 hours with case","Charging":"USB-C","Water resistance":"IPX4"}', 4.50, 2, 1, 1),
  (2, 'SKU-WATCH-01', 'Smart Watch Fit Pro', 'smart-watch-fit-pro', 'Fitness smartwatch with heart-rate and sleep tracking, 1.4-inch display, 7-day battery and 20+ sports modes.', 7499.00, 9999.00, 30, 1, 'FitPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Smart+Watch', '{"Display":"1.4 inch","Battery":"7 days","Sensors":"Heart rate, SpO2, sleep","Water resistance":"IP68"}', 4.50, 2, 1, 1),
  (3, 'SKU-POWER-01', '10000mAh Power Bank', '10000mah-power-bank', 'Slim 10000mAh power bank with 22.5W fast charging, dual USB output and LED battery indicator.', 2999.00, 3999.00, 60, 1, 'VoltMax', 'https://placehold.co/600x600/0F766E/ffffff?text=Power+Bank', '{"Capacity":"10000mAh","Output":"22.5W fast charging","Ports":"USB-A + USB-C"}', 4.00, 1, 0, 1),
  (4, 'SKU-MOUSE-01', 'Wireless Optical Mouse', 'wireless-optical-mouse', 'Silent-click wireless mouse with adjustable DPI, 12-month battery life and a plug-and-play USB receiver.', 1499.00, 1999.00, 80, 1, 'ClickPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Mouse', '{"DPI":"800 / 1200 / 1600","Battery":"12 months","Connection":"2.4GHz wireless"}', 0.00, 0, 0, 1),
  (5, 'SKU-SPEAKER-01', 'Portable Bluetooth Speaker', 'portable-bluetooth-speaker', 'Portable Bluetooth speaker with deep bass, 12-hour playtime and splash resistance for indoor and outdoor use.', 5499.00, 7499.00, 25, 1, 'SoundPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Speaker', '{"Output":"20W","Battery":"12 hours","Bluetooth":"5.0","Water resistance":"IPX5"}', 5.00, 1, 1, 1),
  (6, 'SKU-KURTA-01', "Men's Cotton Kurta", 'mens-cotton-kurta', 'Breathable pure-cotton kurta in classic cut, perfect for daily wear and festive occasions. Machine washable.', 3499.00, 4999.00, 40, 2, 'Libaas', 'https://placehold.co/600x600/F59E0B/ffffff?text=Kurta', '{"Fabric":"100% cotton","Fit":"Regular","Sizes":"S, M, L, XL","Care":"Machine wash"}', 4.50, 2, 1, 1),
  (7, 'SKU-LAWN-01', "Women's Lawn 3-Piece Suit", 'womens-lawn-3-piece-suit', 'Premium lawn 3-piece suit with printed shirt, dyed trouser and chiffon dupatta. Unstitched, summer collection.', 5999.00, 7999.00, 35, 2, 'Libaas', 'https://placehold.co/600x600/F59E0B/ffffff?text=Lawn+Suit', '{"Fabric":"Premium lawn","Pieces":"Shirt, trouser, dupatta","Fit":"Unstitched"}', 4.00, 1, 1, 1),
  (8, 'SKU-SHOES-01', 'Running Shoes', 'running-shoes', 'Lightweight running shoes with breathable mesh upper, cushioned sole and strong grip for road and track.', 8999.00, 11999.00, 28, 2, 'Stride', 'https://placehold.co/600x600/F59E0B/ffffff?text=Running+Shoes', '{"Upper":"Breathable mesh","Sole":"EVA cushioned","Sizes":"UK 6-11"}', 4.50, 2, 1, 1),
  (9, 'SKU-WALLET-01', 'Leather Wallet for Men', 'leather-wallet-for-men', 'Genuine leather bifold wallet with 8 card slots, 2 currency compartments and RFID protection.', 1999.00, 2999.00, 70, 2, 'HideCraft', 'https://placehold.co/600x600/F59E0B/ffffff?text=Wallet', '{"Material":"Genuine leather","Card slots":"8","Feature":"RFID protection"}', 0.00, 0, 0, 1),
  (10, 'SKU-SUN-01', 'UV Protection Sunglasses', 'uv-protection-sunglasses', 'Polarized UV400 sunglasses with lightweight frame and scratch-resistant lenses.', 2499.00, 3499.00, 50, 2, 'Shadez', 'https://placehold.co/600x600/F59E0B/ffffff?text=Sunglasses', '{"Lens":"Polarized UV400","Frame":"Lightweight acetate"}', 4.00, 1, 0, 1),
  (11, 'SKU-BED-01', 'Cotton Bed Sheet — Double', 'cotton-bed-sheet-double', 'Soft 100% cotton double bed sheet with two pillow covers. Colour-fast, king size.', 2999.00, 3999.00, 55, 3, 'HomeTex', 'https://placehold.co/600x600/0F766E/ffffff?text=Bed+Sheet', '{"Material":"100% cotton","Size":"King (double)","Includes":"Sheet + 2 pillow covers"}', 4.50, 2, 0, 1),
  (12, 'SKU-LIGHT-01', 'LED Ceiling Light 24W', 'led-ceiling-light-24w', 'Energy-saving 24W LED ceiling light with warm white glow, suitable for bedrooms and lounges.', 1899.00, 2499.00, 40, 3, 'BrightLite', 'https://placehold.co/600x600/0F766E/ffffff?text=Ceiling+Light', '{"Power":"24W","Colour":"Warm white","Life":"25000 hours"}', 0.00, 0, 0, 1),
  (13, 'SKU-FACE-01', 'Gentle Face Wash 100ml', 'gentle-face-wash-100ml', 'Gentle daily face wash for all skin types. Removes dirt and excess oil without drying the skin.', 899.00, 1199.00, 120, 4, 'GlowCare', 'https://placehold.co/600x600/EC4899/ffffff?text=Face+Wash', '{"Size":"100ml","Skin type":"All types","Type":"Gel cleanser"}', 4.50, 2, 0, 1),
  (14, 'SKU-PERFUME-01', 'Eau de Parfum 50ml', 'eau-de-parfum-50ml', 'Long-lasting eau de parfum with fresh citrus top notes and a warm woody base. For daily wear.', 4499.00, 5999.00, 32, 4, 'Aroma', 'https://placehold.co/600x600/EC4899/ffffff?text=Perfume', '{"Size":"50ml","Notes":"Citrus, woody","Lasting":"8+ hours"}', 5.00, 1, 1, 1),
  (15, 'SKU-DRYER-01', 'Hair Dryer 2200W', 'hair-dryer-2200w', '2200W hair dryer with 3 heat settings, cool-shot button and concentrator nozzle for smooth styling.', 3999.00, 4999.00, 26, 4, 'StylePro', 'https://placehold.co/600x600/EC4899/ffffff?text=Hair+Dryer', '{"Power":"2200W","Settings":"3 heat, 2 speed","Feature":"Cool shot"}', 4.00, 1, 0, 1),
  (16, 'SKU-BAT-01', 'English Willow Cricket Bat', 'english-willow-cricket-bat', 'English willow cricket bat, full size, with rubber grip and protective cover. Ready to play.', 6499.00, 8499.00, 20, 5, 'SportStar', 'https://placehold.co/600x600/0F766E/ffffff?text=Cricket+Bat', '{"Willow":"English willow","Size":"Full size (SH)","Weight":"1150-1200g"}', 4.50, 2, 1, 1),
  (17, 'SKU-YOGA-01', 'Anti-Slip Yoga Mat 6mm', 'anti-slip-yoga-mat-6mm', '6mm thick anti-slip yoga mat with carry strap. Comfortable cushioning for yoga and home workouts.', 1799.00, 2499.00, 48, 5, 'FitPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Yoga+Mat', '{"Thickness":"6mm","Material":"TPE","Includes":"Carry strap"}', 0.00, 0, 0, 1),
  (18, 'SKU-DUMB-01', 'Adjustable Dumbbell Set 20kg', 'adjustable-dumbbell-set-20kg', 'Adjustable dumbbell set (2 x 10kg) with steel plates, spin-lock collars and non-slip handles.', 4999.00, 6999.00, 15, 5, 'FitPro', 'https://placehold.co/600x600/0F766E/ffffff?text=Dumbbells', '{"Weight":"20kg total","Plates":"Steel","Handles":"Non-slip"}', 4.00, 1, 0, 1),
  (19, 'SKU-COOK-01', 'Non-Stick Cookware Set (5-Piece)', 'non-stick-cookware-set-5-piece', '5-piece non-stick cookware set: 2 saucepans, frying pan, wok and lid. Even heating, easy to clean.', 12999.00, 15999.00, 18, 6, 'KitchenPro', 'https://placehold.co/600x600/F59E0B/ffffff?text=Cookware+Set', '{"Pieces":"5","Coating":"Non-stick","Compatible":"Gas + electric"}', 4.67, 3, 1, 1),
  (20, 'SKU-DINNER-01', 'Ceramic Dinner Set (24-Piece)', 'ceramic-dinner-set-24-piece', '24-piece ceramic dinner set for 6 people: plates, bowls and serving dishes in a classic white finish.', 7999.00, 9999.00, 22, 6, 'KitchenPro', 'https://placehold.co/600x600/F59E0B/ffffff?text=Dinner+Set', '{"Pieces":"24","Serves":"6 people","Material":"Ceramic"}', 4.50, 2, 0, 1)
ON DUPLICATE KEY UPDATE name = VALUES(name), price = VALUES(price), stock = VALUES(stock);

INSERT INTO addresses (id, user_id, name, phone, address_line, city, postal_code, is_default) VALUES
  (1, 2, 'Ayesha Khan', '0301-2222222', 'House 12, Street 5, Gulberg III', 'Lahore', '54660', 1),
  (2, 2, 'Ayesha Khan (Office)', '0301-2222222', 'Office 4, Blue Area, F-6', 'Islamabad', '44000', 0),
  (3, 3, 'Bilal Ahmed', '0302-3333333', 'Flat 7, Clifton Block 4', 'Karachi', '75600', 1),
  (4, 4, 'Sara Malik', '0303-4444444', 'House 88, Satellite Town', 'Rawalpindi', '46300', 1)
ON DUPLICATE KEY UPDATE address_line = VALUES(address_line), city = VALUES(city);

INSERT INTO coupons (id, code, discount_type, discount_value, min_order, max_uses, used_count, expires_at, is_active) VALUES
  (1, 'WELCOME10', 'percent', 10.00, 1000.00, 100, 3, '2027-06-30', 1),
  (2, 'SAVE500', 'fixed', 500.00, 5000.00, 50, 1, '2027-06-30', 1),
  (3, 'EID25', 'percent', 25.00, 10000.00, 20, 0, '2027-01-31', 1)
ON DUPLICATE KEY UPDATE discount_value = VALUES(discount_value), used_count = VALUES(used_count);

-- 12 orders, Jun–Nov 2026, across statuses: delivered x4, shipped x2,
-- processing x1, confirmed x2, pending x2, cancelled x1.
INSERT INTO orders (id, order_number, user_id, address_id, status, subtotal, discount, shipping, total, payment_method, coupon_id, created_at) VALUES
  (1, 'SK-20260601-001', 2, 1, 'delivered', 7998.00, 0.00, 200.00, 8198.00, 'simulated_card', NULL, '2026-06-05 10:15:00'),
  (2, 'SK-20260712-002', 3, 3, 'delivered', 8997.00, 900.00, 200.00, 8297.00, 'simulated_card', 1, '2026-07-12 14:30:00'),
  (3, 'SK-20260803-003', 2, 1, 'shipped', 12998.00, 0.00, 0.00, 12998.00, 'cash_on_delivery', NULL, '2026-08-03 09:45:00'),
  (4, 'SK-20260820-004', 4, 4, 'delivered', 8498.00, 0.00, 200.00, 8698.00, 'simulated_card', NULL, '2026-08-20 18:20:00'),
  (5, 'SK-20260908-005', 2, 2, 'processing', 12999.00, 500.00, 0.00, 12499.00, 'simulated_card', 2, '2026-09-08 11:05:00'),
  (6, 'SK-20260925-006', 3, 3, 'pending', 10798.00, 0.00, 0.00, 10798.00, 'cash_on_delivery', NULL, '2026-09-25 16:40:00'),
  (7, 'SK-20261002-007', 4, 4, 'delivered', 6297.00, 0.00, 200.00, 6497.00, 'simulated_card', NULL, '2026-10-02 12:10:00'),
  (8, 'SK-20261015-008', 2, 1, 'shipped', 11498.00, 0.00, 0.00, 11498.00, 'simulated_card', NULL, '2026-10-15 20:00:00'),
  (9, 'SK-20261028-009', 3, 3, 'confirmed', 7897.00, 0.00, 200.00, 8097.00, 'simulated_card', NULL, '2026-10-28 13:25:00'),
  (10, 'SK-20261105-010', 2, 1, 'pending', 6997.00, 700.00, 200.00, 6497.00, 'simulated_card', 1, '2026-11-05 10:50:00'),
  (11, 'SK-20261112-011', 4, 4, 'cancelled', 7999.00, 0.00, 200.00, 8199.00, 'simulated_card', NULL, '2026-11-12 15:15:00'),
  (12, 'SK-20261120-012', 3, 3, 'confirmed', 8897.00, 890.00, 200.00, 8207.00, 'simulated_card', 1, '2026-11-20 09:30:00')
ON DUPLICATE KEY UPDATE status = VALUES(status), total = VALUES(total);

INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total) VALUES
  (1, 1, 1, 4999.00, 4999.00), (1, 3, 1, 2999.00, 2999.00),
  (2, 6, 2, 3499.00, 6998.00), (2, 9, 1, 1999.00, 1999.00),
  (3, 2, 1, 7499.00, 7499.00), (3, 5, 1, 5499.00, 5499.00),
  (4, 7, 1, 5999.00, 5999.00), (4, 10, 1, 2499.00, 2499.00),
  (5, 19, 1, 12999.00, 12999.00),
  (6, 8, 1, 8999.00, 8999.00), (6, 17, 1, 1799.00, 1799.00),
  (7, 14, 1, 4499.00, 4499.00), (7, 13, 2, 899.00, 1798.00),
  (8, 16, 1, 6499.00, 6499.00), (8, 18, 1, 4999.00, 4999.00),
  (9, 11, 2, 2999.00, 5998.00), (9, 12, 1, 1899.00, 1899.00),
  (10, 4, 2, 1499.00, 2998.00), (10, 15, 1, 3999.00, 3999.00),
  (11, 20, 1, 7999.00, 7999.00),
  (12, 1, 1, 4999.00, 4999.00), (12, 3, 1, 2999.00, 2999.00), (12, 13, 1, 899.00, 899.00);

INSERT INTO cart_items (user_id, product_id, quantity) VALUES
  (2, 1, 1), (2, 5, 1)
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity);

INSERT INTO wishlist_items (user_id, product_id) VALUES
  (2, 2), (2, 8), (3, 19)
ON DUPLICATE KEY UPDATE user_id = VALUES(user_id);

-- Reviews (one per user per product). rating_avg / rating_count on products match these.
INSERT INTO reviews (product_id, user_id, rating, comment, created_at) VALUES
  (1, 2, 5, 'Excellent sound quality and battery lasts all day. Highly recommended!', '2026-06-10 11:00:00'),
  (1, 3, 4, 'Good earbuds for the price. Case feels a bit light but sound is great.', '2026-11-22 10:00:00'),
  (2, 2, 5, 'Best smartwatch I have used. Battery easily lasts a week.', '2026-08-10 09:00:00'),
  (2, 4, 4, 'Accurate step tracking and comfortable strap.', '2026-09-01 12:00:00'),
  (3, 3, 4, 'Charges my phone twice. A bit heavy but reliable.', '2026-07-05 15:00:00'),
  (5, 2, 5, 'Loud, clear bass. Perfect for home use.', '2026-08-15 18:00:00'),
  (6, 3, 5, 'Soft cotton and perfect fitting. Will order again.', '2026-07-20 14:00:00'),
  (6, 4, 4, 'Good quality fabric, colour as shown.', '2026-08-25 11:00:00'),
  (7, 4, 4, 'Beautiful print and comfortable lawn.', '2026-08-28 13:00:00'),
  (8, 3, 5, 'Very comfortable for running, great grip.', '2026-10-05 08:00:00'),
  (8, 2, 4, 'Lightweight and true to size.', '2026-10-12 17:00:00'),
  (10, 4, 4, 'Stylish and good UV protection.', '2026-09-10 10:00:00'),
  (11, 2, 5, 'Soft cotton, colour did not fade after washing.', '2026-11-02 09:00:00'),
  (11, 3, 4, 'Good quality bed sheet for the price.', '2026-11-08 12:00:00'),
  (13, 2, 5, 'Gentle on skin, no dryness. My daily face wash now.', '2026-10-10 08:30:00'),
  (13, 4, 4, 'Fresh feel, mild fragrance.', '2026-10-20 09:00:00'),
  (14, 4, 5, 'Amazing fragrance, lasts the whole day.', '2026-10-12 19:00:00'),
  (15, 3, 4, 'Dries hair quickly, a little noisy on high.', '2026-11-10 10:00:00'),
  (16, 2, 5, 'Excellent balance and pickup. Great bat for club cricket.', '2026-10-22 16:00:00'),
  (16, 3, 4, 'Good quality willow, knocked in well.', '2026-11-01 11:00:00'),
  (18, 3, 4, 'Solid dumbbells, easy to adjust.', '2026-11-05 12:00:00'),
  (19, 2, 5, 'Food does not stick at all. Best cookware set I own.', '2026-09-15 13:00:00'),
  (19, 3, 5, 'Even heating and easy to clean.', '2026-10-01 10:00:00'),
  (19, 4, 4, 'Good set, handles stay cool.', '2026-10-18 15:00:00'),
  (20, 4, 5, 'Beautiful dinner set, perfect for guests.', '2026-11-15 12:00:00'),
  (20, 2, 4, 'Good quality ceramic, well packed.', '2026-11-20 14:00:00')
ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment);
