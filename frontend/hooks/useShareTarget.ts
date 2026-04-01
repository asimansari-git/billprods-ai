import { useEffect, useCallback } from 'react';

export type SharedFilePayload = File;

/**
 * useShareTarget
 *
 * Listens for files shared to the app via the Web Share Target API.
 *
 * Two scenarios are handled:
 *  1. App was already open  → the Service Worker sends a postMessage immediately.
 *  2. App was launched by a share → the SW stored the file in a cache entry
 *     ("/pending-share") which we fetch and consume on mount.
 *
 * @param onFile  Callback fired with the SharedFilePayload when a share arrives.
 */
export function useShareTarget(onFile: (payload: SharedFilePayload) => void) {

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
        
        const response = await cache.match('/pending-share-file');
        if (response) {
          // Consume and delete so it doesn't fire again
          await cache.delete('/pending-share-file');
          
          const blob = await response.blob();
          const name = decodeURIComponent(response.headers.get('X-File-Name') || 'shared-file');
          const type = response.headers.get('Content-Type') || blob.type || 'application/octet-stream';
          const file = new File([blob], name, { type });

          console.log('[ShareTarget] Extracted raw File from pending cache:', file.name, file.size);
          // @ts-ignore - we pass a File directly instead of the old payload
          onFile(file);
        }
      } catch (err) {
        console.error('[ShareTarget] Error reading pending share cache:', err);
      }
    };

    checkPendingShare();

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleMessage);
    };
  }, [onFile]);

  return {};
}
