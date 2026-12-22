import { createHash } from 'node:crypto';
import { handle, GameError } from '../public/shared/core.js';
import { redisStore } from './_store.js';

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const store = url && token ? redisStore(url, token) : null;

export const reply = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

// Attempts allowed per network: [how many, in how many seconds].
// Friends on one Wi-Fi share an address, so joining must allow a full table and retries.
export const LIMITS = { join: [120, 600], create: [20, 3600] };

// Vercel overwrites x-forwarded-for itself, so visitors cannot fake it there. An IPv6 home owns a whole /64.
function network(request) {
  const ip = (request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
  const part = ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip;
  return createHash('sha256').update(part).digest('hex').slice(0, 24);
}

export async function serve(request, db) {
  if (!db) return reply(503, { error: 'noStorage' });
  try {
    const text = await request.text();
    if (text.length > 20000) return reply(413, { error: 'bad' });
    let body;
    try { body = JSON.parse(text); } catch { return reply(400, { error: 'bad' }); }
    const limit = Object.hasOwn(LIMITS, body?.op ?? '') && LIMITS[body.op];
    if (limit && await db.hit(`${body.op}:${network(request)}`, limit[1]) > limit[0]) return reply(429, { error: 'slow' });
    return reply(200, await handle(db, body));
  } catch (e) {
    if (e instanceof GameError) return reply(400, { error: e.code });
    console.error(e);
    return reply(500, { error: 'server' });
  }
}
export const POST = request => serve(request, store);
