const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/auth');
const { handleValidationErrors, idParam, categoryValidation, categoryUpdateValidation } = require('../middleware/validate');

const router = express.Router();

function slugify(name) {
  return String(name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// GET /api/categories — public
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c ORDER BY c.name ASC`
    );
    return res.json({ success: true, data: rows });
  } catch (err) { return next(err); }
});

// GET /api/categories/:id — public (id or slug)
router.get('/:id', async (req, res, next) => {
  try {
    const pool = getPool();
    const key = req.params.id;
    const [rows] = await pool.query(
      'SELECT * FROM categories WHERE id = ? OR slug = ? LIMIT 1',
      [Number(key) || 0, key]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    return res.json({ success: true, data: rows[0] });
  } catch (err) { return next(err); }
});

// POST /api/categories — admin
router.post('/', auth, requireAdmin, categoryValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, description = null, image_url = null } = req.body;
    const pool = getPool();
    const slug = slugify(name);
    const [result] = await pool.query(
      'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)',
      [name, slug, description, image_url]
    );
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: rows[0], message: 'Category created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'A category with this name/slug already exists' });
    return next(err);
  }
});

// PUT /api/categories/:id — admin
router.put('/:id', auth, requireAdmin, idParam(), categoryUpdateValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const fields = {};
    if (req.body.name !== undefined) { fields.name = req.body.name; fields.slug = slugify(req.body.name); }
    if (req.body.description !== undefined) fields.description = req.body.description;
    if (req.body.image_url !== undefined) fields.image_url = req.body.image_url;
    if (Object.keys(fields).length === 0) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const sets = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
    const [result] = await pool.query(`UPDATE categories SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    const [rows] = await pool.query('SELECT * FROM categories WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: rows[0], message: 'Category updated' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'A category with this name/slug already exists' });
    return next(err);
  }
});

// DELETE /api/categories/:id — admin (blocked while products reference it)
router.delete('/:id', auth, requireAdmin, idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [used] = await pool.query('SELECT COUNT(*) AS n FROM products WHERE category_id = ?', [req.params.id]);
    if (Number(used[0].n) > 0) return res.status(400).json({ success: false, message: 'Category has products and cannot be deleted' });
    const [result] = await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Category not found' });
    return res.json({ success: true, message: 'Category deleted' });
  } catch (err) { return next(err); }
});

module.exports = router;
