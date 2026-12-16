import { apiPost } from "@/services/api-request";
import { PoolStage } from "@/types/pool-stage";

export function confirmPoolResults(poolStageId: string): Promise<PoolStage> {
  return apiPost<PoolStage>(`/pool-stages/${encodeURIComponent(poolStageId)}/confirm`);
}
