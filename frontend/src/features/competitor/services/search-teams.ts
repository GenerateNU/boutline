import { apiRequest } from "@/services/api-request";
import type { TeamListResult } from "@/features/competitor/types/competitor";

export function searchTeams(tournamentId: string, limit: number, term: string): Promise<TeamListResult> {
  const query = new URLSearchParams({ limit: String(limit), q: term });
  return apiRequest<TeamListResult>(`/tournaments/${encodeURIComponent(tournamentId)}/teams?${query}`);
}
