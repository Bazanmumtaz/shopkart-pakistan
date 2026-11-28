const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/auth');
const { handleValidationErrors, idParam, statusValidation } = require('../middleware/validate');

const router = express.Router();
router.use(auth, requireAdmin);

// GET /api/admin/dashboard — sales/revenue analytics
router.get('/dashboard', async (req, res, next) => {
  try {
    const pool = getPool();
    const [totals] = await pool.query(
      `SELECT COUNT(*) AS total_orders,
              COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total ELSE 0 END), 0) AS total_revenue,
              COALESCE(SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_orders
       FROM orders`
    );
    const [customers] = await pool.query("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'");
    const [products] = await pool.query('SELECT COUNT(*) AS n FROM products WHERE is_active = 1');
    const [revenueByMonth] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS orders,
              COALESCE(SUM(total), 0) AS revenue
       FROM orders WHERE status != 'cancelled' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY month ORDER BY month ASC`
    );
    const [ordersByStatus] = await pool.query(
      'SELECT status, COUNT(*) AS count FROM orders GROUP BY status ORDER BY count DESC'
    );
    const [topProducts] = await pool.query(
      `SELECT p.id, p.name, p.image_url, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
       FROM order_items oi JOIN products p ON p.id = oi.product_id
       JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
       GROUP BY p.id, p.name, p.image_url ORDER BY units_sold DESC LIMIT 5`
    );
    const [topCategories] = await pool.query(
      `SELECT c.id, c.name, SUM(oi.line_total) AS revenue, SUM(oi.quantity) AS units_sold
       FROM order_items oi JOIN products p ON p.id = oi.product_id
       JOIN categories c ON c.id = p.category_id
       JOIN orders o ON o.id = oi.order_id AND o.status != 'cancelled'
       GROUP BY c.id, c.name ORDER BY revenue DESC LIMIT 5`
    );
    const [lowStock] = await pool.query(
      'SELECT id, name, sku, stock, price FROM products WHERE is_active = 1 AND stock <= 5 ORDER BY stock ASC LIMIT 10'
    );
    const [recentOrders] = await pool.query(
      `SELECT o.*, u.name AS customer_name FROM orders o JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC, o.id DESC LIMIT 5`
    );
    return res.json({
      success: true,
      data: {
        totalRevenue: Number(totals[0].total_revenue), totalOrders: Number(totals[0].total_orders),
        pendingOrders: Number(totals[0].pending_orders), totalCustomers: Number(customers[0].n),
        totalProducts: Number(products[0].n),
        revenueByMonth: revenueByMonth.map((r) => ({ month: r.month, orders: Number(r.orders), revenue: Number(r.revenue) })),
        ordersByStatus: ordersByStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
        topProducts: topProducts.map((r) => ({ ...r, units_sold: Number(r.units_sold), revenue: Number(r.revenue) })),
        topCategories: topCategories.map((r) => ({ ...r, revenue: Number(r.revenue), units_sold: Number(r.units_sold) })),
        lowStock,
        recentOrders: recentOrders.map((r) => ({ ...r, total: Number(r.total), subtotal: Number(r.subtotal) })),
      },
    });
  } catch (err) { return next(err); }
});

// GET /api/admin/orders — all orders, filter by status/search
router.get('/orders', async (req, res, next) => {
  try {
    const pool = getPool();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];
    if (req.query.status) { where.push('o.status = ?'); params.push(req.query.status); }
    if (req.query.search) { where.push('(o.order_number LIKE ? OR u.name LIKE ? OR u.email LIKE ?)'); const like = `%${req.query.search}%`; params.push(like, like, like); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}`, params);
    const total = Number(countRows[0].total);
    const [rows] = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
              (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM orders o JOIN users u ON u.id = o.user_id ${whereSql}
       ORDER BY o.created_at DESC, o.id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]
    );
    return res.json({
      success: true,
      data: rows.map((r) => ({ ...r, subtotal: Number(r.subtotal), discount: Number(r.discount), shipping: Number(r.shipping), total: Number(r.total) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) { return next(err); }
});

// GET /api/admin/orders/:id — full order detail
router.get('/orders/:id', idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [orders] = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email,
              a.name AS address_name, a.phone AS address_phone, a.address_line, a.city, a.postal_code, c.code AS coupon_code
       FROM orders o JOIN users u ON u.id = o.user_id
       LEFT JOIN addresses a ON a.id = o.address_id LEFT JOIN coupons c ON c.id = o.coupon_id
       WHERE o.id = ? LIMIT 1`, [req.params.id]
    );
    if (orders.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const [items] = await pool.query(
      'SELECT oi.*, p.name AS product_name, p.slug AS product_slug, p.image_url FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?',
      [req.params.id]
    );
    return res.json({
      success: true,
      data: { ...orders[0], subtotal: Number(orders[0].subtotal), discount: Number(orders[0].discount), shipping: Number(orders[0].shipping), total: Number(orders[0].total),
        items: items.map((i) => ({ ...i, unit_price: Number(i.unit_price), line_total: Number(i.line_total) })) },
    });
  } catch (err) { return next(err); }
});

// PATCH /api/admin/orders/:id/status
router.patch('/orders/:id/status', idParam(), statusValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const { canTransition } = require('../utils/calculations');
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Order not found' });
    const from = rows[0].status;
    const to = req.body.status;
    if (from !== to && !canTransition(from, to)) {
      return res.status(400).json({ success: false, message: `Cannot move order from "${from}" to "${to}"` });
    }
    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [to, req.params.id]);
    return res.json({ success: true, data: { ...rows[0], status: to }, message: `Order status updated to ${to}` });
  } catch (err) { return next(err); }
});

// GET /api/admin/customers — list + order counts
router.get('/customers', async (req, res, next) => {
  try {
    const pool = getPool();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];
    if (req.query.search) { where.push('(u.name LIKE ? OR u.email LIKE ?)'); const like = `%${req.query.search}%`; params.push(like, like); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${whereSql}`, params);
    const total = Number(countRows[0].total);
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
              (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
              (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.user_id = u.id AND o.status != 'cancelled') AS total_spent
       FROM users u ${whereSql} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, [...params, limit, offset]
    );
    return res.json({
      success: true,
      data: rows.map((r) => ({ ...r, is_active: Number(r.is_active) === 1, total_spent: Number(r.total_spent) })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) { return next(err); }
});

// PATCH /api/admin/customers/:id/toggle-active
router.patch('/customers/:id/toggle-active', idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found' });
    if (rows[0].id === req.user.id) return res.status(400).json({ success: false, message: 'You cannot deactivate your own account' });
    const nextActive = Number(rows[0].is_active) === 1 ? 0 : 1;
    await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [nextActive, req.params.id]);
    return res.json({ success: true, data: { id: rows[0].id, is_active: nextActive === 1 }, message: nextActive ? 'Customer activated' : 'Customer deactivated' });
  } catch (err) { return next(err); }
});

// GET /api/admin/inventory — stock levels + low-stock filter
router.get('/inventory', async (req, res, next) => {
  try {
    const pool = getPool();
    const lowOnly = req.query.low_stock === '1';
    const [rows] = await pool.query(
      `SELECT p.id, p.sku, p.name, p.stock, p.price, p.is_active, c.name AS category_name
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
       ${lowOnly ? 'WHERE p.stock <= 5' : ''} ORDER BY p.stock ASC, p.name ASC`
    );
    return res.json({ success: true, data: rows.map((r) => ({ ...r, price: Number(r.price), is_active: Number(r.is_active) === 1 })) });
  } catch (err) { return next(err); }
});

// GET /api/admin/reports?from=YYYY-MM-DD&to=YYYY-MM-DD — sales by date range + by category
router.get('/reports', async (req, res, next) => {
  try {
    const pool = getPool();
    const { from, to } = req.query;
    const where = ["o.status != 'cancelled'"];
    const params = [];
    if (from) { where.push('DATE(o.created_at) >= ?'); params.push(from); }
    if (to) { where.push('DATE(o.created_at) <= ?'); params.push(to); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const [summary] = await pool.query(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS revenue, COALESCE(SUM(o.discount), 0) AS discounts,
              COALESCE(AVG(o.total), 0) AS avg_order_value FROM orders o ${whereSql}`, params
    );
    const [byCategory] = await pool.query(
      `SELECT c.id, c.name, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
       FROM order_items oi JOIN products p ON p.id = oi.product_id JOIN categories c ON c.id = p.category_id
       JOIN orders o ON o.id = oi.order_id ${whereSql}
       GROUP BY c.id, c.name ORDER BY revenue DESC`, params
    );
    const [byDay] = await pool.query(
      `SELECT DATE(o.created_at) AS day, COUNT(*) AS orders, COALESCE(SUM(o.total), 0) AS revenue
       FROM orders o ${whereSql} GROUP BY day ORDER BY day ASC`, params
    );
    const [byStatus] = await pool.query(
      `SELECT o.status, COUNT(*) AS count FROM orders o
       ${from || to ? `WHERE ${[from ? 'DATE(o.created_at) >= ?' : null, to ? 'DATE(o.created_at) <= ?' : null].filter(Boolean).join(' AND ')}` : ''}
       GROUP BY o.status`, [from, to].filter(Boolean)
    );
    return res.json({
      success: true,
      data: {
        summary: { orders: Number(summary[0].orders), revenue: Number(summary[0].revenue), discounts: Number(summary[0].discounts), avgOrderValue: Number(summary[0].avg_order_value) },
        byCategory: byCategory.map((r) => ({ ...r, units_sold: Number(r.units_sold), revenue: Number(r.revenue) })),
        byDay: byDay.map((r) => ({ day: r.day, orders: Number(r.orders), revenue: Number(r.revenue) })),
        byStatus: byStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
      },
    });
  } catch (err) { return next(err); }
});

// GET /api/admin/reports/export?from=&to= — CSV export of orders in range
router.get('/reports/export', async (req, res, next) => {
  try {
    const pool = getPool();
    const { from, to } = req.query;
    const where = [];
    const params = [];
    if (from) { where.push('DATE(o.created_at) >= ?'); params.push(from); }
    if (to) { where.push('DATE(o.created_at) <= ?'); params.push(to); }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT o.order_number, o.created_at, u.name AS customer, u.email, o.status, o.subtotal, o.discount, o.shipping, o.total, o.payment_method
       FROM orders o JOIN users u ON u.id = o.user_id ${whereSql} ORDER BY o.created_at DESC`, params
    );
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const header = ['Order Number', 'Date', 'Customer', 'Email', 'Status', 'Subtotal (PKR)', 'Discount (PKR)', 'Shipping (PKR)', 'Total (PKR)', 'Payment Method'];
    const lines = rows.map((r) => [r.order_number, r.created_at, r.customer, r.email, r.status, r.subtotal, r.discount, r.shipping, r.total, r.payment_method].map(esc).join(','));
    const csv = [header.map(esc).join(','), ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="shopkart-sales-report-${from || 'all'}_to_${to || 'all'}.csv"`);
    return res.send(csv);
  } catch (err) { return next(err); }
});

module.exports = router;
