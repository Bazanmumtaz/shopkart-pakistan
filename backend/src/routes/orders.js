const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { computeOrderTotals, validateStock } = require('../utils/calculations');
const { handleValidationErrors, idParam, orderValidation, statusValidation } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

function orderRow(r) {
  if (!r) return r;
  return {
    ...r,
    subtotal: Number(r.subtotal), discount: Number(r.discount), shipping: Number(r.shipping), total: Number(r.total),
  };
}

async function getOrderWithItems(pool, orderId, userId = null) {
  const where = userId ? 'o.id = ? AND o.user_id = ?' : 'o.id = ?';
  const params = userId ? [orderId, userId] : [orderId];
  const [orders] = await pool.query(
    `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
            a.name AS address_name, a.phone AS address_phone, a.address_line, a.city, a.postal_code,
            c.code AS coupon_code
     FROM orders o JOIN users u ON u.id = o.user_id
     LEFT JOIN addresses a ON a.id = o.address_id
     LEFT JOIN coupons c ON c.id = o.coupon_id
     WHERE ${where} LIMIT 1`, params
  );
  if (orders.length === 0) return null;
  const [items] = await pool.query(
    `SELECT oi.*, p.name AS product_name, p.slug AS product_slug, p.image_url
     FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?`,
    [orderId]
  );
  return {
    ...orderRow(orders[0]),
    items: items.map((i) => ({ ...i, unit_price: Number(i.unit_price), line_total: Number(i.line_total) })),
  };
}

// GET /api/orders — own orders (admin sees all via ?all=1 handled in admin route; here scoped to user)
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const where = ['o.user_id = ?'];
    const params = [req.user.id];
    if (req.query.status) { where.push('o.status = ?'); params.push(req.query.status); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM orders o ${whereSql}`, params);
    const total = Number(countRows[0].total);
    const [rows] = await pool.query(
      `SELECT o.*, (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o ${whereSql} ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return res.json({ success: true, data: rows.map(orderRow), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) { return next(err); }
});

// GET /api/orders/:id — own order
router.get('/:id', idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const order = await getOrderWithItems(getPool(), req.params.id, req.user.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    return res.json({ success: true, data: order });
  } catch (err) { return next(err); }
});

// POST /api/orders — checkout. Items default to the DB cart; explicit items[] also accepted.
// Transaction: lock product rows (SELECT ... FOR UPDATE), reject on insufficient
// stock, create order + items, decrement stock, increment coupon used_count, clear cart.
router.post('/', orderValidation, handleValidationErrors, async (req, res, next) => {
  const { address_id, coupon_code = null, payment_method = 'simulated_card' } = req.body;
  const pool = getPool();
  let conn;
  try {
    // 1) Address must belong to the buyer.
    const [addrRows] = await pool.query('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [address_id, req.user.id]);
    if (addrRows.length === 0) return res.status(404).json({ success: false, message: 'Delivery address not found' });

    // 2) Resolve items: explicit list, else the cart.
    let items = Array.isArray(req.body.items) && req.body.items.length > 0 ? req.body.items : null;
    if (!items) {
      const [cartRows] = await pool.query('SELECT product_id, quantity FROM cart_items WHERE user_id = ?', [req.user.id]);
      if (cartRows.length === 0) return res.status(400).json({ success: false, message: 'Your cart is empty' });
      items = cartRows;
    }

    // 3) Coupon (validated now; applied inside the transaction below).
    let coupon = null;
    if (coupon_code) {
      const [cRows] = await pool.query('SELECT * FROM coupons WHERE code = ?', [String(coupon_code).trim().toUpperCase()]);
      if (cRows.length === 0) return res.status(400).json({ success: false, message: 'Coupon not found' });
      coupon = cRows[0];
    }

    conn = await pool.getConnection();
    await conn.beginTransaction();

    // 4) Lock product rows and check stock.
    const productIds = items.map((i) => i.product_id);
    const placeholders = productIds.map(() => '?').join(',');
    const [products] = await conn.query(
      `SELECT id, price, stock, is_active FROM products WHERE id IN (${placeholders}) FOR UPDATE`, productIds
    );
    if (products.length !== productIds.length) throw Object.assign(new Error('One or more products are unavailable'), { status: 400 });
    if (products.some((p) => Number(p.is_active) === 0)) throw Object.assign(new Error('One or more products are unavailable'), { status: 400 });
    const stockCheck = validateStock(items, products);
    if (!stockCheck.ok) {
      const s = stockCheck.insufficient[0];
      throw Object.assign(new Error(`Insufficient stock for product ${s.product_id}: requested ${s.requested}, only ${s.available} available`), { status: 400 });
    }

    const priceById = new Map(products.map((p) => [Number(p.id), Number(p.price)]));
    const lines = items.map((i) => ({ product_id: i.product_id, quantity: i.quantity, price: priceById.get(Number(i.product_id)) }));
    let totals;
    try {
      totals = computeOrderTotals(lines, coupon);
    } catch (e) {
      throw Object.assign(new Error(e.message), { status: 400 });
    }
    if (coupon && !totals.couponValid) throw Object.assign(new Error(totals.couponReason || 'Coupon is not valid for this order'), { status: 400 });

    // 5) Create the order. Payment is SIMULATED only — no real payment is processed.
    const orderNumber = `SK-${Date.now().toString().slice(-8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const [orderResult] = await conn.query(
      `INSERT INTO orders (order_number, user_id, address_id, status, subtotal, discount, shipping, total, payment_method, coupon_id)
       VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
      [orderNumber, req.user.id, address_id, totals.subtotal, totals.discount, totals.shipping, totals.total, payment_method, coupon ? coupon.id : null]
    );
    const orderId = orderResult.insertId;
    for (const line of lines) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?)',
        [orderId, line.product_id, line.quantity, line.price, line.price * line.quantity]
      );
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [line.quantity, line.product_id]);
    }
    if (coupon) await conn.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [coupon.id]);
    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    await conn.commit();

    const order = await getOrderWithItems(pool, orderId, req.user.id);
    return res.status(201).json({ success: true, data: order, message: 'Order placed successfully' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PATCH /api/orders/:id/cancel — customer cancels own pending/confirmed order; stock is restored.
router.patch('/:id/cancel', idParam(), handleValidationErrors, async (req, res, next) => {
  const pool = getPool();
  let conn;
  try {
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const order = rows[0];
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ success: false, message: `Order in status "${order.status}" cannot be cancelled` });
    }
    conn = await pool.getConnection();
    await conn.beginTransaction();
    await conn.query("UPDATE orders SET status = 'cancelled' WHERE id = ?", [order.id]);
    const [items] = await conn.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [order.id]);
    for (const it of items) await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [it.quantity, it.product_id]);
    await conn.commit();
    const updated = await getOrderWithItems(pool, order.id, req.user.id);
    return res.json({ success: true, data: updated, message: 'Order cancelled' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PATCH /api/orders/:id/status — admin status update (also used by admin UI)
router.patch('/:id/status', idParam(), statusValidation, handleValidationErrors, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required' });
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const { canTransition } = require('../utils/calculations');
    const from = rows[0].status;
    const to = req.body.status;
    if (from === to) return res.json({ success: true, data: orderRow(rows[0]), message: 'Status unchanged' });
    if (!canTransition(from, to)) {
      return res.status(400).json({ success: false, message: `Cannot move order from "${from}" to "${to}"` });
    }
    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [to, req.params.id]);
    const order = await getOrderWithItems(pool, req.params.id);
    return res.json({ success: true, data: order, message: `Order status updated to ${to}` });
  } catch (err) { return next(err); }
});

module.exports = router;
