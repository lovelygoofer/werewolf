// Upstash Redis over its REST API. Rooms delete themselves 12 hours after the last change.
const TTL = 12 * 3600;
const COMMIT = `
local cur = redis.call('GET', KEYS[1])
if not cur then return 0 end
if tonumber(cjson.decode(cur).v) ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
if ARGV[4] == 'clear' then redis.call('DEL', KEYS[2]) end
if ARGV[4] == 'pop' then redis.call('LPOP', KEYS[2]) end
if ARGV[4] == 'push' then
  redis.call('LPUSH', KEYS[2], ARGV[5])
  redis.call('LTRIM', KEYS[2], 0, 39)
  redis.call('EXPIRE', KEYS[2], ARGV[3])
end
return 1`;

// Counts one attempt; the count disappears when its time window ends.
const HIT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return n`;

export function redisStore(url, token) {
  async function run(...cmd) {
    const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
    const out = await res.json();
    if (!res.ok || out.error) throw new Error(`Redis: ${out.error ?? res.status}`);
    return out.result;
  }
  const key = c => `masoi:${c}`, hkey = c => `masoi:${c}:undo`;
  return {
    async get(c) { const s = await run('GET', key(c)); return s ? JSON.parse(s) : null; },
    async create(c, r) { return await run('SET', key(c), JSON.stringify(r), 'NX', 'EX', TTL) === 'OK'; },
    async commit(c, v, r, h) {
      const op = h.clear ? 'clear' : h.pop ? 'pop' : h.push ? 'push' : 'none';
      return await run('EVAL', COMMIT, 2, key(c), hkey(c), String(v), JSON.stringify(r), TTL, op, h.push ?? '') === 1;
    },
    async lastHistory(c) { return run('LINDEX', hkey(c), 0); },
    async hit(k, seconds) { return Number(await run('EVAL', HIT, 1, `masoi:limit:${k}`, seconds)); },
    async remove(c) { await run('DEL', key(c), hkey(c)); },
  };
}
