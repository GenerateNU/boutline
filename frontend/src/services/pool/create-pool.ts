import { stripBody } from "@/lib/pool/pool-strip";
import { apiRequest } from "@/services/api-request";
import { ensurePoolStage } from "@/services/pool-stage/ensure-pool-stage";

interface CreatePoolInput {
  eventId: string;
  poolStageId: string | null;
  number: number;
  strip: string;
  fencerIds: string[];
}

export async function createPool({ eventId, poolStageId, number, strip, fencerIds }: CreatePoolInput) {
  const stageId = await ensurePoolStage(eventId, poolStageId);
  await apiRequest("/pools", {
    method: "POST",
    body: JSON.stringify({
      pools: [{ pool_stage_id: stageId, number, strip: stripBody(strip), fencers: fencerIds }],
    }),
  });
}
