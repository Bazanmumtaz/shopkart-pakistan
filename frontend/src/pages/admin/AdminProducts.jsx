import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, createCategory, deleteCategory } from '../../services/dataService'
import { formatPKR, stars } from '../../utils/format'

const EMPTY = { name: '', description: '', price: '', compare_price: '', stock: '', category_id: '', brand: '', image_url: '', is_featured: false }

export default function AdminProducts() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [imageFile, setImageFile] = useState(null)
  const [editing, setEditing] = useState(null)
  const [catName, setCatName] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [search, setSearch] = useState('')

  async function load() {
    const [p, c] = await Promise.all([getProducts({ limit: 100 }), getCategories()])
    setProducts(p.products || []); setCategories(c)
  }
  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || e.message)) }, [])

  async function submit(e) {
    e.preventDefault()
    setError(''); setMsg('')
    try {
      const data = { ...form, price: Number(form.price), compare_price: form.compare_price ? Number(form.compare_price) : null, stock: Number(form.stock), category_id: Number(form.category_id), image: imageFile }
      if (editing) await updateProduct(editing, data); else await createProduct(data)
      setMsg(editing ? 'Product updated.' : 'Product created.')
      setForm(EMPTY); setImageFile(null); setEditing(null); await load()
    } catch (err) { setError(err.response?.data?.message || err.message) }
  }
  function edit(p) {
    setEditing(p.id)
    setForm({ name: p.name, description: p.description || '', price: p.price, compare_price: p.compare_price || '', stock: p.stock, category_id: p.category_id, brand: p.brand || '', image_url: p.image_url || '', is_featured: !!p.is_featured })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  async function addCategory(e) {
    e.preventDefault()
    if (!catName.trim()) return
    try { await createCategory({ name: catName.trim() }); setCatName(''); await load(); setMsg('Category created.') }
    catch (err) { setError(err.response?.data?.message || err.message) }
  }

  const filtered = products.filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Products & Categories</h1>
        {error && <p className="error">{error}</p>}
        {msg && <p className="success">{msg}</p>}
        <div className="card">
          <h2>{editing ? 'Edit Product' : 'Add Product'}</h2>
          <form onSubmit={submit} className="form-grid" style={{ marginTop: 12 }}>
            <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label>Brand<input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></label>
            <label>Price (PKR)<input type="number" min="1" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></label>
            <label>Compare price (PKR)<input type="number" min="0" step="0.01" value={form.compare_price} onChange={(e) => setForm({ ...form, compare_price: e.target.value })} placeholder="Optional — shows a discount" /></label>
            <label>Stock<input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required /></label>
            <label>Category<select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
              <option value="">Select category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></label>
            <label className="full">Description<textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label>Image URL<input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://… (or upload below)" /></label>
            <label>Upload image<input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} /></label>
            <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>Featured product<input type="checkbox" style={{ width: 'auto' }} checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /></label>
            <div className="form-actions">
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY); setImageFile(null) }}>Cancel</button>}
              <button className="btn btn-primary" type="submit">{editing ? 'Update Product' : 'Add Product'}</button>
            </div>
          </form>
        </div>
        <div className="card">
          <h2>Categories</h2>
          <form className="form-inline" style={{ marginTop: 12 }} onSubmit={addCategory}>
            <input placeholder="New category name" value={catName} onChange={(e) => setCatName(e.target.value)} />
            <button className="btn btn-outline" type="submit">Add Category</button>
          </form>
          <p style={{ marginTop: 12 }}>{categories.map((c) => (
            <span key={c.id} className="badge" style={{ margin: '0 6px 6px 0', padding: '6px 12px' }}>{c.name} ({c.product_count ?? 0})
              <button className="link-btn danger" style={{ marginLeft: 6 }} onClick={async () => { if (window.confirm(`Delete category "${c.name}"? Only empty categories can be deleted.`)) { try { await deleteCategory(c.id); await load() } catch (err) { setError(err.response?.data?.message || err.message) } } }}>✕</button>
            </span>
          ))}</p>
        </div>
        <div className="card">
          <div className="card-head"><h2>All Products ({filtered.length})</h2><input placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: 220 }} /></div>
          <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>Category</th><th className="right">Price</th><th className="right">Stock</th><th>Rating</th><th></th></tr></thead><tbody>
            {filtered.map((p) => (
              <tr key={p.id}>
                <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img className="cart-thumb" src={p.image_url} alt={p.name} /><div><strong>{p.name}</strong><div className="small muted">{p.sku} {p.is_featured ? '· ⭐ Featured' : ''}</div></div></div></td>
                <td>{p.category_name}</td><td className="right">{formatPKR(p.price)}</td>
                <td className="right"><span className={`badge ${p.stock <= 5 ? 'low' : 'ok'}`}>{p.stock}</span></td>
                <td><span className="stars">{stars(p.rating_avg)}</span> <span className="small muted">({p.rating_count})</span></td>
                <td className="row-actions"><button className="link-btn" onClick={() => edit(p)}>Edit</button><button className="link-btn danger" onClick={async () => { if (window.confirm(`Deactivate "${p.name}"? It will disappear from the shop but stay in order history.`)) { await deleteProduct(p.id); await load() } }}>Deactivate</button></td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      </main>
    </div>
  )
}
