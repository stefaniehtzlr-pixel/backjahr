// Offline-Speicher (Service Worker): legt beim ersten Laden alle Dateien der App im Gerät ab.
// Texte, Code und Inhalte: zuerst aus dem Netz (damit Änderungen nach dem Neuladen sichtbar sind),
// ohne Netz aus dem Speicher. Schriften und Bilder: direkt aus dem Speicher.
// Bei neuen Bildern oder Schriften: Liste unten ergänzen und VERSION erhöhen.
'use strict';
const VERSION = 'backjahr-6';
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/inhalte.js', 'js/speicher.js', 'js/app.js', 'inhalte/backjahr.md',
  'schriften/cormorant-garamond-latin-600-normal.woff2', 'schriften/cormorant-garamond-latin-700-normal.woff2',
  'schriften/plus-jakarta-sans-latin-400-normal.woff2', 'schriften/plus-jakarta-sans-latin-600-normal.woff2',
  'schriften/plus-jakarta-sans-latin-700-normal.woff2',
  'illustrationen/g-hefeteig.jpg', 'illustrationen/g-muerbeteig.jpg', 'illustrationen/g-ruehrteig.jpg',
  'illustrationen/g-eier-trennen-eischnee.jpg', 'illustrationen/g-backform-garprobe.jpg',
  'illustrationen/mai-orangenkuchen.jpg',
  'illustrationen/01-januar.jpg',
  'illustrationen/02-februar.jpg',
  'illustrationen/03-maerz.jpg',
  'illustrationen/04-april.jpg',
  'illustrationen/06-juni.jpg',
  'illustrationen/07-juli.jpg',
  'illustrationen/08-august.jpg',
  'illustrationen/09-september.jpg',
  'illustrationen/10-oktober.jpg',
  'illustrationen/11-november.jpg',
  'illustrationen/12-dezember.jpg',
  'symbole/symbol-192.png', 'symbole/symbol-512.png', 'symbole/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(namen => Promise.all(namen.filter(n => n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const anfrage = e.request;
  if (anfrage.method !== 'GET' || new URL(anfrage.url).origin !== location.origin) return;
  const fest = /\.(woff2|jpg|png|webp)$/.test(new URL(anfrage.url).pathname);
  if (fest) {
    e.respondWith(caches.match(anfrage).then(t => t || fetch(anfrage)));
    return;
  }
  e.respondWith(
    fetch(anfrage).then(antwort => {
      if (antwort.ok) { const kopie = antwort.clone(); caches.open(VERSION).then(c => c.put(anfrage, kopie)); }
      return antwort;
    }).catch(() => caches.match(anfrage, { ignoreSearch: true }))
  );
});
