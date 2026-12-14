const { verifyStaffToken } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = verifyStaffToken(req.headers.authorization || '');
  if (!auth) {
    return res.status(401).json({ error: 'Unauthorized staff session.' });
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!phoneId || !token) {
    return res.status(200).json({ ok: false, configured: false, message: 'WhatsApp Cloud API not configured; use manual WhatsApp link.' });
  }

  const toPhone = String(req.body?.phone || '').replace(/\D/g, '');
  const messageText = String(req.body?.message || '').trim().slice(0, 600);
  if (toPhone.length < 10 || !messageText) {
    return res.status(400).json({ error: 'Valid phone number and message are required.' });
  }

  const normalized = toPhone.length === 10 ? `91${toPhone}` : toPhone;

  try {
    const upstream = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(phoneId)}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: normalized,
        type: 'text',
        text: { body: messageText }
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(502).json({ error: 'WhatsApp Cloud API failed', detail: data });
    }
    return res.status(200).json({ ok: true, messageId: data?.messages?.[0]?.id || null });
  } catch (err) {
    return res.status(500).json({ error: 'WhatsApp notify error', message: err.message });
  }
};
