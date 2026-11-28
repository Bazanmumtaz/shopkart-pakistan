const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { handleValidationErrors, idParam, cartValidation, cartQtyValidation } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

async function listCart(pool, userId) {
  const [rows] = await pool.query(
    `SELECT ci.*, p.name, p.slug, p.price, p.compare_price, p.stock, p.image_url, p.brand,
            c.name AS category_name, (ci.quantity * p.price) AS line_total
     FROM cart_items ci JOIN products p ON p.id = ci.product_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE ci.user_id = ? ORDER BY ci.id DESC`, [userId]
  );
  return rows.map((r) => ({ ...r, price: Number(r.price), compare_price: r.compare_price == null ? null : Number(r.compare_price), line_total: Number(r.line_total) }));
}

// GET /api/cart
router.get('/', async (req, res, next) => {
  try {
    const items = await listCart(getPool(), req.user.id);
    const subtotal = items.reduce((a, i) => a + Number(i.line_total || 0), 0);
    return res.json({ success: true, data: { items, subtotal, count: items.reduce((a, i) => a + i.quantity, 0) } });
  } catch (err) { return next(err); }
});

// POST /api/cart — add (or increase quantity if already in cart)
router.post('/', cartValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const { product_id, quantity } = req.body;
    const [products] = await pool.query('SELECT id, stock, is_active FROM products WHERE id = ?', [product_id]);
    if (products.length === 0 || Number(products[0].is_active) === 0) {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }
    const [existing] = await pool.query('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, product_id]);
    const newQty = (existing.length ? existing[0].quantity : 0) + quantity;
    if (newQty > Number(products[0].stock)) {
      return res.status(400).json({ success: false, message: `Only ${products[0].stock} in stock` });
    }
    if (existing.length) {
      await pool.query('UPDATE cart_items SET quantity = ? WHERE id = ?', [newQty, existing[0].id]);
    } else {
      await pool.query('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)', [req.user.id, product_id, quantity]);
    }
    const items = await listCart(pool, req.user.id);
    return res.status(201).json({ success: true, data: { items }, message: 'Added to cart' });
  } catch (err) { return next(err); }
});

// PUT /api/cart/:productId — set quantity
router.put('/:productId', idParam('productId'), cartQtyValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [products] = await pool.query('SELECT stock FROM products WHERE id = ?', [req.params.productId]);
    if (products.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    if (req.body.quantity > Number(products[0].stock)) {
      return res.status(400).json({ success: false, message: `Only ${products[0].stock} in stock` });
    }
    const [result] = await pool.query(
      'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
      [req.body.quantity, req.user.id, req.params.productId]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Item not in cart' });
    const items = await listCart(pool, req.user.id);
    return res.json({ success: true, data: { items }, message: 'Cart updated' });
  } catch (err) { return next(err); }
});

// DELETE /api/cart/:productId
router.delete('/:productId', idParam('productId'), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?', [req.user.id, req.params.productId]);
    const items = await listCart(pool, req.user.id);
    return res.json({ success: true, data: { items }, message: 'Removed from cart' });
  } catch (err) { return next(err); }
});

// DELETE /api/cart — clear all
router.delete('/', async (req, res, next) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json({ success: true, data: { items: [] }, message: 'Cart cleared' });
  } catch (err) { return next(err); }
});

module.exports = router;
