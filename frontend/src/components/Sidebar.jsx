import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = [
    ['/admin', '📊 Dashboard'],
    ['/admin/products', '📦 Products & Categories'],
    ['/admin/orders', '🧾 Orders'],
    ['/admin/customers', '👥 Customers'],
    ['/admin/coupons', '🎟️ Coupons & Discounts'],
    ['/admin/reports', '📈 Sales Reports'],
  ]
  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="logo" onClick={() => navigate('/')}>ShopKart<span style={{ color: '#F59E0B' }}>.pk</span></div>
      <nav>
        {links.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`} onClick={onClose}>{label}</NavLink>
        ))}
        <NavLink to="/" className="nav-link" onClick={onClose}>🛍️ View Storefront</NavLink>
      </nav>
      <div className="sidebar-footer">
        <span className="small" style={{ color: '#CCFBF1' }}>{user?.name} ({user?.role})</span>
        <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/') }}>Logout</button>
      </div>
    </aside>
  )
}
