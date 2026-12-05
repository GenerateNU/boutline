import { useState } from "react";

import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";

import { usePoolingSearch } from "../_components/pooling-search-provider";
import { poolDraftKeys } from "../pool-draft-helpers";
import { DEFAULT_POOL_FILTERS, poolListParams, poolQueryKey } from "../_services/pool-list-query";

const SEARCH_DEBOUNCE_MS = 300;

// Search debounced; filters apply at once.
export function usePoolFilters(eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, DEFAULT_POOL_FILTERS));
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);

  const params = poolListParams(eventId, debouncedSearch, filters);
  return { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey: poolQueryKey(params) };
}
