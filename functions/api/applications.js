// Cloudflare Pages Function: GET & DELETE /api/applications
// Lists or deletes saved submissions from KV.

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function getExpectedPass(env) {
  return env.ADMIN_PASS || env.ADMIN_TOKEN || 'ades2026';
}

function extractToken(request, url) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return (
    request.headers.get('x-admin-token') ||
    url.searchParams.get('token') ||
    ''
  ).trim();
}

function getKv(env) {
  return env.APPLICATIONS_KV || env.ADES_KV || null;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (extractToken(request, url) !== getExpectedPass(env)) {
    return json({ ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
  }

  const kv = getKv(env);
  if (!kv) {
    return json({
      ok: false,
      error: 'Cloudflare KV bağlanmamış. Dashboard → Pages → Settings → Functions → KV bindings alanına APPLICATIONS_KV ekle.'
    }, 500);
  }

  const listed = await kv.list({ prefix: 'app_', limit: 200 });
  const items = [];
  for (const k of listed.keys || []) {
    const raw = await kv.get(k.name);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      items.push({ ...parsed, id: parsed.id || k.name });
    } catch {
      // skip corrupt record
    }
  }
  items.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  return json({ ok: true, items });
}

export async function onRequestDelete({ request, env }) {
  const url = new URL(request.url);
  if (extractToken(request, url) !== getExpectedPass(env)) {
    return json({ ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
  }

  const kv = getKv(env);
  if (!kv) {
    return json({ ok: false, error: 'KV bağlanmamış.' }, 500);
  }

  const id = (url.searchParams.get('id') || '').trim();
  if (!id || !id.startsWith('app_')) {
    return json({ ok: false, error: 'Geçersiz kayıt kimliği.' }, 400);
  }

  await kv.delete(id);
  return json({ ok: true, deleted: id });
}
