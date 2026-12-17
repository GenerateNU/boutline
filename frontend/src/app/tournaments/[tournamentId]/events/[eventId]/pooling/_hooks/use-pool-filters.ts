import { useState } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { loadingDraft } from "@/hooks/use-loading-draft";

import { usePoolingSearch } from "@/features/pool/components/pooling-search-provider";
import { poolDraftKeys } from "@/features/pool/lib/pool-draft-helpers";
import { poolListParams, poolQueryKey } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_lib/pool-list-query";
import { useInitialPoolFilters } from "./use-initial-pool-filters";

const SEARCH_DEBOUNCE_MS = 300;

// Search debounced; filters apply at once.
export function usePoolFilters(eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const initialFilters = useInitialPoolFilters();
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, initialFilters));
  const settledSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  // Clearing applies at once, so a picked suggestion fetches without the old text.
  const debouncedSearch = search.trim() === "" ? "" : settledSearch;

  const params = poolListParams(eventId, debouncedSearch, filters);
  return { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey: poolQueryKey(params) };
}
