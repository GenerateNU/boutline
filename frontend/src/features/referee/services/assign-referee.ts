import { apiRequest } from "@/services/api-request";
import { AssignmentTarget } from "@/features/referee/types/assignment-target";


// A bout, when one is picked, takes the referee alone; otherwise the whole pool does.
// An empty refereeId unassigns whoever has it.
export function assignReferee(
  refereeId: string,
  { poolId, boutId }: Pick<AssignmentTarget, "poolId" | "boutId">,
): Promise<unknown> {
  const path = boutId ? `/bouts/${encodeURIComponent(boutId)}` : `/pools/${encodeURIComponent(poolId)}`;
  return apiRequest(path, { method: "PATCH", body: JSON.stringify({ referee_id: refereeId }) });
}
