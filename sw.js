/* Service worker: offline support.
   IMPORTANT: on every asset change bump CACHE_VERSION here, the file's ?v=N in
   index.html, and the same URL in SHELL below. */
var CACHE_VERSION = 'v11';
var CACHE_NAME = 'arabic-' + CACHE_VERSION;

// data.js is loaded here too, so every phrase's recording is cached at install
// and the app speaks Arabic offline in the field.
var DATA_JS = 'data.js?v=11';
importScripts(DATA_JS);

var SHELL = [
  './',
  'index.html',
  'style.css?v=5',
  'firebase-config.js?v=1',
  DATA_JS,
  'app.js?v=5',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

// Cross-origin hosts we runtime-cache (fonts + Firebase SDK scripts).
// Firebase *data* (firebaseio.com) is never cached: the app keeps its own copy.
var RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL).then(function () {
        // Recordings one by one: a missing file must not break the install.
        return Promise.all(PHRASES.map(function (p) {
          return cache.add(p.audio || ('audio/' + p.id + '.mp3?v=' + AUDIO_V)).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE_NAME) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Navigations: network-first so updates arrive; cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put('index.html', copy); });
        return res;
      }).catch(function () { return caches.match('index.html'); })
    );
    return;
  }

  // Same-origin assets (incl. recordings): cache-first, immutable thanks to ?v=N.
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
          return res;
        });
      })
    );
    return;
  }

  // Fonts / Firebase SDKs: stale-while-revalidate.
  if (RUNTIME_HOSTS.indexOf(url.hostname) !== -1) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var refresh = fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put(req, copy); });
          return res;
        }).catch(function () { return hit; });
        return hit || refresh;
      })
    );
  }
});
