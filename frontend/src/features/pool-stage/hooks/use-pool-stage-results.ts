import { useState } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useLiveQuery } from "@/hooks/use-live-query";
import { loadingDraft } from "@/hooks/use-loading-draft";
import { toSearchParams } from "@/services/query-params";

import { usePoolingSearch } from "@/features/pool/components/pooling-search-provider";
import { poolStageResultDraftKeys } from "@/features/pool/lib/pool-draft-helpers";
import { SEARCH_DELAY_MS } from "@/features/pool-stage/constants";
import { useShownPage } from "@/features/pool-stage/hooks/use-shown-page";
import { NO_POOL_STAGE_RESULT_FILTERS, poolStageResultParams } from "@/features/pool-stage/lib/pool-stage-result-query";
import { listPoolStageResults } from "@/features/pool-stage/services/list-pool-stage-results";
import { PoolStageResultList } from "@/features/pool-stage/types/pool-stage-result";

const NO_PARAMS_KEY = toSearchParams({}).toString();

export function usePoolStageResults(eventId: string, initial: PoolStageResultList) {
  const keys = poolStageResultDraftKeys(eventId);
  const [search, setSearch] = usePoolingSearch(eventId);
  const [filters, setFilters] = useState(() => loadingDraft(keys.filters, NO_POOL_STAGE_RESULT_FILTERS));
  const debouncedSearch = useDebouncedValue(search, SEARCH_DELAY_MS);
  const params = poolStageResultParams(debouncedSearch, filters);
  const queryKey = toSearchParams(params).toString();
  const { value, error, updatedAt, failing, retry } = useLiveQuery(
    queryKey,
    (signal) => listPoolStageResults(eventId, params, signal),
    { seed: { key: NO_PARAMS_KEY, value: initial } },
  );
  const shown = useShownPage(queryKey, value, params, { key: NO_PARAMS_KEY, page: initial, query: {} });
  const filtered = shown.key !== NO_PARAMS_KEY;

  return { search, setSearch, filters, setFilters, shown, filtered, error, updatedAt, failing, retry };
}
