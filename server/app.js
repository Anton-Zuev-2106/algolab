import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';
import { openDatabase } from './db/pool.js';
import { Repository } from './db/repositories.js';
import { Auth } from './auth.js';
import { createRoutes } from './routes.js';
const root = resolve(fileURLToPath(new URL('../client/', import.meta.url)));
export function createApplication(databasePath) {
  const db = openDatabase(databasePath), route = createRoutes(new Repository(db), new Auth());
  const headers = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'", 'Cache-Control': 'no-store' };
  const server = createServer(async (req, res) => {
    try {
      let url;
      try { url = new URL(req.url, 'http://localhost'); }
      catch { throw Object.assign(new Error('Некорректный адрес запроса.'), { status: 400 }); }
      if (url.pathname.startsWith('/api/')) {
        if (!['GET', 'POST', 'PATCH'].includes(req.method)) throw Object.assign(new Error('Метод не поддерживается.'), { status: 405 });
        let body = {};
        if (req.method !== 'GET') {
          const origin = req.headers.origin;
          if (origin) {
            let source;
            try { source = new URL(origin); } catch { }
            if (!source || !['http:', 'https:'].includes(source.protocol) || source.host !== req.headers.host)
              throw Object.assign(new Error('Запрос с другого сайта запрещён.'), { status: 403 });
          }
          if (!req.headers['content-type']?.startsWith('application/json')) throw Object.assign(new Error('Ожидается JSON.'), { status: 415 });
          let raw = ''; for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw) > 65536) throw Object.assign(new Error('Слишком большой запрос.'), { status: 413 }); }
          try { body = JSON.parse(raw || '{}'); if (!body || Array.isArray(body) || typeof body !== 'object') throw new Error(); } catch { throw Object.assign(new Error('Некорректный JSON.'), { status: 400 }); }
        }
        const result = await route(req, url, body); res.writeHead(result.status || 200, { ...headers, 'Content-Type': 'application/json; charset=utf-8', ...result.headers }); res.end(JSON.stringify(result.data)); return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') throw Object.assign(new Error('Метод не поддерживается.'), { status: 405 });
      let pathname;
      try { pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname); }
      catch { throw Object.assign(new Error('Некорректное кодирование адреса.'), { status: 400 }); }
      const path = resolve(root, '.' + pathname);
      if (!path.startsWith(root + sep) && path !== resolve(root, 'index.html')) throw Object.assign(new Error('Доступ запрещён.'), { status: 403 });
      const data = await readFile(path); const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[extname(path)] || 'application/octet-stream';
      res.writeHead(200, { ...headers, 'Content-Type': type + '; charset=utf-8' }); res.end(req.method === 'HEAD' ? undefined : data);
    } catch (e) { const status = e.status || (e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500); if (status === 500) console.error(e); res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: status === 500 ? 'Внутренняя ошибка сервера.' : e.message })); }
  });
  server.requestTimeout = 15000; server.headersTimeout = 10000;
  return { server, db };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { server, db } = createApplication(process.env.DATABASE_PATH || fileURLToPath(new URL('../data/visualizer.sqlite', import.meta.url)));
  const port = Number(process.env.PORT || 3210), host = process.env.HOST || '127.0.0.1';
  server.listen(port, host, () => console.log(`Визуализатор запущен: http://${host}:${port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
