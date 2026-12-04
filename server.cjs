const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const allowed = new Set(['index.html', 'app.js', 'data.js', 'expansion.js', 'style.css', 'edition2.css', 'icon.svg', 'hero.jpg']);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };

http.createServer((request, response) => {
  let resource;
  try {
    resource = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname).replace(/^\//, '') || 'index.html';
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  if (!allowed.has(resource)) {
    response.writeHead(404).end('Not found');
    return;
  }
  fs.readFile(path.join(root, resource), (error, content) => {
    if (error) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'Content-Type': types[path.extname(resource)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    response.end(content);
  });
}).listen(4173, '127.0.0.1', () => console.log('Local: http://127.0.0.1:4173'));
