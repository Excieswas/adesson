// Cloudflare Pages Function: GET /api/status
// Returns backend mode & configuration status (never exposes secrets).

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

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const token = extractToken(request, url);
  const expected = getExpectedPass(env);
  const authorized = Boolean(token) && token === expected;
  const hasKv = Boolean(env.APPLICATIONS_KV || env.ADES_KV);
  const hasGithub = Boolean(env.GITHUB_TOKEN && env.GITHUB_REPO);

  return json({
    ok: true,
    mode: 'cloudflare',
    authorized,
    authRequired: true,
    hasKv,
    hasGithub,
    hasEmail: Boolean(env.RESEND_API_KEY),
    git: {
      available: hasGithub,
      isRepo: hasGithub,
      hasRemote: hasGithub,
      remote: env.GITHUB_REPO || '',
      branch: env.GITHUB_BRANCH || 'main',
      contentPath: env.GITHUB_CONTENT_PATH || env.CONTENT_PATH || 'public/content.json',
      method: 'github-api'
    }
  });
}
