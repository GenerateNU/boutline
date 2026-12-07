"use client";

import { useState } from "react";

import { searchLocations } from "@/features/location/services/searchLocations";
import type { LocationSuggestion } from "@/features/location/types/location";
import { useSearchSuggestions } from "@/lib/hooks/use-search-suggestions";

// A partial word must not cost a billed provider request; the proxy enforces
// the same minimum, this is what stops the request being made at all.
const MIN_QUERY_LENGTH = 3;

// Keeps the whole picked suggestion, not just a value, since a label can't be
// recovered from coordinates alone.
function useLocationSearch() {
  const [picked, setPicked] = useState<LocationSuggestion | null>(null);
  const field = useSearchSuggestions<LocationSuggestion>(async (term) => {
    if (term.length < MIN_QUERY_LENGTH) {
      return [];
    }
    return (await searchLocations(term)).data;
  });

  const isBelowMinLength = field.query.trim().length < MIN_QUERY_LENGTH;
  const options = (field.suggestions ?? []).map(({ id, label }) => ({ value: id, label }));

  // Returns the pick so a caller can act on it immediately, not just via state.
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
    // null reads as "nothing searched yet" rather than "no matches".
    suggestions: field.suggestions === null || isBelowMinLength ? null : options,
    failed: field.failed,
    loading: field.loading,
    change: field.change,
    pick,
    reset,
  };
}

export { MIN_QUERY_LENGTH, useLocationSearch };
