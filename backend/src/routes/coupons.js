const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/auth');
const { applyCoupon } = require('../utils/calculations');
const { handleValidationErrors, idParam, couponValidation, couponUpdateValidation } = require('../middleware/validate');

const router = express.Router();

// GET /api/coupons/validate?code=WELCOME10&subtotal=5000 — public (used at checkout)
router.get('/validate', async (req, res, next) => {
  try {
    const { code, subtotal } = req.query;
    if (!code) return res.status(400).json({ success: false, message: 'Coupon code is required' });
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM coupons WHERE code = ?', [String(code).trim().toUpperCase()]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Coupon not found' });
    const result = applyCoupon(Number(subtotal || 0), rows[0]);
    if (!result.valid) return res.status(400).json({ success: false, message: result.reason });
    const c = rows[0];
    return res.json({
      success: true,
      data: { id: c.id, code: c.code, discount_type: c.discount_type, discount_value: Number(c.discount_value), discount: result.discount },
      message: 'Coupon applied',
    });
  } catch (err) { return next(err); }
});

// GET /api/coupons — admin list
router.get('/', auth, requireAdmin, async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query('SELECT * FROM coupons ORDER BY id DESC');
    return res.json({ success: true, data: rows.map((r) => ({ ...r, discount_value: Number(r.discount_value), min_order: Number(r.min_order), is_active: Number(r.is_active) === 1 })) });
  } catch (err) { return next(err); }
});

// POST /api/coupons — admin
router.post('/', auth, requireAdmin, couponValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const { code, discount_type, discount_value, min_order = 0, max_uses = null, expires_at = null, is_active = true } = req.body;
    const [result] = await pool.query(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order, max_uses, expires_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [String(code).trim().toUpperCase(), discount_type, discount_value, min_order, max_uses, expires_at, is_active ? 1 : 0]
    );
    const [rows] = await pool.query('SELECT * FROM coupons WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Coupon created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Coupon code already exists' });
    return next(err);
  }
});

// PUT /api/coupons/:id — admin
router.put('/:id', auth, requireAdmin, idParam(), couponUpdateValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const fields = {};
    for (const k of ['code', 'discount_type', 'discount_value', 'min_order', 'max_uses', 'expires_at']) {
      if (req.body[k] !== undefined) fields[k] = k === 'code' ? String(req.body[k]).trim().toUpperCase() : req.body[k];
    }
    if (req.body.is_active !== undefined) fields.is_active = req.body.is_active ? 1 : 0;
    if (Object.keys(fields).length === 0) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const sets = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
    const [result] = await pool.query(`UPDATE coupons SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Coupon not found' });
    const [rows] = await pool.query('SELECT * FROM coupons WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Coupon updated' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'Coupon code already exists' });
    return next(err);
  }
});

// DELETE /api/coupons/:id — admin
router.delete('/:id', auth, requireAdmin, idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [result] = await pool.query('DELETE FROM coupons WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Coupon not found' });
    return res.json({ success: true, message: 'Coupon deleted' });
  } catch (err) { return next(err); }
});

module.exports = router;
