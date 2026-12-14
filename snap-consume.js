const { supabaseServiceFetch } = require('./_auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const snapId = String(req.body?.snapId || '').trim();
  const viewerTable = String(req.body?.viewerTable || '04').trim().slice(0, 10);
  if (!snapId) {
    return res.status(400).json({ error: 'Missing snapId' });
  }

  const getRes = await supabaseServiceFetch(`/rest/v1/wall_snaps?id=eq.${encodeURIComponent(snapId)}&select=*`, {
    method: 'GET'
  });

  if (!getRes.configured) {
    return res.status(200).json({ ok: true, mode: 'local', consumed: true });
  }

  const row = Array.isArray(getRes.data) ? getRes.data[0] : null;
  if (!row) {
    return res.status(404).json({ error: 'Snap already vanished.' });
  }

  const viewedBy = Array.isArray(row.viewed_by) ? row.viewed_by : [];
  if (!viewedBy.includes(viewerTable)) {
    viewedBy.push(viewerTable);
  }

  await supabaseServiceFetch(`/rest/v1/wall_snaps?id=eq.${encodeURIComponent(snapId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ viewed_by: viewedBy })
  });

  return res.status(200).json({ ok: true, consumed: true, viewedBy });
};
