import { serverRequest } from "@/services/server-request";

import { PoolStageResultList } from "@/features/pool-stage/types/pool-stage-result";

// No query: search and filters are client state the server can't see.
export function getPoolStageResults(eventId: string): Promise<PoolStageResultList> {
  return serverRequest<PoolStageResultList>(`/events/${eventId}/pool-stage-results`);
}
