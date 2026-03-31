const CACHE_NAME = 'billprods-v2';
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
  if (url.pathname === '/share-target' && event.request.method === 'POST') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const file = formData.get('file');   // matches manifest params.files[0].name

          if (file && file instanceof File) {
            // Store the file temporarily in a dedicated cache entry
            // that the app window will read and consume.
            const arrayBuffer = await file.arrayBuffer();
            const stored = {
              name: file.name,
              type: file.type,
              size: file.size,
              // Store as base64 so it survives serialisation
              dataBase64: bufferToBase64(arrayBuffer),
              receivedAt: Date.now(),
            };

            // Broadcast to ALL open clients (app windows)
            const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            if (clients.length > 0) {
              // App is already open — send the file directly via postMessage
              clients.forEach((client) => {
                client.postMessage({ type: 'SHARE_TARGET_FILE', payload: stored });
              });
            } else {
              // App is not open — persist to cache, app will pick it up on launch
              const cache = await caches.open('share-target-queue');
              const jsonResponse = new Response(JSON.stringify(stored), {
                headers: { 'Content-Type': 'application/json' },
              });
              await cache.put('/pending-share', jsonResponse);
            }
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

// ─────────────────────────────────────────────────────────
// Helper — ArrayBuffer → base64 string
// ─────────────────────────────────────────────────────────
function bufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return self.btoa(binary);
}