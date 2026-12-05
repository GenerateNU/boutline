import { QueryParams } from "@/services/query-params";

import { PoolStageResultFilters } from "../_types/pool-stage-result";

export const NO_POOL_STAGE_RESULT_FILTERS: PoolStageResultFilters = { status: null, poolNumber: null };

export const POOL_STAGE_RESULT_PAGE_SIZE = 50;

export function poolStageResultParams(search: string, { status, poolNumber }: PoolStageResultFilters): QueryParams {
  const params: QueryParams = {};
  const q = search.trim();
  if (q) {
    params.q = q;
  }
  if (status) {
    params.status = status;
  }
  if (poolNumber !== null) {
    params.pool = poolNumber;
  }
  return params;
}
