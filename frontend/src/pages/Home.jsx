import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import ProductCard from '../components/ProductCard'
import { getCategories, getFeaturedProducts, getProducts } from '../services/dataService'
import { formatPKR } from '../utils/format'

const CAT_ICONS = { Electronics: '📱', Fashion: '👗', 'Home & Living': '🏠', 'Beauty & Care': '💄', 'Sports & Fitness': '🏏', 'Kitchen & Dining': '🍳' }

export default function Home() {
  const [categories, setCategories] = useState([])
  const [featured, setFeatured] = useState([])
  const [newest, setNewest] = useState([])
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([getCategories(), getFeaturedProducts(), getProducts({ sort: 'newest', limit: 8 })])
      .then(([cats, feat, latest]) => { setCategories(cats); setFeatured(feat); setNewest(latest.products || latest) })
      .catch((e) => setError(e.message || 'Could not load products'))
  }, [])

  return (
    <div>
      <Topbar />
      <div className="page">
        <section className="hero">
          <h1>Everything Pakistan shops for, delivered to your door.</h1>
          <p>Electronics, fashion, home essentials and more — quality products at honest PKR prices, with cash on delivery and free shipping over PKR 10,000.</p>
          <div className="hero-actions">
            <button className="btn btn-amber" onClick={() => navigate('/shop')}>Shop Now →</button>
            <button className="btn btn-ghost" onClick={() => navigate('/shop?sort=rating')}>Top Rated</button>
          </div>
        </section>
        {error && <p className="error">{error}</p>}
        <div className="section-head"><h2>Shop by Category</h2><Link to="/shop">View all →</Link></div>
        <div className="cat-grid">
          {categories.map((c) => (
            <div key={c.id} className="cat-card" onClick={() => navigate(`/shop?category=${c.slug}`)}>
              <div className="cat-icon">{CAT_ICONS[c.name] || '🛍️'}</div>
              <h3>{c.name}</h3>
              <p className="small muted">{c.product_count ?? ''} products</p>
            </div>
          ))}
        </div>
        <div className="section-head"><h2>⭐ Featured Products</h2><Link to="/shop?sort=featured">View all →</Link></div>
        <div className="products-grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <div className="section-head"><h2>🆕 New Arrivals</h2><Link to="/shop?sort=newest">View all →</Link></div>
        <div className="products-grid">{newest.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <div className="card" style={{ marginTop: 28 }}>
          <div className="grid-2">
            <div><h3>🚚 Free shipping over {formatPKR(10000)}</h3><p className="muted">Flat PKR 200 delivery on smaller orders, nationwide across Pakistan.</p></div>
            <div><h3>💵 Cash on Delivery available</h3><p className="muted">Pay at your doorstep, or use our simulated card checkout in demo. No real payment is ever processed in demo mode.</p></div>
          </div>
        </div>
      </div>
    </div>
  )
}
