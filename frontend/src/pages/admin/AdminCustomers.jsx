import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { getCustomers, toggleCustomerActive, getInventory } from '../../services/dataService'
import { formatPKR, formatDate } from '../../utils/format'

export default function AdminCustomers() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [customers, setCustomers] = useState([])
  const [inventory, setInventory] = useState([])
  const [lowOnly, setLowOnly] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function load() {
    const [c, inv] = await Promise.all([getCustomers(), getInventory(lowOnly)])
    setCustomers(c.customers || []); setInventory(inv || [])
  }
  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || e.message)) }, [lowOnly])

  async function toggle(id) {
    try { await toggleCustomerActive(id); setMsg('Customer status updated.'); await load() }
    catch (e) { setError(e.response?.data?.message || e.message) }
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Customers & Inventory</h1>
        {error && <p className="error">{error}</p>}{msg && <p className="success">{msg}</p>}
        <div className="card">
          <h2>Customers ({customers.length})</h2>
          <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Orders</th><th className="right">Total Spent</th><th>Joined</th><th>Status</th><th></th></tr></thead><tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><div className="small muted">{c.phone || ''}</div></td>
                <td>{c.email}</td><td>{c.role}</td><td>{c.order_count ?? 0}</td>
                <td className="right">{formatPKR(c.total_spent || 0)}</td><td>{formatDate(c.created_at)}</td>
                <td><span className={`badge ${c.is_active ? 'ok' : 'low'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                <td>{c.role !== 'admin' && <button className="link-btn" onClick={() => toggle(c.id)}>{c.is_active ? 'Deactivate' : 'Activate'}</button>}</td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
        <div className="card">
          <div className="card-head"><h2>Inventory — Stock Levels</h2>
            <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>Low stock only (≤ 5)<input type="checkbox" style={{ width: 'auto' }} checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /></label>
          </div>
          <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th className="right">Price</th><th className="right">Stock</th><th>Status</th></tr></thead><tbody>
            {inventory.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.name}</strong></td><td>{p.sku}</td><td>{p.category_name || ''}</td>
                <td className="right">{formatPKR(p.price)}</td>
                <td className="right"><span className={`badge ${p.stock <= 5 ? 'low' : p.stock === 0 ? 'low' : 'ok'}`}>{p.stock}</span></td>
                <td>{p.stock === 0 ? 'Out of stock' : p.stock <= 5 ? 'Low stock' : 'In stock'}</td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      </main>
    </div>
  )
}
