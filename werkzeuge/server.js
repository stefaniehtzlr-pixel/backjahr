// Kleiner lokaler Webserver für die Vorschau, ohne Zusatzinstallation.
// Aufruf: node werkzeuge/server.js   → http://localhost:8080
// material/ wird bewusst nicht ausgeliefert.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 8080;
const TYPEN = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
};

http.createServer((req, res) => {
  let pfad = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (pfad.endsWith('/')) pfad += 'index.html';
  const datei = path.normalize(path.join(ROOT, pfad));
  const rel = path.relative(ROOT, datei);
  if (rel.startsWith('..') || /^(material|\.git|\.claude)([\\/]|$)/.test(rel)) { res.writeHead(404); return res.end('Nicht gefunden'); }
  fs.readFile(datei, (err, daten) => {
    if (err) { res.writeHead(404); return res.end('Nicht gefunden'); }
    res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(daten);
  });
}).listen(PORT, () => console.log(`Backjahr läuft auf http://localhost:${PORT}`));
