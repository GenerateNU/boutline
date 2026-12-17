import { apiRequest } from "@/services/api-request";
import { ProposedPool } from "@/features/pool/types/proposed-pool";

export async function proposePools(poolStageId: string): Promise<ProposedPool[]> {
  const { pools } = await apiRequest<{ pools: ProposedPool[] }>(
    `/pool-stages/${encodeURIComponent(poolStageId)}/proposed-pools`,
    { method: "POST", body: JSON.stringify({}) },
  );
  return pools;
}
