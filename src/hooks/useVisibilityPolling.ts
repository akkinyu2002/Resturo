import { useEffect, useRef } from 'react';

/**
 * Adaptive polling hook that stops automatically when the browser tab is hidden
 * to protect Apps Script quotas and customer battery/mobile data.
 */
export function useVisibilityPolling(
  callback: () => void | Promise<void>,
  intervalMs: number,
  enabled: boolean,
): void {
  const savedCallback = useRef(callback);
  savedCallback.current = callback;

  useEffect(() => {
    if (!enabled) return;

    let timerId: number | null = null;

    const start = () => {
      if (timerId !== null) return;
      timerId = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void savedCallback.current();
        }
      }, intervalMs);
    };

    const stop = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void savedCallback.current();
        start();
      } else {
        stop();
      }
    };

    if (document.visibilityState === 'visible') {
      start();
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs, enabled]);
}
