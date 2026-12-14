const crypto = require('node:crypto');

const RATE_BUCKETS = new Map();

function checkRateLimit(ip, limit = 30, windowMs = 60_000) {
  const now = Date.now();
  const key = String(ip || 'unknown');
  const rec = RATE_BUCKETS.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > rec.resetAt) {
    rec.count = 0;
    rec.resetAt = now + windowMs;
  }
  rec.count += 1;
  RATE_BUCKETS.set(key, rec);
  return { allowed: rec.count <= limit, remaining: Math.max(0, limit - rec.count), resetAt: rec.resetAt };
}

function getSecret() {
  return process.env.STAFF_SECRET || 'bmc-bareilly-dev-secret-change-in-vercel';
}

function signStaffToken(role = 'staff', ttlSeconds = 12 * 3600) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    role,
    outlet: 'bareilly-main',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyStaffToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.replace(/^Bearer\s+/i, '').trim().split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSecret()).update(`${header}.${payload}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

async function supabaseServiceFetch(path, options = {}) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return { configured: false, ok: false, status: 503, data: null };
  }
  const res = await fetch(`${url.replace(/\/$/, '')}${path}`, {
    ...options,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(options.headers || {})
    }
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { configured: true, ok: res.ok, status: res.status, data };
}

function getClientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
}

module.exports = {
  checkRateLimit,
  signStaffToken,
  verifyStaffToken,
  supabaseServiceFetch,
  getClientIp
};
