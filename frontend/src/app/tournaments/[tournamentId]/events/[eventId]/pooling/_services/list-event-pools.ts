import { PoolBoardList } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";
import { QueryParams } from "@/services/query-params";
import { toSearchParams } from "@/services/query-params";

// The browser-side twin of getEventPoolPage; ids narrows to those pools.
export function listEventPools(
  params: QueryParams,
  limit: number,
  offset: number,
  ids?: string[],
): Promise<PoolBoardList> {
  const search = toSearchParams({ ...params, ids: ids?.join(","), limit, offset });
  return apiRequest<PoolBoardList>(`/pool-sheets?${search}`);
}
