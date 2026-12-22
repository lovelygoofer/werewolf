// One check per risk from the security audit that applies to this site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { handle, memoryStore } from '../public/shared/core.js';
import { serve, LIMITS } from '../api/room.js';

async function table(names = ['Eve', 'Bob', 'Hoa']) {
  const s = memoryStore(), h = await handle(s, { op: 'create' });
  const host = b => handle(s, { op: 'act', code: h.code, token: h.token, ...b });
  await host({ a: 'size', n: 5 });
  const ps = []; for (const name of names) ps.push(await handle(s, { op: 'join', code: h.code, name }));
  return { s, h, host, ps, join: (name, more) => handle(s, { op: 'join', code: h.code, name, ...more }) };
}
const deck = { masoi: 1, danlang: 3 };
const post = (s, body, ip = '1.2.3.4') => serve(new Request('http://x', { method: 'POST', headers: { 'x-forwarded-for': ip }, body: JSON.stringify(body) }), s);

test('admin actions: refused for players, strangers and other rooms’ moderators', async () => {
  const { s, h, ps } = await table(), other = await handle(s, { op: 'create' });
  for (const a of ['undo', 'close', 'deal', 'night', 'step', 'dawn', 'vote', 'role', 'alive', 'kick', 'open', 'rule', 'deck', 'end', 'lobby'])
    for (const token of [ps[0].token, other.token, '0'.repeat(32), '', null])
      await assert.rejects(handle(s, { op: 'act', a, code: h.code, token }), /notHost|noAccess/, a);
});
test('IDOR: a phoneless seat cannot be claimed without permission', async () => {
  const { host, join } = await table();
  await host({ a: 'add', name: 'Bà Tư' }); await assert.rejects(join('bà tư'), /nameTaken/);
  await host({ a: 'deck', deck }); const g = await host({ a: 'deal' });
  await assert.rejects(join('Bà Tư'), /nameTaken/);
  const id = g.players.find(p => p.name === 'Bà Tư').id;
  await host({ a: 'open', id }); assert.equal((await join('Bà Tư')).me.id, id);
  await assert.rejects(join('Bà Tư'), /nameTaken/, 'permission works once');
});
test('IDOR: ids outside the game are refused and never reach shared objects', async () => {
  const { host } = await table(['A', 'B', 'C', 'D']);
  await host({ a: 'deck', deck }); await host({ a: 'deal' });
  for (const id of ['__proto__', 'constructor', 'toString', 'nobody', 5, {}, undefined])
    for (const b of [{ a: 'role', role: 'masoi' }, { a: 'alive', on: true }, { a: 'mayor' }]) await assert.rejects(host({ ...b, id }), /bad/);
  await host({ a: 'night' });
  await host({ a: 'step', step: 'wolves', data: {} });
  await assert.rejects(host({ a: 'dawn', deaths: ['__proto__'] }), /bad/);
  await host({ a: 'dawn' }); await assert.rejects(host({ a: 'vote', id: 'constructor' }), /bad/);
  assert.deepEqual(['role', 'alive', 'turned', 'cause'].filter(k => k in {} || k in Object), []);
});
test('signup: extra fields give no role, id or moderator rights', async () => {
  const { s, h, join } = await table(), v = await join('Mal', { host: true, role: 'masoi', id: 'x', token: h.token, open: true });
  assert.ok(!v.host && v.me.id !== 'x' && v.token !== h.token);
  await assert.rejects(handle(s, { op: 'act', a: 'deal', code: h.code, token: v.token }), /notHost/);
});
test('quantities: negative, fractional, text and huge numbers are refused', async () => {
  const { host } = await table();
  for (const n of [-1, 1.5, '2', 1e9, null, NaN]) {
    await assert.rejects(host({ a: 'deck', deck: { danlang: n } }), /bad/); await assert.rejects(host({ a: 'size', n }), /bad/);
  }
  await assert.rejects(host({ a: 'deck', deck: { masoi: 1, tientri: 2 } }), /bad/);
});
test('rate limits: guessing rooms and creating them both stop, per network', async () => {
  const s = memoryStore();
  for (const [op, [max]] of Object.entries(LIMITS)) {
    const body = { op, code: 'QQQQ', name: 'x' };
    for (let i = 0; i < max; i++) assert.notEqual((await post(s, body)).status, 429);
    const r = await post(s, body); assert.equal(r.status, 429); assert.equal((await r.json()).error, 'slow');
    assert.notEqual((await post(s, body, '5.6.7.8')).status, 429);
  }
  await post(s, { op: 'join', code: 'QQQQ', name: 'x' }, '2001:db8:1:2::1');
  for (let i = 0; i < LIMITS.join[0]; i++) await post(s, { op: 'join', code: 'QQQQ', name: 'x' }, `2001:db8:1:2::${i + 2}`);
  assert.equal((await post(s, { op: 'join', code: 'QQQQ', name: 'x' }, '2001:db8:1:2::ffff')).status, 429, 'one IPv6 network');
});
test('room codes cannot be tested through the state call', async () => {
  const { s, h } = await table();
  for (const code of [h.code, h.code === 'QQQQ' ? 'WWWW' : 'QQQQ']) await assert.rejects(handle(s, { op: 'state', code, token: '0'.repeat(32) }), /noAccess/);
});
test('odd request bodies are refused without a server error', async () => {
  const s = memoryStore();
  for (const b of [null, 1, 'x', [], {}, { op: '__proto__' }, { op: 'join', code: { $gt: '' }, name: 'x' }, { op: 'state', code: "A'; DROP", token: [] }]) assert.equal((await post(s, b, '9.9.9.9')).status, 400, JSON.stringify(b));
});
test('no keys in anything the browser downloads', async () => {
  const dir = new URL('../public/', import.meta.url);
  for (const f of (await readdir(dir, { recursive: true, withFileTypes: true })).filter(f => f.isFile())) {
    assert.ok(!/^\.|\.env|\.pem$/.test(f.name), f.name);
    assert.doesNotMatch(await readFile(`${f.parentPath}/${f.name}`, 'utf8'), /process\.env|REST_API_TOKEN|REST_TOKEN|upstash\.io|sk-[A-Za-z0-9]{16}/, f.name);
  }
});
