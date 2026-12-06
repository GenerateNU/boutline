import { PoolBoardList } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";
import { QueryParams, toSearchParams } from "@/services/query-params";

import { POOL_LIST_LIMIT } from "./pool-list-query";

// The browser-side twin of getEventPoolList.
export function listEventPools(params: QueryParams): Promise<PoolBoardList> {
  const search = toSearchParams({ ...params, limit: POOL_LIST_LIMIT, offset: 0 });
  return apiRequest<PoolBoardList>(`/pool-sheets?${search}`);
}
