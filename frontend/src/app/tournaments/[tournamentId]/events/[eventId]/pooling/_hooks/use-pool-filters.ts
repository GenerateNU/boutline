import { useState } from "react";

import { loadingDraft } from "@/lib/hooks/use-loading-draft";
import { useSessionStorage } from "@/lib/hooks/use-session-storage";

import { poolDraftKeys, poolingSearchKey } from "../pool-draft-helpers";
import { applyPoolFilters, defaultPoolFilters } from "../_services/apply-pool-filters";
import { filterPools } from "../_services/filter-pools";
import { poolFilterOptions } from "../_services/pool-filter-options";
import type { PoolBoard } from "@/features/pool/types/pool-board";

export function usePoolFilters(pools: PoolBoard[], eventId: string) {
  const keys = poolDraftKeys(eventId);
  const [search, setSearch] = useSessionStorage(poolingSearchKey(eventId), "");
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, defaultPoolFilters));

  const matches = applyPoolFilters(filterPools(pools, search), filters);

  return { search, setSearch, filters, setFilters, matches, options: poolFilterOptions(pools) };
}
