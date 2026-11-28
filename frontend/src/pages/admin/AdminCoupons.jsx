import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { getCoupons, saveCoupon, deleteCoupon } from '../../services/dataService'
import { formatPKR } from '../../utils/format'

const EMPTY = { code: '', discount_type: 'percent', discount_value: '', min_order: '0', max_uses: '', expires_at: '', is_active: true }

export default function AdminCoupons() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [coupons, setCoupons] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function load() { setCoupons(await getCoupons()) }
  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || e.message)) }, [])

  async function submit(e) {
    e.preventDefault()
    setError(''); setMsg('')
    try {
      const data = { ...form, discount_value: Number(form.discount_value), min_order: Number(form.min_order || 0), max_uses: form.max_uses ? Number(form.max_uses) : null, expires_at: form.expires_at || null }
      await saveCoupon(data, editing)
      setMsg(editing ? 'Coupon updated.' : 'Coupon created.')
      setForm(EMPTY); setEditing(null); await load()
    } catch (err) { setError(err.response?.data?.message || err.message) }
  }
  function edit(c) {
    setEditing(c.id)
    setForm({ code: c.code, discount_type: c.discount_type, discount_value: c.discount_value, min_order: c.min_order, max_uses: c.max_uses || '', expires_at: c.expires_at ? String(c.expires_at).slice(0, 10) : '', is_active: !!c.is_active })
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Coupons & Discounts</h1>
        {error && <p className="error">{error}</p>}{msg && <p className="success">{msg}</p>}
        <div className="card">
          <h2>{editing ? 'Edit Coupon' : 'Create Coupon'}</h2>
          <form onSubmit={submit} className="form-grid" style={{ marginTop: 12 }}>
            <label>Code<input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required placeholder="WELCOME10" /></label>
            <label>Discount type<select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="percent">Percent (%)</option><option value="fixed">Fixed (PKR)</option>
            </select></label>
            <label>Discount value<input type="number" min="0.01" step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} required /></label>
            <label>Minimum order (PKR)<input type="number" min="0" step="0.01" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: e.target.value })} /></label>
            <label>Usage limit<input type="number" min="1" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} placeholder="Unlimited if blank" /></label>
            <label>Expiry date<input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></label>
            <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>Active<input type="checkbox" style={{ width: 'auto' }} checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /></label>
            <div className="form-actions">
              {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(EMPTY) }}>Cancel</button>}
              <button className="btn btn-primary" type="submit">{editing ? 'Update Coupon' : 'Create Coupon'}</button>
            </div>
          </form>
        </div>
        <div className="card">
          <h2>All Coupons ({coupons.length})</h2>
          <div className="table-wrap"><table className="table"><thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min Order</th><th>Used / Limit</th><th>Expires</th><th>Status</th><th></th></tr></thead><tbody>
            {coupons.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.code}</strong></td><td>{c.discount_type}</td>
                <td>{c.discount_type === 'percent' ? `${c.discount_value}%` : formatPKR(c.discount_value)}</td>
                <td>{formatPKR(c.min_order)}</td><td>{c.used_count} / {c.max_uses ?? '∞'}</td>
                <td>{c.expires_at ? String(c.expires_at).slice(0, 10) : '—'}</td>
                <td><span className={`badge ${c.is_active ? 'ok' : 'low'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                <td><button className="link-btn" onClick={() => edit(c)}>Edit</button><button className="link-btn danger" onClick={async () => { if (window.confirm(`Delete coupon ${c.code}?`)) { await deleteCoupon(c.id); await load() } }}>Delete</button></td>
              </tr>
            ))}
          </tbody></table></div>
        </div>
      </main>
    </div>
  )
}
