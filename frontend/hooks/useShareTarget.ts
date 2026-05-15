import { useEffect, useCallback } from 'react';

export type SharedFilePayload = File[];

/**
 * useShareTarget
 *
 * Listens for files shared to the app via the Web Share Target API.
 *
 * Two scenarios are handled:
 *  1. App was already open  → the Service Worker sends a postMessage immediately.
 *  2. App was launched by a share → the SW stored the files in a cache entry
 *     ("/pending-share") which we fetch and consume on mount.
 *
 * @param onFiles  Callback fired with the SharedFilePayload when a share arrives.
 */
export function useShareTarget(onFiles: (payload: SharedFilePayload) => void) {

  // Removed custom base64 parser logic because it is now natively supported using File objects

  useEffect(() => {
    // ── 1. Listen for postMessage from SW (app was open) ─────────────────────
    const handleMessage = (event: MessageEvent) => {
      // SW now just tells us to check the cache!
      if (event.data?.type === 'SHARE_TARGET_ARRIVED') {
        console.log('[ShareTarget] SW pinged that file arrived. Checking cache...');
        checkPendingShare();
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleMessage);

    // ── 2. Check cache for pending share (app was launched by share) ──────────
    const checkPendingShare = async () => {
      try {
        if (!('caches' in window)) return;
        const cache = await caches.open('share-target-queue');
        
        const keys = await cache.keys();
        const pendingRequests = keys.filter(req => req.url.includes('/pending-share-file'));
        
        if (pendingRequests.length > 0) {
          const files: File[] = [];
          for (const req of pendingRequests) {
            const response = await cache.match(req);
            if (response) {
              const blob = await response.blob();
              const name = decodeURIComponent(response.headers.get('X-File-Name') || 'shared-file');
              const type = response.headers.get('Content-Type') || blob.type || 'application/octet-stream';
              files.push(new File([blob], name, { type }));
              await cache.delete(req);
            }
          }

          if (files.length > 0) {
            console.log(`[ShareTarget] Extracted ${files.length} raw Files from pending cache`);
            onFiles(files);
          }
        }
      } catch (err) {
        console.error('[ShareTarget] Error reading pending share cache:', err);
      }
    };

    checkPendingShare();

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleMessage);
    };
  }, [onFiles]);

  return {};
}
