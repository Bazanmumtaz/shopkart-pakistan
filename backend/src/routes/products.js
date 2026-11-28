const express = require('express');
const { getPool } = require('../config/db');
const auth = require('../middleware/auth');
const { requireAdmin } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { handleValidationErrors, idParam, productValidation, productUpdateValidation } = require('../middleware/validate');

const router = express.Router();

function slugify(name) {
  return String(name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function productRow(r) {
  if (!r) return r;
  return {
    ...r,
    price: Number(r.price), compare_price: r.compare_price == null ? null : Number(r.compare_price),
    rating_avg: Number(r.rating_avg || 0), rating_count: Number(r.rating_count || 0),
    is_featured: Number(r.is_featured) === 1, is_active: Number(r.is_active) === 1,
    specs: r.specs ? (typeof r.specs === 'string' ? (() => { try { return JSON.parse(r.specs); } catch { return r.specs; } })() : r.specs) : null,
  };
}

const LIST_SELECT = `p.*, c.name AS category_name, c.slug AS category_slug,
  (SELECT COUNT(*) FROM wishlist_items w WHERE w.product_id = p.id) AS wishlist_count`;

// GET /api/products — public, search/filter/sort/paginate
// ?search=&category= (id or slug) &min_price=&max_price=&min_rating=&sort=price_asc|price_desc|rating|newest|featured&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const pool = getPool();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const offset = (page - 1) * limit;
    const { search, category, min_price, max_price, min_rating, sort } = req.query;

    const where = ['p.is_active = 1'];
    const params = [];
    if (search) { where.push('(p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)'); const like = `%${search}%`; params.push(like, like, like); }
    if (category) {
      if (/^\d+$/.test(category)) { where.push('p.category_id = ?'); params.push(Number(category)); }
      else { where.push('c.slug = ?'); params.push(category); }
    }
    if (min_price != null && min_price !== '') { where.push('p.price >= ?'); params.push(Number(min_price)); }
    if (max_price != null && max_price !== '') { where.push('p.price <= ?'); params.push(Number(max_price)); }
    if (min_rating != null && min_rating !== '') { where.push('p.rating_avg >= ?'); params.push(Number(min_rating)); }
    const whereSql = `WHERE ${where.join(' AND ')}`;
    const sortMap = {
      price_asc: 'p.price ASC', price_desc: 'p.price DESC', rating: 'p.rating_avg DESC, p.rating_count DESC',
      newest: 'p.created_at DESC, p.id DESC', featured: 'p.is_featured DESC, p.created_at DESC',
    };
    const orderBy = sortMap[sort] || 'p.created_at DESC, p.id DESC';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`, params
    );
    const total = Number(countRows[0].total);
    const [rows] = await pool.query(
      `SELECT ${LIST_SELECT} FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return res.json({
      success: true, data: rows.map(productRow),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) { return next(err); }
});

// GET /api/products/featured — public
router.get('/featured', async (req, res, next) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT ${LIST_SELECT} FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND p.is_featured = 1 ORDER BY p.rating_avg DESC LIMIT 8`
    );
    return res.json({ success: true, data: rows.map(productRow) });
  } catch (err) { return next(err); }
});

// GET /api/products/:id — public (id or slug), includes reviews summary
router.get('/:id', async (req, res, next) => {
  try {
    const pool = getPool();
    const key = req.params.id;
    const [rows] = await pool.query(
      `SELECT ${LIST_SELECT} FROM products p LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = ? OR p.slug = ? LIMIT 1`, [Number(key) || 0, key]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    const product = productRow(rows[0]);
    const [reviews] = await pool.query(
      `SELECT r.*, u.name AS user_name FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT 20`, [product.id]
    );
    return res.json({ success: true, data: { ...product, reviews } });
  } catch (err) { return next(err); }
});

// POST /api/products — admin (multipart image optional: field "image")
router.post('/', auth, requireAdmin, upload.single('image'), productValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const { name, description = null, price, compare_price = null, stock, category_id, brand = null, specs = null, is_featured = false, is_active = true } = req.body;
    const sku = `SKU-${String(name).toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 6) || 'ITEM'}-${Date.now().toString().slice(-6)}`;
    const slugBase = slugify(name);
    const slug = `${slugBase}-${Date.now().toString().slice(-5)}`;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.image_url || null);
    let specsJson = null;
    if (specs) { try { specsJson = JSON.stringify(typeof specs === 'string' ? JSON.parse(specs) : specs); } catch { specsJson = JSON.stringify({ details: String(specs) }); } }
    const [result] = await pool.query(
      `INSERT INTO products (sku, name, slug, description, price, compare_price, stock, category_id, brand, image_url, specs, is_featured, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [sku, name, slug, description, price, compare_price, stock, category_id, brand, imageUrl, specsJson, is_featured ? 1 : 0, is_active ? 1 : 0]
    );
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, data: productRow(rows[0]), message: 'Product created' });
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') return res.status(400).json({ success: false, message: 'A product with this SKU/slug already exists' });
    return next(err);
  }
});

// PUT /api/products/:id — admin
router.put('/:id', auth, requireAdmin, upload.single('image'), idParam(), productUpdateValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const fields = {};
    const allowed = ['name', 'description', 'price', 'compare_price', 'stock', 'category_id', 'brand', 'image_url', 'is_featured', 'is_active'];
    for (const k of allowed) if (req.body[k] !== undefined) fields[k] = req.body[k];
    if (req.body.name !== undefined) fields.slug = slugify(req.body.name);
    if (req.file) fields.image_url = `/uploads/${req.file.filename}`;
    if (req.body.specs !== undefined) {
      try { fields.specs = JSON.stringify(typeof req.body.specs === 'string' ? JSON.parse(req.body.specs) : req.body.specs); }
      catch { fields.specs = JSON.stringify({ details: String(req.body.specs) }); }
    }
    if (fields.is_featured !== undefined) fields.is_featured = fields.is_featured === true || fields.is_featured === 'true' ? 1 : 0;
    if (fields.is_active !== undefined) fields.is_active = fields.is_active === true || fields.is_active === 'true' ? 1 : 0;
    if (Object.keys(fields).length === 0) return res.status(400).json({ success: false, message: 'Nothing to update' });
    const sets = Object.keys(fields).map((k) => `${k} = ?`).join(', ');
    const [result] = await pool.query(`UPDATE products SET ${sets} WHERE id = ?`, [...Object.values(fields), req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    return res.json({ success: true, data: productRow(rows[0]), message: 'Product updated' });
  } catch (err) { return next(err); }
});

// DELETE /api/products/:id — admin (soft delete: is_active = 0, keeps order history intact)
router.delete('/:id', auth, requireAdmin, idParam(), handleValidationErrors, async (req, res, next) => {
  try {
    const pool = getPool();
    const [result] = await pool.query('UPDATE products SET is_active = 0 WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    return res.json({ success: true, message: 'Product deactivated' });
  } catch (err) { return next(err); }
});

module.exports = router;
