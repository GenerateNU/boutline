import { nullOnStatus } from "@/services/null-on-status";
import { serverRequest } from "@/services/server-request";
import { PoolBoard } from "@/features/pool/types/pool-board";

// The backend answers 404 for an unknown pool and 422 for an id that isn't a UUID; both mean "no such pool".
const NOT_FOUND_STATUSES = [404, 422];

export function getPool(poolId: string): Promise<PoolBoard | null> {
  return nullOnStatus(
    () => serverRequest<PoolBoard>(`/pool-sheets/${encodeURIComponent(poolId)}`),
    NOT_FOUND_STATUSES,
  );
}
