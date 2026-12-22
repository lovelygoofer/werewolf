// The room server: who may do what, and what each device is allowed to see.
// `store` is Redis on Vercel, or memory in local development and the preview.
import { DEFAULT_RULES, ROLES } from './roles.js';
import * as E from './engine.js';
const { need, GameError } = E;

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const newId = () => 'p' + newToken().slice(0, 8);
const clean = (s, max) => String(s ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, max).trim();
const sameName = (a, b) => a.toLocaleLowerCase('vi') === b.toLocaleLowerCase('vi');
const freeName = (room, name, except) => need(!room.players.some(p => p.id !== except && sameName(p.name, name)), 'nameTaken');
const MAX_PLAYERS = 40;

async function change(store, code, fn) {
  for (let i = 0; i < 25; i++) {
    const room = await store.get(code);
    need(room, 'noRoom');
    const v = room.v, hist = {};
    const out = await fn(room, hist);
    if (out === false) return { room };
    room.v = v + 1;
    if (await store.commit(code, v, room, hist)) return { room, out };
    await new Promise(r => setTimeout(r, 15 + Math.random() * 40 * (i + 1)));
  }
  throw new GameError('busy');
}

export async function handle(store, body) {
  try { return await route(store, body); } catch (e) {
    // To a device without a valid token, a missing room and a real one look the same.
    if (e instanceof GameError && e.code === 'noRoom' && body?.op !== 'join') throw new GameError('noAccess');
    throw e;
  }
}
async function route(store, body) {
  need(body && typeof body === 'object');
  const code = String(body.code ?? '').toUpperCase();
  if (body.op === 'create') return create(store);
  need(/^[A-Z]{4}$/.test(code), 'noRoom');
  const token = String(body.token ?? '');
  if (body.op !== 'join') need(/^[0-9a-f]{32}$/.test(token), 'noAccess'); // refuse junk before reading the database

  if (body.op === 'state') {
    const room = await store.get(code);
    need(room, 'noRoom');
    if (body.since === room.v) { who(room, token); return { same: true, now: Date.now() }; }
    return view(room, token);
  }
  if (body.op === 'join') return join(store, code, body.name);
  if (body.op === 'seen') {
    const { room } = await change(store, code, r => {
      const me = who(r, token);
      if (me === 'host' || !r.game?.p[me.id] || r.game.p[me.id].seen) return false;
      r.game.p[me.id].seen = true;
    });
    return view(room, token);
  }
  if (body.op === 'leave') {
    await change(store, code, r => {
      const me = who(r, token);
      need(me !== 'host' && !r.game?.p[me.id], 'inGame');
      r.players = r.players.filter(p => p.id !== me.id);
    });
    return { left: true };
  }
  if (body.op === 'act') {
    if (body.a === 'undo') return undo(store, code, token);
    if (body.a === 'close') {
      const room = await store.get(code);
      need(room, 'noRoom'); need(who(room, token) === 'host', 'notHost');
      await store.remove(code);
      return { closed: true };
    }
    const { room } = await change(store, code, (r, hist) => {
      need(who(r, token) === 'host', 'notHost');
      const before = r.game && JSON.stringify({ phase: r.phase, game: r.game, timer: r.timer });
      hostAct(r, body);
      if (GAME_ACTS.has(body.a)) { hist.push = before; r.undo = Math.min((r.undo ?? 0) + 1, 40); }
      if (body.a === 'deal' || body.a === 'lobby') { hist.clear = true; r.undo = 0; }
    });
    return view(room, token);
  }
  throw new GameError('bad');
}

async function create(store) {
  for (let i = 0; i < 20; i++) {
    const code = Array.from({ length: 4 }, () => LETTERS[E.randomInt(LETTERS.length)]).join('');
    const room = { v: 1, code, host: newToken(), players: [], size: 9, deck: E.suggestDeck(9), custom: [], rules: { ...DEFAULT_RULES }, phase: 'lobby', game: null, timer: null, undo: 0 };
    if (await store.create(code, room)) return { token: room.host, ...view(room, room.host) };
  }
  throw new GameError('busy');
}

async function join(store, code, rawName) {
  const name = clean(rawName, 20);
  need(name, 'noName');
  const token = newToken();
  const { room } = await change(store, code, r => {
    const old = r.players.find(p => sameName(p.name, name));
    if (old) {
      // A taken name can only be claimed after the moderator allows it, even if that player has no phone:
      // names are public, so anyone could otherwise claim the seat and read its card.
      need(old.open, 'nameTaken');
      old.token = token; old.open = false;
      return;
    }
    need(r.players.length < (r.game ? MAX_PLAYERS : r.size), 'full');
    r.players.push({ id: newId(), token, name });
  });
  return { token, ...view(room, token) };
}

function who(room, token) {
  need(token.length === 32, 'noAccess');
  if (token === room.host) return 'host';
  const me = room.players.find(p => p.token === token);
  need(me, 'noAccess');
  return me;
}

async function undo(store, code, token) {
  const { room } = await change(store, code, async (r, hist) => {
    need(who(r, token) === 'host', 'notHost');
    const last = r.undo > 0 && await store.lastHistory(code);
    need(last, 'noUndo');
    Object.assign(r, JSON.parse(last));
    r.undo--; hist.pop = true;
  });
  return view(room, token);
}

const GAME_ACTS = new Set(['night', 'step', 'dawn', 'vote', 'hunter', 'alive', 'role', 'mayor', 'end', 'resume']);

function hostAct(r, b) {
  const g = r.game, inLobby = () => need(r.phase === 'lobby', 'inGame'), player = () => { const p = r.players.find(x => x.id === b.id); need(p); return p; };
  const day = () => need(r.phase === 'day' && g, 'stale');
  switch (b.a) {
    case 'size': inLobby(); need(Number.isInteger(b.n) && b.n >= 3 && b.n <= MAX_PLAYERS && b.n >= r.players.length); r.size = b.n; break;
    case 'deck': {
      inLobby(); need(b.deck && typeof b.deck === 'object');
      const d = {};
      for (const [id, c] of Object.entries(b.deck)) {
        const i = E.roleInfo(id, r.custom);
        need(i && Number.isInteger(c) && c >= 0 && c <= (i.max ?? MAX_PLAYERS));
        if (c) d[id] = c;
      }
      r.deck = d; break;
    }
    case 'custom': {
      inLobby();
      const c = b.card ?? {}, name = clean(c.name, 24), desc = clean(c.desc, 260);
      need(name, 'noName'); need(['village', 'wolf', 'third'].includes(c.team)); need(['none', 'first', 'every', 'wolves'].includes(c.wake));
      const old = c.id && r.custom.find(x => x.id === c.id);
      if (old) Object.assign(old, { name, desc, team: c.team, wake: c.wake });
      else {
        need(r.custom.length < 20, 'full');
        const id = 'c' + newId(); r.custom.push({ id, name, desc, team: c.team, wake: c.wake }); r.deck[id] = 1;
      }
      break;
    }
    case 'uncustom': inLobby(); r.custom = r.custom.filter(c => c.id !== b.id); delete r.deck[b.id]; break;
    case 'rule': need(Object.hasOwn(DEFAULT_RULES, b.key) && typeof b.on === 'boolean'); r.rules[b.key] = b.on; break;
    case 'add': {
      inLobby(); const name = clean(b.name, 20); need(name, 'noName'); freeName(r, name);
      need(r.players.length < r.size, 'full');
      r.players.push({ id: newId(), token: null, name }); break;
    }
    case 'kick': { const p = player(); need(!g?.p[p.id], 'inGame'); r.players = r.players.filter(x => x !== p); break; }
    case 'rename': { const p = player(), name = clean(b.name, 20); need(name, 'noName'); freeName(r, name, p.id); p.name = name; break; }
    case 'open': player().open = true; break;
    case 'move': {
      inLobby(); const i = r.players.indexOf(player()), j = i + (b.by > 0 ? 1 : -1);
      if (j >= 0 && j < r.players.length) [r.players[i], r.players[j]] = [r.players[j], r.players[i]];
      break;
    }
    case 'deal': {
      need(r.phase === 'lobby' || r.phase === 'dealt', 'inGame');
      const problem = E.deckProblem(r.deck, r.custom, r.players.length);
      need(!problem, problem);
      r.game = E.newGame(r.players.map(p => p.id), r.deck, structuredClone(r.custom)); r.phase = 'dealt'; r.timer = null; break;
    }
    case 'night': need((r.phase === 'dealt' || r.phase === 'day') && !g.pending.length, 'stale'); E.startNight(g, r.rules); r.phase = 'night'; r.timer = null; break;
    case 'step': need(r.phase === 'night', 'stale'); E.doStep(g, r.rules, b.step, b.data ?? {}); break;
    case 'dawn': need(r.phase === 'night', 'stale'); E.dawn(g, r.rules, b.deaths); r.phase = 'day'; break;
    case 'vote': day(); E.vote(g, r.rules, b.id ?? null); r.timer = null; break;
    case 'hunter': day(); E.hunterShot(g, r.rules, b.id ?? null); break;
    case 'alive': {
      need(g && r.phase !== 'lobby'); const x = E.seat(g, b.id); need(typeof b.on === 'boolean');
      x.alive = b.on; delete x.cause; if (!b.on) x.cause = 'host';
      g.pending = g.pending.filter(id => id !== b.id);
      g.log.push([b.on ? 'revive' : 'dead', g.n, b.id, 'host']);
      break;
    }
    case 'role': {
      need(g && r.phase !== 'lobby'); const x = E.seat(g, b.id); need(E.roleInfo(b.role, g.custom));
      x.role = b.role; x.turned = false; if (!g.cards.includes(b.role)) g.cards.push(b.role);
      g.log.push(['role', g.n, b.id, b.role]); break;
    }
    case 'mayor': need(g && r.phase !== 'lobby'); if (b.id !== null) E.seat(g, b.id); g.mayor = b.id; if (b.id) g.log.push(['mayor', g.n, b.id]); break;
    case 'timer': day(); need(Number.isInteger(b.sec) && b.sec >= 0 && b.sec <= 3600); r.timer = b.sec ? Date.now() + b.sec * 1000 : null; break;
    case 'end': need(g && r.phase !== 'lobby'); need(['village', 'wolf', 'lovers', 'soitrang', 'thoisao', 'chandoi', 'nobody', 'other'].includes(b.winner)); g.winner = b.winner; r.phase = 'over'; r.timer = null; break;
    case 'lobby': r.phase = 'lobby'; r.game = null; r.timer = null; r.size = Math.max(r.size, r.players.length); break;
    default: throw new GameError('bad');
  }
}

export function view(r, token) {
  const me = who(r, token), g = r.game;
  const base = { v: r.v, code: r.code, phase: r.phase, now: Date.now(), timer: r.timer, size: r.size };
  if (me === 'host') return { ...base, host: true, players: r.players.map(p => ({ id: p.id, name: p.name, device: !!p.token, open: !!p.open })), deck: r.deck, custom: r.custom, rules: r.rules, game: g, undo: r.undo };

  const over = r.phase === 'over', night = r.phase === 'night', mine = g?.p[me.id];
  const out = {
    ...base, me: { id: me.id, name: me.name }, night: g?.n ?? 0, winner: over ? g.winner : null,
    players: r.players.map(p => {
      const x = g?.p[p.id];
      if (!x) return { id: p.id, name: p.name, waiting: !!g };
      const open = over || x.shown || (!x.alive && r.rules.reveal);
      return { id: p.id, name: p.name, alive: x.alive, mayor: g.mayor === p.id, ...(open && { role: x.role, turned: !!x.turned }) };
    }),
    custom: [],
  };
  if (mine) {
    out.alive = mine.alive;
    // Cards are never sent while everyone's eyes are closed.
    if (!night) out.card = { role: mine.role, turned: !!mine.turned, seen: !!mine.seen, lover: g.lovers?.includes(me.id) ? g.lovers.find(id => id !== me.id) : null };
  }
  if (r.phase === 'day' && g.last) out.last = g.last;
  if (r.rules.showDeck) out.deck = r.deck;
  const visible = new Set([...Object.keys(out.deck ?? {}), out.card?.role, ...out.players.map(p => p.role)]);
  out.custom = (g?.custom ?? r.custom).filter(c => visible.has(c.id));
  if (over) out.log = g.log;
  return out;
}

export function memoryStore(rooms = new Map()) {
  const hist = new Map(), hits = new Map();
  return {
    async get(c) { const s = rooms.get(c); return s ? JSON.parse(s) : null; },
    async create(c, r) { if (rooms.has(c)) return false; rooms.set(c, JSON.stringify(r)); return true; },
    async commit(c, v, r, h) {
      if (!rooms.has(c) || JSON.parse(rooms.get(c)).v !== v) return false;
      rooms.set(c, JSON.stringify(r));
      const l = hist.get(c) ?? [];
      if (h.clear) l.length = 0;
      if (h.pop) l.shift();
      if (h.push) { l.unshift(h.push); l.length = Math.min(l.length, 40); }
      hist.set(c, l);
      return true;
    },
    async lastHistory(c) { return hist.get(c)?.[0] ?? null; },
    async remove(c) { rooms.delete(c); hist.delete(c); },
    async hit(key, seconds) {
      const now = Date.now(), old = hits.get(key), h = old && old.until > now ? old : { n: 0, until: now + seconds * 1000 };
      h.n++; hits.set(key, h);
      return h.n;
    },
  };
}
export { GameError, ROLES };
