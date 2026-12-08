import { useSearchParams } from "next/navigation";

import { parsePoolStageResultFilters } from "../_services/pool-stage-result-filters-params";
import { PoolStageResultFilters } from "../_types/pool-stage-result";

// Whatever's in the URL, so back/reload restores applied filters.
export function useInitialPoolStageResultFilters(): PoolStageResultFilters {
  return parsePoolStageResultFilters(useSearchParams());
}
