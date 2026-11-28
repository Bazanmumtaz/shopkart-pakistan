// Data layer: real API first, demo service fallback when API is unreachable.
// Every function returns the same shape in both modes.
import api from '../api/client'
import * as demo from './demoService'

const unwrap = (res) => res.data?.data ?? res.data
const isOffline = (e) => !e.response

// --- Products / categories (public) ---
export async function getCategories() {
  if (demo.isDemoMode()) return demo.getState().categories
  try { return unwrap(await api.get('/categories')) } catch (e) { if (isOffline(e)) return demo.getState().categories; throw e }
}
export async function getProducts(params = {}) {
  if (demo.isDemoMode()) return demo.listProducts(params)
  try {
    const res = await api.get('/products', { params })
    const body = res.data || {}
    return { products: body.data || [], total: body.pagination?.total ?? (body.data || []).length, page: body.pagination?.page ?? 1, pages: body.pagination?.totalPages ?? 1 }
  } catch (e) { if (isOffline(e)) return demo.listProducts(params); throw e }
}
export async function getFeaturedProducts() {
  if (demo.isDemoMode()) return demo.getState().products.filter((p) => p.is_featured).slice(0, 8)
  try { return unwrap(await api.get('/products/featured')) } catch (e) { if (isOffline(e)) return demo.getState().products.filter((p) => p.is_featured).slice(0, 8); throw e }
}
export async function getProduct(id) {
  if (demo.isDemoMode()) return demo.getProduct(id)
  try { return unwrap(await api.get(`/products/${id}`)) } catch (e) { if (isOffline(e)) return demo.getProduct(id); throw e }
}
export async function createProduct(data) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const p = { id: Math.max(...s.products.map((x) => x.id)) + 1, sku: `SKU-${Date.now()}`, slug: String(data.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'), rating_avg: 0, rating_count: 0, is_featured: false, is_active: true, category_name: demo.categoryById(data.category_id)?.name || '', ...data, price: Number(data.price), stock: Number(data.stock) }
    s.products.push(p); localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return p
  }
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null && k !== 'image') form.append(k, v) })
  if (data.image) form.append('image', data.image)
  return unwrap(await api.post('/products', form, { headers: { 'Content-Type': 'multipart/form-data' } }))
}
export async function updateProduct(id, data) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const i = s.products.findIndex((p) => p.id === Number(id))
    if (i >= 0) s.products[i] = { ...s.products[i], ...data, price: data.price !== undefined ? Number(data.price) : s.products[i].price, stock: data.stock !== undefined ? Number(data.stock) : s.products[i].stock }
    localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return s.products[i]
  }
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null && k !== 'image') form.append(k, v) })
  if (data.image) form.append('image', data.image)
  return unwrap(await api.put(`/products/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } }))
}
export async function deleteProduct(id) {
  if (demo.isDemoMode()) { const s = demo.getState(); const p = s.products.find((x) => x.id === Number(id)); if (p) p.is_active = false; localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return }
  await api.delete(`/products/${id}`)
}
export async function createCategory(data) {
  if (demo.isDemoMode()) { const s = demo.getState(); const c = { id: Math.max(...s.categories.map((x) => x.id)) + 1, slug: String(data.name).toLowerCase().replace(/[^a-z0-9]+/g, '-'), product_count: 0, ...data }; s.categories.push(c); localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return c }
  return unwrap(await api.post('/categories', data))
}
export async function deleteCategory(id) {
  if (demo.isDemoMode()) { const s = demo.getState(); s.categories = s.categories.filter((c) => c.id !== Number(id)); localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return }
  await api.delete(`/categories/${id}`)
}

// --- Cart / wishlist ---
export async function getCart() {
  if (demo.isDemoMode()) return demo.cartItems()
  try {
    const d = unwrap(await api.get('/cart'))
    return { items: d.items || [], subtotal: Number(d.subtotal || 0), count: Number(d.count || 0) }
  } catch (e) { if (isOffline(e)) return demo.cartItems(); throw e }
}
function cartFromItems(items) {
  const list = items || []
  return { items: list, subtotal: list.reduce((a, i) => a + Number(i.line_total ?? (Number(i.price || 0) * i.quantity)), 0), count: list.reduce((a, i) => a + i.quantity, 0) }
}
export async function addToCart(productId, quantity = 1) {
  if (demo.isDemoMode()) return demo.addToCart(productId, quantity)
  try { const d = unwrap(await api.post('/cart', { product_id: productId, quantity })); return cartFromItems(d.items) }
  catch (e) { if (isOffline(e)) return demo.addToCart(productId, quantity); throw e }
}
export async function setCartQty(productId, quantity) {
  if (demo.isDemoMode()) return demo.setCartQty(productId, quantity)
  try { const d = unwrap(await api.put(`/cart/${productId}`, { quantity })); return cartFromItems(d.items) }
  catch (e) { if (isOffline(e)) return demo.setCartQty(productId, quantity); throw e }
}
export async function removeFromCart(productId) {
  if (demo.isDemoMode()) return demo.removeFromCart(productId)
  try { const d = unwrap(await api.delete(`/cart/${productId}`)); return cartFromItems(d.items) }
  catch (e) { if (isOffline(e)) return demo.removeFromCart(productId); throw e }
}
export async function getWishlist() {
  if (demo.isDemoMode()) return demo.wishlistItems()
  try { return unwrap(await api.get('/wishlist')) } catch (e) { if (isOffline(e)) return demo.wishlistItems(); throw e }
}
export async function toggleWishlist(productId) {
  if (demo.isDemoMode()) return demo.toggleWishlist(productId)
  try { return unwrap(await api.post(`/wishlist/${productId}`)) } catch (e) { if (isOffline(e)) return demo.toggleWishlist(productId); throw e }
}

// --- Addresses ---
export async function getAddresses() {
  if (demo.isDemoMode()) return demo.listAddresses()
  try { return unwrap(await api.get('/addresses')) } catch (e) { if (isOffline(e)) return demo.listAddresses(); throw e }
}
export async function saveAddress(data, id) {
  if (demo.isDemoMode()) return demo.saveAddress(data, id)
  try { return unwrap(id ? await api.put(`/addresses/${id}`, data) : await api.post('/addresses', data)) } catch (e) { if (isOffline(e)) return demo.saveAddress(data, id); throw e }
}
export async function deleteAddress(id) {
  if (demo.isDemoMode()) return demo.deleteAddress(id)
  try { await api.delete(`/addresses/${id}`) } catch (e) { if (isOffline(e)) return demo.deleteAddress(id); throw e }
}

// --- Coupons ---
export async function validateCoupon(code, subtotal) {
  if (demo.isDemoMode()) {
    const c = demo.getState().coupons.find((x) => x.code === String(code).trim().toUpperCase())
    if (!c) throw new Error('Coupon not found')
    const r = demo.applyCoupon(subtotal, c)
    if (!r.valid) throw new Error(r.reason)
    return { id: c.id, code: c.code, discount_type: c.discount_type, discount_value: c.discount_value, discount: r.discount }
  }
  return unwrap(await api.get('/coupons/validate', { params: { code, subtotal } }))
}
export async function getCoupons() {
  if (demo.isDemoMode()) return demo.getState().coupons
  try { return unwrap(await api.get('/coupons')) } catch (e) { if (isOffline(e)) return demo.getState().coupons; throw e }
}
export async function saveCoupon(data, id) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    if (id) { const i = s.coupons.findIndex((c) => c.id === id); if (i >= 0) s.coupons[i] = { ...s.coupons[i], ...data } }
    else s.coupons.push({ id: Math.max(...s.coupons.map((c) => c.id)) + 1, used_count: 0, is_active: true, ...data })
    localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return s.coupons
  }
  return unwrap(id ? await api.put(`/coupons/${id}`, data) : await api.post('/coupons', data))
}
export async function deleteCoupon(id) {
  if (demo.isDemoMode()) { const s = demo.getState(); s.coupons = s.coupons.filter((c) => c.id !== Number(id)); localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return }
  await api.delete(`/coupons/${id}`)
}

// --- Orders ---
export async function placeOrder(data) {
  if (demo.isDemoMode()) return demo.placeOrder(data)
  try { return unwrap(await api.post('/orders', data)) } catch (e) { if (isOffline(e)) return demo.placeOrder(data); throw e }
}
export async function getOrders(params = {}) {
  if (demo.isDemoMode()) return { orders: demo.listOrders(params.status), total: demo.listOrders(params.status).length, page: 1, pages: 1 }
  try {
    const res = await api.get('/orders', { params })
    const body = res.data || {}
    return { orders: body.data || [], total: body.pagination?.total ?? (body.data || []).length, page: body.pagination?.page ?? 1, pages: body.pagination?.totalPages ?? 1 }
  } catch (e) { if (isOffline(e)) return { orders: demo.listOrders(params.status), total: demo.listOrders(params.status).length, page: 1, pages: 1 }; throw e }
}
export async function getOrder(id) {
  if (demo.isDemoMode()) return demo.getOrder(id)
  try { return unwrap(await api.get(`/orders/${id}`)) } catch (e) { if (isOffline(e)) return demo.getOrder(id); throw e }
}
export async function cancelOrder(id) {
  if (demo.isDemoMode()) return demo.cancelOrder(id)
  try { return unwrap(await api.patch(`/orders/${id}/cancel`)) } catch (e) { if (isOffline(e)) return demo.cancelOrder(id); throw e }
}

// --- Reviews ---
export async function getReviews(productId) {
  if (demo.isDemoMode()) return demo.listReviews(productId)
  try { return unwrap(await api.get(`/reviews/products/${productId}/reviews`)) } catch (e) { if (isOffline(e)) return demo.listReviews(productId); throw e }
}
export async function saveReview(productId, data, user) {
  if (demo.isDemoMode()) return demo.saveReview(productId, data, user)
  try { return unwrap(await api.post(`/reviews/products/${productId}/reviews`, data)) } catch (e) { if (isOffline(e)) return demo.saveReview(productId, data, user); throw e }
}

// --- Admin ---
export async function getAdminDashboard() {
  if (demo.isDemoMode()) return demo.adminDashboard()
  try { return unwrap(await api.get('/admin/dashboard')) } catch (e) { if (isOffline(e)) return demo.adminDashboard(); throw e }
}
export async function getAdminOrders(params = {}) {
  if (demo.isDemoMode()) return { orders: demo.getState().orders, total: demo.getState().orders.length, page: 1, pages: 1 }
  try {
    const res = await api.get('/admin/orders', { params })
    const body = res.data || {}
    return { orders: body.data || [], total: body.pagination?.total ?? (body.data || []).length, page: body.pagination?.page ?? 1, pages: body.pagination?.totalPages ?? 1 }
  } catch (e) { if (isOffline(e)) return { orders: demo.getState().orders, total: demo.getState().orders.length, page: 1, pages: 1 }; throw e }
}
export async function getAdminOrder(id) {
  if (demo.isDemoMode()) return demo.getOrder(id)
  try { return unwrap(await api.get(`/admin/orders/${id}`)) } catch (e) { if (isOffline(e)) return demo.getOrder(id); throw e }
}
export async function updateOrderStatus(id, status) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const o = s.orders.find((x) => String(x.id) === String(id))
    if (o) o.status = status
    localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return o
  }
  return unwrap(await api.patch(`/admin/orders/${id}/status`, { status }))
}
export async function getCustomers(params = {}) {
  if (demo.isDemoMode()) return { customers: demo.getState().customers, total: demo.getState().customers.length, page: 1, pages: 1 }
  try {
    const res = await api.get('/admin/customers', { params })
    const body = res.data || {}
    return { customers: body.data || [], total: body.pagination?.total ?? (body.data || []).length, page: body.pagination?.page ?? 1, pages: body.pagination?.totalPages ?? 1 }
  } catch (e) { if (isOffline(e)) return { customers: demo.getState().customers, total: demo.getState().customers.length, page: 1, pages: 1 }; throw e }
}
export async function toggleCustomerActive(id) {
  if (demo.isDemoMode()) {
    const s = demo.getState()
    const c = s.customers.find((x) => x.id === Number(id))
    if (c) c.is_active = !c.is_active
    localStorage.setItem(demo.DEMO_KEY, JSON.stringify(s)); return c
  }
  return unwrap(await api.patch(`/admin/customers/${id}/toggle-active`))
}
export async function getInventory(lowOnly) {
  if (demo.isDemoMode()) return demo.getState().products.filter((p) => !lowOnly || p.stock <= 5).sort((a, b) => a.stock - b.stock)
  try { return unwrap(await api.get('/admin/inventory', { params: lowOnly ? { low_stock: 1 } : {} })) } catch (e) { if (isOffline(e)) return demo.getState().products; throw e }
}
export async function getReport(from, to) {
  if (demo.isDemoMode()) return demo.adminReport(from, to)
  try { return unwrap(await api.get('/admin/reports', { params: { from, to } })) } catch (e) { if (isOffline(e)) return demo.adminReport(from, to); throw e }
}
export async function exportReportCSV(from, to) {
  if (demo.isDemoMode()) { demo.downloadCSV(demo.exportOrdersCSV(from, to), `shopkart-sales-report-${from || 'all'}_to_${to || 'all'}.csv`); return }
  const res = await api.get('/admin/reports/export', { params: { from, to }, responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a'); a.href = url; a.download = `shopkart-sales-report-${from || 'all'}_to_${to || 'all'}.csv`; a.click(); URL.revokeObjectURL(url)
}
