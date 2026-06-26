import { checkAuth, json } from './_auth';

export async function onRequest(context) {
  const { request, env } = context;
  const session = await checkAuth(request, env);
  if (!session) {
    return json({ error: 'Unauthorized' }, 401);
  }

  if (request.method === 'GET') {
    const indexStr = await env.NOTEBOOK_KV.get('notes:index');
    const ids = indexStr ? JSON.parse(indexStr) : [];

    const notes = [];
    for (const id of ids) {
      const noteStr = await env.NOTEBOOK_KV.get('note:' + id);
      if (noteStr) {
        notes.push(JSON.parse(noteStr));
      }
    }

    notes.sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });

    return json(notes);
  }

  if (request.method === 'POST') {
    const body = await request.json();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const note = {
      id: id,
      title: body.title || '',
      content: body.content || '',
      created_at: now,
      updated_at: now
    };

    const indexStr = await env.NOTEBOOK_KV.get('notes:index');
    const ids = indexStr ? JSON.parse(indexStr) : [];
    ids.unshift(id);

    await env.NOTEBOOK_KV.put('notes:index', JSON.stringify(ids));
    await env.NOTEBOOK_KV.put('note:' + id, JSON.stringify(note));

    return json(note, 201);
  }

  return new Response('Method not allowed', { status: 405 });
}
