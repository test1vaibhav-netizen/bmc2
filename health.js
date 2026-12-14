module.exports = function handler(req, res) {
  res.status(200).json({
    ok: true,
    service: 'bun-makkhan-chai-bareilly',
    timestamp: new Date().toISOString(),
    integrations: {
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      supabaseServiceRole: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      geminiProxy: Boolean(process.env.GEMINI_API_KEY),
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      staffAuthCustomSecret: Boolean(process.env.STAFF_SECRET),
      whatsappCloud: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN)
    }
  });
};
