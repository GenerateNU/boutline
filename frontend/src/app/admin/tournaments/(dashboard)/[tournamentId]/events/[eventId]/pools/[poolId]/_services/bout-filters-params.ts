import { poolStatusLabels } from "@/features/pool/lib/pool-status-labels";
import type { PoolStatus } from "@/features/pool/types/pool-board";
import { readStringParam, toQuery } from "@/lib/search-params";

import { NO_STATUSES } from "../bout-draft-helpers";

export interface BoutFilters {
  search: string;
  statuses: PoolStatus[];
}

const STATUSES = Object.keys(poolStatusLabels) as PoolStatus[];

// Whatever's in the URL, so back/reload restores the applied search and status filter.
export function parseBoutFilters(searchParams: URLSearchParams): BoutFilters {
  const query = toQuery(searchParams);
  const status = readStringParam(query, "status");

  return {
    search: readStringParam(query, "q"),
    statuses: STATUSES.includes(status as PoolStatus) ? [status as PoolStatus] : NO_STATUSES,
  };
}

export function boutFiltersToUrlParams(search: string, statuses: PoolStatus[]): Record<string, string | undefined> {
  return { q: search || undefined, status: statuses[0] ?? undefined };
}
