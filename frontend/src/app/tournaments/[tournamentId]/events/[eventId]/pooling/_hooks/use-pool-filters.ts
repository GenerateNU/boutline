import { useState } from "react";

import { loadingDraft } from "@/lib/hooks/use-loading-draft";

import { applyPoolFilters, defaultPoolFilters } from "../_services/apply-pool-filters";
import { filterPools } from "../_services/filter-pools";
import { poolFilterOptions } from "../_services/pool-filter-options";
import type { PoolBoard } from "@/features/pool/types/pool-board";

// PoolsSkeleton parks its search and filters under these, so what was set while loading stays.
export function poolDraftKeys(eventId: string) {
  return { search: `pool-search:${eventId}`, filters: `pool-filters:${eventId}` };
}

export function usePoolFilters(pools: PoolBoard[], eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = useState(() => loadingDraft(keys.search, ""));
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, defaultPoolFilters));

  const matches = applyPoolFilters(filterPools(pools, search), filters);

  return { search, setSearch, filters, setFilters, matches, options: poolFilterOptions(pools) };
}
