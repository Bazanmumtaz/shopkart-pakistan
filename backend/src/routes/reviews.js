const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { ratingAfterReview } = require('../utils/calculations');
const { handleValidationErrors, reviewValidation } = require('../middleware/validate');

const router = express.Router();

// GET /api/products/:productId/reviews — public
router.get('/products/:productId/reviews', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS user_name FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ? ORDER BY r.created_at DESC`, [req.params.productId]
    );
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});

// POST /api/products/:productId/reviews — one review per user per product (upsert)
router.post('/products/:productId/reviews', auth, reviewValidation, handleValidationErrors, async (req, res, next) => {
  const pool = getPool();
  let conn;
  try {
    const productId = Number(req.params.productId);
    const { rating, comment = null } = req.body;
    const [products] = await pool.query('SELECT id, rating_avg, rating_count FROM products WHERE id = ?', [productId]);
    if (products.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    const product = products[0];
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [existing] = await conn.query(
      'SELECT * FROM reviews WHERE product_id = ? AND user_id = ? FOR UPDATE', [productId, req.user.id]
    );
    const oldRating = existing.length ? existing[0].rating : null;
    if (existing.length) {
      await conn.query('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?', [rating, comment, existing[0].id]);
    } else {
      await conn.query('INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)', [productId, req.user.id, rating, comment]);
    }
    const recalculated = ratingAfterReview(product.rating_avg, product.rating_count, oldRating, rating);
    await conn.query('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?', [recalculated.rating_avg, recalculated.rating_count, productId]);
    await conn.commit();
    const [rows] = await pool.query(
      'SELECT r.*, u.name AS user_name FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.product_id = ? AND r.user_id = ?',
      [productId, req.user.id]
    );
    return res.status(existing.length ? 200 : 201).json({
      success: true, data: { ...rows[0], product_rating_avg: recalculated.rating_avg, product_rating_count: recalculated.rating_count },
      message: existing.length ? 'Review updated' : 'Review added',
    });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// DELETE /api/reviews/:id — own review (rating recomputed approximately: admin can rely on product recount via admin route)
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM reviews WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Review not found' });
    await pool.query('DELETE FROM reviews WHERE id = ?', [req.params.id]);
    const [agg] = await pool.query(
      'SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?', [rows[0].product_id]
    );
    await pool.query('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?',
      [Number(agg[0].avg_rating).toFixed(2), Number(agg[0].cnt), rows[0].product_id]);
    return res.json({ success: true, message: 'Review deleted' });
  } catch (err) { return next(err); }
});

module.exports = router;
