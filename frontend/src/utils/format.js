export function formatPKR(n) {
  const v = Number(n) || 0
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(v)
}
export function formatPKR2(n) {
  const v = Number(n) || 0
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)
}
export function formatNum(n) {
  return new Intl.NumberFormat('en-PK').format(Number(n) || 0)
}
export function formatDate(d) {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt)) return String(d)
  return dt.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })
}
export function formatDateTime(d) {
  if (!d) return '—'
  const dt = new Date(d)
  if (isNaN(dt)) return String(d)
  return dt.toLocaleString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
export function stars(rating) {
  const r = Math.round(Number(rating) || 0)
  return '★'.repeat(r) + '☆'.repeat(Math.max(0, 5 - r))
}
export function slugify(s) {
  return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}
