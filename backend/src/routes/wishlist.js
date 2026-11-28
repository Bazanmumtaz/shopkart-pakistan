const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { handleValidationErrors, idParam } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

// GET /api/wishlist
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT w.*, p.name, p.slug, p.price, p.compare_price, p.stock, p.image_url, p.brand, p.rating_avg, c.name AS category_name
       FROM wishlist_items w JOIN products p ON p.id = w.product_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE w.user_id = ? ORDER BY w.id DESC`, [req.user.id]
    );
    const items = rows.map((r) => ({ ...r, price: Number(r.price), compare_price: r.compare_price == null ? null : Number(r.compare_price), rating_avg: Number(r.rating_avg || 0) }));
    return res.json({ success: true, data: items });
  } catch (err) { return next(err); }
});

// POST /api/wishlist/:productId — toggle (add if absent, remove if present)
router.post('/:productId', idParam('productId'), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [products] = await pool.query('SELECT id FROM products WHERE id = ? AND is_active = 1', [req.params.productId]);
    if (products.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    const [existing] = await pool.query('SELECT id FROM wishlist_items WHERE user_id = ? AND product_id = ?', [req.user.id, req.params.productId]);
    let wished;
    if (existing.length) {
      await pool.query('DELETE FROM wishlist_items WHERE id = ?', [existing[0].id]);
      wished = false;
    } else {
      await pool.query('INSERT INTO wishlist_items (user_id, product_id) VALUES (?, ?)', [req.user.id, req.params.productId]);
      wished = true;
    }
    return res.json({ success: true, data: { product_id: Number(req.params.productId), wished }, message: wished ? 'Added to wishlist' : 'Removed from wishlist' });
  } catch (err) { return next(err); }
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', idParam('productId'), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', [req.user.id, req.params.productId]);
    return res.json({ success: true, message: 'Removed from wishlist' });
  } catch (err) { return next(err); }
});

module.exports = router;
