import { ActiveFilter } from "@/components/primitives/filter-chips";
import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";

import { PoolFilters } from "@/app/tournaments/[tournamentId]/events/[eventId]/pooling/_types/pool-filters";

import { DEFAULT_POOL_FILTERS } from "./pool-list-query";

type PoolFilterParam = "fencer" | "club" | "status" | "poolNumber";

export function poolFilterChips(filters: PoolFilters): ActiveFilter<PoolFilterParam>[] {
  return [
    { param: "fencer", name: "Fencer", value: filters.fencer.trim() },
    { param: "club", name: "Club", value: filters.club.trim() },
    { param: "status", name: "Status", value: filters.status ? poolStatusLabels[filters.status] : undefined },
    { param: "poolNumber", name: "Pool", value: filters.poolNumber?.toString() },
  ];
}

export function withoutPoolFilter(filters: PoolFilters, param: PoolFilterParam | PoolFilterParam[]): PoolFilters {
  const params = Array.isArray(param) ? param : [param];
  return { ...filters, ...Object.fromEntries(params.map((key) => [key, DEFAULT_POOL_FILTERS[key]])) };
}
