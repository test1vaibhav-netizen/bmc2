const crypto = require('node:crypto');
const { supabaseServiceFetch } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({ error: 'Razorpay secret not configured.' });
  }

  const { bmcOrderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const a = Buffer.from(String(razorpay_signature));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ ok: false, error: 'Invalid payment signature.' });
  }

  if (bmcOrderId) {
    await supabaseServiceFetch(`/rest/v1/orders?id=eq.${encodeURIComponent(bmcOrderId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        payment_status: 'paid',
        payment_mode: 'UPI (Verified)',
        razorpay_order_id,
        razorpay_payment_id,
        updated_at: new Date().toISOString()
      })
    });
  }

  return res.status(200).json({
    ok: true,
    verified: true,
    paymentId: razorpay_payment_id
  });
};
