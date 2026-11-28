import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import OrderTimeline from '../../components/OrderTimeline'
import { getAdminOrders, getAdminOrder, updateOrderStatus } from '../../services/dataService'
import { formatPKR, formatDate, formatDateTime } from '../../utils/format'

const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] }

export default function AdminOrders() {
  const { id } = useParams()
  const [menuOpen, setMenuOpen] = useState(false)
  const [orders, setOrders] = useState([])
  const [detail, setDetail] = useState(null)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function load() {
    const r = await getAdminOrders({ status, search })
    setOrders(r.orders || [])
  }
  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || e.message)) }, [status])
  useEffect(() => {
    if (id) getAdminOrder(id).then(setDetail).catch((e) => setError(e.response?.data?.message || e.message))
    else setDetail(null)
  }, [id])

  async function changeStatus(orderId, next) {
    try {
      const o = await updateOrderStatus(orderId, next)
      setMsg(`Order status updated to ${next}.`)
      setDetail((d) => (d && String(d.id) === String(orderId) ? { ...d, status: next } : d))
      await load()
    } catch (e) { setError(e.response?.data?.message || e.message) }
  }

  if (detail) {
    return (
      <div className="app-shell">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
        <main className="main">
          <Link to="/admin/orders">← Back to orders</Link>
          {msg && <p className="success">{msg}</p>}{error && <p className="error">{error}</p>}
          <div className="card-head" style={{ marginTop: 12 }}><h1>Order {detail.order_number}</h1><span className={`badge ${detail.status}`}>{detail.status}</span></div>
          <p className="muted">{detail.customer_name} · {detail.customer_email} · {formatDateTime(detail.created_at)}</p>
          <div className="grid-2">
            <div className="card"><h2>Tracking</h2><OrderTimeline status={detail.status} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {(NEXT[detail.status] || []).map((s) => <button key={s} className="btn btn-primary btn-sm" onClick={() => changeStatus(detail.id, s)}>Mark as {s}</button>)}
              </div>
            </div>
            <div className="card"><h2>Delivery & Payment</h2>
              <p><strong>{detail.address_name}</strong><br />{detail.address_line}, {detail.city} {detail.postal_code}<br />{detail.address_phone}</p>
              <p className="muted">Payment: {detail.payment_method === 'simulated_card' ? 'Simulated card (demo only)' : 'Cash on Delivery'}{detail.coupon_code ? ` · Coupon ${detail.coupon_code}` : ''}</p>
              <div className="order-summary">
                <div className="summary-row"><span>Subtotal</span><span>{formatPKR(detail.subtotal)}</span></div>
                <div className="summary-row"><span>Discount</span><span>−{formatPKR(detail.discount)}</span></div>
                <div className="summary-row"><span>Shipping</span><span>{formatPKR(detail.shipping)}</span></div>
                <div className="summary-row total"><span>Total</span><span>{formatPKR(detail.total)}</span></div>
              </div>
            </div>
          </div>
          <div className="card"><h2>Items</h2>
            <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead><tbody>
              {(detail.items || []).map((i, idx) => <tr key={idx}><td>{i.product_name}</td><td>{formatPKR(i.unit_price)}</td><td>{i.quantity}</td><td><strong>{formatPKR(i.line_total)}</strong></td></tr>)}
            </tbody></table></div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Order Management</h1>
        {error && <p className="error">{error}</p>}{msg && <p className="success">{msg}</p>}
        <div className="card">
          <div className="filters">
            <input className="search" placeholder="Search order number, customer, email…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') load() }} />
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="btn btn-outline" onClick={load}>Search</button>
          </div>
        </div>
        <div className="card"><div className="table-wrap"><table className="table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th className="right">Total</th><th>Status</th><th>Update</th></tr></thead><tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link to={`/admin/orders/${o.id}`}><strong>{o.order_number}</strong></Link></td>
              <td>{o.customer_name}<div className="small muted">{o.customer_email}</div></td>
              <td>{formatDate(o.created_at)}</td><td>{o.item_count ?? o.items?.length ?? '—'}</td>
              <td className="right"><strong>{formatPKR(o.total)}</strong></td>
              <td><span className={`badge ${o.status}`}>{o.status}</span></td>
              <td><select value="" onChange={(e) => { if (e.target.value) changeStatus(o.id, e.target.value) }}>
                <option value="">Change…</option>
                {(NEXT[o.status] || []).map((s) => <option key={s} value={s}>{s}</option>)}
              </select></td>
            </tr>
          ))}
        </tbody></table></div>
        {orders.length === 0 && <p className="muted">No orders match this filter.</p>}
        </div>
      </main>
    </div>
  )
}
