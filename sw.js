/* Service worker: offline support.
   IMPORTANT: on every asset change bump CACHE_VERSION here, the file's ?v=N in
   index.html, and the same URL in SHELL below. */
var CACHE_VERSION = 'v101';
var CACHE_NAME = 'arabic-' + CACHE_VERSION;

// data.js is loaded here too, so every phrase's recording is cached at install
// and the app speaks Arabic offline in the field.
var DATA_JS = 'data.js?v=72';
var SOUNDS_JS = 'sounds.js?v=5';   // the sounds page; its recordings are precached too
var DIVE_JS = 'dive.js?v=10';       // Dive In chapters; their recordings too
importScripts(DATA_JS, SOUNDS_JS, DIVE_JS);

var SHELL = [
  './',
  'index.html',
  'style.css?v=25',
  'firebase-config.js?v=3',
  DATA_JS,
  SOUNDS_JS,
  DIVE_JS,
  'rec.js?v=3',
  'app.js?v=31',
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
        var files = [];
        PHRASES.forEach(function (p) {
          files.push(p.audio || ('audio/' + p.id + '.mp3?v=' + AUDIO_V));   // Arabic
          files.push('audio/he/' + p.id + '.mp3?v=' + AUDIO_V);              // Hebrew prompt
        });
        SOUNDS.forEach(function (sec) {                                    // sounds page
          sec.groups.forEach(function (g) {
            g.items.forEach(function (it) { files.push('audio/sounds/' + it.k + '.mp3?v=' + SOUNDS_V); });
          });
        });
        DIVE.forEach(function (c) {                                       // Dive In chapters
          if (c.soon || c.dir !== 'dive') return;
          c.sections.forEach(function (sec) {
            sec.groups.forEach(function (g) {
              g.items.forEach(function (it) { files.push('audio/dive/' + it.k + '.mp3?v=' + c.v); });
            });
          });
        });
        return Promise.all(files.map(function (f) { return cache.add(f).catch(function () {}); }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      // arabic-rec holds the owner's shared recordings (app.js): never deleted here.
      return Promise.all(keys.map(function (k) { if (k !== CACHE_NAME && k !== 'arabic-rec') return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// A 206 Partial Content response for `bytes=a-b` (or `bytes=a-`, `bytes=-n`) from a full response.
function rangeResponse(req, res) {
  return res.arrayBuffer().then(function (buf) {
    var size = buf.byteLength;
    var m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
    var start = 0, end = size - 1;
    if (m && m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], size - 1); }
    else if (m && m[2]) { start = Math.max(0, size - +m[2]); }
    if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), {
      status: 206, statusText: 'Partial Content',
      headers: {
        'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(end - start + 1),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Navigations: network-first so updates arrive; cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (res) {
        // Only the app's own page is the offline shell; review.html must never
        // replace it.
        if (res.ok && /\/(index\.html)?$/.test(url.pathname)) {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) { c.put('index.html', copy); });
        }
        return res;
      }).catch(function () { return caches.match(/\/(index\.html)?$/.test(url.pathname) ? 'index.html' : req); })
    );
    return;
  }

  // Recordings asked for in pieces (Range: Safari always does this for audio):
  // answer from the full cached file with a 206 slice, else Safari won't play it.
  if (url.origin === self.location.origin && req.headers.has('range')) {
    e.respondWith(
      caches.match(req.url).then(function (hit) {
        return hit || fetch(req.url).then(function (res) {
          if (res.ok) { var copy = res.clone(); caches.open(CACHE_NAME).then(function (c) { c.put(req.url, copy); }); }
          return res;
        });
      }).then(function (res) { return res.ok ? rangeResponse(req, res) : res; })
        .catch(function () { return fetch(req); })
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
