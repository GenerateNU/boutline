import type { PoolBoard } from "@/features/pool/types/pool-board";
import { apiRequest } from "@/services/api-request";
import type { PoolStage } from "@/types/pool-stage";

type ConfirmStage = Pick<PoolStage, "id" | "status">;
type ConfirmPool = Pick<PoolBoard, "id" | "started_at" | "completed_at">;

function post(path: string) {
  return apiRequest(path, { method: "POST" });
}

// Pools and the stage don't yet start or end on their own (BOUTLINE §11.4), so confirming walks
// each through whatever transitions it is still missing, ending with the stage.
export async function confirmPoolResults(stage: ConfirmStage, pools: ConfirmPool[]): Promise<void> {
  const stagePath = `/pool-stages/${encodeURIComponent(stage.id)}`;
  if (stage.status === "upcoming") {
    await post(`${stagePath}/start`);
  }
  await Promise.all(
    pools
      .filter((pool) => pool.completed_at === null)
      .map(async (pool) => {
        const poolPath = `/pools/${encodeURIComponent(pool.id)}`;
        if (pool.started_at === null) {
          await post(`${poolPath}/start`);
        }
        await post(`${poolPath}/end`);
      }),
  );
  await post(`${stagePath}/end`);
}
