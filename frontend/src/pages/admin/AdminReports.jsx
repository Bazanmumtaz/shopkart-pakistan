import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Sidebar from '../../components/Sidebar'
import { StatCard } from '../../components/OrderTimeline'
import { getReport, exportReportCSV } from '../../services/dataService'
import { formatPKR, formatNum } from '../../utils/format'

const COLORS = ['#0F766E', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#EF4444']

export default function AdminReports() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [from, setFrom] = useState('2026-06-01')
  const [to, setTo] = useState('2026-11-30')
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  async function load() {
    try { setReport(await getReport(from, to)); setError('') }
    catch (e) { setError(e.response?.data?.message || e.message) }
  }
  useEffect(() => { load() }, [])

  async function doExport() {
    setExporting(true)
    try { await exportReportCSV(from, to) } catch (e) { setError(e.response?.data?.message || e.message) } finally { setExporting(false) }
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <button className="hamburger" onClick={() => setMenuOpen(true)}>☰</button>
        <h1>Sales Reports</h1>
        {error && <p className="error">{error}</p>}
        <div className="card">
          <div className="form-inline">
            <label>From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label>To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
            <button className="btn btn-primary" onClick={load}>Run Report</button>
            <button className="btn btn-amber" onClick={doExport} disabled={exporting}>{exporting ? 'Exporting…' : '⬇ Export CSV'}</button>
          </div>
        </div>
        {!report ? <p className="muted">Loading report…</p> : (
          <>
            <div className="stats-grid">
              <StatCard label="Orders in Range" value={formatNum(report.summary.orders)} />
              <StatCard label="Revenue" value={formatPKR(report.summary.revenue)} tone="amber" />
              <StatCard label="Discounts Given" value={formatPKR(report.summary.discounts)} tone="red" />
              <StatCard label="Avg Order Value" value={formatPKR(report.summary.avgOrderValue)} tone="green" />
            </div>
            <div className="grid-2">
              <div className="card">
                <h2>Revenue by Day</h2>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.byDay}>
                      <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="day" /><YAxis /><Tooltip formatter={(v) => formatPKR(v)} />
                      <Bar dataKey="revenue" fill="#0F766E" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="card">
                <h2>Sales by Category</h2>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={report.byCategory} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                        {report.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatPKR(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="table-wrap"><table className="table"><thead><tr><th>Category</th><th className="right">Units</th><th className="right">Revenue</th></tr></thead><tbody>
                  {report.byCategory.map((c) => <tr key={c.name}><td>{c.name}</td><td className="right">{c.units_sold}</td><td className="right">{formatPKR(c.revenue)}</td></tr>)}
                </tbody></table></div>
              </div>
            </div>
            <div className="card">
              <h2>Orders by Status (all time)</h2>
              <p>{report.byStatus.map((s) => <span key={s.status} className="badge" style={{ marginRight: 8 }}>{s.status}: {s.count}</span>)}</p>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
