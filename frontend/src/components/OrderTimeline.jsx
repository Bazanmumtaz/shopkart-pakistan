const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
const LABELS = { pending: 'Order placed', confirmed: 'Order confirmed', processing: 'Processing / packing', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }

export default function OrderTimeline({ status }) {
  if (status === 'cancelled') {
    return (
      <ul className="timeline">
        <li className="done"><span className="timeline-dot">✓</span><div><strong>Order placed</strong></div></li>
        <li className="current"><span className="timeline-dot">✕</span><div><strong>Order cancelled</strong><div className="muted">This order was cancelled. Stock was restored.</div></div></li>
      </ul>
    )
  }
  const currentIdx = FLOW.indexOf(status)
  return (
    <ul className="timeline">
      {FLOW.map((s, i) => (
        <li key={s} className={i < currentIdx ? 'done' : i === currentIdx ? 'current' : ''}>
          <span className="timeline-dot">{i < currentIdx ? '✓' : i + 1}</span>
          <div><strong>{LABELS[s]}</strong>{i === currentIdx && <div className="muted">Current status</div>}</div>
        </li>
      ))}
    </ul>
  )
}

export function StatCard({ label, value, tone }) {
  return (
    <div className={`stat-card${tone ? ` ${tone}` : ''}`}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
    </div>
  )
}

export function EmptyState({ icon, title, text, action }) {
  return (
    <div className="card empty-state">
      <div className="empty-icon">{icon || '📦'}</div>
      <h2>{title}</h2>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  )
}
