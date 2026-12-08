import { useEffect, useRef, useState } from "react";

import { errorMessage } from "@/utils/error-message";

interface Seed<T> {
  key: string;
  page: T;
}

interface Settled<T> {
  key: string | null;
  page: T | null;
  error: string | null;
}

// Matches no key, so the current one loads again.
const UNSETTLED = { key: null, page: null, error: null };

// Null while loading; seed is initial only.
function useFirstPage<T>(key: string, seed: Seed<T>, load: () => Promise<T>) {
  const [settled, setSettled] = useState<Settled<T>>({
    key: seed.key,
    page: seed.page,
    error: null,
  });
  const [lastKey, setLastKey] = useState(key);
  // Any key change reloads, even back to the seed's, while the other is pending.
  if (key !== lastKey) {
    setLastKey(key);
    setSettled(UNSETTLED);
  }
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  const fresh = settled.key === key;

  useEffect(() => {
    if (fresh) {
      return;
    }
    // Drops stale responses.
    let ignore = false;
    async function loadFirstPage() {
      try {
        const page = await loadRef.current();
        if (!ignore) {
          setSettled({ key, page, error: null });
        }
      } catch (caught) {
        if (!ignore) {
          setSettled({ key, page: null, error: errorMessage(caught) });
        }
      }
    }
    loadFirstPage();
    return () => {
      ignore = true;
    };
  }, [key, fresh]);

  const retry = () => setSettled(UNSETTLED);

  return {
    page: fresh ? settled.page : null,
    error: fresh ? settled.error : null,
    retry,
  };
}

export { useFirstPage };
