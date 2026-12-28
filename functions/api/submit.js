// Cloudflare Pages Function: POST /api/submit
// Stores reservation / team application forms in KV (if bound)
// and optionally sends email via Resend (if RESEND_API_KEY is configured).

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function getKv(env) {
  return env.APPLICATIONS_KV || env.ADES_KV || null;
}

async function parseSubmission(request) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  const fields = {};
  let type = 'basvuru';
  let subject = 'ADES Medya - Yeni Form';
  let honey = '';

  if (ct.includes('application/json')) {
    const obj = await request.json();
    for (const [k, v] of Object.entries(obj || {})) {
      if (k === '_honey') honey = String(v || '');
      else if (k === '_type') type = String(v || type);
      else if (k === '_subject') subject = String(v || subject);
      else fields[k] = String(v ?? '');
    }
  } else {
    const form = await request.formData();
    for (const [k, v] of form.entries()) {
      const val = typeof v === 'string' ? v : (v && v.name) || '';
      if (k === '_honey') honey = val;
      else if (k === '_type') type = val || type;
      else if (k === '_subject') subject = val || subject;
      else if (fields[k]) fields[k] += ', ' + val;
      else fields[k] = val;
    }
  }

  return { type, subject, honey, fields };
}

async function trySendEmail(env, record) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    return { status: 'pending', error: '' };
  }
  const from = env.FROM_EMAIL || 'ADES Medya <onboarding@resend.dev>';
  const text = Object.entries(record.fields)
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from,
        to: [env.NOTIFY_EMAIL],
        subject: record.subject,
        text
      })
    });
    if (res.ok) return { status: 'delivered', error: '' };
    const errText = await res.text();
    return { status: 'failed', error: `Resend (${res.status}): ${errText.slice(0, 180)}` };
  } catch (err) {
    return { status: 'failed', error: err.message };
  }
}

export async function onRequestPost({ request, env }) {
  let parsed;
  try {
    parsed = await parseSubmission(request);
  } catch {
    return json({ ok: false, error: 'Form verisi okunamadı' }, 400);
  }

  // Honeypot spam trap: pretend success silently
  if (parsed.honey) {
    return json({ ok: true });
  }

  const now = new Date().toISOString();
  const id = `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record = {
    id,
    type: parsed.type,
    subject: parsed.subject,
    created_at: now,
    fields: parsed.fields,
    email_status: 'pending',
    email_error: ''
  };

  const mailResult = await trySendEmail(env, record);
  record.email_status = mailResult.status;
  record.email_error = mailResult.error;

  const kv = getKv(env);
  if (kv) {
    await kv.put(id, JSON.stringify(record));
  } else if (!env.RESEND_API_KEY) {
    return json({
      ok: false,
      error: 'KV deposu (APPLICATIONS_KV) ve e-posta servisi (RESEND_API_KEY) henüz yapılandırılmamış.'
    }, 500);
  }

  return json({ ok: true, id, stored: Boolean(kv), email_status: record.email_status });
}
