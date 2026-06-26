import { json } from './_auth';

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const body = await request.json();
  const password = body.password;

  if (!password || password !== env.NOTEBOOK_PASSWORD) {
    return json({ error: 'Invalid password' }, 401);
  }

  const token = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + 24 * 60 * 60 * 1000;

  await env.NOTEBOOK_KV.put(
    'session:' + token,
    JSON.stringify({ created_at: now, expires_at: expiresAt }),
    { expirationTtl: 86400 }
  );

  return json({ token });
}
