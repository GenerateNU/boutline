import { useSearchParams } from "next/navigation";

import { parsePoolStageResultFilters } from "../_services/pool-stage-result-filters-params";
import { PoolStageResultFilters } from "../_types/pool-stage-result";

export function useInitialPoolStageResultFilters(): PoolStageResultFilters {
  return parsePoolStageResultFilters(useSearchParams());
}
