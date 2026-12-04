"use client";

import { useState } from "react";

import { searchLocations } from "@/features/location/services/searchLocations";
import type { LocationSuggestion } from "@/features/location/types/location";
import { useSearchSuggestions } from "@/lib/hooks/use-search-suggestions";

// One provider request is one billed credit, so partial words must not cost
// anything. The proxy enforces the same minimum; this is what stops the request
// being made at all.
const MIN_QUERY_LENGTH = 3;

// Keeps the whole picked suggestion, not just a value. A label cannot be
// recovered from coordinates, which is why the plain committed-string hook does
// not fit a location.
function useLocationSearch() {
  const [picked, setPicked] = useState<LocationSuggestion | null>(null);
  const field = useSearchSuggestions<LocationSuggestion>(async (term) => {
    if (term.length < MIN_QUERY_LENGTH) {
      return [];
    }
    return (await searchLocations(term)).data;
  });

  // A query under the minimum never reaches the provider, so its empty result
  // reads as "nothing searched yet" rather than "no matches".
  const belowMinLength = field.query.trim().length < MIN_QUERY_LENGTH;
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
    suggestions: field.suggestions === null || belowMinLength ? null : options,
    failed: field.failed,
    loading: field.loading,
    change: field.change,
    pick,
    reset,
  };
}

export { MIN_QUERY_LENGTH, useLocationSearch };
