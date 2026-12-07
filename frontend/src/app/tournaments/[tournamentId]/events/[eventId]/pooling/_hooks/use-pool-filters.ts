import { useState } from "react";

import { loadingDraft } from "@/lib/hooks/use-loading-draft";

import { usePoolingSearch } from "../_components/pooling-search-provider";
import { poolDraftKeys } from "../pool-draft-helpers";
import { applyPoolFilters } from "../_services/apply-pool-filters";
import { filterPools } from "../_services/filter-pools";
import { poolFilterOptions } from "../_services/pool-filter-options";
import { useInitialPoolFilters } from "./use-initial-pool-filters";
import type { PoolBoard } from "@/features/pool/types/pool-board";

export function usePoolFilters(pools: PoolBoard[], eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const initialFilters = useInitialPoolFilters();
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, initialFilters));

  const matches = applyPoolFilters(filterPools(pools, search), filters);

  return { search, setSearch, filters, setFilters, matches, options: poolFilterOptions(pools) };
}
