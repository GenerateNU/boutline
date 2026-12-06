import { PAGE_LIMIT } from "@/services/get-all-pages";
import { QueryParams, toSearchParams } from "@/services/query-params";

import { PoolFilters } from "../_types/pool-filters";

export const DEFAULT_POOL_FILTERS: PoolFilters = {
  fencer: "",
  club: "",
  status: null,
  poolNumber: null,
  sort: "number",
};

// An event's pools fit in one request.
export const POOL_LIST_LIMIT = PAGE_LIMIT;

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
