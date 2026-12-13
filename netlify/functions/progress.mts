import type { Config } from '@netlify/functions';
import { getDbStore } from './ca-shared.mjs';
import { extractBearerOrCookieToken, verifySessionToken } from './auth-crypto.mjs';

export default async (req: Request) => {
  const url = new URL(req.url);
  const claims = verifySessionToken(extractBearerOrCookieToken(req));
  const rawKey = claims?.sub || url.searchParams.get('userKey') || 'default-aspirant';
  const userKey = rawKey.replace(/[^a-zA-Z0-9_-]/g, '');
  const store = getDbStore();
  const blobKey = `progress:${userKey}`;

  if (req.method === 'GET') {
    const data = await store.get(blobKey, { type: 'json', consistency: 'strong' }).catch(() => null);
    return Response.json({ ok: true, userKey, state: data?.state || null, updatedAt: data?.updatedAt || null });
  }

  if (req.method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const updatedAt = new Date().toISOString();
    await store.setJSON(blobKey, { state: body.state || {}, updatedAt });
    return Response.json({ ok: true, userKey, savedAt: updatedAt });
  }

  return new Response('Method not allowed', { status: 405 });
};

export const config: Config = {
  path: '/api/progress',
  method: ['GET', 'POST'],
};
