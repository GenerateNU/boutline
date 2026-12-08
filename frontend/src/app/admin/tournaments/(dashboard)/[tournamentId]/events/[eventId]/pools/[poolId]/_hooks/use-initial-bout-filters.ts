import { useSearchParams } from "next/navigation";

import { BoutFilters, parseBoutFilters } from "../_services/bout-filters-params";

// Whatever's in the URL, so back/reload restores applied search and status filter.
export function useInitialBoutFilters(): BoutFilters {
  return parseBoutFilters(useSearchParams());
}
