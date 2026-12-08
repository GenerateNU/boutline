import type { PoolStatus } from "@/features/pool/types/pool-board";
import { readStringParam, toQuery } from "@/lib/search-params";

import type { PoolFilters, PoolSortKey } from "../_types/pool-filters";
import { DEFAULT_POOL_FILTERS } from "./pool-list-query";
import { poolStatusLabels } from "./pool-status-labels";

const STATUSES = Object.keys(poolStatusLabels) as PoolStatus[];
const SORT_KEYS: PoolSortKey[] = ["number", "start_time", "strip"];

// So navigating away and back (or reloading) restores what was applied, not just what's typed.
export function parsePoolFilters(searchParams: URLSearchParams): PoolFilters {
  const query = toQuery(searchParams);
  const status = readStringParam(query, "status");
  const pool = readStringParam(query, "pool");
  const poolNumber = pool ? Number(pool) : NaN;
  const sort = readStringParam(query, "sort");

  return {
    fencer: readStringParam(query, "fencer"),
    club: readStringParam(query, "club"),
    status: STATUSES.find((candidate) => candidate === status) ?? null,
    poolNumber: Number.isInteger(poolNumber) ? poolNumber : null,
    sort: SORT_KEYS.find((candidate) => candidate === sort) ?? DEFAULT_POOL_FILTERS.sort,
  };
}

export function poolFiltersToUrlParams(filters: PoolFilters): Record<string, string | undefined> {
  return {
    fencer: filters.fencer || undefined,
    club: filters.club || undefined,
    status: filters.status ?? undefined,
    pool: filters.poolNumber !== null ? String(filters.poolNumber) : undefined,
    sort: filters.sort === DEFAULT_POOL_FILTERS.sort ? undefined : filters.sort,
  };
}
