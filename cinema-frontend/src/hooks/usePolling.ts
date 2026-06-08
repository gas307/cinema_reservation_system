import { useEffect, useRef } from 'react';

interface UsePollingOptions {
  fn: () => Promise<void>;
  intervalMs: number;
  enabled: boolean;
  stopCondition: () => boolean;
}

export function usePolling({ fn, intervalMs, enabled, stopCondition }: UsePollingOptions): void {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const stopConditionRef = useRef(stopCondition);
  stopConditionRef.current = stopCondition;

  useEffect(() => {
    if (!enabled || stopConditionRef.current()) return;

    const interval = setInterval(() => {
      if (stopConditionRef.current()) {
        clearInterval(interval);
        return;
      }
      fnRef.current();
    }, intervalMs);

    return () => clearInterval(interval);
  }, [enabled, intervalMs]);
}
