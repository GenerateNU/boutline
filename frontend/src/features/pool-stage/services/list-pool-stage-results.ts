import { apiRequest } from "@/services/api-request";
import { QueryParams, toSearchParams } from "@/services/query-params";

import { PoolStageResultList } from "@/features/pool-stage/types/pool-stage-result";

// The browser-side twin of getPoolStageResults, for searches and filters.
export function listPoolStageResults(eventId: string, params: QueryParams, signal?: AbortSignal): Promise<PoolStageResultList> {
  const search = toSearchParams(params);
  return apiRequest<PoolStageResultList>(`/events/${encodeURIComponent(eventId)}/pool-stage-results?${search}`, { signal });
}
