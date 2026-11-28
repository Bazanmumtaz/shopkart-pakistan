import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Topbar from '../components/Topbar'
import { useShop } from '../context/ShopContext'
import { useAuth } from '../context/AuthContext'
import { getProduct, getReviews, saveReview } from '../services/dataService'
import { formatPKR, stars } from '../utils/format'

export default function ProductDetail() {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [qty, setQty] = useState(1)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const { addToCart, toggleWish, isWished } = useShop()
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    getProduct(id).then((p) => { setProduct(p); setReviews(p.reviews || []) }).catch((e) => setError(e.response?.data?.message || e.message))
  }, [id])

  async function submitReview(e) {
    e.preventDefault()
    if (!user) { navigate('/login'); return }
    try {
      const r = await saveReview(product.id, { rating, comment }, user)
      setMsg('Review saved. Thank you!')
      const fresh = await getReviews(product.id)
      setReviews(fresh)
      if (r?.product_rating_avg !== undefined) setProduct({ ...product, rating_avg: r.product_rating_avg, rating_count: r.product_rating_count })
      setComment('')
    } catch (err) { setError(err.response?.data?.message || err.message) }
  }

  if (error && !product) return <div><Topbar /><div className="page"><p className="error">{error}</p></div></div>
  if (!product) return <div><Topbar /><div className="page"><p className="muted">Loading product…</p></div></div>
  const discountPct = product.compare_price && product.compare_price > product.price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : 0

  return (
    <div>
      <Topbar />
      <div className="page">
        <button className="link-btn" onClick={() => navigate(-1)}>← Back to shop</button>
        <div className="card" style={{ marginTop: 12 }}>
          <div className="detail-grid">
            <div>
              <img src={product.image_url} alt={product.name} onError={(e) => { e.target.src = 'https://placehold.co/600x600/0F766E/ffffff?text=ShopKart' }} />
            </div>
            <div>
              <span className="small muted">{product.category_name} {product.brand ? `· ${product.brand}` : ''}</span>
              <h1 style={{ marginTop: 6 }}>{product.name}</h1>
              <p><span className="stars">{stars(product.rating_avg)}</span> <span className="muted">{Number(product.rating_avg || 0).toFixed(1)} · {product.rating_count || 0} review(s)</span></p>
              <p>
                <span className="product-price" style={{ fontSize: 26 }}>{formatPKR(product.price)}</span>
                {product.compare_price && <span className="compare-price" style={{ fontSize: 16 }}>{formatPKR(product.compare_price)}</span>}
                {discountPct > 0 && <span className="discount-tag">Save {discountPct}%</span>}
              </p>
              <p>{product.description}</p>
              <p className={product.stock <= 5 ? 'error' : 'muted'}>{product.stock <= 0 ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left in stock — order soon` : `${product.stock} in stock`}</p>
              <div className="form-inline" style={{ marginTop: 16 }}>
                <label style={{ minWidth: 110 }}>Quantity
                  <input type="number" min="1" max={Math.max(1, product.stock)} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(product.stock || 99, Number(e.target.value) || 1)))} />
                </label>
                <button className="btn btn-primary" disabled={product.stock <= 0} onClick={async () => { try { await addToCart(product.id, qty); setMsg('Added to cart ✓') } catch (err) { setError(err.response?.data?.message || err.message) } }}>Add to Cart</button>
                <button className="btn btn-outline" onClick={async () => { await toggleWish(product.id) }}>{isWished(product.id) ? '♥ In Wishlist' : '♡ Add to Wishlist'}</button>
              </div>
              {msg && <p className="success">{msg}</p>}
              {error && <p className="error">{error}</p>}
              <p className="small muted" style={{ marginTop: 16 }}>🚚 Free shipping over PKR 10,000 · 💵 Cash on Delivery available · ↩️ 7-day easy returns</p>
            </div>
          </div>
        </div>
        {product.specs && typeof product.specs === 'object' && (
          <div className="card">
            <h2>Specifications</h2>
            <table className="specs-table"><tbody>
              {Object.entries(product.specs).map(([k, v]) => <tr key={k}><td>{k}</td><td>{String(v)}</td></tr>)}
            </tbody></table>
          </div>
        )}
        <div className="card">
          <h2>Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? <p className="muted">No reviews yet — be the first to review this product.</p> : reviews.map((r) => (
            <div key={r.id} style={{ borderBottom: '1px solid #F1F5F9', padding: '12px 0' }}>
              <p><span className="stars">{stars(r.rating)}</span> <strong>{r.user_name}</strong> <span className="muted small">{r.created_at?.slice(0, 10)}</span></p>
              <p>{r.comment}</p>
            </div>
          ))}
          <form onSubmit={submitReview} style={{ marginTop: 16 }}>
            <h3>Write a review</h3>
            <div className="form-grid">
              <label>Your rating
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
                </select>
              </label>
              <label className="full">Your review
                <textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share your experience with this product…" />
              </label>
            </div>
            <div className="form-actions"><button className="btn btn-primary" type="submit">{user ? 'Submit Review' : 'Login to Review'}</button></div>
          </form>
        </div>
      </div>
    </div>
  )
}
