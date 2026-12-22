// Pure game rules: no network, no DOM. Used by the server, the dashboard and the tests.
import { ROLES, STEPS } from './roles.js';

export class GameError extends Error {
  constructor(code) { super(code); this.code = code; }
}
export const need = (ok, code = 'bad') => { if (!ok) throw new GameError(code); };

export const roleInfo = (id, custom = []) => {
  if (Object.hasOwn(ROLES, id)) return ROLES[id];
  const c = custom.find(x => x.id === id);
  if (!c) return null;
  return { team: c.team, custom: true, wake: c.wake, wolfish: c.wake === 'wolves', seen: c.team === 'wolf', vi: [c.name, c.desc], en: [c.name, c.desc] };
};

export function randomInt(n) {
  // Rejection sampling keeps every shuffle equally likely.
  const limit = Math.floor(2 ** 32 / n) * n, buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const deckCount = deck => Object.values(deck).reduce((a, b) => a + b, 0);
export const cardsNeeded = (deck, players) => players + (deck.ketrom ? 2 : 0);

// Suggested decks. The 8-18 player counts follow the tables Vietnamese groups commonly use.
export function suggestDeck(n, style = 'classic') {
  const d = {}, wolves = n <= 6 ? 1 : n <= 9 ? 2 : n <= 14 ? 3 : n <= 18 ? 4 : Math.round(n / 4.5);
  d.masoi = wolves;
  const add = (r, min) => { if (n >= min) d[r] = 1; };
  add('tientri', 4);
  if (style === 'classic') {
    add('baove', 6); add('thosan', 10); add('cupid', 12); add('phuthuy', 14); add('gialang', 16); add('thoisao', 17);
  } else {
    add('phuthuy', 6); add('baove', 7); add('bansoi', 8); add('chandoi', 9); add('thosan', 9);
    add('cupid', 11); add('phapsu', 12); add('gialang', 13); add('conqua', 14); add('thoisao', 15); add('thangngoc', 16); add('cao', 17);
    if (wolves >= 2) { d.masoi--; d.soicon = 1; }
    if (wolves >= 3) { d.masoi--; d.soinguyen = 1; }
    if (!d.masoi) delete d.masoi;
  }
  const left = n - deckCount(d);
  if (left > 0) d.danlang = left;
  return d;
}

export function deckProblem(deck, custom, players) {
  if (players < 3) return 'fewPlayers';
  const n = deckCount(deck), want = cardsNeeded(deck, players);
  if (n < want) return 'deckShort';
  if (n > want) return 'deckOver';
  if (deck.haichiem === 1) return 'sisters';
  if (!Object.keys(deck).some(r => { const i = roleInfo(r, custom); return i && (i.wolfish || i.seen); })) return 'noWolf';
  return null;
}

export function newGame(playerIds, deck, custom) {
  const cards = shuffle(Object.entries(deck).flatMap(([r, c]) => Array(c).fill(r)));
  // With a Thief, keep dealing until the Thief card is held by a player, not left in the middle.
  while (deck.ketrom && cards.indexOf('ketrom') >= playerIds.length) {
    const i = cards.indexOf('ketrom'), j = randomInt(playerIds.length);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const p = {};
  playerIds.forEach((id, i) => { p[id] = { role: cards[i], alive: true }; });
  return {
    p, order: [...playerIds], cards: Object.keys(deck), custom, center: cards.slice(playerIds.length),
    n: 0, step: null, acts: {}, lovers: null, heal: true, poison: true, infect: true, foxLost: false,
    powersLost: false, rage: false, lastGuard: null, lastSilence: null, mayor: null,
    pending: [], voted: false, last: null, log: [], winner: null,
  };
}

// Ids come from requests, so only accept seats this game really has (never "__proto__" and the like).
export const seat = (g, id) => { need(typeof id === 'string' && Object.hasOwn(g.p, id)); return g.p[id]; };
export const living = g => g.order.filter(id => g.p[id].alive);
export const isWolf = (g, id) => { const x = g.p[id], r = roleInfo(x.role, g.custom); return !!(x.turned || r?.wolfish || r?.seen); };
export const wakesWithWolves = (g, id) => !!(g.p[id].turned || roleInfo(g.p[id].role, g.custom)?.wolfish);
export const teamOf = (g, id) => g.p[id].turned ? 'wolf' : roleInfo(g.p[id].role, g.custom)?.team ?? 'village';
const holds = (g, id, role) => g.p[id].role === role;

export function allSteps(g) {
  const custom = g.custom.filter(c => g.cards.includes(c.id) && (c.wake === 'first' || c.wake === 'every'))
    .map(c => ({ id: c.id, role: c.id, when: c.wake, pick: 1, custom: true, name: c.name }));
  return [...STEPS, ...custom];
}
export function stepHolders(g, s) {
  if (s.id === 'wolves') return g.order.filter(id => wakesWithWolves(g, id));
  if (s.id === 'lovers') return g.lovers ?? [];
  if (s.id === 'charmed') return g.order.filter(id => g.p[id].charmed);
  return g.order.filter(id => holds(g, id, s.role));
}
// Can the step really do something tonight? If not, it is only called for show.
export function stepActive(g, s) {
  const alive = stepHolders(g, s).filter(id => g.p[id].alive);
  if (!alive.length) return false;
  if (s.id === 'lovers' || s.id === 'charmed') return true;
  if (g.powersLost && s.id !== 'wolves' && alive.every(id => teamOf(g, id) === 'village')) return false;
  if (s.id === 'infect') return g.infect && (g.acts.wolves?.targets?.length ?? 0) > 0;
  if (s.id === 'fox') return !g.foxLost;
  if (s.id === 'witch') return g.heal || g.poison;
  return true;
}
function stepCalled(g, s, rules) {
  if (s.when === 'first' && g.n !== 1) return false;
  if (s.when === 'even' && g.n % 2) return false;
  if (s.id === 'lovers') return !!g.lovers;
  if (s.id === 'charmed') return stepActive(g, s);
  const inDeck = s.id === 'wolves' ? stepHolders(g, s).length > 0 || g.cards.some(r => roleInfo(r, g.custom)?.wolfish) : g.cards.includes(s.role);
  if (!inDeck) return false;
  return rules.callDead || stepActive(g, s);
}
export const nightPlan = (g, rules) => allSteps(g).filter(s => stepCalled(g, s, rules) || s.id === g.step);
function nextStep(g, rules, after) {
  const all = allSteps(g), i = after ? all.findIndex(s => s.id === after) : -1;
  return all.slice(i + 1).find(s => stepCalled(g, s, rules))?.id ?? 'dawn';
}
export const wolfBites = g => g.rage ? 2 : 1;

export function foxGroup(g, id) {
  const l = living(g), i = l.indexOf(id);
  return i < 0 ? [] : [...new Set([l[(i - 1 + l.length) % l.length], id, l[(i + 1) % l.length]])];
}
// Players the moderator may tap for this step.
export function targetsFor(g, s, rules) {
  const l = living(g);
  if (s.id === 'guard') return l.filter(id => rules.guardRepeat || id !== g.lastGuard);
  if (s.id === 'silence') return l.filter(id => id !== g.lastSilence);
  if (s.id === 'white') return l.filter(id => wakesWithWolves(g, id) && !holds(g, id, 'soitrang'));
  if (s.id === 'piper') return l.filter(id => !holds(g, id, 'thoisao') && !g.p[id].charmed);
  if (s.id === 'seer') return l.filter(id => !holds(g, id, 'tientri'));
  return l;
}

export function startNight(g, rules) {
  g.n++; g.acts = {}; g.last = null; g.voted = false; g.step = nextStep(g, rules, null);
}

export function doStep(g, rules, id, data = {}) {
  need(g.step === id, 'stale');
  const s = allSteps(g).find(x => x.id === id);
  need(s);
  const act = {};
  if (stepActive(g, s)) {
    const ok = new Set(targetsFor(g, s, rules));
    const list = Array.isArray(data.targets) ? [...new Set(data.targets)] : [];
    const max = id === 'wolves' ? wolfBites(g) : s.pick ?? 0;
    need(list.length <= max && list.every(t => ok.has(t)));
    if (s.exact) need(list.length === max, 'pickTwo');
    if (max) act.targets = list;
    const t = list[0];
    if (id === 'thief') {
      const both = g.center.every(r => roleInfo(r, g.custom)?.wolfish);
      need(data.take === null || data.take === undefined || data.take === 0 || data.take === 1);
      need(!both || typeof data.take === 'number', 'thiefMust');
      if (typeof data.take === 'number') {
        const me = stepHolders(g, s)[0], r = g.center[data.take];
        g.center[data.take] = 'ketrom'; g.p[me].role = r; act.take = r;
        g.log.push(['thief', g.n, me, r]);
      }
    }
    if (id === 'cupid') { g.lovers = list; g.log.push(['lovers', g.n, ...list]); }
    if (id === 'guard') { g.lastGuard = t ?? null; if (t) g.log.push(['guard', g.n, t]); }
    if (id === 'wolves') { g.rage = false; list.forEach(x => g.log.push(['bite', g.n, x])); }
    if (id === 'infect' && data.use) { act.use = true; g.infect = false; }
    if (id === 'white' && t) g.log.push(['white', g.n, t]);
    if (id === 'seer' && t) g.log.push(['seer', g.n, t, isWolf(g, t)]);
    if (id === 'fox' && t) {
      const hit = foxGroup(g, t).some(x => isWolf(g, x));
      if (!hit) g.foxLost = true;
      g.log.push(['fox', g.n, t, hit]);
    }
    if (id === 'witch') {
      if (data.save) {
        need(g.heal && (g.acts.wolves?.targets ?? []).includes(data.save));
        act.save = data.save; g.heal = false; g.log.push(['save', g.n, data.save]);
      }
      if (data.poison) {
        need(g.poison && seat(g, data.poison).alive);
        need(!act.save || rules.witchBoth, 'onePotion');
        act.poison = data.poison; g.poison = false; g.log.push(['poison', g.n, data.poison]);
      }
    }
    if (id === 'silence') { g.lastSilence = t ?? null; if (t) g.log.push(['silence', g.n, t]); }
    if (id === 'raven' && t) g.log.push(['raven', g.n, t]);
    if (id === 'piper') list.forEach(x => { g.p[x].charmed = true; g.log.push(['charm', g.n, x]); });
    if (s.custom && t) g.log.push(['custom', g.n, t, s.role]);
  } else if (id === 'guard') g.lastGuard = null;
  else if (id === 'silence') g.lastSilence = null;
  g.acts[id] = act;
  g.step = nextStep(g, rules, id);
}

// What the night adds up to, without changing anything.
export function resolveNight(g) {
  const a = g.acts, deaths = [], turned = [], elder = [], safe = [];
  const die = (id, cause) => { if (!deaths.some(d => d.id === id)) deaths.push({ id, cause }); };
  (a.wolves?.targets ?? []).forEach((id, i) => {
    const x = g.p[id];
    if (a.guard?.targets?.[0] === id) safe.push({ id, by: 'guard' });
    else if (a.witch?.save === id) safe.push({ id, by: 'witch' });
    else if (a.infect?.use && i === 0) turned.push(id);
    else if (x.role === 'bansoi' && !x.turned) turned.push(id);
    else if (x.role === 'gialang' && !x.bitten) elder.push(id);
    else die(id, 'wolves');
  });
  if (a.white?.targets?.[0]) die(a.white.targets[0], 'white');
  if (a.witch?.poison) die(a.witch.poison, 'poison');
  addLover(g, deaths);
  return { deaths, turned: turned.filter(id => !deaths.some(d => d.id === id)), elder, safe };
}
function addLover(g, deaths) {
  if (!g.lovers) return;
  const [x, y] = g.lovers, dead = id => deaths.some(d => d.id === id);
  if (dead(x) && g.p[y].alive && !dead(y)) deaths.push({ id: y, cause: 'love' });
  else if (dead(y) && g.p[x].alive && !dead(x)) deaths.push({ id: x, cause: 'love' });
}
function bury(g, rules, deaths) {
  for (const { id, cause } of deaths) {
    const x = g.p[id];
    if (!x.alive) continue;
    x.alive = false; x.cause = cause; x.diedOn = g.n;
    g.log.push(['dead', g.n, id, cause]);
    if (x.role === 'soicon') g.rage = true;
    if (x.role === 'gialang' && rules.elderCurse && ['vote', 'hunter', 'poison'].includes(cause)) g.powersLost = true;
    if (x.role === 'thosan') g.pending.push(id);
  }
}

export function dawn(g, rules, override) {
  need(g.step === 'dawn', 'stale');
  const r = resolveNight(g);
  let deaths = r.deaths;
  if (Array.isArray(override)) {
    need(override.every(id => seat(g, id).alive));
    deaths = [...new Set(override)].map(id => ({ id, cause: r.deaths.find(d => d.id === id)?.cause ?? 'host' }));
  }
  r.elder.forEach(id => { g.p[id].bitten = true; g.log.push(['elder', g.n, id]); });
  r.turned.filter(id => !deaths.some(d => d.id === id)).forEach(id => { g.p[id].turned = true; g.log.push(['turned', g.n, id]); });
  bury(g, rules, deaths);
  g.step = null;
  g.last = { deaths: deaths.map(d => d.id), silenced: g.acts.silence?.targets?.[0] ?? null, raven: g.acts.raven?.targets?.[0] ?? null };
}

export function vote(g, rules, id) {
  need(!g.voted && !g.pending.length, 'stale');
  g.voted = true;
  if (!id) { g.log.push(['novote', g.n]); return; }
  const x = seat(g, id);
  need(x.alive);
  if (x.role === 'thangngoc' && !x.shown && !g.powersLost) { x.shown = true; x.noVote = true; g.log.push(['idiot', g.n, id]); return; }
  const deaths = [{ id, cause: 'vote' }];
  addLover(g, deaths);
  bury(g, rules, deaths);
}
export function hunterShot(g, rules, id) {
  need(g.pending.length, 'stale');
  g.pending.shift();
  if (!id) return;
  need(seat(g, id).alive);
  const deaths = [{ id, cause: 'hunter' }];
  addLover(g, deaths);
  bury(g, rules, deaths);
}

// Suggests a winner. The moderator always has the last word.
export function checkWin(g) {
  const l = living(g), wolves = l.filter(id => isWolf(g, id));
  const tanner = g.order.find(id => holds(g, id, 'chandoi') && g.p[id].cause === 'vote');
  if (tanner) return 'chandoi';
  if (!l.length) return 'nobody';
  const mixed = g.lovers && g.lovers.every(id => g.p[id].alive) && new Set(g.lovers.map(id => teamOf(g, id))).size > 1;
  if (mixed && l.length === 2) return 'lovers';
  const piper = l.find(id => holds(g, id, 'thoisao'));
  if (piper && l.every(id => id === piper || g.p[id].charmed)) return 'thoisao';
  if (!wolves.length) return 'village';
  if (wolves.length * 2 < l.length || mixed) return null;
  if (l.some(id => holds(g, id, 'soitrang'))) return wolves.length === 1 ? 'soitrang' : null;
  return 'wolf';
}
