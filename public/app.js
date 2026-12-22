// The whole interface. createApp() draws into any element, so the preview can show two devices at once.
import { ROLES, DEFAULT_RULES } from './shared/roles.js';
import * as E from './shared/engine.js';
import { TEXT } from './shared/i18n.js';
import { roleArt, cardBack, scene } from './shared/art.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let instances = 0;
// Shown at the bottom of every screen except the dark night one.
const CREDIT = '<footer class="credit">Made by Phuong Nga · <a href="https://github.com/lovelygoofer" target="_blank" rel="noopener">GitHub</a></footer>';

/**
 * call(body) sends a request and resolves to the reply, or rejects with an Error whose .code is known.
 * keep: { get(key), set(key, value) } remembers this device between visits.
 */
export function createApp(root, { call, keep, link, onSession = () => {}, start = {} }) {
  const px = `x${++instances}`;
  let lang = keep.get('lang') === 'en' ? 1 : 0;
  let session = keep.get('session') ?? null;
  let S = null;            // latest view from the server
  let clock = 0;           // server time minus local time
  let drawn = '', late = false; // phase on screen; a redraw waiting for a held card
  let timerId, busy = false, stopped = false, toastId, lock;
  const ui = { name: keep.get('name') ?? '', code: start.code ?? '', fixed: !!start.code, picks: [], extra: {}, key: '', sheet: null, hide: false, error: '' };

  const t = (k, ...a) => (TEXT[k]?.[lang] ?? k).replace(/\{(\d)\}/g, (_, i) => a[i] ?? '');
  const L = lang => lang ? 'en' : 'vi';
  const customs = () => S?.game?.custom ?? S?.custom ?? [];
  const info = r => E.roleInfo(r, customs()) ?? { team: 'village', vi: [r, ''], en: [r, ''] };
  const rname = r => info(r)[L(lang)][0], rdesc = r => info(r)[L(lang)][1];
  const nameOf = id => S.players.find(p => p.id === id)?.name ?? '?';
  const names = ids => ids.map(nameOf).join(', ');
  const mini = r => `<span class="mini">${roleArt(r, info(r).team)}</span>`;
  const btn = (act, label, cls = '', attrs = '') => `<button type="button" data-a="${act}" class="${cls}" ${attrs}>${label}</button>`;
  const id = x => `${px}-${x}`;

  root.classList.add('app');
  root.innerHTML = '<div class="main"></div><div class="bar"></div><div class="over" hidden></div><div class="toast" role="status"></div>';
  const [main, bar, over, toastEl] = root.children;

  // ---------- network ----------
  async function send(body) {
    const r = await call({ ...body, code: body.code ?? session?.code, token: session?.token });
    if (r.now) clock = r.now - Date.now();
    return r;
  }
  async function poll() {
    clearTimeout(timerId);
    if (stopped || !session) return;
    const mine = session;
    if (!busy && !document.hidden) {
      try {
        const r = await send({ op: 'state', since: S?.v });
        if (mine !== session) return;
        root.classList.remove('lost');
        if (!r.same) accept(r);
      } catch (e) {
        if (mine !== session) return;
        if (e.code === 'noRoom' || e.code === 'noAccess') return exit(t('e_' + e.code));
        root.classList.add('lost');
        if (!S) { ui.error = t('e_' + e.code); render(); }
      }
    }
    const playing = S && !['lobby', 'dealt'].includes(S.phase);
    timerId = setTimeout(poll, session?.host ? (playing ? 9000 : 2500) : 3000);
  }
  function accept(v) {
    if (S && v.v < S.v) return;
    S = v; ui.error = '';
    const key = `${v.phase}/${v.game?.n ?? v.night}/${v.game?.step}/${v.game?.voted}/${v.game?.pending?.[0]}`;
    if (key !== ui.key) {
      ui.key = key; ui.picks = []; ui.extra = {};
      if (v.phase === 'night' && v.game?.step === 'dawn') ui.picks = E.resolveNight(v.game).deaths.map(d => d.id);
      main.scrollTop = 0;
      if (ui.sheet && !['log', 'player'].includes(ui.sheet.kind)) ui.sheet = null;
    }
    wake(v.phase === 'night' && v.host);
    render();
  }
  async function act(body) {
    if (busy) return false;
    busy = true; root.classList.add('busy');
    try { accept(await send({ op: 'act', ...body })); return true; }
    catch (e) { fail(e); return false; }
    finally { busy = false; root.classList.remove('busy'); }
  }
  function fail(e) {
    if (session && (e.code === 'noRoom' || e.code === 'noAccess')) return exit(t('e_' + e.code));
    if (e.code === 'stale') { S = null; poll(); }
    toast(t('e_' + (TEXT['e_' + e.code] ? e.code : 'bad')));
  }
  function enter(r, host) {
    session = { code: r.code, token: r.token, host }; keep.set('session', session);
    S = null; ui.sheet = null; ui.error = ''; onSession(session); accept(r); poll();
  }
  function exit(msg = '') {
    clearTimeout(timerId); session = null; S = null; keep.set('session', null); wake(false);
    ui.sheet = null; ui.error = msg; ui.key = ''; onSession(null); render();
  }
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastId); toastId = setTimeout(() => toastEl.classList.remove('on'), 4200);
  }
  // Keeps the moderator's screen on during the night where the browser allows it.
  async function wake(on) {
    if (on && !lock && navigator.wakeLock && !document.hidden) {
      lock = 'pending';
      try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
    } else if (!on && lock?.release) { lock.release().catch(() => {}); lock = null; }
  }

  // ---------- drawing ----------
  function render() {
    // Other people's updates must not turn over a card someone is holding.
    if (S && drawn === S.phase && root.querySelector('.flip.up')) { late = true; return; }
    drawn = S?.phase ?? ''; late = false;
    const f = root.contains(document.activeElement) ? document.activeElement : null;
    const keepFocus = f?.id && { id: f.id, a: f.selectionStart, b: f.selectionEnd };
    root.lang = L(lang);
    const v = !session ? home() : !S ? { main: `<div class="center"><p>${esc(ui.error || t('loading'))}</p>${ui.error ? btn('drop', t('leave')) : ''}</div>` } : S.host ? host() : player();
    root.dataset.view = v.view ?? '';
    main.innerHTML = v.main + (v.view === 'home' || v.view === 'night' ? '' : CREDIT); bar.innerHTML = v.bar ?? '';
    const sheet = ui.sheet && drawSheet();
    over.hidden = !sheet;
    over.innerHTML = sheet ? `<div class="sheet" role="dialog" aria-modal="true">${sheet}</div>` : '';
    main.inert = bar.inert = !!sheet;
    if (keepFocus) {
      const el = root.querySelector('#' + CSS.escape(keepFocus.id));
      if (el) { el.focus({ preventScroll: true }); try { if (keepFocus.a != null) el.setSelectionRange(keepFocus.a, keepFocus.b); } catch { /* not a text field */ } }
    }
    tick();
  }
  function openSheet(s) {
    ui.sheet = s; render(); over.scrollTop = 0;
    over.querySelector('[autofocus],button')?.focus({ preventScroll: true });
  }

  function home() {
    const form = `<form class="join" data-f="join">
      ${ui.fixed ? `<p class="roomline">${t('joining', `<b>${esc(ui.code)}</b>`)} ${btn('otherRoom', t('otherRoom'), 'text')}</p>` : ''}
      <label for="${id('name')}">${t('yourName')}</label>
      <input id="${id('name')}" data-u="name" value="${esc(ui.name)}" maxlength="20" autocomplete="nickname" enterkeyhint="${ui.fixed ? 'go' : 'next'}" required>
      ${ui.fixed ? '' : `<label for="${id('code')}">${t('roomCode')}</label><input id="${id('code')}" class="code" data-u="code" value="${esc(ui.code)}" maxlength="4" minlength="4" pattern="[A-Za-z]{4}" autocapitalize="characters" autocomplete="off" spellcheck="false" enterkeyhint="go" required>`}
      <p class="err" role="alert">${esc(ui.error)}</p>
      <button class="prime">${t('join')}</button></form>`;
    return { view: 'home', main: `<div class="art">${scene()}</div><div class="gate"><h1>${t('title')}</h1><p>${t('tagline')}</p>${form}
      <div class="alt"><span>${t('hostIntro')}</span>${btn('create', t('create'))}</div>${btn('lang', t('lang'), 'text')}${CREDIT}</div>` };
  }

  const bigCard = (r, sub = '') => `<div class="face">${roleArt(r, info(r).team)}<div class="cap"><h2>${esc(rname(r))}</h2><b>${t(info(r).team)}</b><p>${esc(rdesc(r))}</p>${sub}</div></div>`;
  const holdCard = (r, sub, label) => `<button type="button" class="flip" data-hold aria-label="${t('hold')}"><span class="back">${cardBack()}<span class="tip">${label ?? t('hold')}</span></span>${bigCard(r, sub)}</button>`;

  const winnerLine = w => t('wins', t('v_' + w));
  const deckList = deck => `<div class="decklist">${Object.keys(ROLES).concat(S.custom.map(c => c.id)).filter(r => deck[r]).map(r => btn('info', `${mini(r)}<span>${esc(rname(r))}${deck[r] > 1 ? ` × ${deck[r]}` : ''}</span>`, 'chip', `data-x="${r}"`)).join('')}</div>`;
  const timerBox = () => S.timer ? `<div class="timer"><span>${t('discuss')}</span><b data-timer></b></div>` : '';

  function player() {
    const p = S.phase, c = S.card, head = `<header><b>${esc(S.me.name)}</b><span>${t('room')} ${esc(S.code)}</span>${btn('lang', t('lang'), 'text')}${p === 'lobby' || S.alive === undefined ? btn('leave', t('leave'), 'text') : ''}</header>`;
    if (p === 'night' && S.alive !== undefined) return { view: 'night', main: `<div class="center"><svg viewBox="0 0 100 60" class="lids" aria-hidden="true"><path d="M8 18Q50 58 92 18M24 31L16 43M50 38V53M76 31L84 43"/></svg><h1>${t('nightTitle')}</h1><p>${t('nightText')}</p></div>` };
    let top = '';
    if (p === 'lobby') top = `<section class="lead"><div class="cardback">${cardBack()}</div><div><h1>${t('waitTitle')}</h1><p>${t('waitText', S.players.length, S.size)}</p></div></section>`;
    else if (S.alive === undefined) top = `<section class="lead"><div class="cardback">${cardBack()}</div><div><h1>${p === 'over' ? winnerLine(S.winner) : t('waitTitle')}</h1><p>${t('waitNext')}</p></div></section>`;
    else {
      const sub = (c.turned ? `<p class="mark">${t('nowWolf')}</p>` : '') + (c.lover ? `<p class="mark">${esc(t('loverIs', nameOf(c.lover)))}</p>` : '');
      const title = p === 'over' ? winnerLine(S.winner) : p === 'dealt' ? t('dealtTitle') : S.alive ? t('dayTitle', S.night) : t('deadTitle');
      const text = p === 'over' ? '' : p === 'dealt' ? t(c.seen ? 'seenIt' : 'holdTip') : S.alive ? '' : t('deadText');
      top = `<section class="mine"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}${p === 'day' ? timerBox() + news(S.last) : ''}</div>${holdCard(c.role, sub)}</section>`;
    }
    const list = S.players.map(x => `<li class="${x.alive === false ? 'gone' : ''} ${x.id === S.me.id ? 'self' : ''}"><span>${esc(x.name)}</span>${x.mayor ? `<i>${t('mayor')}</i>` : ''}${x.role ? `<em>${esc(rname(x.role))}${x.turned ? ` (${t('b_wolf')})` : ''}</em>` : x.alive === false ? `<em>${t('dead')}</em>` : ''}</li>`).join('');
    const n = S.players.filter(x => x.alive).length;
    return { view: 'player', main: `${head}${top}<section><h2>${t('players')}${p !== 'lobby' ? `<small>${t('aliveN', n)}</small>` : ''}</h2><ol class="seats">${list}</ol></section>
      ${S.deck ? `<section><h2>${t('inDeck')}</h2>${deckList(S.deck)}</section>` : ''}${S.log ? `<section><h2>${t('logT')}</h2>${logList(S.log)}</section>` : ''}` };
  }
  function news(l) {
    if (!l) return '';
    return `<div class="news"><p>${esc(l.deaths.length ? t('diedNight', names(l.deaths)) : t('peaceful'))}</p>${l.silenced ? `<p>${esc(t('silencedP', nameOf(l.silenced)))}</p>` : ''}${l.raven ? `<p>${esc(t('ravenP', nameOf(l.raven)))}</p>` : ''}</div>`;
  }
  function logList(log) {
    let n = 0;
    return `<ul class="log">${log.map(([k, night, a, b]) => {
      const second = k === 'thief' || k === 'role' || k === 'custom' ? rname(b) : k === 'lovers' ? nameOf(b) : k === 'seer' || k === 'fox' ? t(b ? 'yesWolf' : 'noWolf') : k === 'dead' ? t('c_' + b) : '';
      const h = night !== n ? `<li class="h">${t('night', n = night)}</li>` : '';
      return `${h}<li>${esc(t('l_' + k, a ? nameOf(a) : '', second))}</li>`;
    }).join('')}</ul>`;
  }

  // ---------- moderator ----------
  function host() {
    const playing = S.phase !== 'lobby';
    const head = `<header><b>${t('dash')}</b><span>${t('room')} <strong>${esc(S.code)}</strong></span>${btn('menu', t('options'), 'text')}</header>`;
    if (!playing) return lobby(head);
    const g = S.game;
    return { view: 'host', main: `${head}<div class="table"><section class="stage">${stage(g)}</section><section class="roster"><h2>${t('players')}<small>${t('aliveN', E.living(g).length)}</small>${btn('hide', t(ui.hide ? 'show' : 'hide'), 'text')}</h2>${roster(g)}
      ${g.center.length ? `<p class="note">${t('spare')}: ${esc(ui.hide ? '…' : g.center.map(rname).join(', '))}</p>` : ''}${g.powersLost ? `<p class="note">${t('powersLost')}</p>` : ''}</section></div>`, bar: stageBar(g) };
  }

  function lobby(head) {
    const n = S.players.length, cards = E.deckCount(S.deck), want = E.cardsNeeded(S.deck, S.size), problem = E.deckProblem(S.deck, S.custom, n), url = link?.(S.code);
    const diff = cards - E.cardsNeeded(S.deck, n);
    const status = problem ? t('p_' + problem, Math.abs(diff), n) : t('p_ready');
    const group = team => {
      const ids = [...Object.keys(ROLES), ...S.custom.map(c => c.id)].filter(r => info(r).team === team);
      return `<h3>${t(team)}</h3><div class="cards">${ids.map(r => {
        const c = S.deck[r] ?? 0, max = info(r).max ?? 40, nm = esc(rname(r));
        return `<div class="pick ${c ? 'on' : ''}">${btn('info', `${roleArt(r, team)}<span>${nm}</span>`, 'art', `data-x="${r}"`)}<div class="step">${btn('dec', '−', '', `data-x="${r}" aria-label="${t('less', nm)}" ${c ? '' : 'disabled'}`)}<b>${c}</b>${btn('inc', '+', '', `data-x="${r}" aria-label="${t('more', nm)}" ${c >= max ? 'disabled' : ''}`)}</div></div>`;
      }).join('')}</div>`;
    };
    const saved = keep.get('decks') ?? [];
    return { view: 'host', main: `${head}
      <section class="invite"><div class="qr">${url ? qr(url) : `<p>${t('qrLater')}</p>`}</div><div><span>${t('roomCode')}</span><h1 class="bigcode">${esc(S.code)}</h1><p>${t('scan')}</p>${url ? btn('copy', t('copyLink')) : ''}</div>
        <div class="count"><span>${t('howMany')}</span><div class="step">${btn('size', '−', '', `data-x="-1" aria-label="−1" ${S.size <= Math.max(3, n) ? 'disabled' : ''}`)}<b>${S.size}</b>${btn('size', '+', '', `data-x="1" aria-label="+1" ${S.size >= 40 ? 'disabled' : ''}`)}</div></div></section>
      <section><h2>${t('players')}<small>${t('joined', n, S.size)}</small></h2>${n ? `<p>${t('seatTip')}</p><ol class="seats host">${S.players.map(p => `<li>${btn('player', `<span>${esc(p.name)}</span>${p.open ? `<em>${t('canRejoin')}</em>` : p.device ? '' : `<em>${t('noPhone')}</em>`}`, '', `data-x="${p.id}"`)}</li>`).join('')}</ol>` : `<p>${t('empty')}</p>`}
        ${n < S.size ? `<form class="inline" data-f="add"><label for="${id('add')}">${t('addManual')}</label><input id="${id('add')}" data-u="add" value="${esc(ui.add)}" maxlength="20" autocomplete="off" required><button>${t('add')}</button></form>` : ''}</section>
      <section class="deck"><h2>${t('deck')}<small class="${cards === want ? '' : 'warn'}">${t('deckNeed', cards, want)}</small></h2>
        <div class="row">${btn('suggest', t('classic'), '', 'data-x="classic"')}${btn('suggest', t('wild'), '', 'data-x="wild"')}${cards < want ? btn('fill', t('fill', want - cards), 'prime') : ''}${btn('saveDeck', t('saveDeck'))}</div>
        ${saved.length ? `<div class="row"><span>${t('myDecks')}</span>${saved.map((d, i) => `<span class="saved">${btn('loadDeck', esc(d.name), '', `data-x="${i}"`)}${btn('dropDeck', '×', '', `data-x="${i}" aria-label="${t('del')} ${esc(d.name)}"`)}</span>`).join('')}</div>` : ''}
        ${S.deck.ketrom ? `<p class="note">${t('thiefPlus')}</p>` : ''}${['village', 'wolf', 'third'].map(group).join('')}<div class="row">${btn('newCard', t('newCard'))}</div></section>
      <section><h2>${t('rules')}</h2><div class="rules">${ruleRows()}</div></section>`,
      bar: `<p class="${problem ? 'warn' : ''}">${status}</p>${btn('deal', t('deal'), 'prime', problem ? 'disabled' : '')}` };
  }
  const ruleRows = () => Object.keys(DEFAULT_RULES).map(k => `<label><input type="checkbox" id="${id('r-' + k)}" data-r="${k}" ${S.rules[k] ? 'checked' : ''}><span>${t('r_' + k)}</span></label>`).join('');
  function qr(url) {
    if (typeof qrcode === 'undefined') return `<p>${esc(url)}</p>`;
    const q = qrcode(0, 'M'); q.addData(url); q.make();
    return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  }

  function badges(g, pid) {
    const x = g.p[pid], b = [];
    if (g.mayor === pid) b.push(t('mayor'));
    if (!ui.hide) {
      if (g.lovers?.includes(pid)) b.push(t('b_love'));
      if (x.charmed) b.push(t('b_charm'));
      if (x.turned) b.push(t('b_wolf'));
    }
    if (g.last?.silenced === pid) b.push(t('b_mute'));
    if (g.last?.raven === pid && !g.voted) b.push(t('b_raven'));
    if (x.noVote) b.push(t('b_novote'));
    return b.map(s => `<i>${s}</i>`).join('');
  }
  const roster = g => `<ol class="roles">${g.order.map(pid => {
    const x = g.p[pid], team = E.teamOf(g, pid);
    return `<li class="${x.alive ? '' : 'gone'}">${btn('player', `${ui.hide ? `<span class="mini">${cardBack()}</span>` : mini(x.role)}<span class="who"><b>${esc(nameOf(pid))}</b><small class="${ui.hide ? '' : 't-' + team}">${ui.hide ? '…' : esc(rname(x.role))}${x.alive ? '' : ', ' + t('dead').toLowerCase()}</small></span><span class="tags">${S.phase === 'dealt' && x.seen ? '<i>✓</i>' : ''}${badges(g, pid)}</span>`, '', `data-x="${pid}"`)}</li>`;
  }).join('')}</ol>`;

  const chooser = (ids, chosen, act = 'pick') => `<div class="people">${ids.map(i => btn(act, `<b>${esc(nameOf(i))}</b>${ui.hide ? '' : `<small>${esc(rname(S.game.p[i].role))}</small>`}`, chosen.includes(i) ? 'on' : '', `data-x="${i}" aria-pressed="${chosen.includes(i)}"`)).join('')}</div>`;
  const say = (...lines) => `<blockquote>${lines.filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('')}</blockquote>`;
  const stepText = s => s.custom ? (lang ? [s.name, `${s.name}, wake up.`, `${s.name}, go back to sleep.`] : [s.name, `${s.name} ơi, dậy đi.`, `${s.name} ơi, ngủ đi.`]) : s[L(lang)];

  function stage(g) {
    const p = S.phase, x = ui.extra;
    if (p === 'dealt') {
      const seen = g.order.filter(i => g.p[i].seen).length;
      return `<h1>${t('dealtHost')}</h1><p class="big">${t('seenN', seen, g.order.length)}</p><div class="meter"><i style="width:${seen / g.order.length * 100}%"></i></div><p>${t('seenTip')}</p>`;
    }
    if (p === 'over') return `<h1>${winnerLine(g.winner)}</h1><p>${t('againTip')}</p>${logList(g.log)}`;
    if (p === 'night') return g.step === 'dawn' ? dawnStage(g) : nightStage(g, x);
    const win = E.checkWin(g);
    const winBox = win ? `<div class="win"><b>${t('winSug', t('v_' + win))}</b>${btn('end', t('endGame'), 'prime', `data-x="${win}"`)}</div>` : '';
    const mayorBox = g.mayor && !g.p[g.mayor].alive ? `<p class="note">${t('mayorDead')}</p>` : '';
    if (g.pending.length) return `<h1>${esc(t('hunterTitle', nameOf(g.pending[0])))}</h1>${chooser(E.living(g), ui.picks)}${mayorBox}`;
    if (!g.voted) return `<h1>${t('day', g.n)}</h1>${winBox}<h2>${t('read')}</h2>${say(t('morning'), g.last.deaths.length ? t('diedNight', names(g.last.deaths)) : t('peaceful'), g.last.silenced && t('silencedP', nameOf(g.last.silenced)), g.last.raven && t('ravenP', nameOf(g.last.raven)))}${mayorBox}
      <h2>${t('timer')}</h2><div class="row">${S.timer ? `<b class="clock" data-timer></b>${btn('timer', t('stop'), '', 'data-x="0"')}` : [1, 2, 3, 5].map(m => btn('timer', t('min', m), '', `data-x="${m * 60}"`)).join('')}</div>
      <h2>${t('voteTitle')}</h2><p>${t('voteTip')}</p>${chooser(E.living(g), ui.picks)}`;
    const today = g.log.filter(l => l[1] === g.n).slice(-3).filter(l => ['dead', 'idiot', 'novote', 'elder'].includes(l[0]));
    return `<h1>${t('votedDone', g.n)}</h1>${winBox}${logList(today).replace(/<li class="h">.*?<\/li>/, '')}${mayorBox}`;
  }

  function nightStage(g, x) {
    const plan = E.nightPlan(g, S.rules), s = plan.find(q => q.id === g.step), at = plan.indexOf(s), [title, call, sleep] = stepText(s), active = E.stepActive(g, s), holders = E.stepHolders(g, s).filter(i => g.p[i].alive);
    const dots = `<div class="track" aria-label="${at + 1}/${plan.length}">${plan.map((q, i) => `<i class="${i < at ? 'done' : i === at ? 'now' : ''}"></i>`).join('')}</div>`;
    let body = '';
    const targets = E.targetsFor(g, s, S.rules), bites = g.acts.wolves?.targets ?? [];
    if (!active) body = `<div class="fake"><b>${t('fake')}</b><p>${t('fakeDead')}</p></div>`;
    else {
      if (s.id === 'lovers' || s.id === 'charmed') body += `<p class="big">${esc(t('tap', names(holders)))}</p>`;
      else if (!ui.hide) body += `<p>${esc(t(s.id === 'wolves' ? 'wolvesAre' : 'heldBy', names(holders)))}</p>`;
      if (s.id === 'wolves') {
        if (g.order.some(i => g.p[i].role === 'cobe' && g.p[i].alive) && !g.powersLost) body += `<p class="note">${t('girlTip')}</p>`;
        if (g.rage) body += `<p class="note">${t('rageTip')}</p>`;
      }
      if (s.id === 'minion') body += `<p class="big">${esc(t('wolvesAre', names(E.living(g).filter(i => E.wakesWithWolves(g, i)))))}</p>`;
      if (s.id === 'thief') {
        const must = g.center.every(r => info(r).wolfish);
        body += `<div class="row">${btn('spare', t('thiefShow'))}</div><div class="opts">${g.center.map((r, i) => btn('opt', esc(t('take', rname(r))), x.take === i ? 'on' : '', `data-x="take:${i}"`)).join('')}${must ? '' : btn('opt', t('keep'), x.take === null ? 'on' : '', 'data-x="take:null"')}</div>`;
      }
      if (s.id === 'infect') body += `<div class="opts">${btn('opt', esc(t('infectYes', nameOf(bites[0]))), x.use ? 'on' : '', 'data-x="use:1"')}${btn('opt', t('infectNo'), x.use ? '' : 'on', 'data-x="use:0"')}</div><p>${esc(t('infectTip', nameOf(bites[0])))}</p>`;
      if (s.id === 'witch') {
        if (!g.heal) body += `<p class="note">${t('healUsed')}</p>`;
        else if (!bites.length) body += `<p class="big">${t('nobodyBit')}</p>`;
        else body += `<p class="big">${esc(t('bitten', names(bites)))}</p><div class="opts">${bites.map(b => btn('opt', esc(t('saveWho', nameOf(b))), x.save === b ? 'on' : '', `data-x="save:${b}"`)).join('')}${btn('opt', t('noSave'), x.save ? '' : 'on', 'data-x="save:"')}</div>`;
        body += g.poison ? `<h2>${t('poisonWho')}</h2>${chooser(E.living(g), ui.picks)}` : `<p class="note">${t('poisonUsed')}</p>`;
      }
      if (s.pick) {
        const max = s.id === 'wolves' ? E.wolfBites(g) : s.pick;
        body += `<p>${t(s.exact ? 'pickExact' : 'pickN', max)}</p>${chooser(targets, ui.picks)}`;
        const one = ui.picks[0];
        if (one && s.id === 'seer') { const w = E.isWolf(g, one); body += `<p class="verdict ${w ? 'bad' : ''}" role="status">${t(w ? 'isWolf' : 'notWolf')}</p>`; }
        if (one && s.id === 'fox') { const l = E.foxGroup(g, one), w = l.some(i => E.isWolf(g, i)); body += `<p class="verdict ${w ? 'bad' : ''}" role="status">${esc(t(w ? 'foxYes' : 'foxNo', names(l)))}</p>`; }
      }
      const c = s.custom && g.custom.find(q => q.id === s.role);
      if (c?.desc) body += `<p class="note">${esc(c.desc)}</p>`;
    }
    const art = s.id === 'wolves' ? 'masoi' : s.role;
    return `${dots}<div class="callhead"><div class="callart">${roleArt(art, info(art).team)}</div><div><p>${t('night', g.n)}</p><h1>${esc(title)}</h1></div></div>${say(at === 0 && t('openLine'), call)}${body}${say(sleep)}`;
  }
  function dawnStage(g) {
    const r = E.resolveNight(g), notes = [...r.safe.map(s => t('w_' + s.by, nameOf(s.id))), ...r.turned.filter(i => !ui.picks.includes(i)).map(i => t('w_turned', nameOf(i))), ...r.elder.map(i => t('w_elder', nameOf(i))), ...r.deaths.filter(d => ui.picks.includes(d.id)).map(d => t('l_dead', nameOf(d.id), t('c_' + d.cause)))];
    return `<h1>${t('dawnTitle')}</h1><p>${t('dawnTip')}</p>${notes.length ? `<ul class="log">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : `<p class="big">${t('peaceful')}</p>`}<h2>${t('willDie')}: ${ui.picks.length ? esc(names(ui.picks)) : t('none')}</h2>${chooser(E.living(g), ui.picks)}`;
  }

  function stageBar(g) {
    const undo = btn('undo', t('undo'), '', S.undo ? '' : 'disabled'), p = S.phase;
    if (p === 'dealt') return `${btn('redeal', t('redeal'))}${btn('night', t('startNight', 1), 'prime')}`;
    if (p === 'over') return `${undo}${btn('lobby', t('again'), 'prime')}`;
    if (p === 'night') {
      if (g.step === 'dawn') return `${undo}${btn('dawn', t('dawnGo'), 'prime')}`;
      const s = E.allSteps(g).find(q => q.id === g.step), act = E.stepActive(g, s), blocked = act && ((s.exact && ui.picks.length !== s.pick) || (s.id === 'thief' && ui.extra.take === undefined));
      return `${undo}${btn('step', t(act && s.pick && !s.exact && !ui.picks.length ? 'skip' : 'next'), 'prime', blocked ? 'disabled' : '')}`;
    }
    const one = ui.picks[0];
    if (g.pending.length) return `${undo}${btn('hunter', one ? esc(t('shoot', nameOf(one))) : t('noShoot'), 'prime')}`;
    if (!g.voted) return `${undo}${btn('vote', one ? esc(t('hang', nameOf(one))) : t('noHang'), 'prime')}`;
    return `${undo}${btn('night', t('startNight', g.n + 1), 'prime')}`;
  }

  // ---------- pop-up sheets ----------
  function drawSheet() {
    const s = ui.sheet, x = btn('shut', t('close'), 'text shut'), g = S?.game;
    if (s.kind === 'info') {
      const c = S.host && S.phase === 'lobby' && S.custom.find(q => q.id === s.role);
      return `${bigCard(s.role)}<div class="row">${c ? btn('editCard', t('edit'), '', `data-x="${s.role}"`) + btn('uncustom', t('del'), '', `data-x="${s.role}"`) : ''}${btn('shut', t('close'), 'prime')}</div>`;
    }
    if (s.kind === 'ask') return `<h2>${s.text}</h2><div class="row">${btn('shut', t('cancel'))}${btn('yes', t('confirm'), 'prime')}</div>`;
    if (s.kind === 'spare') return `<div class="two">${g.center.map(r => bigCard(r)).join('')}</div><div class="row">${btn('shut', t('close'), 'prime')}</div>`;
    if (s.kind === 'reveal') return `<h2>${esc(t('passTo', nameOf(s.id)))}</h2>${holdCard(g.p[s.id].role, '')}<div class="row">${btn('shut', t('close'), 'prime')}</div>`;
    if (s.kind === 'log') return `${x}<h2>${t('logT')}</h2>${logList(g.log)}`;
    if (s.kind === 'end') return `${x}<h2>${t('whoWon')}</h2><div class="stack">${['village', 'wolf', 'lovers', 'soitrang', 'thoisao', 'chandoi', 'nobody', 'other'].map(w => btn('end', t('v_' + w), '', `data-x="${w}"`)).join('')}</div>`;
    if (s.kind === 'menu') return `${x}<h2>${t('room')} ${esc(S.code)}</h2><div class="stack">${btn('lang', t('lang'))}${g ? btn('log', t('logT')) + (S.phase !== 'over' ? btn('endAsk', t('endGame')) : '') + btn('lobbyAsk', t('toLobby')) : ''}
      ${link ? btn('hostLink', t('hostLink')) + `<p>${t('hostLinkTip')}</p>` : ''}${btn('closeAsk', t('closeRoom'))}</div>${g ? `<h2>${t('rules')}</h2><div class="rules">${ruleRows()}</div>` : ''}`;
    if (s.kind === 'card') {
      const c = s.card, opt = (v, cur, label) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label}</option>`;
      return `<form data-f="card"><h2>${t('newCard')}</h2><p>${t('customNote')}</p><label for="${id('cn')}">${t('cardName')}</label><input id="${id('cn')}" data-c="name" value="${esc(c.name)}" maxlength="24" autocomplete="off" required>
        <label for="${id('cd')}">${t('cardDesc')}</label><textarea id="${id('cd')}" data-c="desc" maxlength="260" rows="3">${esc(c.desc)}</textarea>
        <label for="${id('ct')}">${t('cardTeam')}</label><select id="${id('ct')}" data-c="team">${['village', 'wolf', 'third'].map(v => opt(v, c.team, t(v))).join('')}</select>
        <label for="${id('cw')}">${t('cardWake')}</label><select id="${id('cw')}" data-c="wake">${['none', 'first', 'every', 'wolves'].map(v => opt(v, c.wake, t('w' + v))).join('')}</select>
        <div class="row">${btn('shut', t('cancel'))}<button class="prime">${t('save')}</button></div></form>`;
    }
    if (s.kind === 'player') {
      const p = S.players.find(q => q.id === s.id), y = g?.p[s.id];
      if (!p) { ui.sheet = null; return ''; }
      const X = `data-x="${p.id}"`;
      return `${x}<h2>${esc(p.name)}</h2>${y && !ui.hide ? `<p>${esc(rname(y.role))}</p>` : ''}<div class="stack">
        ${y ? btn('reveal', t('showCard'), '', X) + (S.phase !== 'dealt' && S.phase !== 'over' ? btn('alive', t(y.alive ? 'markDead' : 'markAlive'), '', X) + (y.alive || g.mayor === p.id ? btn('mayor', t(g.mayor === p.id ? 'unMayor' : 'makeMayor'), '', X) : '') : '')
          : S.phase === 'lobby' ? btn('move', t('moveUp'), '', `${X} data-y="-1"`) + btn('move', t('moveDown'), '', `${X} data-y="1"`) : ''}
        ${p.device && !p.open ? btn('open', t('allow'), '', X) : ''}${p.open || !p.device ? `<p>${t('allowTip')}</p>` : ''}${y ? '' : btn('kick', t('kick'), '', X)}</div>
        ${y && S.phase !== 'over' ? `<label for="${id('role')}">${t('changeRole')}</label><select id="${id('role')}" data-role="${p.id}">${[...Object.keys(ROLES), ...g.custom.map(c => c.id)].map(r => `<option value="${r}" ${r === y.role ? 'selected' : ''}>${esc(ui.hide ? '…' : rname(r))}</option>`).join('')}</select>` : ''}
        <form class="inline" data-f="rename"><label for="${id('ren')}">${t('rename')}</label><input id="${id('ren')}" data-u="ren" value="${esc(ui.ren ?? p.name)}" maxlength="20" autocomplete="off" required><button>${t('save')}</button></form>`;
    }
    return '';
  }

  // ---------- events ----------
  const ask = (text, yes) => openSheet({ kind: 'ask', text, yes });
  const setDeck = deck => act({ a: 'deck', deck });
  async function copy(text) { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { toast(t('copyFail')); } }
  const actions = {
    lang() { lang = 1 - lang; keep.set('lang', lang ? 'en' : 'vi'); render(); },
    otherRoom() { ui.fixed = false; ui.code = ''; render(); },
    async create() { await guard(async () => enter(await call({ op: 'create' }), true)); },
    drop() { exit(); },
    leave() { ask(t('leaveAsk'), async () => { try { await send({ op: 'leave' }); } catch { /* the room may be gone already */ } exit(); }); },
    info(x) { openSheet({ kind: 'info', role: x }); },
    shut() { ui.sheet = null; ui.ren = undefined; render(); },
    yes() { const f = ui.sheet.yes; ui.sheet = null; render(); f(); },
    menu() { openSheet({ kind: 'menu' }); }, log() { openSheet({ kind: 'log' }); }, endAsk() { openSheet({ kind: 'end' }); },
    copy() { copy(link(S.code)); }, hostLink() { copy(link(S.code, session.token)); },
    closeAsk() { ask(t('closeAsk'), async () => { try { await send({ op: 'act', a: 'close' }); } catch (e) { if (e.code !== 'noRoom') return fail(e); } exit(); }); },
    lobbyAsk() { ask(t('lobbyAsk'), () => act({ a: 'lobby' })); }, lobby() { act({ a: 'lobby' }); },
    size(x) { act({ a: 'size', n: S.size + Number(x) }); },
    inc(x) { setDeck({ ...S.deck, [x]: info(x).pair ? 2 : (S.deck[x] ?? 0) + 1 }); }, dec(x) { setDeck({ ...S.deck, [x]: info(x).pair ? 0 : S.deck[x] - 1 }); },
    suggest(x) { setDeck(E.suggestDeck(S.size, x)); }, fill() { setDeck({ ...S.deck, danlang: (S.deck.danlang ?? 0) + E.cardsNeeded(S.deck, S.size) - E.deckCount(S.deck) }); },
    saveDeck() { const d = keep.get('decks') ?? [], deck = Object.fromEntries(Object.entries(S.deck).filter(([r]) => ROLES[r])); if (!Object.keys(deck).length) return; const now = new Date(); d.push({ name: t('savedAs', E.deckCount(deck), `${now.getDate()}/${now.getMonth() + 1} ${String(now.getHours()).padStart(2, 0)}:${String(now.getMinutes()).padStart(2, 0)}`), deck }); keep.set('decks', d.slice(-8)); render(); },
    loadDeck(x) { const d = (keep.get('decks') ?? [])[x]; if (d) setDeck(d.deck); }, dropDeck(x) { const d = keep.get('decks') ?? []; d.splice(x, 1); keep.set('decks', d); render(); },
    newCard() { openSheet({ kind: 'card', card: { name: '', desc: '', team: 'village', wake: 'none' } }); }, editCard(x) { openSheet({ kind: 'card', card: { ...S.custom.find(c => c.id === x) } }); },
    uncustom(x) { ui.sheet = null; act({ a: 'uncustom', id: x }); },
    player(x) { ui.ren = undefined; openSheet({ kind: 'player', id: x }); }, reveal(x) { openSheet({ kind: 'reveal', id: x }); },
    move(x, y) { act({ a: 'move', id: x, by: Number(y) }); }, open(x) { act({ a: 'open', id: x }); }, kick(x) { ui.sheet = null; act({ a: 'kick', id: x }); },
    alive(x) { act({ a: 'alive', id: x, on: !S.game.p[x].alive }); }, mayor(x) { ui.sheet = null; act({ a: 'mayor', id: S.game.mayor === x ? null : x }); },
    deal() { act({ a: 'deal' }); }, redeal() { act({ a: 'deal' }); }, night() { act({ a: 'night' }); }, hide() { ui.hide = !ui.hide; render(); }, undo() { act({ a: 'undo' }); },
    spare() { openSheet({ kind: 'spare' }); },
    pick(x) {
      const g = S.game, multi = S.phase === 'night' && (g.step === 'dawn' ? 99 : g.step === 'wolves' ? E.wolfBites(g) : E.allSteps(g).find(s => s.id === g.step).pick ?? 1);
      if (ui.picks.includes(x)) ui.picks = ui.picks.filter(i => i !== x);
      else ui.picks = [...ui.picks, x].slice(-(multi || 1));
      render();
    },
    opt(x) { const [k, v] = x.split(':'); ui.extra[k] = k === 'take' ? (v === 'null' ? null : Number(v)) : k === 'use' ? v === '1' : v || null; render(); },
    step() { const s = S.game.step, e = ui.extra; act({ a: 'step', step: s, data: s === 'witch' ? { save: e.save, poison: ui.picks[0] } : { targets: ui.picks, take: e.take, use: e.use } }); },
    dawn() { act({ a: 'dawn', deaths: ui.picks }); }, vote() { act({ a: 'vote', id: ui.picks[0] ?? null }); }, hunter() { act({ a: 'hunter', id: ui.picks[0] ?? null }); },
    timer(x) { act({ a: 'timer', sec: Number(x) }); }, end(x) { ui.sheet = null; act({ a: 'end', winner: x }); },
  };
  async function guard(fn) {
    if (busy) return;
    busy = true; root.classList.add('busy'); ui.error = '';
    try { await fn(); } catch (e) { ui.error = t('e_' + (TEXT['e_' + e.code] ? e.code : 'bad')); render(); }
    finally { busy = false; root.classList.remove('busy'); }
  }
  const forms = {
    join() { const name = ui.name.trim(), code = ui.code.trim().toUpperCase(); keep.set('name', name); return guard(async () => enter(await call({ op: 'join', code, name }), false)); },
    async add() { if (await act({ a: 'add', name: ui.add })) { ui.add = ''; render(); } },
    async rename() { if (await act({ a: 'rename', id: ui.sheet.id, name: ui.ren ?? nameOf(ui.sheet.id) })) actions.shut(); },
    async card() { const card = ui.sheet.card; if (await act({ a: 'custom', card })) actions.shut(); },
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b && root.contains(b)) actions[b.dataset.a](b.dataset.x, b.dataset.y);
    else if (e.target === over && ui.sheet?.kind !== 'card') actions.shut();
  });
  root.addEventListener('submit', e => { e.preventDefault(); forms[e.target.dataset.f]?.(); });
  root.addEventListener('input', e => {
    const d = e.target.dataset;
    if (d.u) ui[d.u] = e.target.value;
    if (d.c) ui.sheet.card[d.c] = e.target.value;
  });
  root.addEventListener('change', e => {
    const d = e.target.dataset;
    if (d.r) act({ a: 'rule', key: d.r, on: e.target.checked });
    if (d.role) act({ a: 'role', id: d.role, role: e.target.value });
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && ui.sheet) actions.shut(); });

  // Press and hold to look at a card. Anything that interrupts the press turns it back over.
  function turn(el, on) {
    if (on === el.classList.contains('up')) return;
    el.classList.toggle('up', on);
    if (on && S?.card && S.phase !== 'over' && !S.card.seen) { S.card.seen = true; el.dataset.first = '1'; }
    if (!on && el.dataset.first) { delete el.dataset.first; send({ op: 'seen' }).then(accept, () => { if (S?.card) S.card.seen = false; }); }
  }
  const downAll = () => { root.querySelectorAll('.flip.up').forEach(el => turn(el, false)); if (late) render(); };
  root.addEventListener('pointerdown', e => { const el = e.target.closest('[data-hold]'); if (el && e.button === 0) { try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } turn(el, true); } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(ev, downAll);
  root.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
  root.addEventListener('keydown', e => { const el = e.target.closest('[data-hold]'); if (el && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); turn(el, true); } });
  root.addEventListener('keyup', e => { if (e.target.closest('[data-hold]')) downAll(); });
  root.addEventListener('focusout', e => { if (e.target.matches('[data-hold]')) downAll(); });
  const onVisible = () => { if (document.hidden) downAll(); else { poll(); if (S) wake(S.phase === 'night' && S.host); } };
  document.addEventListener('visibilitychange', onVisible);
  addEventListener('online', poll);

  function tick() {
    for (const el of root.querySelectorAll('[data-timer]')) {
      const s = Math.max(0, Math.ceil((S.timer - Date.now() - clock) / 1000));
      el.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, 0)}` : t('timeUp');
    }
  }
  const beat = setInterval(tick, 500);

  if (start.host) { session = start.host; keep.set('session', session); }
  // Opening an invite to a different room should offer that room, not the old one.
  else if (start.code && session && session.code !== start.code) session = null;
  render(); poll();
  return {
    refresh: poll, get session() { return session; },
    destroy() { stopped = true; clearTimeout(timerId); clearInterval(beat); document.removeEventListener('visibilitychange', onVisible); removeEventListener('online', poll); },
  };
}
