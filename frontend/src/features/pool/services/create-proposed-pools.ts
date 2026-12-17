import { apiRequest } from "@/services/api-request";
import { ProposedPool } from "@/features/pool/types/proposed-pool";

export async function createProposedPools(poolStageId: string, pools: ProposedPool[]): Promise<void> {
  await apiRequest("/pools", {
    method: "POST",
    body: JSON.stringify({
      pools: pools.map(({ number, fencers }) => ({
        pool_stage_id: poolStageId,
        number,
        fencers: fencers.map((f) => f.competitor_id),
      })),
    }),
  });
}
