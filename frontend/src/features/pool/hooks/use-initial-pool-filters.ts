import { useSearchParams } from "next/navigation";

import { DEFAULT_POOL_FILTERS } from "@/features/pool/lib/pool-list-query";
import { PoolFilters } from "@/features/pool/types/pool-filters";

// Defaults plus a linked ?fencer=, e.g. from the fencer dialog.
export function useInitialPoolFilters(): PoolFilters {
  const fencer = useSearchParams().get("fencer") ?? "";
  return { ...DEFAULT_POOL_FILTERS, fencer };
}
