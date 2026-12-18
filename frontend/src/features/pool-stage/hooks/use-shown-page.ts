import { useState } from "react";

interface ShownPage<T, Q> {
  key: string;
  page: T;
  query: Q;
}

interface ShownPageState<T, Q> extends ShownPage<T, Q> {
  stale: boolean;
}

// Keeps the last page, and the query that fetched it, on screen while the next query loads.
export function useShownPage<T, Q>(key: string, page: T | null, query: Q, seed: ShownPage<T, Q>): ShownPageState<T, Q> {
  const [shown, setShown] = useState(seed);
  if (page !== null && page !== shown.page) {
    setShown({ key, page, query });
  }

  if (page === null) {
    return { ...shown, stale: true };
  }
  return { key, page, query, stale: false };
}
