import { ActiveFilter } from "@/components/primitives/filter-chips";

import { PoolStageResultFilters } from "@/features/pool-stage/types/pool-stage-result";

import { NO_POOL_STAGE_RESULT_FILTERS } from "./pool-stage-result-query";
import { POOL_STAGE_RESULT_STATUSES } from "@/features/pool-stage/constants";

type PoolStageResultFilterParam = keyof PoolStageResultFilters;

export function poolStageResultFilterChips(filters: PoolStageResultFilters): ActiveFilter<PoolStageResultFilterParam>[] {
  return [
    {
      param: "status",
      name: "Status",
      value: filters.status ? POOL_STAGE_RESULT_STATUSES[filters.status].label : undefined,
    },
    { param: "poolNumber", name: "Pool", value: filters.poolNumber?.toString() },
  ];
}

export function withoutPoolStageResultFilter(
  filters: PoolStageResultFilters,
  param: PoolStageResultFilterParam | PoolStageResultFilterParam[],
): PoolStageResultFilters {
  const params = Array.isArray(param) ? param : [param];
  return { ...filters, ...Object.fromEntries(params.map((key) => [key, NO_POOL_STAGE_RESULT_FILTERS[key]])) };
}
