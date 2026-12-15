export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/', '');
  const method = request.method;

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

  if (method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });

  // Auth Check Helper
  const checkAuth = async () => {
    const authHeader = request.headers.get('Authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'").first();
    const validPass = row ? row.value : 'admin123';
    return token === validPass;
  };

  try {
    // 1. PUBLIC: Fetch entire site data in one fast call
    if (path === 'site-data' && method === 'GET') {
      const settingsRows = await env.DB.prepare('SELECT key, value FROM settings WHERE key != "admin_password"').all();
      const settings = {};
      for (const r of settingsRows.results) settings[r.key] = r.value;

      const notices = await env.DB.prepare('SELECT * FROM notices ORDER BY id DESC').all();
      const banners = await env.DB.prepare('SELECT * FROM banners ORDER BY id DESC').all();
      const pages = await env.DB.prepare('SELECT * FROM pages').all();

      return json({
        settings,
        notices: notices.results,
        banners: banners.results,
        pages: pages.results,
      });
    }

    // 2. ADMIN LOGIN
    if (path === 'login' && method === 'POST') {
      const { password } = await request.json();
      const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'").first();
      const validPass = row ? row.value : 'admin123';
      if (password === validPass) {
        return json({ success: true, token: validPass });
      }
      return json({ success: false, error: 'गलत पासवर्ड!' }, 401);
    }

    // Protected Admin Routes Below
    if (!(await checkAuth())) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // 3. UPDATE SETTINGS
    if (path === 'settings' && method === 'POST') {
      const body = await request.json();
      const stmt = env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
      const batch = Object.entries(body)
        .filter(([k, v]) => v !== undefined && !(k === 'admin_password' && v.trim() === ''))
        .map(([k, v]) => stmt.bind(k, String(v)));
      if (batch.length > 0) await env.DB.batch(batch);
      return json({ success: true });
    }

    // 4. ADD / DELETE NOTICE
    if (path === 'notices' && method === 'POST') {
      const { category, title, link, notice_date, is_new } = await request.json();
      await env.DB.prepare(
        'INSERT INTO notices (category, title, link, notice_date, is_new) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(category || 'notice', title, link || '#', notice_date || '', is_new ? 1 : 0)
        .run();
      return json({ success: true });
    }

    if (path.startsWith('notices/') && method === 'DELETE') {
      const id = path.split('/')[1];
      await env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(id).run();
      return json({ success: true });
    }

    // 5. ADD / DELETE BANNER
    if (path === 'banners' && method === 'POST') {
      const { image_url, caption } = await request.json();
      await env.DB.prepare('INSERT INTO banners (image_url, caption) VALUES (?, ?)')
        .bind(image_url, caption || '')
        .run();
      return json({ success: true });
    }

    if (path.startsWith('banners/') && method === 'DELETE') {
      const id = path.split('/')[1];
      await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(id).run();
      return json({ success: true });
    }

    // 6. UPDATE PAGE CONTENT
    if (path === 'pages' && method === 'POST') {
      const { slug, title, content } = await request.json();
      await env.DB.prepare('INSERT OR REPLACE INTO pages (slug, title, content) VALUES (?, ?, ?)')
        .bind(slug, title, content)
        .run();
      return json({ success: true });
    }

    return json({ error: 'Route not found' }, 404);
  } catch (err) {
    return json({ error: err.message }, 500);
  }
}
