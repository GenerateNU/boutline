import { PoolBoardList } from "@/features/pool/types/pool-board";
import { PAGE_LIMIT } from "@/services/get-all-pages";
import { serverRequest } from "@/services/server-request";

import { getWholePoolList } from "./get-whole-pool-list";

export function getEventPoolList(eventId: string): Promise<PoolBoardList> {
  return getWholePoolList((offset) =>
    serverRequest<PoolBoardList>("/pool-sheets", {
      params: { event_id: eventId, limit: PAGE_LIMIT, offset },
    }),
  );
}
