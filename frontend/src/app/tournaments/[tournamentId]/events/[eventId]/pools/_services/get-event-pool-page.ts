import { PoolBoardList } from "@/features/pool/types/pool-board";
import { serverRequest } from "@/services/server-request";

import { POOL_PAGE_SIZE } from "./pool-list-query";

export function getEventPoolPage(eventId: string): Promise<PoolBoardList> {
  return serverRequest<PoolBoardList>("/pool-sheets", {
    params: { event_id: eventId, limit: POOL_PAGE_SIZE, offset: 0 },
  });
}
