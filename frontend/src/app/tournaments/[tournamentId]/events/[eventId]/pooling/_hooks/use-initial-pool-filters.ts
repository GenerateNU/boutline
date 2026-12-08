import { useSearchParams } from "next/navigation";

import { parsePoolFilters } from "../_services/pool-filters-params";
import { PoolFilters } from "../_types/pool-filters";

export function useInitialPoolFilters(): PoolFilters {
  return parsePoolFilters(useSearchParams());
}
