import { useSearchParams } from "next/navigation";

import { BoutFilters, parseBoutFilters } from "../_services/bout-filters-params";

export function useInitialBoutFilters(): BoutFilters {
  return parseBoutFilters(useSearchParams());
}
