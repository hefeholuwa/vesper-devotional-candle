import { useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

export function useWakeLock(enabled: boolean, isActiveSession: boolean) {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const [supported] = useState<boolean>(
    () => typeof navigator !== 'undefined' && 'wakeLock' in navigator,
  );
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (!supported) return;

    const acquire = async () => {
      if (!enabled || !isActiveSession || document.visibilityState !== 'visible') {
        if (sentinelRef.current && !sentinelRef.current.released) {
          await sentinelRef.current.release().catch(() => {});
          sentinelRef.current = null;
        }
        setIsLocked(false);
        return;
      }

      try {
        const nav = navigator as Navigator & {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        const sentinel = await nav.wakeLock.request('screen');
        sentinelRef.current = sentinel;
        setIsLocked(true);
      } catch {
        setIsLocked(false);
      }
    };

    void acquire();

    const handleVisibility = () => {
      void acquire();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinelRef.current && !sentinelRef.current.released) {
        void sentinelRef.current.release().catch(() => {});
      }
      sentinelRef.current = null;
    };
  }, [enabled, isActiveSession, supported]);

  return { supported, isLocked };
}
