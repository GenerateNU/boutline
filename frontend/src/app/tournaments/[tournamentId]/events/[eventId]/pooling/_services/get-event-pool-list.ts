import { PoolBoardList } from "@/features/pool/types/pool-board";
import { serverRequest } from "@/services/server-request";

import { POOL_LIST_LIMIT } from "./pool-list-query";

export function getEventPoolList(eventId: string): Promise<PoolBoardList> {
  return serverRequest<PoolBoardList>("/pool-sheets", {
    params: { event_id: eventId, limit: POOL_LIST_LIMIT, offset: 0 },
  });
}
