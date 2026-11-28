import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'
import { formatPKR } from '../utils/format'

export default function Topbar() {
  const { user, demoMode, logout } = useAuth()
  const { cart, wishlist } = useShop()
  const navigate = useNavigate()
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="logo" onClick={() => navigate('/')}>ShopKart<span>.pk</span></div>
        <form className="topbar-search" onSubmit={(e) => { e.preventDefault(); const q = e.target.search.value.trim(); navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop') }}>
          <input name="search" placeholder="Search products, brands…" />
          <button className="btn btn-primary" type="submit">Search</button>
        </form>
        <nav className="topbar-links">
          <Link className="nav-link" to="/">Home</Link>
          <Link className="nav-link" to="/shop">Shop</Link>
          {user?.role === 'admin' && <Link className="nav-link" to="/admin">Admin</Link>}
          <Link className="nav-link" to="/wishlist">♥ Wishlist{wishlist.length > 0 && <span className="count-badge">{wishlist.length}</span>}</Link>
          <Link className="nav-link" to="/cart">🛒 Cart{cart.count > 0 && <span className="count-badge">{cart.count}</span>}</Link>
          {user ? (
            <>
              <Link className="nav-link" to="/orders">Orders</Link>
              <span className="muted small">Hi, {user.name?.split(' ')[0]}</span>
              <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/') }}>Logout</button>
            </>
          ) : (
            <Link className="nav-link" to="/login">Login</Link>
          )}
        </nav>
        {demoMode && <span className="demo-badge">Demo Mode</span>}
      </div>
      {demoMode && <div className="demo-banner">Demo Mode — data is stored locally in your browser; no real orders or payments are processed.</div>}
    </header>
  )
}

export function CartSummary({ cart }) {
  return <span className="muted small">{cart.count} item(s) · {formatPKR(cart.subtotal)}</span>
}
