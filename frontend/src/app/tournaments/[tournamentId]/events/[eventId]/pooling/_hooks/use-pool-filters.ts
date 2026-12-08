import { useState } from "react";

import { useSyncUrlParams } from "@/features/tournament/hooks/use-sync-url-params";
import { useDebouncedValue } from "@/lib/hooks/use-debounced-value";
import { loadingDraft } from "@/lib/hooks/use-loading-draft";

import { usePoolingSearch } from "../_components/pooling-search-provider";
import { poolDraftKeys } from "../pool-draft-helpers";
import { poolFiltersToUrlParams } from "../_services/pool-filters-params";
import { poolListParams, poolQueryKey } from "../_services/pool-list-query";
import { useInitialPoolFilters } from "./use-initial-pool-filters";

const SEARCH_DEBOUNCE_MS = 300;

// Search debounced; filters apply at once. Both also land in the URL, so going back to this
// page (or reloading it) restores whatever was applied.
export function usePoolFilters(eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const initialFilters = useInitialPoolFilters();
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, initialFilters));
  const settledSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS);
  // Clearing applies at once, so a picked suggestion fetches without the old text.
  const debouncedSearch = search.trim() === "" ? "" : settledSearch;

  useSyncUrlParams({ ...poolFiltersToUrlParams(filters), q: debouncedSearch || undefined });

  const params = poolListParams(eventId, debouncedSearch, filters);
  return { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey: poolQueryKey(params) };
}
