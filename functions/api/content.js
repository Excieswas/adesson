// Cloudflare Pages Function: POST /api/content
// Commits content.json directly to GitHub via the Contents API,
// triggering Cloudflare Pages auto-deployment.

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function getExpectedPass(env) {
  return env.ADMIN_PASS || env.ADMIN_TOKEN || 'ades2026';
}

function extractToken(request, body) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return (
    request.headers.get('x-admin-token') ||
    (body && typeof body.token === 'string' ? body.token : '') ||
    ''
  ).trim();
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Geçersiz JSON gövdesi' }, 400);
  }

  const token = extractToken(request, body);
  if (token !== getExpectedPass(env)) {
    return json({ ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
  }

  if (!body || !body.content || typeof body.content !== 'object') {
    return json({ ok: false, error: 'content alanı eksik veya geçersiz' }, 400);
  }

  const ghToken = env.GITHUB_TOKEN;
  const ghRepo = env.GITHUB_REPO; // owner/repo
  const ghBranch = env.GITHUB_BRANCH || 'main';
  const contentPath = (env.GITHUB_CONTENT_PATH || env.CONTENT_PATH || 'public/content.json').replace(/^\/+/, '');

  if (!ghToken || !ghRepo) {
    return json({
      ok: false,
      error: 'Cloudflare env değişkenleri eksik: GITHUB_TOKEN ve GITHUB_REPO tanımlı olmalı.'
    }, 500);
  }

  const encodedPath = contentPath.split('/').map(encodeURIComponent).join('/');
  const apiUrl = `https://api.github.com/repos/${ghRepo}/contents/${encodedPath}`;
  const ghHeaders = {
    'Authorization': `Bearer ${ghToken}`,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'ades-site-admin',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  // Get current file SHA (required when updating an existing file)
  let sha;
  try {
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(ghBranch)}`, { headers: ghHeaders });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      const errText = await getRes.text();
      return json({ ok: false, error: `GitHub okuma hatası (${getRes.status}): ${errText.slice(0, 200)}` }, 502);
    }
  } catch (err) {
    return json({ ok: false, error: `GitHub bağlantı hatası: ${err.message}` }, 502);
  }

  const formatted = JSON.stringify(body.content, null, 2) + '\n';
  const authorLabel = (body.name || 'ADES Panel').toString().slice(0, 80);
  const commitMessage = (body.message || `chore(content): update content.json via ${authorLabel}`).toString().slice(0, 140);

  const putBody = {
    message: commitMessage,
    content: utf8ToBase64(formatted),
    branch: ghBranch
  };
  if (sha) putBody.sha = sha;

  try {
    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: { ...ghHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify(putBody)
    });
    const putData = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      return json({
        ok: false,
        error: `GitHub yazma hatası (${putRes.status}): ${putData.message || 'bilinmiyor'}`
      }, 502);
    }
    return json({
      ok: true,
      saved: true,
      pushed: true,
      commit: putData.commit ? putData.commit.sha.slice(0, 7) : '',
      commitUrl: putData.commit ? putData.commit.html_url : '',
      branch: ghBranch,
      path: contentPath,
      message: 'GitHub\'a gönderildi ve Cloudflare yayını tetiklendi.'
    });
  } catch (err) {
    return json({ ok: false, error: `GitHub gönderim hatası: ${err.message}` }, 502);
  }
}
