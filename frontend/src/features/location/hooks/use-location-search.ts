"use client";

import { useState } from "react";

import { searchLocations } from "@/features/location/services/searchLocations";
import type { LocationSuggestion } from "@/features/location/types/location";
import { useSearchSuggestions } from "@/lib/hooks/use-search-suggestions";

// Keep high to reduce requests since they are billed per request.
const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 400;

function useLocationSearch() {
  const [picked, setPicked] = useState<LocationSuggestion | null>(null);
  const field = useSearchSuggestions<LocationSuggestion>(
    async (term) => (await searchLocations(term)).data,
    { minLength: MIN_QUERY_LENGTH, debounceMs: DEBOUNCE_MS },
  );

  const options = (field.suggestions ?? []).map(({ id, label }) => ({ value: id, label }));

  // Returns what was picked so a caller can act on it in the same handler,
  // rather than watching this hook's state from a render.
  function pick(id: string): LocationSuggestion | null {
    const match = field.suggestions?.find((suggestion) => suggestion.id === id) ?? null;
    if (match) {
      setPicked(match);
    }
    field.clear();

    return match;
  }

  function reset(next: LocationSuggestion | null = null) {
    setPicked(next);
    field.clear();
  }

  return {
    picked,
    query: field.query,
    suggestions: field.suggestions === null ? null : options,
    failed: field.failed,
    loading: field.loading,
    change: field.change,
    pick,
    reset,
  };
}

export { DEBOUNCE_MS, MIN_QUERY_LENGTH, useLocationSearch };
