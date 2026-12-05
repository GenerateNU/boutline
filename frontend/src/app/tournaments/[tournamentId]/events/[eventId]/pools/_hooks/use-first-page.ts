import { useEffect, useRef, useState } from "react";

import { errorMessage } from "@/utils/error-message";

interface Seed<T> {
  key: string;
  page: T;
}

interface Settled<T> {
  key: string;
  page: T | null;
  error: string | null;
}

// Null while loading; seed is initial only.
function useFirstPage<T>(key: string, seed: Seed<T>, load: () => Promise<T>) {
  const [settled, setSettled] = useState<Settled<T>>({
    key: seed.key,
    page: seed.page,
    error: null,
  });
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

  // Empty key forces a refetch.
  const retry = () => setSettled({ key: "", page: null, error: null });

  return {
    page: fresh ? settled.page : null,
    error: fresh ? settled.error : null,
    retry,
  };
}

export { useFirstPage };
