import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { EmptyState } from '../components/OrderTimeline'
import { useShop } from '../context/ShopContext'
import { useAuth } from '../context/AuthContext'
import { getAddresses, saveAddress, deleteAddress, validateCoupon, placeOrder } from '../services/dataService'
import { computeTotals } from '../services/demoService'
import { formatPKR } from '../utils/format'

export default function Checkout() {
  const { cart, refresh } = useShop()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [addresses, setAddresses] = useState([])
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [addrForm, setAddrForm] = useState({ name: '', phone: '', address_line: '', city: '', postal_code: '' })
  const [couponCode, setCouponCode] = useState('')
  const [coupon, setCoupon] = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('simulated_card')
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' })
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getAddresses().then((list) => {
      setAddresses(list)
      const def = list.find((a) => a.is_default) || list[0]
      if (def) setSelectedAddress(def.id)
    }).catch(() => {})
  }, [])

  const totals = computeTotals(cart.items.map((i) => ({ price: i.price, quantity: i.quantity })), coupon)
  const appliedCoupon = coupon ? { ...coupon, discount_value: Number(coupon.discount_value) } : null

  async function applyCoupon() {
    if (!couponCode.trim()) return
    try {
      const c = await validateCoupon(couponCode, cart.subtotal)
      setCoupon(c); setCouponMsg(`Coupon ${c.code} applied — you save ${formatPKR(c.discount)}`)
    } catch (e) { setCoupon(null); setCouponMsg(e.response?.data?.message || e.message) }
  }

  async function saveNewAddress(e) {
    e.preventDefault()
    try {
      const list = await saveAddress({ ...addrForm, is_default: addresses.length === 0 })
      setAddresses(list)
      const created = list[list.length - 1]
      setSelectedAddress(created.id)
      setShowAddressForm(false); setAddrForm({ name: '', phone: '', address_line: '', city: '', postal_code: '' })
    } catch (err) { setError(err.response?.data?.message || err.message) }
  }

  async function submitOrder(e) {
    e.preventDefault()
    if (!selectedAddress) { setError('Please select or add a delivery address.'); return }
    if (paymentMethod === 'simulated_card' && (!card.number || card.number.replace(/\s/g, '').length < 12)) {
      setError('Please enter a simulated card number (any 12+ digits — no real payment is processed).'); return
    }
    setPlacing(true); setError('')
    try {
      const order = await placeOrder({ address_id: selectedAddress, coupon_code: coupon ? coupon.code : null, payment_method: paymentMethod })
      await refresh()
      navigate(`/orders/${order.id || order.order_number}`, { state: { justPlaced: true } })
    } catch (err) { setError(err.response?.data?.message || err.message); setPlacing(false) }
  }

  if (!user) return <div><Topbar /><div className="page"><EmptyState icon="🔐" title="Please login" text="Login to checkout." action={<button className="btn btn-primary" onClick={() => navigate('/login')}>Login</button>} /></div></div>
  if (cart.items.length === 0) return <div><Topbar /><div className="page"><EmptyState icon="🛒" title="Your cart is empty" text="Add products before checkout." action={<button className="btn btn-primary" onClick={() => navigate('/shop')}>Continue Shopping</button>} /></div></div>

  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>Checkout</h1>
        {error && <p className="error">{error}</p>}
        <form onSubmit={submitOrder}>
          <div className="grid-2">
            <div>
              <div className="card">
                <div className="card-head"><h2>1 · Delivery Address</h2><button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddressForm(!showAddressForm)}>{showAddressForm ? 'Cancel' : '+ Add Address'}</button></div>
                {addresses.length === 0 && !showAddressForm && <p className="muted">No saved addresses yet — add one to continue.</p>}
                {addresses.map((a) => (
                  <label key={a.id} style={{ display: 'block', border: selectedAddress === a.id ? '2px solid #0F766E' : '1px solid #E2E8F0', borderRadius: 12, padding: 12, marginBottom: 10, cursor: 'pointer' }}>
                    <input type="radio" name="address" checked={selectedAddress === a.id} onChange={() => setSelectedAddress(a.id)} style={{ width: 'auto' }} />
                    <strong> {a.name}</strong> {a.is_default && <span className="badge ok">Default</span>}
                    <div className="small muted">{a.address_line}, {a.city} {a.postal_code} · {a.phone}</div>
                  </label>
                ))}
                {showAddressForm && (
                  <div className="form-grid" style={{ marginTop: 12 }}>
                    <label>Full name<input value={addrForm.name} onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })} required /></label>
                    <label>Phone<input value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} required /></label>
                    <label className="full">Address<input value={addrForm.address_line} onChange={(e) => setAddrForm({ ...addrForm, address_line: e.target.value })} required /></label>
                    <label>City<input value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} required /></label>
                    <label>Postal code<input value={addrForm.postal_code} onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })} /></label>
                    <div className="form-actions"><button type="button" className="btn btn-primary" onClick={saveNewAddress}>Save Address</button></div>
                  </div>
                )}
                {addresses.length > 0 && <Link to="/addresses" className="small">Manage addresses →</Link>}
              </div>
              <div className="card">
                <h2>2 · Payment</h2>
                <label style={{ marginBottom: 12 }}>Payment method
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="simulated_card">Simulated Card (demo only)</option>
                    <option value="cash_on_delivery">Cash on Delivery</option>
                  </select>
                </label>
                {paymentMethod === 'simulated_card' && (
                  <div className="sim-box">
                    <h3>⚠️ Simulated payment (demo only — no real payment processed)</h3>
                    <p className="small">This is a demo checkout. No money is charged, no card is verified and no payment gateway is involved. Enter any test details, e.g. card 4242 4242 4242 4242.</p>
                    <div className="form-grid">
                      <label className="full">Card number<input value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} placeholder="4242 4242 4242 4242" inputMode="numeric" /></label>
                      <label className="full">Name on card<input value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} placeholder="Ayesha Khan" /></label>
                      <label>Expiry<input value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} placeholder="12/28" /></label>
                      <label>CVV<input value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="123" inputMode="numeric" /></label>
                    </div>
                  </div>
                )}
                {paymentMethod === 'cash_on_delivery' && <p className="muted">Pay in cash when your order arrives at your doorstep.</p>}
              </div>
            </div>
            <div>
              <div className="card">
                <h2>Order Summary</h2>
                {cart.items.map((i) => (
                  <div key={i.product_id} className="summary-row"><span>{i.name} × {i.quantity}</span><span>{formatPKR(i.line_total ?? i.price * i.quantity)}</span></div>
                ))}
                <div className="form-inline" style={{ marginTop: 12 }}>
                  <input placeholder="Coupon code (try WELCOME10)" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} />
                  <button type="button" className="btn btn-outline" onClick={applyCoupon}>Apply</button>
                </div>
                {couponMsg && <p className={coupon ? 'success' : 'error'}>{couponMsg}</p>}
                <div className="order-summary" style={{ marginTop: 12 }}>
                  <div className="summary-row"><span>Subtotal</span><span>{formatPKR(totals.subtotal)}</span></div>
                  {totals.discount > 0 && <div className="summary-row"><span>Discount {appliedCoupon ? `(${appliedCoupon.code})` : ''}</span><span>−{formatPKR(totals.discount)}</span></div>}
                  <div className="summary-row"><span>Shipping</span><span>{totals.shipping === 0 ? 'FREE' : formatPKR(totals.shipping)}</span></div>
                  <div className="summary-row total"><span>Total</span><span>{formatPKR(totals.total)}</span></div>
                </div>
                <button type="submit" className="btn btn-amber btn-block" style={{ marginTop: 16 }} disabled={placing || !selectedAddress}>
                  {placing ? 'Placing order…' : `Place Order · ${formatPKR(totals.total)}`}
                </button>
                <p className="small muted center" style={{ marginTop: 8 }}>By placing this order you agree to our demo terms. Simulated payment only — no real payment processed.</p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
