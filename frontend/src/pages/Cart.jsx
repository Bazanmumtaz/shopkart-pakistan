import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { EmptyState } from '../components/OrderTimeline'
import { useShop } from '../context/ShopContext'
import { useAuth } from '../context/AuthContext'
import { formatPKR } from '../utils/format'

export default function Cart() {
  const { cart, setQty, removeItem, refresh } = useShop()
  const { user } = useAuth()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const shipping = cart.subtotal >= 10000 || cart.subtotal === 0 ? 0 : 200

  if (!user) return <div><Topbar /><div className="page"><EmptyState icon="🛒" title="Please login" text="Login to view your cart." action={<button className="btn btn-primary" onClick={() => navigate('/login')}>Login</button>} /></div></div>
  if (cart.items.length === 0) return <div><Topbar /><div className="page"><EmptyState icon="🛒" title="Your cart is empty" text="Browse the shop and add products you love." action={<button className="btn btn-primary" onClick={() => navigate('/shop')}>Continue Shopping</button>} /></div></div>

  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>Your Cart ({cart.count} item{cart.count !== 1 ? 's' : ''})</h1>
        {error && <p className="error">{error}</p>}
        <div className="grid-2">
          <div className="card">
            <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>
              {cart.items.map((item) => (
                <tr key={item.product_id}>
                  <td>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <img className="cart-thumb" src={item.image_url} alt={item.name} onClick={() => navigate(`/product/${item.slug || item.product_id}`)} style={{ cursor: 'pointer' }} />
                      <div><Link to={`/product/${item.slug || item.product_id}`}>{item.name}</Link><div className="small muted">{item.brand || ''} · {item.stock} in stock</div></div>
                    </div>
                  </td>
                  <td>{formatPKR(item.price)}</td>
                  <td>
                    <span className="qty-control">
                      <button onClick={async () => { try { if (item.quantity > 1) await setQty(item.product_id, item.quantity - 1) } catch (e) { setError(e.response?.data?.message || e.message) } }}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={async () => { try { await setQty(item.product_id, item.quantity + 1) } catch (e) { setError(e.response?.data?.message || e.message) } }}>+</button>
                    </span>
                  </td>
                  <td><strong>{formatPKR(item.line_total ?? item.price * item.quantity)}</strong></td>
                  <td><button className="link-btn danger" onClick={async () => { await removeItem(item.product_id) }}>Remove</button></td>
                </tr>
              ))}
            </tbody></table></div>
            <button className="link-btn" onClick={() => navigate('/shop')}>← Continue shopping</button>
          </div>
          <div className="card">
            <h2>Order Summary</h2>
            <div className="order-summary">
              <div className="summary-row"><span>Subtotal</span><span>{formatPKR(cart.subtotal)}</span></div>
              <div className="summary-row"><span>Shipping</span><span>{shipping === 0 ? 'FREE' : formatPKR(shipping)}</span></div>
              {cart.subtotal < 10000 && <p className="small muted">Add {formatPKR(10000 - cart.subtotal)} more for FREE shipping.</p>}
              <div className="summary-row total"><span>Total</span><span>{formatPKR(cart.subtotal + shipping)}</span></div>
            </div>
            <button className="btn btn-amber btn-block" style={{ marginTop: 16 }} onClick={() => navigate('/checkout')}>Proceed to Checkout →</button>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={refresh}>Refresh Cart</button>
          </div>
        </div>
      </div>
    </div>
  )
}
