const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.txt':'text/plain' };
const tmdb = require('../api/tmdb');
const torrent = require('../api/torrent');
const port = Number(process.env.PORT) || 4180;
http.createServer(async (req, res) => {
  res.status = code => { res.statusCode = code; return res; };
  res.json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/tmdb') return await tmdb(req, res);
    if (['/api/torrent','/moviesearch/torrent_proxy.php'].includes(url.pathname)) return await torrent(req, res);
    if (!['GET','HEAD'].includes(req.method)) return res.status(405).end();
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep)) return res.status(403).end();
    const body = await fs.readFile(file);
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.status(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Toolbox preview: http://127.0.0.1:${port}/moviesearch/`));
