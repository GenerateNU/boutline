import { apiRequest } from "@/services/api-request";

export function removeReferee(tournamentId: string, refereeId: string): Promise<unknown> {
  return apiRequest(`/tournaments/${encodeURIComponent(tournamentId)}/users/${encodeURIComponent(refereeId)}`, {
    method: "DELETE",
  });
}
