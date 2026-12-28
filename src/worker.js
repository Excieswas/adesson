import { onRequestGet as statusGet } from '../functions/api/status.js';
import { onRequestPost as contentPost } from '../functions/api/content.js';
import { onRequestGet as appsGet, onRequestDelete as appsDelete } from '../functions/api/applications.js';
import { onRequestPost as submitPost } from '../functions/api/submit.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/api/status' && request.method === 'GET') {
      return statusGet({ request, env, ctx });
    }

    if (pathname === '/api/content' && request.method === 'POST') {
      const cloned = request.clone();
      const res = await contentPost({ request, env, ctx });
      if (res.ok && env.CONTENT) {
        try {
          const body = await cloned.json();
          if (body && body.content && typeof body.content === 'object') {
            await env.CONTENT.put('content', JSON.stringify(body.content, null, 2) + '\n');
          }
        } catch {
          // GitHub commit already succeeded; keep its response
        }
      }
      return res;
    }

    if (pathname === '/api/applications') {
      if (request.method === 'GET') return appsGet({ request, env, ctx });
      if (request.method === 'DELETE') return appsDelete({ request, env, ctx });
      return new Response(JSON.stringify({ ok: false, error: 'Method Not Allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json; charset=utf-8' }
      });
    }

    if (pathname === '/api/submit' && request.method === 'POST') {
      return submitPost({ request, env, ctx });
    }

    if (pathname === '/content.json' && (request.method === 'GET' || request.method === 'HEAD') && env.CONTENT) {
      const stored = await env.CONTENT.get('content');
      if (stored) {
        return new Response(request.method === 'HEAD' ? null : stored, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store'
          }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
