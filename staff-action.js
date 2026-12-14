const { verifyStaffToken, supabaseServiceFetch } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = verifyStaffToken(req.headers.authorization || '');
  if (!auth) {
    return res.status(401).json({ error: 'Unauthorized staff session. Please unlock Staff & QR again.' });
  }

  const { action, payload } = req.body || {};
  if (!action) return res.status(400).json({ error: 'Missing action' });

  try {
    if (action === 'update_outlet_state') {
      const patch = {};
      if (typeof payload?.happy_hour_active === 'boolean') patch.happy_hour_active = payload.happy_hour_active;
      if (Array.isArray(payload?.sold_out_ids)) patch.sold_out_ids = payload.sold_out_ids;
      if (payload?.flash_drop && typeof payload.flash_drop === 'object') patch.flash_drop = payload.flash_drop;
      if (typeof payload?.daily_table_token === 'string') patch.daily_table_token = payload.daily_table_token.slice(0, 32);
      if (typeof payload?.geofence_enforced === 'boolean') patch.geofence_enforced = payload.geofence_enforced;
      patch.updated_at = new Date().toISOString();

      const out = await supabaseServiceFetch('/rest/v1/outlet_state?id=eq.bareilly-main', {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      if (!out.configured) return res.status(200).json({ ok: true, mode: 'local', patch });
      if (!out.ok) return res.status(out.status).json({ error: 'Failed to update outlet state', detail: out.data });
      return res.status(200).json({ ok: true, data: out.data });
    }

    if (action === 'update_order_status') {
      const { orderId, status } = payload || {};
      const valid = ['Pending', 'Preparing', 'Ready', 'Served', 'Cancelled'];
      if (!orderId || !valid.includes(status)) {
        return res.status(400).json({ error: 'Invalid orderId or status' });
      }
      const out = await supabaseServiceFetch(`/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, updated_at: new Date().toISOString() })
      });
      if (!out.configured) return res.status(200).json({ ok: true, mode: 'local' });
      if (!out.ok) return res.status(out.status).json({ error: 'Failed to update order status', detail: out.data });
      return res.status(200).json({ ok: true, data: out.data });
    }

    if (action === 'delete_wall_note') {
      const noteId = String(payload?.noteId || '');
      if (!noteId) return res.status(400).json({ error: 'Missing noteId' });
      const out = await supabaseServiceFetch(`/rest/v1/wall_notes?id=eq.${encodeURIComponent(noteId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_deleted: true })
      });
      if (!out.configured) return res.status(200).json({ ok: true, mode: 'local' });
      return res.status(out.ok ? 200 : out.status).json({ ok: out.ok });
    }

    if (action === 'delete_wall_snap') {
      const snapId = String(payload?.snapId || '');
      if (!snapId) return res.status(400).json({ error: 'Missing snapId' });
      const out = await supabaseServiceFetch(`/rest/v1/wall_snaps?id=eq.${encodeURIComponent(snapId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_deleted: true })
      });
      if (!out.configured) return res.status(200).json({ ok: true, mode: 'local' });
      return res.status(out.ok ? 200 : out.status).json({ ok: out.ok });
    }

    return res.status(400).json({ error: `Unknown staff action: ${action}` });
  } catch (err) {
    return res.status(500).json({ error: 'Staff action failed', message: err.message });
  }
};
