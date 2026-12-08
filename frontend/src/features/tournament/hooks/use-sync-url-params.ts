import { useEffect, useRef } from "react";

import { useTournamentFilters } from "./use-tournament-filters";

function paramsEqual(a: Record<string, string | undefined>, b: Record<string, string | undefined>) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => a[key] === b[key]);
}

// Keeps the given params committed to the URL as they change, so leaving by browser history
// (back, or a reload) restores them. Runs every render rather than depending on `params` itself
// (a new object each time) or on setFilters (an unstable identity), bailing out via its own
// equality check instead.
export function useSyncUrlParams(params: Record<string, string | undefined>) {
  const { setFilters } = useTournamentFilters();
  const setFiltersRef = useRef(setFilters);
  const lastApplied = useRef<Record<string, string | undefined> | null>(null);

  useEffect(() => {
    setFiltersRef.current = setFilters;
  });

  useEffect(() => {
    if (lastApplied.current && paramsEqual(lastApplied.current, params)) {
      return;
    }
    lastApplied.current = params;
    setFiltersRef.current(params);
  });
}
