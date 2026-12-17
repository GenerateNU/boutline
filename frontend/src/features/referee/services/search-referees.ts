import { apiRequest } from "@/services/api-request";
import type { ListResponse } from "@/types/list-response";
import type { RefereeResponse } from "@/features/referee/types/referee";

export function searchReferees(
  tournamentId: string,
  limit: number,
  params: Record<string, string>,
): Promise<ListResponse<RefereeResponse>> {
  const query = new URLSearchParams({ role: "referee", limit: String(limit), ...params });
  return apiRequest<ListResponse<RefereeResponse>>(`/tournaments/${encodeURIComponent(tournamentId)}/users?${query}`);
}
