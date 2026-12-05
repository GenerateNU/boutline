import { QueryParams } from "@/services/query-params";
import { toSearchParams } from "@/services/query-params";

import { PoolFilters } from "../_types/pool-filters";

export const DEFAULT_POOL_FILTERS: PoolFilters = {
  fencer: "",
  club: "",
  status: null,
  poolNumber: null,
  sort: "number",
};

// Fills the 3-column grid evenly.
export const POOL_PAGE_SIZE = 12;

export function hasActiveFilters(filters: PoolFilters): boolean {
  return (
    filters.fencer.trim() !== "" ||
    filters.club.trim() !== "" ||
    filters.status !== null ||
    filters.poolNumber !== null
  );
}

// Empty values drop out in toSearchParams; "number" is the server's default sort.
export function poolListParams(eventId: string, search: string, filters: PoolFilters): QueryParams {
  return {
    event_id: eventId,
    q: search.trim(),
    fencer: filters.fencer.trim(),
    club: filters.club.trim(),
    status: filters.status ?? undefined,
    number: filters.poolNumber ?? undefined,
    sort: filters.sort === "number" ? undefined : filters.sort,
  };
}

export function poolQueryKey(params: QueryParams): string {
  return toSearchParams(params).toString();
}
