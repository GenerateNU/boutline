import { apiRequest } from "@/services/api-request";
import { AssignmentTarget } from "@/features/referee/types/assignment-target";


type Place = Pick<AssignmentTarget, "poolId" | "boutId">;

// A tableau bout has no pool, so it goes by its bout alone.
function placeBody({ poolId, boutId }: Place) {
  return { ...(poolId && { pool_id: poolId }), ...(boutId && { bout_id: boutId }) };
}

// One transaction on the server: clears `from` if the referee still holds it, then assigns
// `to`, so a failed move changes nothing and a retry lands the same way.
export function moveReferee(tournamentId: string, refereeId: string, from: Place | null, to: Place): Promise<unknown> {
  const path = `/tournaments/${encodeURIComponent(tournamentId)}/users/${encodeURIComponent(refereeId)}/assignment`;
  const body = from ? { from: placeBody(from), to: placeBody(to) } : { to: placeBody(to) };
  return apiRequest(path, { method: "PUT", body: JSON.stringify(body) });
}
