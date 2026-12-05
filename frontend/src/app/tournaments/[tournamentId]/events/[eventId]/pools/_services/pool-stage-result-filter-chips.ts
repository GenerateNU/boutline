import { ActiveFilter } from "@/components/primitives/filter-chips";

import { PoolStageResultFilters } from "../_types/pool-stage-result";

import { NO_POOL_STAGE_RESULT_FILTERS } from "./pool-stage-result-query";
import { POOL_STAGE_RESULT_STATUSES } from "./pool-stage-result-statuses";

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
  param: PoolStageResultFilterParam,
): PoolStageResultFilters {
  return { ...filters, [param]: NO_POOL_STAGE_RESULT_FILTERS[param] };
}
