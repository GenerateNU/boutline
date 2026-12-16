import { apiRequest } from "@/services/api-request";
import { PoolBoard } from "@/types/pool-board";

export function fetchPoolSheet(poolId: string, signal: AbortSignal): Promise<PoolBoard> {
  return apiRequest<PoolBoard>(`/pool-sheets/${encodeURIComponent(poolId)}`, { signal });
}
