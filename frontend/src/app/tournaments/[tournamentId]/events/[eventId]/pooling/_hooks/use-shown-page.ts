import { useState } from "react";

import { QueryParams } from "@/services/query-params";

interface ShownPage<T> {
  key: string;
  page: T;
  params: QueryParams;
}

interface ShownPageState<T> extends ShownPage<T> {
  stale: boolean;
}

// Keeps the last page on screen while the next query loads.
export function useShownPage<T>(key: string, page: T | null, params: QueryParams, seed: ShownPage<T>): ShownPageState<T> {
  const [shown, setShown] = useState(seed);
  if (page !== null && page !== shown.page) {
    setShown({ key, page, params });
  }

  if (page === null) {
    return { ...shown, stale: true };
  }
  return { key, page, params, stale: false };
}
