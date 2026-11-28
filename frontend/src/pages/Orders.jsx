import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { EmptyState } from '../components/OrderTimeline'
import { getOrders } from '../services/dataService'
import { formatPKR, formatDate } from '../utils/format'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    getOrders({ status }).then((r) => setOrders(r.orders || [])).catch((e) => setError(e.response?.data?.message || e.message))
  }, [status])

  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>My Orders</h1>
        {error && <p className="error">{error}</p>}
        <div className="card">
          <div className="filters">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {orders.length === 0 ? <EmptyState icon="🧾" title="No orders yet" text="Your placed orders will appear here with live tracking." action={<button className="btn btn-primary" onClick={() => navigate('/shop')}>Start Shopping</button>} />
          : <div className="card"><div className="table-wrap"><table className="table"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><strong>{o.order_number}</strong></td>
                <td>{formatDate(o.created_at)}</td>
                <td>{o.item_count ?? o.items?.length ?? '—'}</td>
                <td><strong>{formatPKR(o.total)}</strong></td>
                <td><span className={`badge ${o.status}`}>{o.status}</span></td>
                <td><Link to={`/orders/${o.id}`}>Track →</Link></td>
              </tr>
            ))}
          </tbody></table></div></div>}
      </div>
    </div>
  )
}
