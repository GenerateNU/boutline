import { readStringParam, toQuery } from "@/lib/search-params";

import type { PoolStageResultFilters } from "../_types/pool-stage-result";
import { POOL_STAGE_RESULT_STATUSES } from "./pool-stage-result-statuses";

const STATUSES = Object.keys(POOL_STAGE_RESULT_STATUSES) as (keyof typeof POOL_STAGE_RESULT_STATUSES)[];

// "result_status" avoids colliding with the Pools view's own "status" (a different enum) when
// both land in the same pooling URL; "pool" is shared since both views mean the same pool number.
export function parsePoolStageResultFilters(searchParams: URLSearchParams): PoolStageResultFilters {
  const query = toQuery(searchParams);
  const status = readStringParam(query, "result_status");
  const pool = readStringParam(query, "pool");
  const poolNumber = pool ? Number(pool) : NaN;

  return {
    status: STATUSES.find((candidate) => candidate === status) ?? null,
    poolNumber: Number.isInteger(poolNumber) && poolNumber > 0 ? poolNumber : null,
  };
}

export function poolStageResultFiltersToUrlParams(
  filters: PoolStageResultFilters,
): Record<string, string | undefined> {
  return {
    result_status: filters.status ?? undefined,
    pool: filters.poolNumber !== null ? String(filters.poolNumber) : undefined,
  };
}
