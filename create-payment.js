const { checkRateLimit, getClientIp } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rl = checkRateLimit(`pay:${getClientIp(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Too many payment requests. Please wait.' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return res.status(503).json({ error: 'Razorpay credentials not configured on server.' });
  }

  const amountInr = Number(req.body?.amountInr || 0);
  const receipt = String(req.body?.orderId || `BMC-${Date.now()}`).slice(0, 40);
  const tableNumber = String(req.body?.tableNumber || '04').slice(0, 8);

  if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 50000) {
    return res.status(400).json({ error: 'Invalid payment amount.' });
  }

  const amountPaise = Math.round(amountInr * 100);
  const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  try {
    const upstream = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          outlet: 'Bun Makkhan Chai Bareilly',
          table: tableNumber,
          bmc_order_id: receipt
        }
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(502).json({ error: 'Failed to create Razorpay order', detail: data });
    }

    return res.status(200).json({
      ok: true,
      keyId,
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency,
      receipt: data.receipt
    });
  } catch (err) {
    return res.status(500).json({ error: 'Payment creation error', message: err.message });
  }
};
