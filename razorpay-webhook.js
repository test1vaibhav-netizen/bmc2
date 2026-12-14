const crypto = require('node:crypto');
const { supabaseServiceFetch } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
  }

  const sig = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (!sig || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  if (event?.event === 'payment.captured') {
    const pay = event?.payload?.payment?.entity || {};
    const bmcOrderId = pay?.notes?.bmc_order_id;
    if (bmcOrderId) {
      await supabaseServiceFetch(`/rest/v1/orders?id=eq.${encodeURIComponent(bmcOrderId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          payment_status: 'paid',
          razorpay_order_id: pay.order_id || null,
          razorpay_payment_id: pay.id || null,
          updated_at: new Date().toISOString()
        })
      });
    }
  }

  return res.status(200).json({ received: true });
};
