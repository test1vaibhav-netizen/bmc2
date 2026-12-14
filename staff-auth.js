const crypto = require('node:crypto');
const { checkRateLimit, signStaffToken, getClientIp } = require('./_auth');

module.exports = function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const rl = checkRateLimit(`staff-auth:${getClientIp(req)}`, 12, 5 * 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Too many PIN attempts. Try again in a few minutes.' });
  }
  const pin = String(req.body?.pin || '').trim();
  const expectedPin = String(process.env.STAFF_PIN || '1234').trim();

  const a = Buffer.from(pin.padEnd(16, '\0'));
  const b = Buffer.from(expectedPin.padEnd(16, '\0'));
  if (!pin || a.length !== b.length || !crypto.timingSafeEqual(a, b) || pin !== expectedPin) {
    return res.status(401).json({ error: 'Invalid Staff PIN' });
  }

  const token = signStaffToken('staff', 12 * 3600);
  return res.status(200).json({
    ok: true,
    token,
    expiresIn: 12 * 3600
  });
};
