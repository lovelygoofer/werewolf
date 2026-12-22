import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/shared/engine.js';
import { handle, memoryStore } from '../public/shared/core.js';
import { DEFAULT_RULES, ROLES } from '../public/shared/roles.js';

const R = { ...DEFAULT_RULES };
// Seats a..z hold exactly the given roles.
function game(...roles) {
  const ids = roles.map((_, i) => String.fromCharCode(97 + i)), g = E.newGame(ids, { masoi: 1, danlang: roles.length - 1 }, []);
  ids.forEach((id, i) => { g.p[id].role = roles[i]; });
  g.cards = [...new Set(roles)];
  return g;
}
function night(g, moves = {}, rules = R) {
  E.startNight(g, rules);
  while (g.step !== 'dawn') E.doStep(g, rules, g.step, moves[g.step] ?? {});
  E.dawn(g, rules);
}
const t = (...targets) => ({ targets });
const dead = g => g.order.filter(id => !g.p[id].alive).join('');

test('bite kills; guard and witch save', () => {
  let g = game('masoi', 'baove', 'phuthuy', 'danlang', 'danlang');
  night(g, { wolves: t('d') }); assert.equal(dead(g), 'd');
  g = game('masoi', 'baove', 'phuthuy', 'danlang', 'danlang');
  night(g, { guard: t('d'), wolves: t('d') }); assert.equal(dead(g), '');
  night(g, { wolves: t('d'), witch: { save: 'd', poison: 'a' } }); assert.equal(dead(g), 'a');
  assert.equal(E.checkWin(g), 'village');
});
test('guard cannot repeat unless allowed; a night off resets it', () => {
  const g = game('masoi', 'baove', 'danlang', 'danlang');
  night(g, { guard: t('c') });
  assert.throws(() => night(structuredClone(g), { guard: t('c') }));
  night(structuredClone(g), { guard: t('c') }, { ...R, guardRepeat: true });
  night(g); night(g, { guard: t('c') });
});
test('lovers die together and the hunter shoots', () => {
  const g = game('masoi', 'cupid', 'thosan', 'danlang', 'danlang', 'danlang');
  night(g, { cupid: t('c', 'd'), wolves: t('d') });
  assert.equal(dead(g), 'cd'); assert.deepEqual(g.pending, ['c']);
  E.hunterShot(g, R, 'a'); assert.equal(E.checkWin(g), 'village');
});
test('elder survives once, half-wolf turns, cursed wolf turns', () => {
  let g = game('masoi', 'gialang', 'bansoi', 'danlang', 'danlang', 'danlang');
  night(g, { wolves: t('b') }); assert.equal(dead(g), '');
  night(g, { wolves: t('c') }); assert.ok(E.isWolf(g, 'c')); assert.equal(E.teamOf(g, 'c'), 'wolf');
  night(g, { wolves: t('b') }); assert.equal(dead(g), 'b'); assert.equal(g.powersLost, false);
  g = game('soinguyen', 'danlang', 'danlang', 'danlang', 'danlang');
  night(g, { wolves: t('b'), infect: { use: true } }); assert.ok(g.p.b.turned && g.p.b.alive);
});
test('village killing the elder removes powers', () => {
  const g = game('masoi', 'gialang', 'tientri', 'danlang', 'danlang', 'danlang');
  night(g); E.vote(g, R, 'b'); assert.ok(g.powersLost);
  E.startNight(g, R); E.doStep(g, R, 'wolves', {});
  assert.equal(E.stepActive(g, E.allSteps(g).find(s => s.id === 'seer')), false);
});
test('wolf cub death gives two bites, for one night', () => {
  const g = game('masoi', 'soicon', ...Array(7).fill('danlang'));
  night(g); E.vote(g, R, 'b');
  night(g, { wolves: t('c', 'd') }); assert.equal(dead(g), 'bcd');
  assert.throws(() => night(g, { wolves: t('e', 'f') }));
});
test('idiot is spared once; tanner wins by vote', () => {
  let g = game('masoi', 'thangngoc', 'danlang', 'danlang', 'danlang');
  night(g); E.vote(g, R, 'b'); assert.ok(g.p.b.alive && g.p.b.noVote);
  night(g); E.vote(g, R, 'b'); assert.ok(!g.p.b.alive);
  g = game('masoi', 'chandoi', 'danlang', 'danlang', 'danlang');
  night(g); E.vote(g, R, 'b'); assert.equal(E.checkWin(g), 'chandoi');
});
test('piper, white wolf, lovers and parity wins', () => {
  let g = game('masoi', 'thoisao', 'danlang', 'danlang');
  night(g, { piper: t('a', 'c') }); assert.equal(E.checkWin(g), null);
  night(g, { piper: t('d') }); assert.equal(E.checkWin(g), 'thoisao');
  g = game('masoi', 'soitrang', 'danlang'); night(g, { wolves: t('c') }); assert.equal(E.checkWin(g), null);
  night(g, { white: t('a') }); assert.equal(E.checkWin(g), 'soitrang');
  g = game('masoi', 'danlang', 'cupid'); night(g, { cupid: t('a', 'b'), wolves: t('c') }); assert.equal(E.checkWin(g), 'lovers');
  g = game('masoi', 'danlang', 'danlang'); night(g, { wolves: t('c') }); assert.equal(E.checkWin(g), 'wolf');
});
test('fox loses its power, thief must take a wolf', () => {
  const g = game('masoi', 'danlang', 'danlang', 'cao', 'danlang', 'danlang');
  night(g, { fox: t('d') }); assert.ok(g.foxLost);
  const h = game('ketrom', 'danlang', 'masoi', 'danlang'); h.center = ['masoi', 'soicon'];
  E.startNight(h, R); assert.throws(() => E.doStep(h, R, 'thief', { take: null }), /thiefMust/);
  E.doStep(h, R, 'thief', { take: 1 }); assert.equal(h.p.a.role, 'soicon');
});
test('suggested decks always fit', () => {
  for (let n = 3; n <= 40; n++) for (const s of ['classic', 'wild']) assert.equal(E.deckProblem(E.suggestDeck(n, s), [], n), null, `${n} ${s}`);
});
test('the thief is always dealt to a player', () => {
  for (let i = 0; i < 200; i++) { const g = E.newGame(['a', 'b', 'c'], { ketrom: 1, masoi: 2, danlang: 2 }, []); assert.ok(Object.values(g.p).some(x => x.role === 'ketrom')); assert.equal(g.center.length, 2); }
});

async function room(n) {
  const s = memoryStore(), h = await handle(s, { op: 'create' }), host = b => handle(s, { op: 'act', code: h.code, token: h.token, ...b });
  await host({ a: 'size', n }); await host({ a: 'deck', deck: E.suggestDeck(n) });
  const ps = await Promise.all(Array.from({ length: n }, (_, i) => handle(s, { op: 'join', code: h.code, name: `P${i}` })));
  return { s, h, host, ps, see: p => handle(s, { op: 'state', code: h.code, token: p.token }) };
}
test('everyone can join at the same moment, and nobody sees another card', async () => {
  const { s, h, host, ps, see } = await room(12);
  const dealt = await host({ a: 'deal' });
  assert.equal(new Set(dealt.players.map(p => p.id)).size, 12);
  for (const p of ps) {
    const v = await see(p), raw = JSON.stringify(v);
    assert.equal(v.card.role, dealt.game.p[v.me.id].role);
    assert.ok(!v.game && v.players.every(x => !('role' in x)));
    assert.ok(!raw.includes(h.token) && ps.every(q => !raw.includes(q.token)));
  }
  assert.ok(!('card' in await (await host({ a: 'night' }), see(ps[0]))));
  await assert.rejects(handle(s, { op: 'act', a: 'night', code: h.code, token: ps[0].token }), /notHost/);
});
test('names are unique, rejoin needs permission, undo restores', async () => {
  const { s, h, host, ps, see } = await room(5), id = (await see(ps[0])).me.id;
  await assert.rejects(handle(s, { op: 'join', code: h.code, name: 'p0' }), /nameTaken/);
  await host({ a: 'open', id });
  const again = await handle(s, { op: 'join', code: h.code, name: 'P0' });
  assert.equal(again.me.id, id); await assert.rejects(see(ps[0]), /noAccess/);
  await host({ a: 'deal' }); const a = await host({ a: 'night' }), b = await host({ a: 'step', step: a.game.step, data: {} });
  assert.notEqual(a.game.step, b.game.step);
  const c = await host({ a: 'undo' }); assert.deepEqual(c.game, a.game); assert.equal(c.undo, 1);
});
test('every card has both languages', () => { for (const r of Object.values(ROLES)) assert.ok(r.vi[1] && r.en[1]); });
