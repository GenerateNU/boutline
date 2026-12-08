import { useSearchParams } from "next/navigation";

import { parsePoolFilters } from "../_services/pool-filters-params";
import { PoolFilters } from "../_types/pool-filters";

// Whatever's in the URL: applied filters (so back/reload restores them) plus a
// linked ?fencer=, e.g. from the fencer dialog.
export function useInitialPoolFilters(): PoolFilters {
  return parsePoolFilters(useSearchParams());
}
