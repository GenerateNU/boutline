import { apiRequest } from "@/services/api-request";

export function addReferee(tournamentId: string, userId: string): Promise<unknown> {
  return apiRequest(`/tournaments/${encodeURIComponent(tournamentId)}/users`, {
    method: "POST",
    body: JSON.stringify({ user_id: userId, role: "referee" }),
  });
}
