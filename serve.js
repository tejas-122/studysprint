import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 4173);
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/planner.js', ['planner.js', 'text/javascript']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['/dm-sans.woff2', ['dm-sans.woff2', 'font/woff2']],
  ['/study-fox.webp', ['study-fox.webp', 'image/webp']],
]);

createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const file = files.get(path);
  if (!file || !['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(404).end('Page not found');
    return;
  }
  const [name, type] = file;
  try {
    const body = await readFile(new URL(name, import.meta.url));
    response.writeHead(200, {
      'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8` : type,
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(500).end('Unable to read the app file');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`StudySprint is running at http://127.0.0.1:${port}`);
});
