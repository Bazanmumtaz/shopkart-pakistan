import { useNavigate } from 'react-router-dom'
import Topbar from '../components/Topbar'
import ProductCard from '../components/ProductCard'
import { EmptyState } from '../components/OrderTimeline'
import { useShop } from '../context/ShopContext'

export default function Wishlist() {
  const { wishlist } = useShop()
  const navigate = useNavigate()
  return (
    <div>
      <Topbar />
      <div className="page">
        <h1>My Wishlist ({wishlist.length})</h1>
        {wishlist.length === 0 ? <EmptyState icon="♥" title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<button className="btn btn-primary" onClick={() => navigate('/shop')}>Browse Products</button>} />
          : <div className="products-grid">{wishlist.map((p) => <ProductCard key={p.product_id || p.id} product={{ ...p, id: p.product_id || p.id }} />)}</div>}
      </div>
    </div>
  )
}
