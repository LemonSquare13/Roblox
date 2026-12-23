import http from 'node:http';
import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const files = {
    '/': 'public/index.html',
    '/game.js': 'public/game.js',
    '/three.js': 'node_modules/three/build/three.module.js'
  };
  if (!Object.hasOwn(files, url)) { res.writeHead(404); return res.end('Not found'); }
  try {
    const body = await readFile(path.join(root, files[url]));
    res.writeHead(200, { 'Content-Type': url === '/' ? 'text/html; charset=utf-8' : 'text/javascript' });
    res.end(body);
  } catch {
    res.writeHead(500); res.end('Missing file. Did you run npm install?');
  }
}).listen(PORT, '0.0.0.0', () => {
  console.log(`On this computer: http://localhost:${PORT}`);
  if (!process.env.RENDER) for (const n of Object.values(os.networkInterfaces()).flat())
    if (n.family === 'IPv4' && !n.internal) console.log(`On your phone (same Wi-Fi): http://${n.address}:${PORT}`);
});
