import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const configHandler = require('../api/config.js');
const healthHandler = require('../api/health.js');
const staffAuthHandler = require('../api/staff-auth.js');
const staffActionHandler = require('../api/staff-action.js');
const verifyPaymentHandler = require('../api/verify-payment.js');
const snapConsumeHandler = require('../api/snap-consume.js');

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(obj) { this.body = obj; return this; }
  };
  return res;
}

// 1. Test /api/config
{
  const res = mockRes();
  configHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.gstRate, 5);
  assert.equal(res.body.geofence.lat, 28.3588);
  console.log('✓ /api/config passed');
}

// 2. Test /api/health
{
  const res = mockRes();
  healthHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  console.log('✓ /api/health passed');
}

// 3. Test /api/staff-auth + /api/staff-action HMAC flow
{
  process.env.STAFF_PIN = '9876';
  process.env.STAFF_SECRET = 'test-secret-key-bareilly';
  const badRes = mockRes();
  staffAuthHandler({ method: 'POST', headers: {}, body: { pin: '0000' } }, badRes);
  assert.equal(badRes.statusCode, 401);

  const okRes = mockRes();
  staffAuthHandler({ method: 'POST', headers: {}, body: { pin: '9876' } }, okRes);
  assert.equal(okRes.statusCode, 200);
  assert.ok(okRes.body.token);

  const unauthRes = mockRes();
  await staffActionHandler({ method: 'POST', headers: {}, body: { action: 'update_outlet_state', payload: {} } }, unauthRes);
  assert.equal(unauthRes.statusCode, 401);

  const actRes = mockRes();
  await staffActionHandler({
    method: 'POST',
    headers: { authorization: `Bearer ${okRes.body.token}` },
    body: { action: 'update_outlet_state', payload: { happy_hour_active: true } }
  }, actRes);
  assert.equal(actRes.statusCode, 200);
  assert.equal(actRes.body.ok, true);
  console.log('✓ /api/staff-auth & /api/staff-action HMAC auth passed');
}

// 4. Test /api/verify-payment Razorpay HMAC-SHA256 verification
{
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_secret_123';
  const orderId = 'order_BMC12345';
  const paymentId = 'pay_BMC67890';
  const validSig = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`).digest('hex');

  const badRes = mockRes();
  await verifyPaymentHandler({
    method: 'POST',
    headers: {},
    body: { bmcOrderId: 'BMC-501', razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: 'tampered' }
  }, badRes);
  assert.equal(badRes.statusCode, 400);

  const okRes = mockRes();
  await verifyPaymentHandler({
    method: 'POST',
    headers: {},
    body: { bmcOrderId: 'BMC-501', razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: validSig }
  }, okRes);
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.body.verified, true);
  console.log('✓ /api/verify-payment HMAC verification passed');
}

// 5. Test /api/snap-consume
{
  const res = mockRes();
  await snapConsumeHandler({ method: 'POST', headers: {}, body: { snapId: 'sn-1', viewerTable: '04' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.consumed, true);
  console.log('✓ /api/snap-consume passed');
}

console.log('\nALL BACKEND PRODUCTION TESTS PASSED!');
