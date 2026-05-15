const CACHE_NAME = 'billprods-v3';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.webp',
];

// ─────────────────────────────────────────────────────────
// Install — pre-cache core shell assets
// ─────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// ─────────────────────────────────────────────────────────
// Activate — remove stale caches
// ─────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => k !== CACHE_NAME && caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ─────────────────────────────────────────────────────────
// Share Target handler (MUST come before the generic fetch)
// When the user shares an image/PDF from their phone the OS
// sends a POST to /share-target. We intercept it here,
// extract the file, cache it in a special store, redirect
// the browser to /, and then notify the open app window.
// ─────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // ── Share Target POST intercept ──────────────────────
  if (url.pathname.startsWith('/share-target') && event.request.method === 'POST') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const files = [];
          
          // Iteratively search for all files to bypass any OS/browser name mangling
          for (const [key, value] of formData.entries()) {
            // A File/Blob object from FormData will have a 'name' and 'size'
            if (value && typeof value === 'object' && 'arrayBuffer' in value) {
              files.push(value);
            }
          }

          if (files.length > 0) {
            // ALWAYS write to the cache. The active window created by the share intent
            // will soon be redirected to / and will read this cache on startup.
            // Wrap the raw File objects in Responses and store them directly.
            // This is instantly fast and avoids any Base64 JS memory crashes.
            const cache = await caches.open('share-target-queue');
            
            // Clear existing files just in case to avoid stale files
            const existingKeys = await cache.keys();
            for (const req of existingKeys) {
               await cache.delete(req);
            }

            for (let i = 0; i < files.length; i++) {
              const file = files[i];
              const response = new Response(file, {
                headers: {
                  'Content-Type': file.type || 'application/octet-stream',
                  'X-File-Name': encodeURIComponent(file.name || 'shared-file'),
                }
              });
              await cache.put(`/pending-share-file-${i}`, response);
            }

            // Also broadcast to any OTHER previously open background clients
            // Since postMessage doesn't easily transmit File objects cross-context without
            // structure cloning bugs in some older SW implementations, we just tell them to check cache.
            const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            clients.forEach((client) => {
              client.postMessage({ type: 'SHARE_TARGET_ARRIVED' });
            });
          }
        } catch (err) {
          console.error('[SW] Share target error:', err);
        }

        // Redirect back to the app root after handling
        return Response.redirect('/', 303);
      })()
    );
    return; // skip the generic fetch handler below
  }

  // ─────────────────────────────────────────────────────
  // Generic fetch — skip non-http and mutations
  if (!event.request.url.startsWith('http')) return;
  if (event.request.method !== 'GET') return;

  // Network-only for API and esm.sh runtime imports
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('esm.sh') ||
    url.pathname.startsWith('/api/')
  ) {
    return; // fallback to browser default (network)
  }

  // Stale-while-revalidate for shell assets and CDNs
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fresh = fetch(event.request).then((resp) => {
        if (resp && resp.status === 200 && (resp.type === 'basic' || resp.type === 'cors')) {
          caches.open(CACHE_NAME).then((c) => c.put(event.request, resp.clone()));
        }
        return resp;
      }).catch(() => {
        // Offline — return cached version if available
      });
      return cached || fresh;
    })
  );
});