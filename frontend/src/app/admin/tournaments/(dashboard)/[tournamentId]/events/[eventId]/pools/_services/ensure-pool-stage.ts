import { MAX_FENCERS_PER_POOL } from "@/features/pool/lib/pool-limits";
import { apiRequest } from "@/services/api-request";

export async function ensurePoolStage(eventId: string, poolStageId: string | null): Promise<string> {
  if (poolStageId !== null) {
    return poolStageId;
  }
  const stage = await apiRequest<{ id: string }>("/pool-stages", {
    method: "POST",
    body: JSON.stringify({ event_id: eventId, max_competitor_per_pool: MAX_FENCERS_PER_POOL }),
  });
  return stage.id;
}
