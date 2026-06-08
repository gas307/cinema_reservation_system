import { useEffect, useRef, useState } from 'react';

export function useCountdown(expiresAt: string, onExpired: () => void): number {
  const calcRemaining = (): number => {
    const diff = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.floor(diff / 1000));
  };

  const [remainingSeconds, setRemainingSeconds] = useState<number>(calcRemaining);
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  useEffect(() => {
    setRemainingSeconds(calcRemaining());

    const interval = setInterval(() => {
      const remaining = calcRemaining();
      setRemainingSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        onExpiredRef.current();
      }
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);

  return remainingSeconds;
}
