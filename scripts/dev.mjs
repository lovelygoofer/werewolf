// Local development: serves public/ and the API with rooms kept in memory.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from '../api/room.js';
import { memoryStore } from '../public/shared/core.js';

const root = fileURLToPath(new URL('../public/', import.meta.url)), store = memoryStore(), port = Number(process.env.PORT || 3000);
const { headers } = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url)));
const security = Object.fromEntries(headers[0].headers.map(h => [h.key, h.value]));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  for (const [k, v] of Object.entries(security)) res.setHeader(k, v);
  let pathname;
  try { pathname = new URL(req.url, 'http://x').pathname; } catch { res.writeHead(400).end(); return; }
  if (pathname === '/api/room') {
    if (req.method !== 'POST') { res.writeHead(405).end(); return; }
    const chunks = []; for await (const c of req) chunks.push(c);
    const out = await serve(new Request('http://x/api/room', { method: 'POST', body: Buffer.concat(chunks) }), store);
    res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text()); return;
  }
  try {
    const file = join(root, normalize(decodeURIComponent(pathname)));
    if (!file.startsWith(root)) throw 0;
    const path = file.endsWith('/') ? file + 'index.html' : file, data = await readFile(path);
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' }).end(data);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, () => {
  console.log(`http://localhost:${port}`);
  for (const l of Object.values(networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`http://${l.address}:${port}  (same Wi-Fi)`);
});
