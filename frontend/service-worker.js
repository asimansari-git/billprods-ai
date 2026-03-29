const CACHE_NAME = 'billprod-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.tailwindcss.com',
  'https://cdn-icons-png.flaticon.com/512/2933/2933116.png'
];

// Install event - cache basic assets
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

// Activate event - cleanup old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch event - Stale-while-revalidate for UI, Network-only for API
self.addEventListener('fetch', (event) => {
  // Ignore non-http requests (e.g. chrome-extension://, data:)
  if (!event.request.url.startsWith('http')) return;

  const url = new URL(event.request.url);

  // 1. NETWORK ONLY: Do not cache Gemini API calls or POST requests
  if (url.hostname.includes('googleapis.com') || event.request.method !== 'GET') {
    return; // Fallback to browser default (network)
  }

  // 2. STALE-WHILE-REVALIDATE: For App Code, UI, and CDNs
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        // Cache new successful requests
        // We cache 'basic' (same-origin) and 'cors' (external CDNs like esm.sh)
        if (networkResponse && networkResponse.status === 200 && (networkResponse.type === 'basic' || networkResponse.type === 'cors')) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch((err) => {
        // Network failed (offline), consume error silently if we have a cache
        console.log("Network request failed, using cache if available.");
      });

      // Return cached response immediately if available, otherwise wait for network
      return cachedResponse || fetchPromise;
    })
  );
});