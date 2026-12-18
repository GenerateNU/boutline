import { QueryParams } from "@/services/query-params";

import { PoolStageResultFilters } from "@/features/pool-stage/types/pool-stage-result";

export const NO_POOL_STAGE_RESULT_FILTERS: PoolStageResultFilters = { status: null, poolNumber: null };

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
