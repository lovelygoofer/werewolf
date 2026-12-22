import { handle, GameError } from '../public/shared/core.js';
import { redisStore } from './_store.js';

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const store = url && token ? redisStore(url, token) : null;

export const reply = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export async function serve(request, db) {
  if (!db) return reply(503, { error: 'noStorage' });
  try {
    const text = await request.text();
    if (text.length > 20000) return reply(413, { error: 'bad' });
    let body;
    try { body = JSON.parse(text); } catch { return reply(400, { error: 'bad' }); }
    return reply(200, await handle(db, body));
  } catch (e) {
    if (e instanceof GameError) return reply(400, { error: e.code });
    console.error(e);
    return reply(500, { error: 'server' });
  }
}
export const POST = request => serve(request, store);
