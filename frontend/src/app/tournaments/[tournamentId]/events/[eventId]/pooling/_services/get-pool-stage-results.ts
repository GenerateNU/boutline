import { serverRequest } from "@/services/server-request";

import { PoolStageResultList } from "../_types/pool-stage-result";

import { POOL_STAGE_RESULT_PAGE_SIZE } from "./pool-stage-result-query";

// Page 0 with no query: search and filters are client state the server can't see.
export function getPoolStageResults(eventId: string): Promise<PoolStageResultList> {
  return serverRequest<PoolStageResultList>(`/events/${eventId}/pool-stage-results`, {
    params: { limit: POOL_STAGE_RESULT_PAGE_SIZE, offset: 0 },
  });
}
