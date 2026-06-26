import { checkAuth, json } from '../_auth';

export async function onRequest(context) {
  const { request, env, params } = context;
  const session = await checkAuth(request, env);
  if (!session) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const noteId = params.id;
  const noteStr = await env.NOTEBOOK_KV.get('note:' + noteId);

  if (!noteStr) {
    return json({ error: 'Note not found' }, 404);
  }

  const note = JSON.parse(noteStr);

  if (request.method === 'GET') {
    return json(note);
  }

  if (request.method === 'PUT') {
    const body = await request.json();
    note.title = body.title !== undefined ? body.title : note.title;
    note.content = body.content !== undefined ? body.content : note.content;
    note.updated_at = new Date().toISOString();

    await env.NOTEBOOK_KV.put('note:' + noteId, JSON.stringify(note));
    return json(note);
  }

  if (request.method === 'DELETE') {
    const indexStr = await env.NOTEBOOK_KV.get('notes:index');
    let ids = indexStr ? JSON.parse(indexStr) : [];
    ids = ids.filter(function (id) { return id !== noteId; });

    await env.NOTEBOOK_KV.put('notes:index', JSON.stringify(ids));
    await env.NOTEBOOK_KV.delete('note:' + noteId);
    return json({ success: true });
  }

  return new Response('Method not allowed', { status: 405 });
}
