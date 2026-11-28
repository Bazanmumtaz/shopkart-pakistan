const test = require('node:test');
const assert = require('node:assert/strict');
const {
  applyCoupon, computeOrderTotals, validateStock, canTransition, nextStatuses,
  ratingAfterReview, round2, shippingFor,
} = require('./calculations');

const pct10 = { discount_type: 'percent', discount_value: 10, min_order: 1000, max_uses: 100, used_count: 0, expires_at: '2027-06-30', is_active: 1 };
const fixed500 = { discount_type: 'fixed', discount_value: 500, min_order: 5000, max_uses: 50, used_count: 0, expires_at: '2027-06-30', is_active: 1 };
const today = new Date('2026-11-28T12:00:00Z');

test('computeOrderTotals: subtotal, free shipping >= 10000, total', () => {
  const r = computeOrderTotals([{ price: 4999, quantity: 2 }, { price: 2999, quantity: 1 }]);
  assert.deepEqual(r, { subtotal: 12997, discount: 0, shipping: 0, total: 12997, couponValid: false, couponReason: null });
});

test('computeOrderTotals: flat PKR 200 shipping under 10000', () => {
  const r = computeOrderTotals([{ price: 4999, quantity: 1 }]);
  assert.equal(r.subtotal, 4999);
  assert.equal(r.shipping, 200);
  assert.equal(r.total, 5199);
  assert.equal(shippingFor(9999.99), 200);
  assert.equal(shippingFor(10000), 0);
});

test('computeOrderTotals: percent coupon WELCOME10 (10% off)', () => {
  const r = computeOrderTotals([{ price: 10000, quantity: 1 }], pct10, today);
  assert.equal(r.discount, 1000);
  assert.equal(r.shipping, 200); // 9000 after discount -> shipping applies
  assert.equal(r.total, 9200);
  assert.equal(r.couponValid, true);
});

test('computeOrderTotals: fixed coupon SAVE500, capped at subtotal', () => {
  const r = computeOrderTotals([{ price: 6000, quantity: 1 }], fixed500, today);
  assert.deepEqual([r.discount, r.shipping, r.total], [500, 200, 5700]);
  const tiny = computeOrderTotals([{ price: 300, quantity: 1 }], { ...fixed500, min_order: 0 }, today);
  assert.equal(tiny.discount, 300); // never more than subtotal
  assert.equal(tiny.total, 200); // 0 + shipping
});

test('applyCoupon: rejects below min order, expired, used-up, inactive', () => {
  assert.equal(applyCoupon(500, pct10, today).valid, false);
  assert.match(applyCoupon(500, pct10, today).reason, /Minimum order/);
  assert.equal(applyCoupon(5000, { ...pct10, expires_at: '2026-01-01' }, today).valid, false);
  assert.equal(applyCoupon(5000, { ...pct10, max_uses: 2, used_count: 2 }, today).valid, false);
  assert.equal(applyCoupon(5000, { ...pct10, is_active: 0 }, today).valid, false);
  assert.equal(applyCoupon(5000, null, today).valid, false);
  assert.equal(applyCoupon(5000, { ...pct10, discount_type: 'percent', discount_value: 25 }, today).discount, 1250);
});

test('applyCoupon: string (DECIMAL) inputs work', () => {
  assert.equal(applyCoupon('10000', { ...pct10, discount_value: '10' }, today).discount, 1000);
});

test('computeOrderTotals: empty cart and bad quantity throw', () => {
  assert.throws(() => computeOrderTotals([]), /at least one item/);
  assert.throws(() => computeOrderTotals([{ price: 100, quantity: 0 }]), /positive integer/);
  assert.throws(() => computeOrderTotals([{ price: 100, quantity: -1 }]), /positive integer/);
});

test('validateStock: ok when enough stock, lists every shortfall', () => {
  const products = [{ id: 1, stock: 5 }, { id: 2, stock: 0 }, { id: 3, stock: 10 }];
  assert.deepEqual(validateStock([{ product_id: 1, quantity: 5 }, { product_id: 3, quantity: 2 }], products), { ok: true, insufficient: [] });
  const bad = validateStock([{ product_id: 1, quantity: 6 }, { product_id: 2, quantity: 1 }, { product_id: 99, quantity: 1 }], products);
  assert.equal(bad.ok, false);
  assert.equal(bad.insufficient.length, 3);
  assert.equal(bad.insufficient[0].available, 5);
  assert.equal(bad.insufficient[1].available, 0);
});

test('order status flow: pending->confirmed->processing->shipped->delivered, cancel only early', () => {
  assert.deepEqual(nextStatuses('pending'), ['confirmed', 'cancelled']);
  assert.deepEqual(nextStatuses('shipped'), ['delivered']);
  assert.deepEqual(nextStatuses('delivered'), []);
  assert.equal(canTransition('pending', 'shipped'), false);
  assert.equal(canTransition('processing', 'shipped'), true);
  assert.equal(canTransition('delivered', 'cancelled'), false);
});

test('ratingAfterReview: new review averages in, update replaces old rating', () => {
  assert.deepEqual(ratingAfterReview(4.5, 2, null, 5), { rating_avg: 4.67, rating_count: 3 });
  assert.deepEqual(ratingAfterReview(4, 1, null, 4), { rating_avg: 4, rating_count: 2 });
  assert.deepEqual(ratingAfterReview(4, 2, 3, 5), { rating_avg: 5, rating_count: 2 });
  assert.deepEqual(ratingAfterReview(0, 0, null, 5), { rating_avg: 5, rating_count: 1 });
});

test('round2: money rounding', () => {
  assert.equal(round2(1999.995), 2000);
  assert.equal(round2('4999.50'), 4999.5);
});
