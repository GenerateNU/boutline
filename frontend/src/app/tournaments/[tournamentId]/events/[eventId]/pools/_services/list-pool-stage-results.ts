import { apiRequest } from "@/services/api-request";
import { QueryParams, toSearchParams } from "@/services/query-params";

import { PoolStageResultList } from "../_types/pool-stage-result";

// The browser-side twin of getPoolStageResults, for searches, filters and later pages.
export function listPoolStageResults(
  eventId: string,
  params: QueryParams,
  limit: number,
  offset: number,
): Promise<PoolStageResultList> {
  const search = toSearchParams({ ...params, limit, offset });
  return apiRequest<PoolStageResultList>(`/events/${encodeURIComponent(eventId)}/pool-stage-results?${search}`);
}
