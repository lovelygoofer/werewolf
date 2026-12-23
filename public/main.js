// Starts the real site: talks to /api/room and remembers this device in localStorage.
import { inject } from '@vercel/analytics';
import { createApp } from './app.js';

// Initialize Vercel Web Analytics
inject();

const memory = {};
const keep = {
  get(k) { try { return JSON.parse(localStorage.getItem('masoi.' + k)); } catch { return memory[k] ?? null; } },
  set(k, v) { memory[k] = v; try { localStorage.setItem('masoi.' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
async function call(body) {
  let res, data;
  try {
    res = await fetch('/api/room', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
    data = await res.json();
  } catch { throw Object.assign(new Error('network'), { code: 'network' }); }
  if (!res.ok) throw Object.assign(new Error(data.error), { code: data.error ?? 'server' });
  return data;
}
const link = (code, token) => `${location.origin}/#${token ? `host-${code}-${token}` : code}`;

const start = {}, h = location.hash.slice(1), hostHash = h.match(/^host-([A-Z]{4})-([0-9a-f]{32})$/);
if (hostHash) start.host = { code: hostHash[1], token: hostHash[2], host: true };
else if (/^[A-Za-z]{4}$/.test(h)) start.code = h.toUpperCase();
if (h) history.replaceState(null, '', location.pathname);
addEventListener('hashchange', () => location.reload());

createApp(document.getElementById('app'), { call, keep, link, start });
