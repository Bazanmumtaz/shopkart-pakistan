const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { handleValidationErrors, idParam, addressValidation, addressUpdateValidation } = require('../middleware/validate');

const router = express.Router();
router.use(auth);

// GET /api/addresses — own addresses, default first
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC', [req.user.id]
    );
    return res.json({ success: true, data: rows.map((r) => ({ ...r, is_default: Number(r.is_default) === 1 })) });
  } catch (err) { return next(err); }
});

// POST /api/addresses — first address becomes default automatically
router.post('/', addressValidation, handleValidationErrors, async (req, res, next) => {
  const pool = getPool();
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [countRows] = await conn.query('SELECT COUNT(*) AS n FROM addresses WHERE user_id = ?', [req.user.id]);
    let isDefault = req.body.is_default ? 1 : 0;
    if (Number(countRows[0].n) === 0) isDefault = 1;
    if (isDefault) await conn.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    const { name, phone, address_line, city, postal_code = null } = req.body;
    const [result] = await conn.query(
      'INSERT INTO addresses (user_id, name, phone, address_line, city, postal_code, is_default) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, phone, address_line, city, postal_code, isDefault]
    );
    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM addresses WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: { ...rows[0], is_default: Number(rows[0].is_default) === 1 }, message: 'Address added' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// PUT /api/addresses/:id
router.put('/:id', idParam(), addressUpdateValidation, handleValidationErrors, async (req, res, next) => {
  const pool = getPool();
  let conn;
  try {
    const [owned] = await pool.query('SELECT id FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (owned.length === 0) return res.status(404).json({ success: false, message: 'Address not found' });
    conn = await pool.getConnection();
    await conn.beginTransaction();
    if (req.body.is_default) await conn.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    const fields = {};
    for (const k of ['name', 'phone', 'address_line', 'city', 'postal_code']) if (req.body[k] !== undefined) fields[k] = req.body[k];
    if (req.body.is_default !== undefined) fields.is_default = req.body.is_default ? 1 : 0;
    if (Object.keys(fields).length > 0) {
      const sets = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
      await conn.query(`UPDATE addresses SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    }
    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM addresses WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: { ...rows[0], is_default: Number(rows[0].is_default) === 1 }, message: 'Address updated' });
  } catch (err) {
    if (conn) { try { await conn.rollback(); } catch (_) { /* ignore */ } }
    return next(err);
  } finally { if (conn) conn.release(); }
});

// DELETE /api/addresses/:id
router.delete('/:id', idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [result] = await pool.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Address not found' });
    // If the default was deleted, promote the newest remaining address.
    const [remaining] = await pool.query('SELECT COUNT(*) AS n FROM addresses WHERE user_id = ? AND is_default = 1', [req.user.id]);
    if (Number(remaining[0].n) === 0) {
      await pool.query('UPDATE addresses SET is_default = 1 WHERE user_id = ? ORDER BY id DESC LIMIT 1', [req.user.id]);
    }
    return res.json({ success: true, message: 'Address deleted' });
  } catch (err) { return next(err); }
});

module.exports = router;
