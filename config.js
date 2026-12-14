module.exports = function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    aiProxyAvailable: Boolean(process.env.GEMINI_API_KEY),
    gstRate: Number(process.env.OUTLET_GST_RATE || 5),
    gstin: process.env.OUTLET_GSTIN || '09AAFCB1234A1Z5',
    fssai: process.env.OUTLET_FSSAI || '12724000000000',
    geofence: {
      enforced: process.env.GEOFENCE_ENFORCED === 'true',
      lat: Number(process.env.GEOFENCE_LAT || 28.3588),
      lng: Number(process.env.GEOFENCE_LNG || 79.4204),
      radiusMeters: Number(process.env.GEOFENCE_RADIUS_M || 250)
    },
    whatsappEnabled: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN)
  });
};
