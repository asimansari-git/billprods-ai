import { useEffect, useCallback } from 'react';

export interface SharedFilePayload {
  name: string;
  type: string;
  size: number;
  dataBase64: string;
  receivedAt: number;
}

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

  // ── Convert base64 back to a real File object ──────────────────────────────
  const base64ToFile = useCallback((payload: SharedFilePayload): File => {
    const byteString = atob(payload.dataBase64);
    const byteArray = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      byteArray[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([byteArray], { type: payload.type });
    return new File([blob], payload.name, { type: payload.type });
  }, []);

  useEffect(() => {
    // ── 1. Listen for postMessage from SW (app was open) ─────────────────────
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SHARE_TARGET_FILE') {
        const payload: SharedFilePayload = event.data.payload;
        console.log('[ShareTarget] File received via postMessage:', payload.name);
        onFile(payload);
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleMessage);

    // ── 2. Check cache for pending share (app was launched by share) ──────────
    const checkPendingShare = async () => {
      try {
        if (!('caches' in window)) return;
        const cache = await caches.open('share-target-queue');
        const response = await cache.match('/pending-share');
        if (response) {
          const payload: SharedFilePayload = await response.json();
          // Consume it — delete so it doesn't fire again on next launch
          await cache.delete('/pending-share');
          console.log('[ShareTarget] File found in pending cache:', payload.name);
          onFile(payload);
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

  // Expose the helper so callers can convert payload → File if needed
  return { base64ToFile };
}
