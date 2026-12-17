import { useShownPage } from "@/features/pool-stage/hooks/use-shown-page";
import { PoolBoardList } from "@/features/pool/types/pool-board";
import { useLiveQuery } from "@/hooks/use-live-query";

import { DEFAULT_POOL_FILTERS, poolListParams, poolQueryKey } from "@/features/pool/lib/pool-list-query";
import { listEventPools } from "@/features/pool/services/list-event-pools";
import { usePoolFilters } from "./use-pool-filters";

export function usePoolList(eventId: string, initial: PoolBoardList) {
  const { search, setSearch, filters, setFilters, debouncedSearch, params, queryKey } = usePoolFilters(eventId);
  const seedParams = poolListParams(eventId, "", DEFAULT_POOL_FILTERS);
  const seedKey = poolQueryKey(seedParams);
  // Polls refresh the first fetch only, which already holds the whole list.
  const { value, error, updatedAt, failing, retry } = useLiveQuery(
    queryKey,
    (signal) => listEventPools(params, signal),
    { seed: { key: seedKey, value: initial } },
  );
  const shown = useShownPage(
    queryKey,
    value,
    { search: debouncedSearch, filters },
    { key: seedKey, page: initial, query: { search: "", filters: DEFAULT_POOL_FILTERS } },
  );

  return { search, setSearch, filters, setFilters, shown, error, updatedAt, failing, retry };
}
