import { useSearchParams } from "next/navigation";

import { defaultPoolFilters } from "../_services/apply-pool-filters";
import { PoolFilters } from "../_types/pool-filters";

// Defaults plus a linked ?fencer=, e.g. from the fencer dialog.
export function useInitialPoolFilters(): PoolFilters {
  const fencer = useSearchParams().get("fencer") ?? "";
  return { ...defaultPoolFilters, fencer };
}
