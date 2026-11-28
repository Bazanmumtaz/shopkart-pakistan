// Pure, testable e-commerce calculations. All money is DECIMAL(15,2) in the
// DB and arrives here as a number or numeric string — never a float
// accumulator beyond 2-decimal rounding. No DB / HTTP access in this module.
//
// Shipping rule (shared by backend orders route, frontend demo and tests):
//   flat PKR 200, FREE when (subtotal - discount) >= PKR 10,000.

const FREE_SHIPPING_THRESHOLD = 10000;
const FLAT_SHIPPING = 200;

function toNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function round2(value) {
  return Math.round((toNum(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Validate a coupon against a subtotal and (optionally) today's date.
 * Returns { valid, reason, discount } — discount is 0 when invalid.
 * coupon: { discount_type:'percent'|'fixed', discount_value, min_order,
 *           max_uses, used_count, expires_at, is_active }
 */
function applyCoupon(subtotal, coupon, today = new Date()) {
  const sub = round2(subtotal);
  if (!coupon) return { valid: false, reason: 'No coupon supplied', discount: 0 };
  if (!coupon.is_active && coupon.is_active !== undefined && Number(coupon.is_active) === 0) {
    return { valid: false, reason: 'Coupon is inactive', discount: 0 };
  }
  if (coupon.expires_at) {
    const exp = new Date(coupon.expires_at);
    // Expiry date is inclusive: a coupon expiring 2027-06-30 is usable that day.
    exp.setHours(23, 59, 59, 999);
    if (today > exp) return { valid: false, reason: 'Coupon has expired', discount: 0 };
  }
  if (coupon.max_uses != null && Number(coupon.used_count || 0) >= Number(coupon.max_uses)) {
    return { valid: false, reason: 'Coupon usage limit reached', discount: 0 };
  }
  if (sub < toNum(coupon.min_order || 0)) {
    return { valid: false, reason: `Minimum order for this coupon is PKR ${toNum(coupon.min_order || 0)}`, discount: 0 };
  }
  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = round2((sub * toNum(coupon.discount_value)) / 100);
  } else if (coupon.discount_type === 'fixed') {
    discount = round2(coupon.discount_value);
  } else {
    return { valid: false, reason: 'Unknown coupon type', discount: 0 };
  }
  discount = Math.min(discount, sub); // never discount more than the subtotal
  return { valid: true, reason: null, discount };
}

function shippingFor(amountAfterDiscount) {
  return toNum(amountAfterDiscount) >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
}

/**
 * Order totals from cart lines [{ price, quantity }] and an optional coupon.
 * Returns { subtotal, discount, shipping, total } — all rounded to 2dp.
 * Throws on empty lines / non-positive quantities (caller maps to 400).
 */
function computeOrderTotals(items, coupon = null, today = new Date()) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) throw new Error('Order must contain at least one item');
  let subtotal = 0;
  for (const it of list) {
    const qty = Number(it.quantity);
    const price = toNum(it.price ?? it.unit_price);
    if (!Number.isInteger(qty) || qty <= 0) throw new Error('Quantity must be a positive integer');
    if (price < 0) throw new Error('Price cannot be negative');
    subtotal += price * qty;
  }
  subtotal = round2(subtotal);
  const applied = coupon ? applyCoupon(subtotal, coupon, today) : { valid: false, discount: 0 };
  const discount = applied.valid ? applied.discount : 0;
  const shipping = shippingFor(round2(subtotal - discount));
  const total = round2(subtotal - discount + shipping);
  return { subtotal, discount, shipping, total, couponValid: applied.valid, couponReason: applied.reason || null };
}

/**
 * Stock check for checkout. products: [{ id, stock }] (locked rows),
 * items: [{ product_id, quantity }]. Returns { ok, insufficient: [{ product_id, requested, available }] }.
 */
function validateStock(items, products) {
  const byId = new Map((products || []).map((p) => [Number(p.id), p]));
  const insufficient = [];
  for (const it of items || []) {
    const p = byId.get(Number(it.product_id));
    if (!p) { insufficient.push({ product_id: it.product_id, requested: it.quantity, available: 0, reason: 'Product not found' }); continue; }
    if (Number(it.quantity) > Number(p.stock)) {
      insufficient.push({ product_id: it.product_id, requested: it.quantity, available: Number(p.stock), reason: 'Insufficient stock' });
    }
  }
  return { ok: insufficient.length === 0, insufficient };
}

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_FLOW = { pending: ['confirmed', 'cancelled'], confirmed: ['processing', 'cancelled'], processing: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [] };

function nextStatuses(status) { return STATUS_FLOW[status] || []; }
function canTransition(from, to) { return (STATUS_FLOW[from] || []).includes(to); }

/** Recompute a product's average rating after a review add/update. */
function ratingAfterReview(currentAvg, currentCount, oldRating, newRating) {
  const avg = toNum(currentAvg);
  const count = Number(currentCount) || 0;
  if (oldRating == null) {
    const n = count + 1;
    return { rating_avg: round2(((avg * count) + toNum(newRating)) / n), rating_count: n };
  }
  const n = Math.max(count, 1);
  return { rating_avg: round2(((avg * count) - toNum(oldRating) + toNum(newRating)) / n), rating_count: count };
}

module.exports = {
  toNum, round2, applyCoupon, shippingFor, computeOrderTotals, validateStock,
  ORDER_STATUSES, STATUS_FLOW, nextStatuses, canTransition, ratingAfterReview,
  FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING,
};
