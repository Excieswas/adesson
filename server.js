'use strict';

/**
 * ADES Medya — Yerel Yönetim & Oto Git Push Sunucusu
 * Zero-dependency (sadece Node.js dahili modüllerini kullanır).
 *
 * Kullanım:
 *   npm start   (veya: node server.js)
 *   http://localhost:3000/admin.html
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const CONTENT_FILE = path.join(PUBLIC_DIR, 'content.json');
const DATA_DIR = path.join(ROOT, 'data');
const APPS_FILE = path.join(DATA_DIR, 'applications.json');

// Basit .env yükleyici (zaten tanımlı process.env değişkenlerini ezmez)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnvFile(path.join(ROOT, '.env'));

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const ADMIN_PASS = process.env.ADMIN_PASS || process.env.ADMIN_TOKEN || 'ades2026';
const DEFAULT_AUTO_PUSH = String(process.env.AUTO_GIT_PUSH || 'true').toLowerCase() !== 'false';
const GIT_REMOTE = process.env.GIT_REMOTE || 'origin';
const GIT_BRANCH_OVERRIDE = (process.env.GIT_BRANCH || '').trim();
const CONTENT_REL = path.relative(ROOT, CONTENT_FILE).replace(/\\/g, '/');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8'
};

function sendJson(res, obj, status = 200) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': payload.length,
    'Cache-Control': 'no-store'
  });
  res.end(payload);
}

function extractToken(req, urlObj, bodyObj) {
  const auth = String(req.headers.authorization || '');
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  if (req.headers['x-admin-token']) return String(req.headers['x-admin-token']).trim();
  if (urlObj && urlObj.searchParams.get('token')) return String(urlObj.searchParams.get('token')).trim();
  if (bodyObj && typeof bodyObj.token === 'string') return bodyObj.token.trim();
  return '';
}

function isAuthorized(req, urlObj, bodyObj) {
  const token = extractToken(req, urlObj, bodyObj);
  if (!token) return false;
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(ADMIN_PASS, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readRawBody(req, limitBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(new Error('İstek gövdesi çok büyük (maks. 25 MB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// UTF-8 güvenli multipart/form-data ayrıştırıcı (sadece metin alanları için)
function parseMultipart(buffer, boundary) {
  const fields = {};
  const boundaryBuf = Buffer.from('--' + boundary);
  let pos = buffer.indexOf(boundaryBuf);
  while (pos !== -1) {
    pos += boundaryBuf.length;
    if (buffer[pos] === 45 && buffer[pos + 1] === 45) break; // --
    if (buffer[pos] === 13 && buffer[pos + 1] === 10) pos += 2; // \r\n
    const next = buffer.indexOf(boundaryBuf, pos);
    if (next === -1) break;
    const partEnd = (buffer[next - 2] === 13 && buffer[next - 1] === 10) ? next - 2 : next;
    const part = buffer.subarray(pos, partEnd);
    const sepIdx = part.indexOf(Buffer.from('\r\n\r\n'));
    if (sepIdx !== -1) {
      const headerStr = part.subarray(0, sepIdx).toString('utf8');
      const valueStr = part.subarray(sepIdx + 4).toString('utf8');
      const nameMatch = headerStr.match(/name="([^"]+)"/i);
      if (nameMatch) {
        const name = nameMatch[1];
        const fileMatch = headerStr.match(/filename="([^"]*)"/i);
        const val = fileMatch ? fileMatch[1] : valueStr;
        if (fields[name]) fields[name] += ', ' + val;
        else fields[name] = val;
      }
    }
    pos = next;
  }
  return fields;
}

function parseFormPayload(req, buffer) {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (ct.includes('application/json')) {
    return JSON.parse(buffer.toString('utf8') || '{}');
  }
  if (ct.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(buffer.toString('utf8'));
    const out = {};
    for (const [k, v] of params.entries()) {
      if (out[k]) out[k] += ', ' + v;
      else out[k] = v;
    }
    return out;
  }
  const bMatch = String(req.headers['content-type'] || '').match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (ct.includes('multipart/form-data') && bMatch) {
    return parseMultipart(buffer, bMatch[1] || bMatch[2]);
  }
  throw new Error('Desteklenmeyen Content-Type: ' + ct);
}

// --- Başvuru depolama (data/applications.json) ---
function readApps() {
  try {
    if (!fs.existsSync(APPS_FILE)) return [];
    const arr = JSON.parse(fs.readFileSync(APPS_FILE, 'utf8'));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeApps(items) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = APPS_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, APPS_FILE);
}

function writeContentAtomic(data) {
  const formatted = JSON.stringify(data, null, 2) + '\n';
  const tmp = CONTENT_FILE + '.tmp';
  fs.writeFileSync(tmp, formatted, 'utf8');
  fs.renameSync(tmp, CONTENT_FILE);
  return formatted;
}

// --- Git yardımcıları ---
function runGit(args, timeoutMs = 45000) {
  return new Promise((resolve) => {
    execFile('git', args, {
      cwd: ROOT,
      windowsHide: true,
      timeout: timeoutMs,
      maxBuffer: 2 * 1024 * 1024
    }, (error, stdout, stderr) => {
      resolve({
        ok: !error,
        code: error ? (typeof error.code === 'number' ? error.code : 1) : 0,
        stdout: String(stdout || '').trim(),
        stderr: String(stderr || '').trim(),
        error: error ? error.message : ''
      });
    });
  });
}

async function getGitStatus() {
  const inside = await runGit(['rev-parse', '--is-inside-work-tree'], 10000);
  const hasGithubApi = Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO);
  if (!inside.ok || inside.stdout !== 'true') {
    return {
      available: hasGithubApi,
      isRepo: false,
      hasRemote: false,
      remote: hasGithubApi ? process.env.GITHUB_REPO : '',
      remoteUrl: '',
      branch: GIT_BRANCH_OVERRIDE || 'main',
      hasChanges: false,
      changedFiles: [],
      ahead: 0,
      lastCommit: '',
      contentPath: CONTENT_REL,
      method: hasGithubApi ? 'github-api' : 'local-git',
      message: hasGithubApi
        ? 'Yerel git reposu yok; GITHUB_TOKEN ile GitHub API kullanılacak.'
        : 'Git reposu bulunamadı (git init ve git remote add origin gerekli).'
    };
  }

  const branchRes = await runGit(['rev-parse', '--abbrev-ref', 'HEAD'], 10000);
  const branch = GIT_BRANCH_OVERRIDE || (branchRes.ok && branchRes.stdout !== 'HEAD' ? branchRes.stdout : 'main');
  const remoteRes = await runGit(['remote', 'get-url', GIT_REMOTE], 10000);
  const statusRes = await runGit(['status', '--porcelain'], 10000);
  const logRes = await runGit(['log', '-1', '--pretty=%h %s (%cr)'], 10000);
  const aheadRes = await runGit(['rev-list', '--count', `${GIT_REMOTE}/${branch}..HEAD`], 10000);

  const changedFiles = statusRes.ok && statusRes.stdout
    ? statusRes.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
    : [];

  return {
    available: remoteRes.ok || hasGithubApi,
    isRepo: true,
    hasRemote: remoteRes.ok,
    remote: GIT_REMOTE,
    remoteUrl: remoteRes.ok ? remoteRes.stdout : '',
    branch,
    hasChanges: changedFiles.length > 0,
    changedFiles,
    ahead: aheadRes.ok ? Number(aheadRes.stdout) || 0 : 0,
    lastCommit: logRes.ok ? logRes.stdout : '',
    contentPath: CONTENT_REL,
    method: 'local-git',
    message: remoteRes.ok ? 'Git push için hazır.' : `Uzak repo (${GIT_REMOTE}) tanımlı değil.`
  };
}

let gitBusy = false;

async function commitAndPushContent(options = {}) {
  if (gitBusy) {
    return { ok: false, pushed: false, error: 'Önceki git işlemi hâlâ sürüyor, birkaç saniye bekle.' };
  }
  gitBusy = true;
  try {
    const status = await getGitStatus();
    if (!status.isRepo) {
      return {
        ok: false,
        pushed: false,
        needsInit: true,
        error: 'Bu klasör henüz bir git reposu değil. Terminalde "git init" ve "git remote add origin <repo-url>" çalıştır.'
      };
    }

    const scope = options.pushAll ? ['-A'] : ['--', CONTENT_REL];
    const addRes = await runGit(['add', ...scope], 15000);
    if (!addRes.ok) {
      return { ok: false, pushed: false, error: `git add hatası: ${addRes.stderr || addRes.error}` };
    }

    const diffRes = await runGit(['diff', '--cached', '--quiet'], 10000);
    let committed = false;
    let commitHash = '';
    const commitMsg = String(options.message || `chore(content): update ${CONTENT_REL} via admin panel`).slice(0, 140);

    if (diffRes.code === 1) {
      const cRes = await runGit(['commit', '-m', commitMsg], 20000);
      if (!cRes.ok) {
        return {
          ok: false,
          pushed: false,
          error: `git commit hatası: ${cRes.stderr || cRes.stdout || cRes.error}`
        };
      }
      committed = true;
      const hRes = await runGit(['rev-parse', '--short', 'HEAD'], 10000);
      commitHash = hRes.ok ? hRes.stdout : '';
    }

    const afterStatus = await getGitStatus();
    if (!status.hasRemote) {
      return {
        ok: false,
        committed,
        pushed: false,
        commit: commitHash,
        needsRemote: true,
        error: committed
          ? `Yerel commit alındı (${commitHash}) ancak "${GIT_REMOTE}" remote tanımlı olmadığı için push yapılmadı.`
          : `"${GIT_REMOTE}" remote tanımlı değil. "git remote add origin <repo-url>" ile bağla.`
      };
    }

    if (!committed && afterStatus.ahead === 0) {
      return {
        ok: true,
        committed: false,
        pushed: false,
        branch: status.branch,
        remote: GIT_REMOTE,
        message: 'Değişiklik yok — repo zaten güncel.'
      };
    }

    const pushRes = await runGit(['push', '-u', GIT_REMOTE, status.branch], 60000);
    if (!pushRes.ok) {
      return {
        ok: false,
        committed,
        pushed: false,
        commit: commitHash,
        branch: status.branch,
        remote: GIT_REMOTE,
        error: `git push hatası: ${pushRes.stderr || pushRes.stdout || pushRes.error}`
      };
    }

    return {
      ok: true,
      committed,
      pushed: true,
      commit: commitHash,
      branch: status.branch,
      remote: GIT_REMOTE,
      output: [pushRes.stdout, pushRes.stderr].filter(Boolean).join('\n'),
      message: committed
        ? `Commit (${commitHash}) alındı ve ${GIT_REMOTE}/${status.branch} dalına push edildi!`
        : `Bekleyen commit(ler) ${GIT_REMOTE}/${status.branch} dalına push edildi!`
    };
  } finally {
    gitBusy = false;
  }
}

async function pushViaGithubApi(formattedContent, commitMessage) {
  const ghToken = process.env.GITHUB_TOKEN;
  const ghRepo = process.env.GITHUB_REPO;
  const ghBranch = GIT_BRANCH_OVERRIDE || 'main';
  const contentPath = (process.env.GITHUB_CONTENT_PATH || process.env.CONTENT_PATH || CONTENT_REL).replace(/^\/+/, '');
  const encodedPath = contentPath.split('/').map(encodeURIComponent).join('/');
  const apiUrl = `https://api.github.com/repos/${ghRepo}/contents/${encodedPath}`;
  const ghHeaders = {
    'Authorization': `Bearer ${ghToken}`,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'ades-site-admin-local',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  let sha;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(ghBranch)}`, { headers: ghHeaders });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  } else if (getRes.status !== 404) {
    const txt = await getRes.text();
    return { ok: false, pushed: false, error: `GitHub okuma hatası (${getRes.status}): ${txt.slice(0, 200)}` };
  }

  const putBody = {
    message: commitMessage,
    content: Buffer.from(formattedContent, 'utf8').toString('base64'),
    branch: ghBranch
  };
  if (sha) putBody.sha = sha;

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: { ...ghHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify(putBody)
  });
  const putData = await putRes.json().catch(() => ({}));
  if (!putRes.ok) {
    return { ok: false, pushed: false, error: `GitHub yazma hatası (${putRes.status}): ${putData.message || 'bilinmiyor'}` };
  }
  const shortSha = putData.commit ? putData.commit.sha.slice(0, 7) : '';
  return {
    ok: true,
    committed: true,
    pushed: true,
    commit: shortSha,
    commitUrl: putData.commit ? putData.commit.html_url : '',
    branch: ghBranch,
    remote: ghRepo,
    message: `GitHub API ile ${ghRepo}@${ghBranch} reposuna gönderildi (${shortSha}).`
  };
}

// --- API yönlendirici ---
async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;

  if (pathname === '/api/status' && req.method === 'GET') {
    const git = await getGitStatus();
    const authorized = isAuthorized(req, urlObj, null);
    return sendJson(res, {
      ok: true,
      mode: 'local',
      authorized,
      authRequired: true,
      autoGitPushDefault: DEFAULT_AUTO_PUSH,
      hasKv: true,
      hasGithub: Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPO),
      hasEmail: false,
      git
    });
  }

  if (pathname === '/api/git-status' && req.method === 'GET') {
    if (!isAuthorized(req, urlObj, null)) {
      return sendJson(res, { ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
    }
    return sendJson(res, { ok: true, git: await getGitStatus() });
  }

  if (pathname === '/api/git-push' && req.method === 'POST') {
    let body = {};
    try {
      const raw = await readRawBody(req, 1024 * 1024);
      if (raw.length) body = JSON.parse(raw.toString('utf8'));
    } catch {
      return sendJson(res, { ok: false, error: 'Geçersiz JSON gövdesi' }, 400);
    }
    if (!isAuthorized(req, urlObj, body)) {
      return sendJson(res, { ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
    }
    const result = await commitAndPushContent({
      message: body.message,
      pushAll: Boolean(body.pushAll)
    });
    return sendJson(res, { ...result, git: await getGitStatus() }, result.ok ? 200 : 400);
  }

  if (pathname === '/api/content' && req.method === 'POST') {
    let body;
    try {
      const raw = await readRawBody(req);
      body = JSON.parse(raw.toString('utf8') || '{}');
    } catch (err) {
      return sendJson(res, { ok: false, error: err.message || 'Geçersiz JSON gövdesi' }, 400);
    }
    if (!isAuthorized(req, urlObj, body)) {
      return sendJson(res, { ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
    }
    if (!body || !body.content || typeof body.content !== 'object') {
      return sendJson(res, { ok: false, error: 'content alanı eksik veya geçersiz' }, 400);
    }

    let formatted;
    try {
      formatted = writeContentAtomic(body.content);
    } catch (err) {
      return sendJson(res, { ok: false, saved: false, error: `Dosya yazılamadı: ${err.message}` }, 500);
    }

    const shouldPush = typeof body.autoPush === 'boolean' ? body.autoPush : DEFAULT_AUTO_PUSH;
    if (!shouldPush) {
      return sendJson(res, {
        ok: true,
        saved: true,
        pushed: false,
        path: CONTENT_REL,
        message: `${CONTENT_REL} diske kaydedildi (oto git push kapalı).`,
        git: await getGitStatus()
      });
    }

    const authorLabel = String(body.name || 'ADES Panel').slice(0, 80);
    const commitMsg = String(body.message || `chore(content): update ${CONTENT_REL} via ${authorLabel}`).slice(0, 140);
    const gitStatus = await getGitStatus();

    let pushRes;
    if (!gitStatus.isRepo && process.env.GITHUB_TOKEN && process.env.GITHUB_REPO) {
      pushRes = await pushViaGithubApi(formatted, commitMsg);
    } else {
      pushRes = await commitAndPushContent({ message: commitMsg });
    }

    return sendJson(res, {
      ok: true,
      saved: true,
      pushed: Boolean(pushRes.pushed),
      committed: Boolean(pushRes.committed),
      commit: pushRes.commit || '',
      commitUrl: pushRes.commitUrl || '',
      branch: pushRes.branch || gitStatus.branch,
      remote: pushRes.remote || gitStatus.remote,
      path: CONTENT_REL,
      gitError: pushRes.ok ? '' : (pushRes.error || 'Git push başarısız'),
      needsInit: Boolean(pushRes.needsInit),
      needsRemote: Boolean(pushRes.needsRemote),
      message: pushRes.ok
        ? pushRes.message
        : `${CONTENT_REL} diske kaydedildi, ancak git push yapılamadı: ${pushRes.error}`,
      git: await getGitStatus()
    });
  }

  if (pathname === '/api/submit' && req.method === 'POST') {
    let parsed;
    try {
      const raw = await readRawBody(req, 2 * 1024 * 1024);
      parsed = parseFormPayload(req, raw);
    } catch (err) {
      return sendJson(res, { ok: false, error: err.message || 'Form verisi okunamadı' }, 400);
    }
    if (parsed._honey) {
      return sendJson(res, { ok: true });
    }
    const fields = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k === '_honey' || k === '_type' || k === '_subject') continue;
      fields[k] = String(v ?? '');
    }
    const record = {
      id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: String(parsed._type || 'basvuru'),
      subject: String(parsed._subject || 'ADES Medya - Yeni Form'),
      created_at: new Date().toISOString(),
      fields,
      email_status: 'pending',
      email_error: 'Yerel modda kayıt data/applications.json dosyasına saklandı.'
    };
    const items = readApps();
    items.unshift(record);
    writeApps(items);
    return sendJson(res, { ok: true, id: record.id, stored: true });
  }

  if (pathname === '/api/applications' && req.method === 'GET') {
    if (!isAuthorized(req, urlObj, null)) {
      return sendJson(res, { ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
    }
    const items = readApps().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    return sendJson(res, { ok: true, items });
  }

  if (pathname === '/api/applications' && req.method === 'DELETE') {
    if (!isAuthorized(req, urlObj, null)) {
      return sendJson(res, { ok: false, error: 'Yetkisiz erişim (şifre hatalı)' }, 401);
    }
    const id = String(urlObj.searchParams.get('id') || '').trim();
    if (!id) return sendJson(res, { ok: false, error: 'Geçersiz kayıt kimliği.' }, 400);
    const items = readApps();
    const next = items.filter((it) => it.id !== id);
    if (next.length === items.length) {
      return sendJson(res, { ok: false, error: 'Kayıt bulunamadı.' }, 404);
    }
    writeApps(next);
    return sendJson(res, { ok: true, deleted: id });
  }

  return sendJson(res, { ok: false, error: 'API uç noktası bulunamadı' }, 404);
}

// --- Statik dosya sunucusu ---
function serveStatic(req, res, urlObj) {
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const filePath = path.resolve(PUBLIC_DIR, '.' + reqPath);

  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size
    };
    if (ext === '.json' || ext === '.html') {
      headers['Cache-Control'] = 'no-store';
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    handleApi(req, res, urlObj).catch((err) => {
      console.error('[API ERROR]', err);
      sendJson(res, { ok: false, error: err.message || 'Sunucu hatası' }, 500);
    });
    return;
  }
  serveStatic(req, res, urlObj);
});

server.listen(PORT, HOST, async () => {
  const git = await getGitStatus();
  console.log(`\nADES Medya yerel sunucusu hazır:`);
  console.log(`  Site  : http://${HOST}:${PORT}/`);
  console.log(`  Admin : http://${HOST}:${PORT}/admin.html`);
  console.log(`  Git   : ${git.isRepo ? (git.hasRemote ? `${git.remote}/${git.branch} (${git.remoteUrl})` : 'Repo var, remote eksik') : 'Henüz git reposu değil'}`);
  console.log(`  Oto push varsayılan: ${DEFAULT_AUTO_PUSH ? 'AÇIK' : 'KAPALI'}\n`);
});
