import { apiRequest } from "@/services/api-request";
import type { PoolStage } from "@/types/pool-stage";

export function endPoolStage(poolStageId: string): Promise<PoolStage> {
  return apiRequest<PoolStage>(`/pool-stages/${encodeURIComponent(poolStageId)}/end`, { method: "POST" });
}
