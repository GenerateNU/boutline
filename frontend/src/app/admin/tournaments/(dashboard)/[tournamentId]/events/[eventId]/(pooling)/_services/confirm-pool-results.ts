import type { PoolBoard } from "@/features/pool/types/pool-board";
import { apiPost } from "@/services/api-request";
import type { PoolStage } from "@/types/pool-stage";

type ConfirmStage = Pick<PoolStage, "id" | "status">;
type ConfirmPool = Pick<PoolBoard, "id" | "started_at" | "completed_at">;

// Pools and the stage don't yet start or end on their own (BOUTLINE §11.4), so confirming walks
// each through whatever transitions it is still missing, ending with the stage.
export async function confirmPoolResults(stage: ConfirmStage, pools: ConfirmPool[]): Promise<void> {
  const stagePath = `/pool-stages/${encodeURIComponent(stage.id)}`;
  if (stage.status === "upcoming") {
    await apiPost(`${stagePath}/start`);
  }
  // Settle every pool before failing, so the refresh after an error shows each pool's real state.
  const outcomes = await Promise.allSettled(
    pools
      .filter((pool) => pool.completed_at === null)
      .map(async (pool) => {
        const poolPath = `/pools/${encodeURIComponent(pool.id)}`;
        if (pool.started_at === null) {
          await apiPost(`${poolPath}/start`);
        }
        await apiPost(`${poolPath}/end`);
      }),
  );
  const failure = outcomes.find((outcome): outcome is PromiseRejectedResult => outcome.status === "rejected");
  if (failure) {
    throw failure.reason;
  }
  await apiPost(`${stagePath}/end`);
}
