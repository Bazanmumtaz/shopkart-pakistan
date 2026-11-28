import { useNavigate } from 'react-router-dom'
import { useShop } from '../context/ShopContext'
import { formatPKR, stars } from '../utils/format'

export default function ProductCard({ product }) {
  const navigate = useNavigate()
  const { addToCart, toggleWish, isWished } = useShop()
  const discountPct = product.compare_price && product.compare_price > product.price
    ? Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : 0
  return (
    <div className="product-card" onClick={() => navigate(`/product/${product.slug || product.id}`)}>
      <img src={product.image_url} alt={product.name} loading="lazy" onError={(e) => { e.target.src = 'https://placehold.co/600x600/0F766E/ffffff?text=ShopKart' }} />
      <div className="product-body">
        <span className="small muted">{product.category_name || ''}{product.brand ? ` · ${product.brand}` : ''}</span>
        <h3>{product.name}</h3>
        <div>
          <span className="stars">{stars(product.rating_avg)}</span>
          <span className="small muted"> {Number(product.rating_avg || 0).toFixed(1)} ({product.rating_count || 0})</span>
        </div>
        <div>
          <span className="product-price">{formatPKR(product.price)}</span>
          {product.compare_price && <span className="compare-price">{formatPKR(product.compare_price)}</span>}
          {discountPct > 0 && <span className="discount-tag">-{discountPct}%</span>}
        </div>
        <span className={`small ${product.stock <= 5 ? 'error' : 'muted'}`}>{product.stock <= 0 ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : `${product.stock} in stock`}</span>
        <div className="product-actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-primary btn-sm" disabled={product.stock <= 0} onClick={async () => { try { await addToCart(product.id, 1) } catch (err) { alert(err.response?.data?.message || err.message) } }}>
            {product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
          <button className={`wish-btn${isWished(product.id) ? ' active' : ''}`} title="Toggle wishlist" onClick={async () => { await toggleWish(product.id) }}>
            {isWished(product.id) ? '♥' : '♡'}
          </button>
        </div>
      </div>
    </div>
  )
}
