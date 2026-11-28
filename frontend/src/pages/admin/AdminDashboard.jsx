import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import Sidebar from '../../components/Sidebar'
import { StatCard } from '../../components/OrderTimeline'
import { getAdminDashboard } from '../../services/dataService'
import { formatPKR, formatNum } from '../../utils/format'

const COLORS = ['#0F766E', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#EF4444']

export default function AdminDashboard() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { getAdminDashboard().then(setD).catch((e) => setError(e.response?.data?.message || e.message)) }, [])

  if (error && !d) return <div className="app-shell"><Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} /><main className="main"><p className="error">{error}</p></main></div>
  if (!d) return <div className="app-shell"><Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} /><main className="main"><p className="muted">Loading dashboard…</p></main></div>

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Admin Dashboard</h1>
        <p className="muted">Sales, revenue and store health at a glance.</p>
        <div className="stats-grid" style={{ marginTop: 16 }}>
          <StatCard label="Total Revenue" value={formatPKR(d.totalRevenue)} />
          <StatCard label="Total Orders" value={formatNum(d.totalOrders)} tone="amber" />
          <StatCard label="Pending Orders" value={formatNum(d.pendingOrders)} tone="red" />
          <StatCard label="Customers" value={formatNum(d.totalCustomers)} tone="green" />
        </div>
        <div className="grid-2">
          <div className="card">
            <h2>Revenue by Month</h2>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={d.revenueByMonth}>
                  <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => formatPKR(v)} />
                  <Bar dataKey="revenue" fill="#0F766E" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <h2>Orders by Status</h2>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={d.ordersByStatus} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90} label>
                    {d.ordersByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <div className="grid-2">
          <div className="card">
            <h2>Top Products (by units sold)</h2>
            <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th className="right">Units</th><th className="right">Revenue</th></tr></thead><tbody>
              {d.topProducts.map((p) => <tr key={p.id}><td>{p.name}</td><td className="right">{p.units_sold}</td><td className="right">{formatPKR(p.revenue)}</td></tr>)}
            </tbody></table></div>
          </div>
          <div className="card">
            <h2>Top Categories (by revenue)</h2>
            <div className="table-wrap"><table className="table"><thead><tr><th>Category</th><th className="right">Units</th><th className="right">Revenue</th></tr></thead><tbody>
              {d.topCategories.map((c) => <tr key={c.name}><td>{c.name}</td><td className="right">{c.units_sold}</td><td className="right">{formatPKR(c.revenue)}</td></tr>)}
            </tbody></table></div>
            <div style={{ height: 180, marginTop: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={d.revenueByMonth}>
                  <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v) => formatPKR(v)} />
                  <Line type="monotone" dataKey="revenue" stroke="#F59E0B" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <div className="grid-2">
          <div className="card">
            <h2>⚠️ Low Stock (≤ 5)</h2>
            {d.lowStock.length === 0 ? <p className="muted">No low-stock products. Good going!</p> : (
              <div className="table-wrap"><table className="table"><thead><tr><th>Product</th><th>SKU</th><th className="right">Stock</th></tr></thead><tbody>
                {d.lowStock.map((p) => <tr key={p.id}><td>{p.name}</td><td>{p.sku}</td><td className="right"><span className="badge low">{p.stock}</span></td></tr>)}
              </tbody></table></div>
            )}
          </div>
          <div className="card">
            <h2>Recent Orders</h2>
            <div className="table-wrap"><table className="table"><thead><tr><th>Order</th><th>Customer</th><th className="right">Total</th><th>Status</th></tr></thead><tbody>
              {d.recentOrders.map((o) => <tr key={o.id}><td><Link to={`/admin/orders/${o.id}`}>{o.order_number}</Link></td><td>{o.customer_name}</td><td className="right">{formatPKR(o.total)}</td><td><span className={`badge ${o.status}`}>{o.status}</span></td></tr>)}
            </tbody></table></div>
            <Link to="/admin/orders">View all orders →</Link>
          </div>
        </div>
      </main>
    </div>
  )
}
