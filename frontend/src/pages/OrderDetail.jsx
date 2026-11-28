import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Topbar from '../components/Topbar'
import OrderTimeline from '../components/OrderTimeline'
import { getOrder, cancelOrder } from '../services/dataService'
import { formatPKR, formatDateTime } from '../utils/format'

export default function OrderDetail() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState(location.state?.justPlaced ? '🎉 Order placed successfully! Thank you for shopping with ShopKart.' : '')

  useEffect(() => {
    getOrder(id).then(setOrder).catch((e) => setError(e.response?.data?.message || e.message))
  }, [id])

  async function cancel() {
    if (!window.confirm('Cancel this order? Stock will be restored.')) return
    try { const o = await cancelOrder(id); setOrder(o); setMsg('Order cancelled.') } catch (e) { setError(e.response?.data?.message || e.message) }
  }

  if (error && !order) return <div><Topbar /><div className="page"><p className="error">{error}</p><Link to="/orders">← Back to orders</Link></div></div>
  if (!order) return <div><Topbar /><div className="page"><p className="muted">Loading order…</p></div></div>

  return (
    <div>
      <Topbar />
      <div className="page">
        <Link to="/orders">← Back to orders</Link>
        {msg && <p className="success" style={{ marginTop: 12 }}>{msg}</p>}
        {error && <p className="error">{error}</p>}
        <div className="card-head" style={{ marginTop: 12 }}>
          <h1>Order {order.order_number}</h1>
          <span className={`badge ${order.status}`}>{order.status}</span>
        </div>
        <p className="muted">Placed {formatDateTime(order.created_at)} · Payment: {order.payment_method === 'simulated_card' ? 'Simulated card (demo only — no real payment processed)' : 'Cash on Delivery'}{order.coupon_code ? ` · Coupon: ${order.coupon_code}` : ''}</p>
        <div className="grid-2">
          <div className="card">
            <h2>Order Tracking</h2>
            <OrderTimeline status={order.status} />
            {['pending', 'confirmed'].includes(order.status) && (
              <button className="btn btn-danger btn-sm" style={{ marginTop: 12 }} onClick={cancel}>Cancel Order</button>
            )}
          </div>
          <div className="card">
            <h2>Delivery Address</h2>
            <p><strong>{order.address_name}</strong><br />{order.address_line}, {order.city} {order.postal_code}<br />{order.address_phone}</p>
            <h2 style={{ marginTop: 16 }}>Order Summary</h2>
            <div className="order-summary">
              <div className="summary-row"><span>Subtotal</span><span>{formatPKR(order.subtotal)}</span></div>
              <div className="summary-row"><span>Discount</span><span>−{formatPKR(order.discount)}</span></div>
              <div className="summary-row"><span>Shipping</span><span>{Number(order.shipping) === 0 ? 'FREE' : formatPKR(order.shipping)}</span></div>
              <div className="summary-row total"><span>Total</span><span>{formatPKR(order.total)}</span></div>
            </div>
          </div>
        </div>
        <div className="card">
          <h2>Items</h2>
          <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead><tbody>
            {(order.items || []).map((i, idx) => (
              <tr key={idx}>
                <td><div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><img className="cart-thumb" src={i.image_url} alt={i.product_name} /><Link to={`/product/${i.product_slug || i.product_id}`}>{i.product_name}</Link></div></td>
                <td>{formatPKR(i.unit_price)}</td><td>{i.quantity}</td><td><strong>{formatPKR(i.line_total)}</strong></td>
              </tr>
            ))}
          </tbody></table></div>
          <button className="btn btn-ghost" onClick={() => navigate('/shop')}>Continue Shopping</button>
        </div>
      </div>
    </div>
  )
}
