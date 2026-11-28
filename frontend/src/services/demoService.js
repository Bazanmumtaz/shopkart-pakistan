import { seedState } from '../data/demoData'

const KEY = 'shopkart_demo'
export const DEMO_KEY = KEY

export function isDemoMode() { return localStorage.getItem('shopkart_demo_mode') === '1' }
export function enableDemoMode() { localStorage.setItem('shopkart_demo_mode', '1'); if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(seedState())) }
export function disableDemoMode() { localStorage.removeItem('shopkart_demo_mode') }
export function resetDemo() { localStorage.setItem(KEY, JSON.stringify(seedState())) }

export function getState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* reseed below */ }
  const s = seedState()
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}
function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); return state }
const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

// --- Shared order math (same rules as backend src/utils/calculations.js) ---
export function round2(v) { return Math.round((Number(v) || 0) * 100) / 100 }
export function applyCoupon(subtotal, coupon) {
  if (!coupon) return { valid: false, reason: 'No coupon supplied', discount: 0 }
  if (!coupon.is_active) return { valid: false, reason: 'Coupon is inactive', discount: 0 }
  if (coupon.expires_at && new Date(coupon.expires_at + 'T23:59:59') < new Date()) return { valid: false, reason: 'Coupon has expired', discount: 0 }
  if (coupon.max_uses != null && (coupon.used_count || 0) >= coupon.max_uses) return { valid: false, reason: 'Coupon usage limit reached', discount: 0 }
  if (subtotal < Number(coupon.min_order || 0)) return { valid: false, reason: `Minimum order for this coupon is PKR ${coupon.min_order}`, discount: 0 }
  let discount = coupon.discount_type === 'percent' ? round2((subtotal * Number(coupon.discount_value)) / 100) : round2(coupon.discount_value)
  discount = Math.min(discount, subtotal)
  return { valid: true, reason: null, discount }
}
export function computeTotals(lines, coupon) {
  const subtotal = round2(lines.reduce((a, l) => a + Number(l.price || l.unit_price) * l.quantity, 0))
  const applied = coupon ? applyCoupon(subtotal, coupon) : { valid: false, discount: 0 }
  const discount = applied.valid ? applied.discount : 0
  const shipping = subtotal - discount >= 10000 ? 0 : 200
  return { subtotal, discount, shipping, total: round2(subtotal - discount + shipping), couponValid: applied.valid, couponReason: applied.reason || null }
}

export const productById = (id) => getState().products.find((p) => Number(p.id) === Number(id))
export const categoryById = (id) => getState().categories.find((c) => Number(c.id) === Number(id))

// --- Products / categories ---
export function listProducts({ search, category, min_price, max_price, min_rating, sort, page = 1, limit = 12 } = {}) {
  let list = getState().products.filter((p) => p.is_active !== false)
  if (search) { const q = search.toLowerCase(); list = list.filter((p) => (p.name + ' ' + (p.description || '') + ' ' + (p.brand || '')).toLowerCase().includes(q)) }
  if (category) {
    const cat = getState().categories.find((c) => String(c.id) === String(category) || c.slug === category)
    if (cat) list = list.filter((p) => p.category_id === cat.id)
  }
  if (min_price != null && min_price !== '') list = list.filter((p) => p.price >= Number(min_price))
  if (max_price != null && max_price !== '') list = list.filter((p) => p.price <= Number(max_price))
  if (min_rating != null && min_rating !== '') list = list.filter((p) => Number(p.rating_avg) >= Number(min_rating))
  const sorts = {
    price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating_avg - a.rating_avg, newest: (a, b) => b.id - a.id,
    featured: (a, b) => Number(b.is_featured) - Number(a.is_featured),
  }
  list = [...list].sort(sorts[sort] || ((a, b) => b.id - a.id))
  const total = list.length
  const pages = Math.max(1, Math.ceil(total / limit))
  return { products: list.slice((page - 1) * limit, page * limit), total, page, pages }
}
export function getProduct(id) {
  const p = getState().products.find((x) => String(x.id) === String(id) || x.slug === String(id))
  if (!p) return null
  return { ...p, reviews: getState().reviews.filter((r) => r.product_id === p.id) }
}

// --- Cart / wishlist (localStorage; stock checked on add) ---
export function cartItems() {
  const s = getState()
  const items = s.cart.map((ci) => {
    const p = s.products.find((x) => x.id === ci.product_id)
    if (!p) return null
    return { ...ci, product_id: p.id, name: p.name, slug: p.slug, price: p.price, compare_price: p.compare_price, stock: p.stock, image_url: p.image_url, brand: p.brand, category_name: p.category_name, line_total: p.price * ci.quantity }
  }).filter(Boolean)
  return { items, subtotal: items.reduce((a, i) => a + i.line_total, 0), count: items.reduce((a, i) => a + i.quantity, 0) }
}
export function addToCart(productId, quantity = 1) {
  const s = getState()
  const p = s.products.find((x) => x.id === Number(productId))
  if (!p) throw new Error('Product not found')
  const existing = s.cart.find((c) => c.product_id === Number(productId))
  const newQty = (existing ? existing.quantity : 0) + quantity
  if (newQty > p.stock) throw new Error(`Only ${p.stock} in stock`)
  if (existing) existing.quantity = newQty
  else s.cart.push({ product_id: Number(productId), quantity })
  save(s)
  return cartItems()
}
export function setCartQty(productId, quantity) {
  const s = getState()
  const p = s.products.find((x) => x.id === Number(productId))
  if (p && quantity > p.stock) throw new Error(`Only ${p.stock} in stock`)
  const item = s.cart.find((c) => c.product_id === Number(productId))
  if (item) item.quantity = quantity
  save(s)
  return cartItems()
}
export function removeFromCart(productId) { const s = getState(); s.cart = s.cart.filter((c) => c.product_id !== Number(productId)); save(s); return cartItems() }
export function clearCart() { const s = getState(); s.cart = []; save(s) }

export function wishlistItems() {
  const s = getState()
  return s.wishlist.map((id) => s.products.find((p) => p.id === id)).filter(Boolean)
}
export function toggleWishlist(productId) {
  const s = getState()
  const id = Number(productId)
  const has = s.wishlist.includes(id)
  s.wishlist = has ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id]
  save(s)
  return { product_id: id, wished: !has }
}

// --- Addresses ---
export function listAddresses() { return [...getState().addresses].sort((a, b) => Number(b.is_default) - Number(a.is_default)) }
export function saveAddress(data, id) {
  const s = getState()
  if (id) {
    const i = s.addresses.findIndex((a) => a.id === id)
    if (i >= 0) s.addresses[i] = { ...s.addresses[i], ...data }
    if (data.is_default) s.addresses.forEach((a) => { if (a.id !== id) a.is_default = false })
  } else {
    const item = { id: uid('addr'), user_id: 2, ...data, is_default: s.addresses.length === 0 ? true : !!data.is_default }
    if (item.is_default) s.addresses.forEach((a) => { a.is_default = false })
    s.addresses.push(item)
  }
  save(s)
  return listAddresses()
}
export function deleteAddress(id) {
  const s = getState()
  const wasDefault = s.addresses.find((a) => a.id === id)?.is_default
  s.addresses = s.addresses.filter((a) => a.id !== id)
  if (wasDefault && s.addresses.length) s.addresses[s.addresses.length - 1].is_default = true
  save(s)
}

// --- Orders (demo checkout: stock check, decrement, coupon, simulated payment) ---
export function placeOrder({ address_id, coupon_code, payment_method = 'simulated_card' }) {
  const s = getState()
  const cart = cartItems()
  if (cart.items.length === 0) throw new Error('Your cart is empty')
  const address = s.addresses.find((a) => a.id === address_id)
  if (!address) throw new Error('Delivery address not found')
  for (const item of cart.items) {
    const p = s.products.find((x) => x.id === item.product_id)
    if (!p || item.quantity > p.stock) throw new Error(`Insufficient stock for ${item.name}: requested ${item.quantity}, only ${p ? p.stock : 0} available`)
  }
  let coupon = null
  if (coupon_code) {
    coupon = s.coupons.find((c) => c.code === String(coupon_code).trim().toUpperCase())
    if (!coupon) throw new Error('Coupon not found')
  }
  const totals = computeTotals(cart.items, coupon)
  if (coupon && !totals.couponValid) throw new Error(totals.couponReason || 'Coupon is not valid for this order')
  // Simulated payment: always succeeds in demo. No real payment is processed.
  const orderNumber = `SK-${Date.now().toString().slice(-8)}-DEMO`
  const order = {
    id: uid('ord'), order_number: orderNumber, user_id: 2, customer_name: 'Ayesha Khan', customer_email: 'customer@demo.pk',
    address_id, address_name: address.name, address_phone: address.phone, address_line: address.address_line, city: address.city, postal_code: address.postal_code,
    status: 'pending', ...totals, payment_method, coupon_id: coupon ? coupon.id : null, coupon_code: coupon ? coupon.code : null,
    created_at: new Date().toISOString(), item_count: cart.count,
    items: cart.items.map((i) => ({ product_id: i.product_id, quantity: i.quantity, unit_price: i.price, line_total: i.line_total, product_name: i.name, product_slug: i.slug, image_url: i.image_url })),
  }
  for (const item of cart.items) { const p = s.products.find((x) => x.id === item.product_id); p.stock -= item.quantity }
  if (coupon) coupon.used_count = (coupon.used_count || 0) + 1
  s.orders.unshift(order)
  s.cart = []
  save(s)
  return order
}
export function listOrders(status) {
  const s = getState()
  let list = [...s.orders].filter((o) => o.user_id === 2)
  if (status) list = list.filter((o) => o.status === status)
  return list
}
export function getOrder(id) { return getState().orders.find((o) => String(o.id) === String(id)) || null }
export function cancelOrder(id) {
  const s = getState()
  const o = s.orders.find((x) => String(x.id) === String(id))
  if (!o) throw new Error('Order not found')
  if (!['pending', 'confirmed'].includes(o.status)) throw new Error(`Order in status "${o.status}" cannot be cancelled`)
  o.status = 'cancelled'
  for (const item of o.items) { const p = s.products.find((x) => x.id === item.product_id); if (p) p.stock += item.quantity }
  save(s)
  return o
}

// --- Reviews ---
export function listReviews(productId) { return getState().reviews.filter((r) => r.product_id === Number(productId)) }
export function saveReview(productId, { rating, comment }, user) {
  const s = getState()
  const p = s.products.find((x) => x.id === Number(productId))
  if (!p) throw new Error('Product not found')
  const existing = s.reviews.find((r) => r.product_id === Number(productId) && r.user_id === (user?.id || 2))
  if (existing) { existing.rating = rating; existing.comment = comment || null }
  else s.reviews.unshift({ id: uid('rev'), product_id: Number(productId), user_id: user?.id || 2, user_name: user?.name || 'Ayesha Khan', rating, comment: comment || null, created_at: new Date().toISOString().slice(0, 10) })
  const prs = s.reviews.filter((r) => r.product_id === Number(productId))
  p.rating_count = prs.length
  p.rating_avg = Math.round((prs.reduce((a, r) => a + r.rating, 0) / prs.length) * 100) / 100
  save(s)
  return { product_rating_avg: p.rating_avg, product_rating_count: p.rating_count }
}

// --- Admin (computed from demo orders/products, never hardcoded) ---
export function adminDashboard() {
  const s = getState()
  const active = s.orders.filter((o) => o.status !== 'cancelled')
  const totalRevenue = active.reduce((a, o) => a + Number(o.total), 0)
  const byMonth = {}
  active.forEach((o) => {
    const m = String(o.created_at).slice(0, 7)
    byMonth[m] = byMonth[m] || { month: m, orders: 0, revenue: 0 }
    byMonth[m].orders += 1; byMonth[m].revenue += Number(o.total)
  })
  const byStatus = {}
  s.orders.forEach((o) => { byStatus[o.status] = (byStatus[o.status] || 0) + 1 })
  const prodMap = {}
  active.forEach((o) => o.items.forEach((i) => {
    prodMap[i.product_id] = prodMap[i.product_id] || { id: i.product_id, name: i.product_name, image_url: i.image_url, units_sold: 0, revenue: 0 }
    prodMap[i.product_id].units_sold += i.quantity; prodMap[i.product_id].revenue += Number(i.line_total)
  }))
  const catMap = {}
  active.forEach((o) => o.items.forEach((i) => {
    const p = s.products.find((x) => x.id === i.product_id)
    const cat = p ? (p.category_name || 'Other') : 'Other'
    catMap[cat] = catMap[cat] || { name: cat, revenue: 0, units_sold: 0 }
    catMap[cat].revenue += Number(i.line_total); catMap[cat].units_sold += i.quantity
  }))
  return {
    totalRevenue, totalOrders: s.orders.length, pendingOrders: s.orders.filter((o) => o.status === 'pending').length,
    totalCustomers: s.customers.filter((c) => c.role === 'customer').length,
    totalProducts: s.products.filter((p) => p.is_active !== false).length,
    revenueByMonth: Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)),
    ordersByStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    topProducts: Object.values(prodMap).sort((a, b) => b.units_sold - a.units_sold).slice(0, 5),
    topCategories: Object.values(catMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    lowStock: s.products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock).slice(0, 10),
    recentOrders: [...s.orders].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 5),
  }
}
export function adminReport(from, to) {
  const s = getState()
  let orders = s.orders.filter((o) => o.status !== 'cancelled')
  if (from) orders = orders.filter((o) => String(o.created_at).slice(0, 10) >= from)
  if (to) orders = orders.filter((o) => String(o.created_at).slice(0, 10) <= to)
  const revenue = orders.reduce((a, o) => a + Number(o.total), 0)
  const discounts = orders.reduce((a, o) => a + Number(o.discount || 0), 0)
  const catMap = {}
  orders.forEach((o) => o.items.forEach((i) => {
    const p = s.products.find((x) => x.id === i.product_id)
    const cat = p ? (p.category_name || 'Other') : 'Other'
    catMap[cat] = catMap[cat] || { name: cat, revenue: 0, units_sold: 0 }
    catMap[cat].revenue += Number(i.line_total); catMap[cat].units_sold += i.quantity
  }))
  const dayMap = {}
  orders.forEach((o) => {
    const d = String(o.created_at).slice(0, 10)
    dayMap[d] = dayMap[d] || { day: d, orders: 0, revenue: 0 }
    dayMap[d].orders += 1; dayMap[d].revenue += Number(o.total)
  })
  const statusMap = {}
  s.orders.forEach((o) => { statusMap[o.status] = (statusMap[o.status] || 0) + 1 })
  return {
    summary: { orders: orders.length, revenue, discounts, avgOrderValue: orders.length ? Math.round((revenue / orders.length) * 100) / 100 : 0 },
    byCategory: Object.values(catMap).sort((a, b) => b.revenue - a.revenue),
    byDay: Object.values(dayMap).sort((a, b) => a.day.localeCompare(b.day)),
    byStatus: Object.entries(statusMap).map(([status, count]) => ({ status, count })),
  }
}
export function exportOrdersCSV(from, to) {
  const s = getState()
  let orders = [...s.orders]
  if (from) orders = orders.filter((o) => String(o.created_at).slice(0, 10) >= from)
  if (to) orders = orders.filter((o) => String(o.created_at).slice(0, 10) <= to)
  const rows = [['Order Number', 'Date', 'Customer', 'Email', 'Status', 'Subtotal (PKR)', 'Discount (PKR)', 'Shipping (PKR)', 'Total (PKR)', 'Payment Method'],
    ...orders.map((o) => [o.order_number, o.created_at, o.customer_name, o.customer_email, o.status, o.subtotal, o.discount, o.shipping, o.total, o.payment_method])]
  return rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
}
export function downloadCSV(csv, filename) {
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url)
}
