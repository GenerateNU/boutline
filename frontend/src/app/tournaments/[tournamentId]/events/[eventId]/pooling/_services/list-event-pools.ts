import { PoolBoardList } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";
import { PAGE_LIMIT } from "@/services/get-all-pages";
import { QueryParams, toSearchParams } from "@/services/query-params";

import { getWholePoolList } from "./get-whole-pool-list";

// The browser-side twin of getEventPoolList.
export function listEventPools(params: QueryParams, signal?: AbortSignal): Promise<PoolBoardList> {
  return getWholePoolList((offset) =>
    apiRequest<PoolBoardList>(`/pool-sheets?${toSearchParams({ ...params, limit: PAGE_LIMIT, offset })}`, { signal }),
  );
}
