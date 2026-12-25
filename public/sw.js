'use strict';
// Service worker: app shell works offline; API calls always go to the network,
// except Knowledge Hub reads, which fall back to the last copy when offline.

const VERSION = 'root-v39';
const SHELL = ['/', '/index.html', '/styles.css?v=39', '/i18n.js?v=39', '/kerala-locations.js?v=39', '/community.js?v=39', '/app.js?v=39', '/manifest.webmanifest', '/root-logo.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // e.g. Razorpay checkout
  if (url.pathname.startsWith('/uploads/')) return; // photos: browser HTTP cache, keeps the SW cache bounded

  if (url.pathname.startsWith('/api/')) {
    if (url.pathname.startsWith('/api/knowledge') || url.pathname === '/api/meta') {
      e.respondWith(fetch(req).then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req)));
    }
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/index.html')));
    return;
  }

  // Static assets: network-first for JS/CSS so updates appear immediately; fallback to cache offline.
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
