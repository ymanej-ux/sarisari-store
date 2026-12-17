/* Service worker: saves the app files on the phone so the app opens without internet.
   Change CACHE_NAME (v1 -> v2) every time an app file changes, so phones get the new copy. */
var CACHE_NAME = "tindahan-ko-v2";
var FILES = [
  "./",
  "./index.html",
  "./style.css?v=1",
  "./app.js?v=2",
  "./manifest.webmanifest",
  "./icons/favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return cache.addAll(FILES);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (names) {
        return Promise.all(
          names
            .filter(function (name) {
              return name !== CACHE_NAME;
            })
            .map(function (name) {
              return caches.delete(name);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

// Cache first: use the saved copy, and fall back to the network.
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: false }).then(function (cached) {
      return cached || fetch(event.request);
    })
  );
});
