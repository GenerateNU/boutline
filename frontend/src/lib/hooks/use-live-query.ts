import { useEffect, useRef, useState } from "react";

import { errorMessage } from "@/utils/error-message";

export const LIVE_POLL_INTERVAL_MS = 10_000;

export interface LiveQuerySeed<T> {
  key: string;
  value: T;
}

export interface LiveQueryOptions<T> {
  seed?: LiveQuerySeed<T>;
  enabled?: boolean;
  keepPrevious?: boolean;
  poll?: boolean;
}

export interface LiveQuery<T> {
  value: T | null;
  error: string | null;
  updatedAt: number | null;
  failing: boolean;
  retry: () => void;
}

interface Settled<T> {
  key: string | null;
  value: T | null;
  error: string | null;
  updatedAt: number | null;
  failing: boolean;
}

// Matches no key, so the current one loads again.
const UNSETTLED = { key: null, value: null, error: null, updatedAt: null, failing: false };

function useLiveQuery<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
  { seed, enabled = true, keepPrevious = false, poll: repeat = true }: LiveQueryOptions<T> = {},
): LiveQuery<T> {
  const [settled, setSettled] = useState<Settled<T>>(() =>
    seed
      ? { ...UNSETTLED, key: seed.key, value: seed.value }
      : (UNSETTLED as Settled<T>),
  );
  const [lastKey, setLastKey] = useState(key);
  const [attempt, setAttempt] = useState(0);
  // Any key change reloads, even back to the seed's, while the other is pending.
  if (key !== lastKey) {
    setLastKey(key);
    setSettled((prev) => ({ ...prev, key: null }));
  }
  const fresh = settled.key === key;
  const loadRef = useRef(load);
  const loadedRef = useRef(fresh && settled.error === null);
  useEffect(() => {
    loadRef.current = load;
    loadedRef.current = fresh && settled.error === null;
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight = false;
    let lastAttempt = Date.now();

    // Each effect run owns one controller, so an abort is the ticket that drops a late response.
    async function poll() {
      timer = undefined;
      inFlight = true;
      lastAttempt = Date.now();
      try {
        const value = await loadRef.current(signal);
        if (signal.aborted) {
          return;
        }
        setSettled({ key, value, error: null, updatedAt: Date.now(), failing: false });
      } catch (caught) {
        if (signal.aborted) {
          return;
        }
        // A failed poll keeps the value; only a failed first load shows an error.
        setSettled((prev) =>
          prev.key === key && prev.error === null
            ? { ...prev, failing: true }
            : { ...UNSETTLED, key, error: errorMessage(caught) },
        );
      }
      inFlight = false;
      schedule(LIVE_POLL_INTERVAL_MS);
    }

    function schedule(delay: number) {
      if (!repeat || document.visibilityState === "hidden") {
        return;
      }
      timer = setTimeout(poll, delay);
    }

    // Hidden tabs stop polling; on return, catch up at once if a full interval has passed.
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        clearTimeout(timer);
        timer = undefined;
        return;
      }
      if (inFlight || timer !== undefined) {
        return;
      }
      schedule(Math.max(0, LIVE_POLL_INTERVAL_MS - (Date.now() - lastAttempt)));
    }

    if (loadedRef.current) {
      schedule(LIVE_POLL_INTERVAL_MS);
    } else {
      poll();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [key, enabled, repeat, attempt]);

  const retry = () => setAttempt((n) => n + 1);
  const visible = fresh || keepPrevious;

  return {
    value: visible ? settled.value : null,
    error: fresh ? settled.error : null,
    updatedAt: fresh ? settled.updatedAt : null,
    failing: fresh && settled.failing,
    retry,
  };
}

export { useLiveQuery };
