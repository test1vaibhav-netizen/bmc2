const { checkRateLimit, getClientIp } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rl = checkRateLimit(`chat:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return res.status(429).json({ error: 'Chai AI is catching its breath! Please wait a moment.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const { userPrompt, menuDigest, tableNumber, lang } = req.body || {};
  const cleanPrompt = String(userPrompt || '').trim().slice(0, 400);
  if (!cleanPrompt) {
    return res.status(400).json({ error: 'Prompt is required.' });
  }

  const sysInstruction = [
    'You are BMC Chaiwala Concierge at Bun Makkhan Chai, Rampur Garden, Civil Lines, Bareilly.',
    'Be warm, crisp, Bareilly-friendly, and recommend 1 to 3 exact dish IDs from the provided menu.',
    lang === 'hi' ? 'Reply naturally in warm Hinglish / Hindi.' : 'Reply naturally in warm English with light Bareilly café charm.',
    `Guest is seated at Table ${String(tableNumber || '04').slice(0, 6)}.`,
    'Return ONLY valid JSON with shape: {"text":"short appetizing reply","items":["id1","id2"]}.',
    'Menu catalog:',
    String(menuDigest || '').slice(0, 8000)
  ].join('\n');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          { role: 'user', parts: [{ text: `${sysInstruction}\n\nGuest request: ${cleanPrompt}` }] }
        ],
        generationConfig: {
          temperature: 0.6,
          maxOutputTokens: 320,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(502).json({ error: 'Gemini upstream error', detail: errText.slice(0, 300) });
    }

    const data = await upstream.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    let parsed = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const m = rawText.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    }

    if (!parsed || typeof parsed.text !== 'string') {
      return res.status(200).json({
        text: rawText.slice(0, 360) || 'Try our signature Adrak Chai with fresh warm Bun Makhan!',
        items: ['ch-3', 'bb-1']
      });
    }

    return res.status(200).json({
      text: parsed.text.slice(0, 500),
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 4).map(String) : []
    });
  } catch (err) {
    return res.status(500).json({ error: 'Chai AI request failed', message: err.message });
  }
};
