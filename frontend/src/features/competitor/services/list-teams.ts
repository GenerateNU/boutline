import { apiRequest } from "@/services/api-request";
import { toSearchParams } from "@/services/query-params";
import { TeamListResult } from "@/features/competitor/types/competitor";

// The browser-side twin of getTeams, for loading more clubs after the first page.
export function listTeams(tournamentId: string, limit: number, offset: number, query?: string): Promise<TeamListResult> {
  const params = toSearchParams({ limit, offset, q: query });
  return apiRequest<TeamListResult>(`/tournaments/${encodeURIComponent(tournamentId)}/teams?${params}`);
}
